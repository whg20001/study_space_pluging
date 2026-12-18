"""Material classifier, PDF/Image/Text extractor, and on-demand PDF page renderer.

Uses system poppler tools (`pdfinfo`, `pdftotext`, `pdftoppm`) and Pillow (already
present in Hermes's runtime venv) with zero extra pip dependencies.
"""

from __future__ import annotations

import base64
import json
import mimetypes
import os
import re
import subprocess
import tempfile
from pathlib import Path
from typing import Any

try:
    from .cas import MAX_MATERIAL_BYTES, put_cas_bytes, redact_sensitive_text, write_file_atomic
    from .paths import cas_dir, resolve_safe_space_path, space_dir
except ImportError:
    from cas import MAX_MATERIAL_BYTES, put_cas_bytes, redact_sensitive_text, write_file_atomic  # type: ignore[no-redef]
    from paths import cas_dir, resolve_safe_space_path, space_dir  # type: ignore[no-redef]

EXEC_TIMEOUT_S = 25
MAX_EXTRACTED_PAGES = 400
MAX_PAGE_TEXT_CHARS = 32_000

_CODE_EXTS = {
    ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".rs", ".go",
    ".c", ".cpp", ".cc", ".h", ".hpp", ".cu", ".java", ".kt", ".swift",
    ".sh", ".bash", ".zsh", ".sql", ".json", ".yaml", ".yml", ".toml",
    ".html", ".css", ".scss", ".xml", ".svg",
}
_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}
_SAFE_RASTER_IMAGE_MIMES = {
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/bmp",
}
_MD_EXTS = {".md", ".mdx", ".markdown"}
_TEXT_EXTS = {".txt", ".csv", ".log", ".tex", ".rst", ".org"}
_SUBPROCESS_SAFE_ENV_KEYS = (
    "PATH",
    "HOME",
    "LANG",
    "LC_ALL",
    "LC_CTYPE",
    "TMPDIR",
    "TEMP",
    "TMP",
    "FONTCONFIG_FILE",
    "FONTCONFIG_PATH",
    "XDG_CACHE_HOME",
)


def _sanitized_subprocess_env() -> dict[str, str]:
    """Minimal environment for poppler tools: strips API keys, tokens, and secrets."""
    env = {k: v for k, v in os.environ.items() if k in _SUBPROCESS_SAFE_ENV_KEYS and v}
    env.setdefault("PATH", "/usr/local/bin:/usr/bin:/bin")
    return env


def classify_material_kind(filename: str, mime: str) -> str:
    lower_mime = (mime or "").lower().split(";")[0].strip()
    ext = Path(filename or "").suffix.lower()
    if lower_mime == "application/pdf" or ext == ".pdf":
        return "pdf"
    # Never classify active SVG as a raster image (prevents stored XSS via inline SVG)
    if ext == ".svg" or lower_mime == "image/svg+xml":
        return "code"
    if lower_mime in _SAFE_RASTER_IMAGE_MIMES or ext in _IMAGE_EXTS:
        return "image"
    if ext in _MD_EXTS or lower_mime == "text/markdown":
        return "markdown"
    if ext in _CODE_EXTS:
        return "code"
    if lower_mime.startswith("text/") or ext in _TEXT_EXTS:
        return "text"
    return "other"


def guess_mime(filename: str, provided_mime: str | None = None) -> str:
    if provided_mime and provided_mime.strip() and provided_mime != "application/octet-stream":
        return provided_mime.split(";")[0].strip()
    guessed, _ = mimetypes.guess_type(filename or "")
    return guessed or "application/octet-stream"


def _pad_page(page: int) -> str:
    return f"p{page:04d}"


def _run_cli(args: list[str], *, timeout: int = EXEC_TIMEOUT_S) -> tuple[bool, str, str]:
    try:
        proc = subprocess.run(
            args,
            capture_output=True,
            text=True,
            timeout=timeout,
            check=False,
            env=_sanitized_subprocess_env(),
        )
        if proc.returncode != 0:
            return False, proc.stdout, (proc.stderr or f"exit {proc.returncode}").strip()
        return True, proc.stdout, ""
    except FileNotFoundError:
        return False, "", f"command not found: {args[0]}"
    except subprocess.TimeoutExpired:
        return False, "", f"timeout running {args[0]}"
    except Exception as exc:
        return False, "", str(exc)


def _image_dimensions(raw: bytes) -> tuple[int | None, int | None]:
    try:
        import io
        from PIL import Image

        with Image.open(io.BytesIO(raw)) as img:
            return int(img.width), int(img.height)
    except Exception:
        return None, None


def _extract_md_outline(text: str) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for line in text.splitlines():
        m = re.match(r"^(#{1,4})\s+(.+?)\s*$", line)
        if m:
            items.append({"level": len(m.group(1)), "title": m.group(2)[:140], "page": 1})
            if len(items) >= 60:
                break
    return items


