"""Study Spaces (学习空间) unified Hermes plugin entry: hooks + agent tools."""

from __future__ import annotations

import importlib
import json
import logging
import sys
import types
from pathlib import Path
from typing import Any

logger = logging.getLogger("hermes.plugin.study_spaces")

_CORE_PKG = "hermes_plugin_study_spaces_core"
_PLUGIN_ROOT = Path(__file__).resolve().parent


def _ensure_core_pkg(*, force_reload: bool = False) -> str:
    core_dir = str((_PLUGIN_ROOT / "core").resolve())
    if force_reload:
        for key in list(sys.modules.keys()):
            if key == _CORE_PKG or key.startswith(_CORE_PKG + "."):
                sys.modules.pop(key, None)
    pkg = sys.modules.get(_CORE_PKG)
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


def _resolve_space_id(args: dict[str, Any], session_id: str | None) -> str | None:
    explicit = str(args.get("space_id") or "").strip()
    if explicit:
        return explicit
    sid = str(args.get("session_id") or session_id or "").strip()
    if sid:
        found = _core("store").get_space_for_session(sid)
        if found:
            return found[0]["space_id"]
    return None


def _json_out(data: dict[str, Any]) -> str:
    return json.dumps(data, ensure_ascii=False)


# ── Agent Tool Handlers ──────────────────────────────────────────────────


def _tool_get_context(args: dict[str, Any], *, session_id: str | None = None, **_: Any) -> str:
    store = _core("store")
    evolution = _core("evolution")
    space_id = _resolve_space_id(args, session_id)
    if not space_id:
        spaces = store.list_spaces(include_archived=False)
        return _json_out(
            {
                "bound": False,
                "message": "Current session is not bound to a Study Space.",
                "available_spaces": [
                    {"space_id": s["space_id"], "name": s["name"], "material_count": s["material_count"]}
                    for s in spaces[:15]
                ],
            }
        )
    space = store.get_space(space_id)
    if not space:
        return _json_out({"error": f"Study space not found: {space_id}"})
    return _json_out(
        {
            "bound": True,
            "space": space,
            "wiki_files": [f["path"] for f in evolution.list_wiki_files(space_id)],
            "materials": [
                {
                    "material_id": m["material_id"],
                    "original_name": m["original_name"],
                    "kind": m["kind"],
                    "page_count": m["page_count"],
                    "summary": m["summary"],
                }
                for m in store.list_materials(space_id)
            ],
            "skills": store.list_skills(space_id),
            "context_markdown": evolution.build_space_prompt_context(space_id),
        }
    )


def _tool_read_wiki(args: dict[str, Any], *, session_id: str | None = None, **_: Any) -> str:
    evolution = _core("evolution")
    space_id = _resolve_space_id(args, session_id)
    if not space_id:
        return _json_out({"error": "No Study Space bound to this session; pass space_id explicitly."})
    rel_path = str(args.get("path") or "wiki/INDEX.md").strip()
    try:
        content = evolution.read_wiki_file(space_id, rel_path)
    except ValueError as exc:
        return _json_out({"error": str(exc)})
    if content is None:
        return _json_out({"error": f"File not found: {rel_path}", "files": [f["path"] for f in evolution.list_wiki_files(space_id)]})
    return _json_out({"space_id": space_id, "path": rel_path, "content": content})


def _tool_read_material(args: dict[str, Any], *, session_id: str | None = None, **_: Any) -> str:
    store = _core("store")
    extractor = _core("extractor")
    space_id = _resolve_space_id(args, session_id)
    if not space_id:
        return _json_out({"error": "No Study Space bound to this session; pass space_id explicitly."})
    material_id = str(args.get("material_id") or "").strip()
    if not material_id:
        return _json_out({"error": "material_id is required"})
    material = store.get_material(space_id, material_id)
    if not material:
        return _json_out({"error": f"Material not found: {material_id}"})
    max_pages = max(1, int(material.get("page_count") or 1))
    page_from = max(1, min(max_pages, int(args.get("page_from") or 1)))
    page_to = max(page_from, min(max_pages, int(args.get("page_to") or page_from)))
    # Cap range to 6 pages per call to keep tool outputs compact
    page_to = min(page_to, page_from + 5)
    pages_out = []
    for p in range(page_from, page_to + 1):
        pages_out.append(
            {
                "page": p,
                "anchor": f"[mat:{material_id}#p{p}]",
                "text": extractor.read_extracted_page_text(space_id, material, p)[:8000],
            }
        )
    return _json_out(
        {
            "space_id": space_id,
            "material_id": material_id,
            "original_name": material["original_name"],
            "page_count": max_pages,
            "pages": pages_out,
        }
    )


