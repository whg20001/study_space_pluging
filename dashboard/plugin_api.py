"""FastAPI router for Study Spaces (mounted at /api/plugins/study-spaces/* by Hermes)."""

from __future__ import annotations

import base64
import importlib
import shutil
import sys
import types
import uuid
from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

_CORE_PKG = "hermes_plugin_study_spaces_core"
_PLUGIN_ROOT = Path(__file__).resolve().parent.parent


def _ensure_core_pkg() -> str:
    pkg = sys.modules.get(_CORE_PKG)
    core_dir = str((_PLUGIN_ROOT / "core").resolve())
    if pkg is None or getattr(pkg, "__study_spaces_core_dir__", None) != core_dir:
        mod = types.ModuleType(_CORE_PKG)
        mod.__path__ = [core_dir]  # type: ignore[attr-defined]
        mod.__package__ = _CORE_PKG
        mod.__study_spaces_core_dir__ = core_dir  # type: ignore[attr-defined]
        sys.modules[_CORE_PKG] = mod
    return _CORE_PKG


def _core(name: str) -> Any:
    pkg = _ensure_core_pkg()
    return importlib.import_module(f"{pkg}.{name}")


# Load core modules via synthetic package (works under importlib spec_from_file_location)
paths_mod = _core("paths")
cas_mod = _core("cas")
store = _core("store")
extractor = _core("extractor")
evolution = _core("evolution")
digest = _core("digest")
bot = _core("bot")
graph_mod = _core("graph")

router = APIRouter()

_ACTIVE_UNSAFE_DOWNLOAD_MIMES = frozenset({
    "text/html",
    "application/xhtml+xml",
    "image/svg+xml",
    "text/javascript",
    "application/javascript",
    "application/ecmascript",
    "application/xml",
    "text/xml",
})
_UPLOAD_CHUNK_BYTES = 1024 * 1024
_MAX_UPLOAD_BYTES = int(cas_mod.MAX_MATERIAL_BYTES)


def _check_content_length_header(request: Request, *, max_bytes: int) -> None:
    raw = request.headers.get("content-length")
    if not raw:
        return
    try:
        length = int(raw)
    except ValueError:
        return
    if length > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Upload exceeds maximum allowed size of {_MAX_UPLOAD_BYTES // (1024 * 1024)} MB",
        )


async def _read_bounded_upload(upload_obj: Any, *, max_bytes: int) -> bytes:
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = await upload_obj.read(_UPLOAD_CHUNK_BYTES)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"Upload exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB",
            )
        chunks.append(chunk)
    return b"".join(chunks)


async def _read_bounded_stream(request: Request, *, max_bytes: int) -> bytes:
    chunks: list[bytes] = []
    total = 0
    async for chunk in request.stream():
        if not chunk:
            continue
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"Upload exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB",
            )
        chunks.append(chunk)
    return b"".join(chunks)


# ── Request Models ───────────────────────────────────────────────────────