def _extract_pdf_outline(pages: list[str]) -> list[dict[str, Any]]:
    """Heuristic heading extraction from PDF page texts (numbered or short title lines)."""
    items: list[dict[str, Any]] = []
    seen: set[str] = set()
    heading_re = re.compile(r"^(?:(?:\d+(?:\.\d+){0,2}|[IVX]+\.)\s+|(?:Abstract|Introduction|Related Work|Method|Methodology|Experiments?|Results?|Discussion|Conclusion|References|Appendix)\b).{0,100}$")
    for idx, text in enumerate(pages[:MAX_EXTRACTED_PAGES], start=1):
        for raw_line in text.splitlines()[:18]:
            line = " ".join(raw_line.split()).strip()
            if not (4 <= len(line) <= 100):
                continue
            if heading_re.match(line):
                key = line.lower()
                if key in seen:
                    continue
                seen.add(key)
                level = 2 if re.match(r"^\d+\.\d+", line) else 1
                items.append({"level": level, "title": line, "page": idx})
                if len(items) >= 80:
                    return items
    return items


def _summarize_text(text: str, *, max_chars: int = 360) -> str:
    collapsed = " ".join((text or "").split()).strip()
    if len(collapsed) <= max_chars:
        return collapsed
    return collapsed[: max_chars - 1].rstrip() + "…"


def store_and_extract_material(
    *,
    space_id: str,
    material_id: str,
    original_name: str,
    mime: str,
    raw_bytes: bytes,
    home: Path | None = None,
) -> dict[str, Any]:
    """Store raw material in CAS + space tree and extract text/outline/metadata."""
    if len(raw_bytes) > MAX_MATERIAL_BYTES:
        raise ValueError(f"Material exceeds maximum size of {MAX_MATERIAL_BYTES // (1024 * 1024)} MB")

    safe_name = Path(original_name or "material").name
    ext = Path(safe_name).suffix.lower()[:16]
    if not re.fullmatch(r"(\.[a-z0-9]{1,12})?", ext):
        ext = ""
    norm_mime = guess_mime(safe_name, mime)
    kind = classify_material_kind(safe_name, norm_mime)

    digest = put_cas_bytes(cas_dir(home), raw_bytes)
    sdir = space_dir(space_id, home)
    stored_rel_path = f"materials/{material_id}{ext}"
    raw_target = resolve_safe_space_path(sdir, stored_rel_path)
    write_file_atomic(raw_target, raw_bytes)

    extracted_rel_dir = f"extracted/{material_id}"
    ext_dir = resolve_safe_space_path(sdir, extracted_rel_dir)
    ext_dir.mkdir(parents=True, exist_ok=True)

    page_count: int | None = None
    width_px: int | None = None
    height_px: int | None = None
    summary = ""
    outline: list[dict[str, Any]] = []
    extract_status = "ready"
    extract_error: str | None = None

    if kind == "pdf":
        ok_info, info_out, info_err = _run_cli(["pdfinfo", "--", str(raw_target)])
        if ok_info:
            m = re.search(r"^Pages:\s*(\d+)", info_out, re.MULTILINE)
            if m:
                page_count = int(m.group(1))
        ok_txt, txt_out, txt_err = _run_cli(["pdftotext", "-enc", "UTF-8", "--", str(raw_target), "-"])
        if ok_txt:
            raw_pages = txt_out.split("\f")
            # Drop trailing empty split caused by final form feed
            if raw_pages and not raw_pages[-1].strip() and len(raw_pages) > 1:
                raw_pages = raw_pages[:-1]
            if page_count is None:
                page_count = max(1, len(raw_pages))
            capped = raw_pages[:MAX_EXTRACTED_PAGES]
            for idx, page_text in enumerate(capped, start=1):
                cleaned = page_text.strip()[:MAX_PAGE_TEXT_CHARS]
                write_file_atomic(ext_dir / f"{_pad_page(idx)}.txt", cleaned)
            outline = _extract_pdf_outline(capped)
            first_non_empty = next((p for p in capped if p.strip()), "")
            summary = _summarize_text(first_non_empty) or f"PDF 文档（{page_count} 页）"
        else:
            extract_status = "failed"
            extract_error = txt_err or info_err or "pdftotext failed"
            summary = f"PDF 文档（文本提取失败：{extract_error[:120]}）"
    elif kind == "image":
        width_px, height_px = _image_dimensions(raw_bytes)
        page_count = 1
        dim_label = f"{width_px}×{height_px}" if width_px and height_px else "image"
        summary = f"图片资料 {safe_name} ({dim_label})"
    elif kind in ("markdown", "code", "text"):
        text = raw_bytes.decode("utf-8", errors="replace")
        page_count = 1
        write_file_atomic(ext_dir / f"{_pad_page(1)}.txt", text[:MAX_PAGE_TEXT_CHARS])
        if kind == "markdown":
            outline = _extract_md_outline(text)
        summary = _summarize_text(text) or f"{kind} 文档 {safe_name}"
    else:
        page_count = 1
        summary = f"附件 {safe_name} ({len(raw_bytes)} bytes)"

    meta = {
        "material_id": material_id,
        "original_name": safe_name,
        "kind": kind,
        "mime": norm_mime,
        "sha256": digest,
        "page_count": page_count,
        "width_px": width_px,
        "height_px": height_px,
        "outline": outline,
    }
    write_file_atomic(ext_dir / "meta.json", json.dumps(meta, ensure_ascii=False, indent=2))

    return {
        "material_id": material_id,
        "space_id": space_id,
        "original_name": safe_name,
        "stored_rel_path": stored_rel_path,
        "kind": kind,
        "mime": norm_mime,
        "size_bytes": len(raw_bytes),
        "sha256": digest,
        "page_count": page_count,
        "width_px": width_px,
        "height_px": height_px,
        "extract_status": extract_status,
        "extract_error": extract_error,
        "summary": summary,
        "outline": outline,
        "extracted_rel_dir": extracted_rel_dir,
    }