def _tool_apply_patch(args: dict[str, Any], *, session_id: str | None = None, **_: Any) -> str:
    evolution = _core("evolution")
    space_id = _resolve_space_id(args, session_id)
    if not space_id:
        return _json_out({"error": "No Study Space bound to this session; pass space_id explicitly."})
    file_ops = args.get("file_ops")
    if not isinstance(file_ops, list) or not file_ops:
        return _json_out({"error": "file_ops must be a non-empty list"})
    summary = str(args.get("summary") or "Agent 更新学习空间 Wiki").strip()
    try:
        rev = evolution.apply_evolution_ops(
            space_id,
            file_ops=file_ops,
            trigger_kind="agent_tool",
            summary=summary,
            source_refs=[{"type": "session", "id": session_id}] if session_id else [],
        )
        return _json_out({"ok": True, "space_id": space_id, "revision": rev})
    except Exception as exc:
        return _json_out({"error": str(exc)})


def _tool_trigger_digest(args: dict[str, Any], *, session_id: str | None = None, **_: Any) -> str:
    digest = _core("digest")
    space_id = _resolve_space_id(args, session_id)
    if not space_id:
        return _json_out({"error": "No Study Space bound to this session; pass space_id explicitly."})
    prompt = args.get("prompt")
    immediate = bool(args.get("immediate", False))
    try:
        result = digest.enqueue_manual_digest(
            space_id,
            session_ids=[session_id] if session_id else None,
            prompt=str(prompt) if prompt else None,
            immediate=immediate,
        )
        return _json_out(result)
    except Exception as exc:
        return _json_out({"error": str(exc)})


# ── Lifecycle Hooks (Fail-Open) ──────────────────────────────────────────


def _hook_pre_llm_call(*, session_id: str | None = None, **_: Any) -> dict[str, str] | None:
    if not session_id:
        return None
    try:
        store = _core("store")
        evolution = _core("evolution")
        bound = store.get_space_for_session(session_id)
        if not bound:
            return None
        space, _ = bound
        if space.get("status") != "active":
            return None
        ctx_text = evolution.build_space_prompt_context(space["space_id"])
        if not ctx_text:
            return None
        return {"context": ctx_text}
    except Exception as exc:
        logger.debug("study-spaces pre_llm_call skipped: %s", exc)
        return None


def _hook_post_llm_call(*, session_id: str | None = None, **_: Any) -> None:
    if not session_id:
        return
    try:
        store = _core("store")
        digest = _core("digest")
        res = store.record_session_turn_activity(session_id)
        if not res:
            return
        space, sess = res
        if space.get("status") != "active" or not space.get("auto_digest_enabled"):
            return
        if int(sess.get("pending_user_turns") or 0) >= int(space.get("min_digest_turns") or 2):
            digest.schedule_idle_digest(
                space["space_id"],
                session_id=session_id,
                delay_sec=int(space.get("idle_digest_delay_sec") or 120),
            )
    except Exception as exc:
        logger.debug("study-spaces post_llm_call skipped: %s", exc)


def _hook_on_session_end(*, session_id: str | None = None, **_: Any) -> None:
    if not session_id:
        return
    try:
        store = _core("store")
        digest = _core("digest")
        bound = store.get_space_for_session(session_id)
        if not bound:
            return
        space, sess = bound
        if space.get("status") != "active" or not space.get("auto_digest_enabled"):
            return
        if int(sess.get("pending_user_turns") or 0) > 0:
            digest.expedite_session_digest(space["space_id"], session_id=session_id)
    except Exception as exc:
        logger.debug("study-spaces on_session_end skipped: %s", exc)


# ── Plugin Registration ──────────────────────────────────────────────────