class CreateSpaceBody(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: str = Field(default="", max_length=1000)
    icon: str = Field(default="beaker", max_length=32)
    bot_persona: str = Field(default="", max_length=2000)
    auto_digest_enabled: bool = True
    auto_evolve_skills: bool = True
    idle_digest_delay_sec: int = Field(default=120, ge=5, le=3600)
    min_digest_turns: int = Field(default=2, ge=1, le=20)


class UpdateSpaceBody(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=1000)
    icon: str | None = Field(default=None, max_length=32)
    bot_persona: str | None = Field(default=None, max_length=2000)
    auto_digest_enabled: bool | None = None
    auto_evolve_skills: bool | None = None
    idle_digest_delay_sec: int | None = Field(default=None, ge=5, le=3600)
    min_digest_turns: int | None = Field(default=None, ge=1, le=20)
    status: str | None = None


class AttachSessionBody(BaseModel):
    hermes_session_id: str = Field(..., min_length=1, max_length=200)
    title_override: str | None = Field(default=None, max_length=200)


class UpdateSessionBody(BaseModel):
    title_override: str | None = Field(default=None, max_length=200)
    clear_title_override: bool = False
    pinned: bool | None = None


class SaveWikiFileBody(BaseModel):
    path: str = Field(..., min_length=1, max_length=256)
    content: str
    summary: str | None = Field(default=None, max_length=200)


class ToggleSkillBody(BaseModel):
    enabled: bool


class AnalyzePageBody(BaseModel):
    force: bool = False
    prompt: str | None = Field(default=None, max_length=1000)
    save_to_wiki: bool = False


class QuotePayload(BaseModel):
    text: str = Field(..., min_length=1, max_length=6000)
    source_session_id: str | None = None
    source_label: str | None = None
    material_id: str | None = None
    page: int | None = None


class BotChatBody(BaseModel):
    message: str = Field(..., min_length=1, max_length=10000)
    quote: QuotePayload | None = None


class TriggerDigestBody(BaseModel):
    session_ids: list[str] | None = None
    material_ids: list[str] | None = None
    prompt: str | None = Field(default=None, max_length=1000)
    immediate: bool = True


# ── Helpers ──────────────────────────────────────────────────────────────


def _require_space(space_id: str) -> dict[str, Any]:
    sp = store.get_space(space_id)
    if not sp:
        raise HTTPException(status_code=404, detail=f"Study space not found: {space_id}")
    return sp


def _translate_error(exc: Exception) -> HTTPException:
    if isinstance(exc, HTTPException):
        return exc
    if isinstance(exc, KeyError):
        return HTTPException(status_code=404, detail=str(exc).strip("'\""))
    if isinstance(exc, ValueError):
        return HTTPException(status_code=400, detail=str(exc))
    return HTTPException(status_code=500, detail=str(exc))


# ── Spaces & Sessions ────────────────────────────────────────────────────


@router.get("/spaces")
def api_list_spaces(include_archived: bool = Query(default=False)) -> dict[str, Any]:
    spaces = store.list_spaces(include_archived=include_archived)
    return {"spaces": spaces}


@router.post("/spaces")
def api_create_space(body: CreateSpaceBody) -> dict[str, Any]:
    try:
        space = store.create_space(
            name=body.name,
            description=body.description,
            icon=body.icon,
            bot_persona=body.bot_persona,
            auto_digest_enabled=body.auto_digest_enabled,
            auto_evolve_skills=body.auto_evolve_skills,
            idle_digest_delay_sec=body.idle_digest_delay_sec,
            min_digest_turns=body.min_digest_turns,
        )
        rev = evolution.initialize_space_workspace(space)
        refreshed = store.get_space(space["space_id"]) or space
        return {"space": refreshed, "revision": rev}
    except Exception as exc:
        raise _translate_error(exc)


@router.get("/spaces/{space_id}")
def api_get_space(space_id: str) -> dict[str, Any]:
    space = _require_space(space_id)
    return {
        "space": space,
        "sessions": store.list_space_sessions(space_id),
        "materials": store.list_materials(space_id),
        "skills": store.list_skills(space_id),
        "wiki_files": evolution.list_wiki_files(space_id),
        "revisions": store.list_revisions(space_id, limit=30),
        "digest_jobs": store.list_recent_digest_jobs(space_id, limit=10),
    }


@router.patch("/spaces/{space_id}")
def api_update_space(space_id: str, body: UpdateSpaceBody) -> dict[str, Any]:
    try:
        patch = body.model_dump(exclude_none=True)
        updated = store.update_space(space_id, patch)
        if not updated:
            raise HTTPException(status_code=404, detail=f"Study space not found: {space_id}")
        return {"space": updated}
    except Exception as exc:
        raise _translate_error(exc)


@router.delete("/spaces/{space_id}")
def api_delete_space(space_id: str) -> dict[str, Any]:
    _require_space(space_id)
    with digest._space_lock(space_id):
        deleted = store.delete_space(space_id)
        if deleted:
            shutil.rmtree(paths_mod.space_dir(space_id), ignore_errors=True)
    return {"deleted": deleted, "space_id": space_id}


@router.get("/sessions/map")
def api_session_space_map() -> dict[str, Any]:
    return {"map": store.session_space_map()}


@router.get("/sessions/available")
def api_available_hermes_sessions(limit: int = Query(default=40, ge=1, le=100)) -> dict[str, Any]:
    recent = store.list_recent_hermes_sessions(limit=limit)
    smap = store.session_space_map()
    for s in recent:
        bound = smap.get(s["id"])
        s["bound_space"] = bound
    return {"sessions": recent}


@router.post("/spaces/{space_id}/sessions/attach")
def api_attach_session(space_id: str, body: AttachSessionBody) -> dict[str, Any]:
    _require_space(space_id)
    try:
        link = store.attach_session(
            space_id,
            body.hermes_session_id,
            title_override=body.title_override,
        )
        return {"session": link}
    except Exception as exc:
        raise _translate_error(exc)


@router.patch("/spaces/{space_id}/sessions/{session_id}")
def api_update_session(space_id: str, session_id: str, body: UpdateSessionBody) -> dict[str, Any]:
    _require_space(space_id)
    updated = store.update_space_session(
        space_id,
        session_id,
        title_override=body.title_override,
        clear_title_override=body.clear_title_override,
        pinned=body.pinned,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Session link not found")
    return {"session": updated}


@router.delete("/spaces/{space_id}/sessions/{session_id}")
def api_detach_session(space_id: str, session_id: str) -> dict[str, Any]:
    _require_space(space_id)
    removed = store.detach_session(space_id, session_id)
    return {"detached": removed, "hermes_session_id": session_id}


# ── Materials & PDF Page Viewer / AI Analysis ────────────────────────────


@router.post("/spaces/{space_id}/materials")
async def api_upload_material(space_id: str, request: Request) -> dict[str, Any]:
    _require_space(space_id)
    content_type = (request.headers.get("content-type") or "").lower()
    filename = "material.bin"
    mime = "application/octet-stream"
    raw_bytes: bytes = b""

    try:
        if "multipart/form-data" in content_type:
            _check_content_length_header(request, max_bytes=_MAX_UPLOAD_BYTES + 2 * 1024 * 1024)
            form = await request.form()
            upload_obj = None
            override_name = None
            for key, val in form.multi_items():
                if hasattr(val, "read") and hasattr(val, "filename"):
                    if upload_obj is None:
                        upload_obj = val
                elif key in ("filename", "name") and isinstance(val, str) and val.strip():
                    override_name = val.strip()
            if upload_obj is None:
                raise HTTPException(status_code=400, detail="No uploaded file found in multipart body")
            filename = override_name or getattr(upload_obj, "filename", None) or "material.bin"
            mime = getattr(upload_obj, "content_type", None) or "application/octet-stream"
            try:
                raw_bytes = await _read_bounded_upload(upload_obj, max_bytes=_MAX_UPLOAD_BYTES)
            finally:
                if hasattr(upload_obj, "close"):
                    await upload_obj.close()
        elif "application/json" in content_type:
            # Base64 expands payload by ~4/3x; reject oversized JSON before parsing into RAM
            max_json_bytes = int(_MAX_UPLOAD_BYTES * 4 / 3) + 1024 * 1024
            _check_content_length_header(request, max_bytes=max_json_bytes)
            raw_json_body = await _read_bounded_stream(request, max_bytes=max_json_bytes)
            try:
                import json as _json

                payload = _json.loads(raw_json_body.decode("utf-8"))
            except Exception:
                raise HTTPException(status_code=400, detail="Invalid JSON upload body")
            if not isinstance(payload, dict):
                raise HTTPException(status_code=400, detail="JSON upload body must be an object")
            filename = str(payload.get("filename") or "note.md")
            mime = str(payload.get("mime") or "application/octet-stream")
            if payload.get("content_base64"):
                b64_str = str(payload["content_base64"]).strip()
                if len(b64_str) > int(_MAX_UPLOAD_BYTES * 4 / 3) + 16:
                    raise HTTPException(
                        status_code=413,
                        detail=f"Upload exceeds maximum allowed size of {_MAX_UPLOAD_BYTES // (1024 * 1024)} MB",
                    )
                try:
                    raw_bytes = base64.b64decode(b64_str, validate=True)
                except Exception:
                    raise HTTPException(status_code=400, detail="Invalid base64 payload")
                if len(raw_bytes) > _MAX_UPLOAD_BYTES:
                    raise HTTPException(
                        status_code=413,
                        detail=f"Upload exceeds maximum allowed size of {_MAX_UPLOAD_BYTES // (1024 * 1024)} MB",
                    )
            elif isinstance(payload.get("text"), str):
                raw_bytes = payload["text"].encode("utf-8")
                if len(raw_bytes) > _MAX_UPLOAD_BYTES:
                    raise HTTPException(
                        status_code=413,
                        detail=f"Upload exceeds maximum allowed size of {_MAX_UPLOAD_BYTES // (1024 * 1024)} MB",
                    )
                if mime == "application/octet-stream":
                    mime = "text/markdown" if filename.endswith(".md") else "text/plain"
            else:
                raise HTTPException(status_code=400, detail="Provide content_base64 or text")
        else:
            _check_content_length_header(request, max_bytes=_MAX_UPLOAD_BYTES)
            raw_bytes = await _read_bounded_stream(request, max_bytes=_MAX_UPLOAD_BYTES)
            filename = request.headers.get("x-filename") or "material.bin"
            mime = content_type.split(";")[0].strip() or "application/octet-stream"

        if not raw_bytes:
            raise HTTPException(status_code=400, detail="Uploaded file is empty")

        material_id = f"mat_{uuid.uuid4().hex[:12]}"
        extracted = extractor.store_and_extract_material(
            space_id=space_id,
            material_id=material_id,
            original_name=filename,
            mime=mime,
            raw_bytes=raw_bytes,
        )
        material = store.insert_material(extracted)
        rev = evolution.append_material_to_index(space_id, material)
        return {"material": material, "revision": rev}
    except Exception as exc:
        raise _translate_error(exc)


@router.get("/spaces/{space_id}/materials/{material_id}/content")
def api_download_material(space_id: str, material_id: str) -> FileResponse:
    _require_space(space_id)
    material = store.get_material(space_id, material_id)
    if not material:
        raise HTTPException(status_code=404, detail="Material not found")
    target = paths_mod.resolve_safe_space_path(paths_mod.space_dir(space_id), material["stored_rel_path"])
    if not target.is_file():
        raise HTTPException(status_code=404, detail="Material file missing on disk")
    raw_mime = str(material.get("mime") or "application/octet-stream").lower().split(";")[0].strip()
    safe_mime = "application/octet-stream" if raw_mime in _ACTIVE_UNSAFE_DOWNLOAD_MIMES else raw_mime
    return FileResponse(
        path=str(target),
        media_type=safe_mime,
        filename=material["original_name"],
        content_disposition_type="attachment",
        headers={"X-Content-Type-Options": "nosniff"},
    )


@router.get("/spaces/{space_id}/materials/{material_id}/page/{page}")
def api_get_material_page(
    space_id: str,
    material_id: str,
    page: int,
    include_image: bool = Query(default=True),
) -> dict[str, Any]:
    _require_space(space_id)
    material = store.get_material(space_id, material_id)
    if not material:
        raise HTTPException(status_code=404, detail="Material not found")
    max_pages = max(1, int(material.get("page_count") or 1))
    if page < 1 or page > max_pages:
        raise HTTPException(status_code=400, detail=f"Page {page} out of range (1..{max_pages})")
    try:
        text = extractor.read_extracted_page_text(space_id, material, page)
        data_url: str | None = None
        image_error: str | None = None
        if include_image and material["kind"] in ("pdf", "image"):
            try:
                _, data_url, _ = extractor.render_material_page_image(space_id, material, page)
            except Exception as exc:
                image_error = str(exc)
        cached_analysis = extractor.get_cached_page_analysis(space_id, material, page)
        return {
            "material_id": material_id,
            "page": page,
            "page_count": max_pages,
            "kind": material["kind"],
            "original_name": material["original_name"],
            "anchor": f"[mat:{material_id}#p{page}]",
            "text": text,
            "data_url": data_url,
            "image_error": image_error,
            "cached_analysis": cached_analysis,
        }
    except Exception as exc:
        raise _translate_error(exc)


@router.post("/spaces/{space_id}/materials/{material_id}/page/{page}/analyze")
def api_analyze_material_page(
    space_id: str,
    material_id: str,
    page: int,
    body: AnalyzePageBody,
) -> dict[str, Any]:
    _require_space(space_id)
    try:
        return digest.analyze_material_page(
            space_id,
            material_id,
            page,
            force=body.force,
            prompt=body.prompt,
            save_to_wiki=body.save_to_wiki,
        )
    except Exception as exc:
        raise _translate_error(exc)


@router.delete("/spaces/{space_id}/materials/{material_id}")
def api_delete_material(space_id: str, material_id: str) -> dict[str, Any]:
    _require_space(space_id)
    removed = store.delete_material_row(space_id, material_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Material not found")
    sdir = paths_mod.space_dir(space_id)
    try:
        raw_path = paths_mod.resolve_safe_space_path(sdir, removed["stored_rel_path"])
        if raw_path.is_file():
            raw_path.unlink()
    except Exception:
        pass
    if removed.get("extracted_rel_dir"):
        try:
            ext_dir = paths_mod.resolve_safe_space_path(sdir, removed["extracted_rel_dir"])
            if ext_dir.is_dir():
                shutil.rmtree(ext_dir, ignore_errors=True)
        except Exception:
            pass
    return {"deleted": True, "material_id": material_id}


# ── Wiki, Revisions & Skills ─────────────────────────────────────────────


@router.get("/spaces/{space_id}/wiki")
def api_get_wiki(space_id: str) -> dict[str, Any]:
    space = _require_space(space_id)
    return {
        "space": space,
        "files": evolution.list_wiki_files(space_id),
        "index_content": evolution.read_wiki_file(space_id, "wiki/INDEX.md") or "",
        "skills": store.list_skills(space_id),
    }


@router.get("/spaces/{space_id}/graph")
def api_get_graph(space_id: str) -> dict[str, Any]:
    _require_space(space_id)
    try:
        return graph_mod.build_space_graph(space_id)
    except Exception as exc:
        raise _translate_error(exc)


@router.get("/spaces/{space_id}/wiki/file")
def api_read_wiki_file(space_id: str, path: str = Query(..., min_length=1)) -> dict[str, Any]:
    _require_space(space_id)
    try:
        norm = paths_mod.assert_allowed_evolution_path(path)
        content = evolution.read_wiki_file(space_id, norm)
        if content is None:
            raise HTTPException(status_code=404, detail=f"File not found: {norm}")
        return {"path": norm, "content": content}
    except Exception as exc:
        raise _translate_error(exc)


@router.put("/spaces/{space_id}/wiki/file")
def api_write_wiki_file(space_id: str, body: SaveWikiFileBody) -> dict[str, Any]:
    _require_space(space_id)
    try:
        norm = paths_mod.assert_allowed_evolution_path(body.path)
        rev = evolution.apply_evolution_ops(
            space_id,
            file_ops=[{"path": norm, "op": "upsert", "content": body.content}],
            trigger_kind="user_edit",
            summary=body.summary or f"手动编辑 {norm}",
        )
        return {"path": norm, "revision": rev}
    except Exception as exc:
        raise _translate_error(exc)


@router.get("/spaces/{space_id}/revisions")
def api_list_revisions(space_id: str, limit: int = Query(default=50, ge=1, le=200)) -> dict[str, Any]:
    _require_space(space_id)
    return {"revisions": store.list_revisions(space_id, limit=limit)}


@router.get("/spaces/{space_id}/revisions/{rev_no}/diff")
def api_revision_diff(space_id: str, rev_no: int) -> dict[str, Any]:
    _require_space(space_id)
    diff = evolution.get_revision_diff(space_id, rev_no)
    if not diff:
        raise HTTPException(status_code=404, detail=f"Revision r{rev_no} not found")
    return diff


@router.post("/spaces/{space_id}/revisions/{rev_no}/revert")
def api_revert_revision(space_id: str, rev_no: int) -> dict[str, Any]:
    _require_space(space_id)
    try:
        rev = evolution.revert_revision(space_id, rev_no)
        return {"revision": rev}
    except Exception as exc:
        raise _translate_error(exc)


@router.post("/spaces/{space_id}/revisions/{rev_no}/restore")
def api_restore_revision(space_id: str, rev_no: int) -> dict[str, Any]:
    _require_space(space_id)
    try:
        rev = evolution.restore_revision(space_id, rev_no)
        return {"revision": rev}
    except Exception as exc:
        raise _translate_error(exc)


@router.patch("/spaces/{space_id}/skills/{slug}")
def api_toggle_skill(space_id: str, slug: str, body: ToggleSkillBody) -> dict[str, Any]:
    _require_space(space_id)
    updated = store.set_skill_enabled(space_id, slug, body.enabled)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Skill {slug!r} not found")
    return {"skill": updated}


@router.post("/spaces/{space_id}/skills/{slug}/promote")
def api_promote_skill(space_id: str, slug: str) -> dict[str, Any]:
    _require_space(space_id)
    try:
        return evolution.promote_space_skill(space_id, slug)
    except Exception as exc:
        raise _translate_error(exc)


# ── Space @Bot & Digest ──────────────────────────────────────────────────


@router.get("/spaces/{space_id}/bot/messages")
def api_list_bot_messages(space_id: str, limit: int = Query(default=80, ge=1, le=200)) -> dict[str, Any]:
    _require_space(space_id)
    return {"messages": store.list_bot_messages(space_id, limit=limit)}


@router.post("/spaces/{space_id}/bot/chat")
def api_bot_chat(space_id: str, body: BotChatBody) -> dict[str, Any]:
    _require_space(space_id)
    try:
        quote_dict = body.quote.model_dump(exclude_none=True) if body.quote else None
        return bot.chat_with_space_bot(space_id, body.message, quote=quote_dict)
    except Exception as exc:
        raise _translate_error(exc)


@router.delete("/spaces/{space_id}/bot/messages")
def api_clear_bot_messages(space_id: str) -> dict[str, Any]:
    _require_space(space_id)
    removed = store.clear_bot_messages(space_id)
    return {"cleared": removed}


@router.post("/spaces/{space_id}/digest")
def api_trigger_digest(space_id: str, body: TriggerDigestBody) -> dict[str, Any]:
    _require_space(space_id)
    try:
        return digest.enqueue_manual_digest(
            space_id,
            session_ids=body.session_ids,
            material_ids=body.material_ids,
            prompt=body.prompt,
            immediate=body.immediate,
        )
    except Exception as exc:
        raise _translate_error(exc)