def read_extracted_page_text(
    space_id: str,
    material: dict[str, Any],
    page: int,
    *,
    home: Path | None = None,
) -> str:
    sdir = space_dir(space_id, home)
    rel_dir = material.get("extracted_rel_dir")
    if rel_dir:
        page_file = resolve_safe_space_path(sdir, f"{rel_dir}/{_pad_page(page)}.txt")
        if page_file.is_file():
            return page_file.read_text(encoding="utf-8", errors="replace")
    # Fallback for text/markdown/code raw files
    if material.get("kind") in ("markdown", "code", "text") and page == 1:
        raw_path = resolve_safe_space_path(sdir, material["stored_rel_path"])
        if raw_path.is_file():
            return raw_path.read_text(encoding="utf-8", errors="replace")[:MAX_PAGE_TEXT_CHARS]
    return ""


def render_material_page_image(
    space_id: str,
    material: dict[str, Any],
    page: int,
    *,
    home: Path | None = None,
) -> tuple[bytes | None, str | None, str]:
    """Return ``(img_bytes, data_url, mime)`` for a PDF page or image material."""
    sdir = space_dir(space_id, home)
    kind = material.get("kind")
    if kind == "image":
        raw_path = resolve_safe_space_path(sdir, material["stored_rel_path"])
        if not raw_path.is_file():
            return None, None, "image/png"
        img_bytes = raw_path.read_bytes()
        raw_mime = str(material.get("mime") or "image/png").lower().split(";")[0].strip()
        mime = raw_mime if raw_mime in _SAFE_RASTER_IMAGE_MIMES else "image/png"
        b64 = base64.b64encode(img_bytes).decode("ascii")
        return img_bytes, f"data:{mime};base64,{b64}", mime

    if kind != "pdf":
        return None, None, ""

    page_count = material.get("page_count") or 1
    if page < 1 or page > max(1, page_count):
        raise ValueError(f"Page {page} out of range (1..{page_count})")

    rel_dir = material.get("extracted_rel_dir") or f"extracted/{material['material_id']}"
    png_path = resolve_safe_space_path(sdir, f"{rel_dir}/{_pad_page(page)}.png")
    if not png_path.is_file():
        raw_path = resolve_safe_space_path(sdir, material["stored_rel_path"])
        if not raw_path.is_file():
            return None, None, "image/png"
        png_path.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp_base = tempfile.mkstemp(prefix=".render-", dir=str(png_path.parent))
        os.close(fd)
        try:
            os.unlink(tmp_base)
        except OSError:
            pass
        tmp_png = Path(f"{tmp_base}.png")
        try:
            ok, _, err = _run_cli(
                ["pdftoppm", "-png", "-r", "150", "-f", str(page), "-l", str(page), "-singlefile", "--", str(raw_path), tmp_base]
            )
            if not ok or not tmp_png.is_file():
                raise RuntimeError(f"Failed to render PDF page {page}: {err}")
            os.replace(tmp_png, png_path)
        finally:
            try:
                tmp_png.unlink(missing_ok=True)
            except OSError:
                pass

    img_bytes = png_path.read_bytes()
    b64 = base64.b64encode(img_bytes).decode("ascii")
    return img_bytes, f"data:image/png;base64,{b64}", "image/png"


def get_cached_page_analysis(
    space_id: str,
    material: dict[str, Any],
    page: int,
    *,
    home: Path | None = None,
) -> str | None:
    sdir = space_dir(space_id, home)
    rel_dir = material.get("extracted_rel_dir") or f"extracted/{material['material_id']}"
    p = resolve_safe_space_path(sdir, f"{rel_dir}/{_pad_page(page)}.analysis.md")
    if p.is_file():
        return p.read_text(encoding="utf-8", errors="replace")
    return None


def save_cached_page_analysis(
    space_id: str,
    material: dict[str, Any],
    page: int,
    content: str,
    *,
    home: Path | None = None,
) -> None:
    sdir = space_dir(space_id, home)
    rel_dir = material.get("extracted_rel_dir") or f"extracted/{material['material_id']}"
    p = resolve_safe_space_path(sdir, f"{rel_dir}/{_pad_page(page)}.analysis.md")
    write_file_atomic(p, redact_sensitive_text(content))
