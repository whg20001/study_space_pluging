"""Profile-scoped path helpers and path-traversal guards for Study Spaces.

Never cache ``HERMES_HOME`` at module import time: a single Hermes gateway
process serves multiple profiles via context-scoped ``HERMES_HOME`` overrides.
"""

from __future__ import annotations

import os
import re
import secrets
from pathlib import Path

STUDY_SPACES_DIRNAME = "study-spaces"
DB_FILENAME = "study_spaces.db"

_ALLOWED_WIKI_RE = re.compile(r"^wiki/(?:[A-Za-z0-9._-]+/)*[A-Za-z0-9._-]+\.md$")
_ALLOWED_SKILL_RE = re.compile(r"^skills/([a-z0-9][a-z0-9-]{0,62})/SKILL\.md$")
_SPACE_ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$")
_SLUG_SAFE_RE = re.compile(r"[^a-z0-9]+")


def resolve_hermes_home(explicit_home: str | Path | None = None) -> Path:
    """Resolve the active profile's ``HERMES_HOME`` dynamically."""
    if explicit_home is not None:
        return Path(explicit_home).expanduser().resolve()
    try:
        from hermes_constants import get_hermes_home

        return Path(get_hermes_home()).expanduser().resolve()
    except Exception:
        env = os.environ.get("HERMES_HOME", "").strip()
        if env:
            return Path(env).expanduser().resolve()
        return (Path.home() / ".hermes").resolve()


def study_spaces_root(home: Path | None = None) -> Path:
    root = resolve_hermes_home(home) / STUDY_SPACES_DIRNAME
    root.mkdir(parents=True, exist_ok=True)
    return root


def db_path(home: Path | None = None) -> Path:
    return study_spaces_root(home) / DB_FILENAME


def cas_dir(home: Path | None = None) -> Path:
    d = study_spaces_root(home) / "cas"
    d.mkdir(parents=True, exist_ok=True)
    return d


def spaces_root(home: Path | None = None) -> Path:
    d = study_spaces_root(home) / "spaces"
    d.mkdir(parents=True, exist_ok=True)
    return d


def space_dir(space_id: str, home: Path | None = None) -> Path:
    if not isinstance(space_id, str) or not _SPACE_ID_RE.fullmatch(space_id):
        raise ValueError(f"Invalid space_id: {space_id!r}")
    d = spaces_root(home) / space_id
    d.mkdir(parents=True, exist_ok=True)
    return d


def normalize_rel_path(rel_path: str) -> str:
    """Normalize a relative POSIX path and reject traversal / NUL / absolute paths."""
    if not isinstance(rel_path, str):
        raise ValueError("Path must be a string")
    if "\x00" in rel_path:
        raise ValueError("Path contains NUL byte")
    cleaned = rel_path.replace("\\", "/").strip()
    if cleaned.startswith("./"):
        cleaned = cleaned[2:]
    if not cleaned or cleaned.startswith("/"):
        raise ValueError(f"Path must be relative: {rel_path!r}")
    parts = [p for p in cleaned.split("/") if p != ""]
    if not parts or any(p in (".", "..") for p in parts):
        raise ValueError(f"Illegal path segment in: {rel_path!r}")
    return "/".join(parts)


def resolve_safe_space_path(base_dir: Path, rel_path: str) -> Path:
    """Resolve ``rel_path`` strictly inside ``base_dir``, rejecting symlink escape."""
    norm = normalize_rel_path(rel_path)
    base_resolved = base_dir.resolve()
    candidate = (base_resolved / norm).resolve()
    if candidate != base_resolved and base_resolved not in candidate.parents:
        raise ValueError(f"Path escapes space directory: {rel_path!r}")
    # Also check intermediate symlinks that do not exist yet via parents
    cur = base_resolved
    for part in norm.split("/"):
        cur = cur / part
        if cur.is_symlink():
            raise ValueError(f"Symlink not permitted inside space tree: {rel_path!r}")
    return candidate


def assert_allowed_evolution_path(rel_path: str) -> str:
    """Allow only ``wiki/**/*.md`` and ``skills/<slug>/SKILL.md``."""
    norm = normalize_rel_path(rel_path)
    if len(norm) > 200:
        raise ValueError("Evolution path exceeds 200 characters")
    if _ALLOWED_WIKI_RE.fullmatch(norm) or _ALLOWED_SKILL_RE.fullmatch(norm):
        return norm
    raise ValueError(
        f"Path {rel_path!r} is outside allowed evolution scope "
        "(must match wiki/**/*.md or skills/<slug>/SKILL.md)"
    )


def extract_skill_slug(rel_path: str) -> str | None:
    try:
        norm = normalize_rel_path(rel_path)
    except ValueError:
        return None
    match = _ALLOWED_SKILL_RE.fullmatch(norm)
    return match.group(1) if match else None


def slugify_name(name: str, *, prefix: str = "space") -> str:
    ascii_slug = _SLUG_SAFE_RE.sub("-", (name or "").strip().lower()).strip("-")
    if len(ascii_slug) >= 2:
        return ascii_slug[:48]
    return f"{prefix}-{secrets.token_hex(4)}"