def register(ctx: Any) -> None:
    """Register Study Spaces tools and lifecycle hooks with Hermes."""
    _ensure_core_pkg(force_reload=True)
    if getattr(ctx, "llm", None) is not None:
        _core("digest").set_plugin_llm(ctx.llm)

    ctx.register_tool(
        name="study_space_get_context",
        toolset="study_spaces",
        description="Get the current session's bound Study Space overview, Wiki files, shared materials, and skills.",
        emoji="📚",
        schema={
            "name": "study_space_get_context",
            "description": "Inspect the Study Space bound to this session (or a specific space_id): wiki index, files, materials, and active space skills.",
            "parameters": {
                "type": "object",
                "properties": {
                    "space_id": {"type": "string", "description": "Optional Study Space ID (defaults to current session's bound space)."},
                },
            },
        },
        handler=_tool_get_context,
    )

    ctx.register_tool(
        name="study_space_read_wiki",
        toolset="study_spaces",
        description="Read a Markdown file inside the Study Space Wiki or Skills directory.",
        emoji="📖",
        schema={
            "name": "study_space_read_wiki",
            "description": "Read a wiki/**/*.md or skills/<slug>/SKILL.md file from the bound Study Space.",
            "parameters": {
                "type": "object",
                "properties": {
                    "path": {"type": "string", "description": "Relative path, e.g. wiki/INDEX.md or wiki/gaps.md.", "default": "wiki/INDEX.md"},
                    "space_id": {"type": "string", "description": "Optional Study Space ID."},
                },
                "required": ["path"],
            },
        },
        handler=_tool_read_wiki,
    )

    ctx.register_tool(
        name="study_space_read_material",
        toolset="study_spaces",
        description="Read extracted text pages from a shared PDF/Markdown/code material in the Study Space.",
        emoji="📄",
        schema={
            "name": "study_space_read_material",
            "description": "Read extracted page text (up to 6 pages per call) from a material in the Study Space.",
            "parameters": {
                "type": "object",
                "properties": {
                    "material_id": {"type": "string", "description": "Material ID (e.g. mat_xxxxxxxxxxxx)."},
                    "page_from": {"type": "integer", "description": "Start page (1-based).", "default": 1},
                    "page_to": {"type": "integer", "description": "End page (inclusive, max 6 pages per call).", "default": 1},
                    "space_id": {"type": "string", "description": "Optional Study Space ID."},
                },
                "required": ["material_id"],
            },
        },
        handler=_tool_read_material,
    )

    ctx.register_tool(
        name="study_space_apply_patch",
        toolset="study_spaces",
        description="Atomically update Study Space Wiki pages or skills with CAS revision tracking.",
        emoji="✍️",
        schema={
            "name": "study_space_apply_patch",
            "description": "Apply atomic file_ops to wiki/**/*.md or skills/<slug>/SKILL.md and commit a CAS-versioned revision.",
            "parameters": {
                "type": "object",
                "properties": {
                    "summary": {"type": "string", "description": "Short summary of this Wiki/Skill update."},
                    "file_ops": {
                        "type": "array",
                        "description": "List of file operations.",
                        "items": {
                            "type": "object",
                            "properties": {
                                "path": {"type": "string", "description": "Allowed path: wiki/**/*.md or skills/<slug>/SKILL.md"},
                                "op": {"type": "string", "enum": ["upsert", "delete"], "default": "upsert"},
                                "content": {"type": "string", "description": "Full Markdown content for upsert."},
                            },
                            "required": ["path"],
                        },
                    },
                    "space_id": {"type": "string", "description": "Optional Study Space ID."},
                },
                "required": ["summary", "file_ops"],
            },
        },
        handler=_tool_apply_patch,
    )

    ctx.register_tool(
        name="study_space_trigger_digest",
        toolset="study_spaces",
        description="Trigger a knowledge digest for the current Study Space to update its Wiki and skills.",
        emoji="🧠",
        schema={
            "name": "study_space_trigger_digest",
            "description": "Enqueue or run a Digest job to consolidate recent discussions and materials into the Study Space Wiki.",
            "parameters": {
                "type": "object",
                "properties": {
                    "prompt": {"type": "string", "description": "Optional focus instruction for the digest."},
                    "immediate": {"type": "boolean", "description": "Run synchronously instead of background queue.", "default": False},
                    "space_id": {"type": "string", "description": "Optional Study Space ID."},
                },
            },
        },
        handler=_tool_trigger_digest,
    )

    ctx.register_hook("pre_llm_call", _hook_pre_llm_call)
    ctx.register_hook("post_llm_call", _hook_post_llm_call)
    ctx.register_hook("on_session_end", _hook_on_session_end)
    logger.info("Study Spaces plugin registered (5 tools, 3 hooks)")
