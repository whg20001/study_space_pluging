"""SQLite WAL storage for Study Spaces + read-only Hermes session history access."""

from __future__ import annotations

import json
import sqlite3
import threading
import uuid
from contextlib import contextmanager, nullcontext
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, ContextManager, Iterator

try:
    from .paths import db_path, resolve_hermes_home, slugify_name
except ImportError:
    from paths import db_path, resolve_hermes_home, slugify_name  # type: ignore[no-redef]

_INIT_LOCK = threading.Lock()
_INITIALIZED_PATHS: set[str] = set()

SCHEMA_SQL = """
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS study_spaces (
    space_id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    icon TEXT NOT NULL DEFAULT 'beaker',
    bot_persona TEXT NOT NULL DEFAULT '',
    auto_digest_enabled INTEGER NOT NULL DEFAULT 1,
    auto_evolve_skills INTEGER NOT NULL DEFAULT 1,
    idle_digest_delay_sec INTEGER NOT NULL DEFAULT 120,
    min_digest_turns INTEGER NOT NULL DEFAULT 2,
    current_rev INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS study_space_sessions (
    space_id TEXT NOT NULL REFERENCES study_spaces(space_id) ON DELETE CASCADE,
    hermes_session_id TEXT NOT NULL UNIQUE,
    title_override TEXT,
    pinned INTEGER NOT NULL DEFAULT 0,
    last_digested_msg_count INTEGER NOT NULL DEFAULT 0,
    pending_user_turns INTEGER NOT NULL DEFAULT 0,
    last_activity_at TEXT NOT NULL,
    last_digested_at TEXT,
    digest_summary TEXT NOT NULL DEFAULT '',
    topic_tags_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    PRIMARY KEY (space_id, hermes_session_id)
);

CREATE INDEX IF NOT EXISTS idx_study_space_sessions_sid
    ON study_space_sessions(hermes_session_id);

CREATE TABLE IF NOT EXISTS study_space_materials (
    material_id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL REFERENCES study_spaces(space_id) ON DELETE CASCADE,
    original_name TEXT NOT NULL,
    stored_rel_path TEXT NOT NULL,
    kind TEXT NOT NULL,
    mime TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    sha256 TEXT NOT NULL,
    page_count INTEGER,
    width_px INTEGER,
    height_px INTEGER,
    extract_status TEXT NOT NULL DEFAULT 'pending',
    extract_error TEXT,
    summary TEXT NOT NULL DEFAULT '',
    outline_json TEXT NOT NULL DEFAULT '[]',
    extracted_rel_dir TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_study_space_materials_space
    ON study_space_materials(space_id, created_at DESC);

CREATE TABLE IF NOT EXISTS study_space_revisions (
    space_id TEXT NOT NULL REFERENCES study_spaces(space_id) ON DELETE CASCADE,
    rev_no INTEGER NOT NULL,
    parent_rev INTEGER NOT NULL DEFAULT 0,
    reverted_from_rev INTEGER,
    trigger_kind TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    source_refs_json TEXT NOT NULL DEFAULT '[]',
    changes_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    PRIMARY KEY (space_id, rev_no)
);

CREATE TABLE IF NOT EXISTS study_space_skills (
    space_id TEXT NOT NULL REFERENCES study_spaces(space_id) ON DELETE CASCADE,
    slug TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    enabled INTEGER NOT NULL DEFAULT 1,
    current_rev INTEGER NOT NULL DEFAULT 0,
    promoted_skill_name TEXT,
    promoted_at TEXT,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (space_id, slug)
);

CREATE TABLE IF NOT EXISTS study_space_digest_jobs (
    job_id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL REFERENCES study_spaces(space_id) ON DELETE CASCADE,
    trigger_kind TEXT NOT NULL,
    coalesce_key TEXT NOT NULL DEFAULT '',
    payload_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'QUEUED',
    not_before_at TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3,
    started_at TEXT,
    finished_at TEXT,
    result_rev INTEGER,
    error_message TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_study_space_digest_jobs_due
    ON study_space_digest_jobs(status, not_before_at);

CREATE TABLE IF NOT EXISTS study_space_bot_messages (
    msg_id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL REFERENCES study_spaces(space_id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    quote_json TEXT,
    revision_no INTEGER,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_study_space_bot_messages_space
    ON study_space_bot_messages(space_id, created_at ASC);
"""


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def utc_plus_seconds_iso(seconds: int) -> str:
    ts = datetime.now(timezone.utc).timestamp() + int(seconds)
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def _json_loads(raw: str | None, default: Any) -> Any:
    if not raw:
        return default
    try:
        return json.loads(raw)
    except Exception:
        return default


def _ensure_schema(path: Path) -> None:
    key = str(path.resolve())
    if key in _INITIALIZED_PATHS and path.exists():
        return
    with _INIT_LOCK:
        if key in _INITIALIZED_PATHS and path.exists():
            return
        path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(str(path), timeout=5.0)
        try:
            conn.executescript(SCHEMA_SQL)
            conn.commit()
        finally:
            conn.close()
        _INITIALIZED_PATHS.add(key)


@contextmanager
def connect(home: Path | None = None) -> Iterator[sqlite3.Connection]:
    path = db_path(home)
    _ensure_schema(path)
    conn = sqlite3.connect(str(path), timeout=5.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 5000")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _space_row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "space_id": row["space_id"],
        "slug": row["slug"],
        "name": row["name"],
        "description": row["description"],
        "icon": row["icon"],
        "bot_persona": row["bot_persona"],
        "auto_digest_enabled": bool(row["auto_digest_enabled"]),
        "auto_evolve_skills": bool(row["auto_evolve_skills"]),
        "idle_digest_delay_sec": int(row["idle_digest_delay_sec"]),
        "min_digest_turns": int(row["min_digest_turns"]),
        "current_rev": int(row["current_rev"]),
        "status": row["status"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _session_row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "space_id": row["space_id"],
        "hermes_session_id": row["hermes_session_id"],
        "title_override": row["title_override"],
        "pinned": bool(row["pinned"]),
        "last_digested_msg_count": int(row["last_digested_msg_count"]),
        "pending_user_turns": int(row["pending_user_turns"]),
        "last_activity_at": row["last_activity_at"],
        "last_digested_at": row["last_digested_at"],
        "digest_summary": row["digest_summary"],
        "topic_tags": _json_loads(row["topic_tags_json"], []),
        "created_at": row["created_at"],
    }


def _material_row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "material_id": row["material_id"],
        "space_id": row["space_id"],
        "original_name": row["original_name"],
        "stored_rel_path": row["stored_rel_path"],
        "kind": row["kind"],
        "mime": row["mime"],
        "size_bytes": int(row["size_bytes"]),
        "sha256": row["sha256"],
        "page_count": row["page_count"],
        "width_px": row["width_px"],
        "height_px": row["height_px"],
        "extract_status": row["extract_status"],
        "extract_error": row["extract_error"],
        "summary": row["summary"],
        "outline": _json_loads(row["outline_json"], []),
        "extracted_rel_dir": row["extracted_rel_dir"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _revision_row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "space_id": row["space_id"],
        "rev_no": int(row["rev_no"]),
        "parent_rev": int(row["parent_rev"]),
        "reverted_from_rev": row["reverted_from_rev"],
        "trigger_kind": row["trigger_kind"],
        "summary": row["summary"],
        "source_refs": _json_loads(row["source_refs_json"], []),
        "changes": _json_loads(row["changes_json"], []),
        "created_at": row["created_at"],
    }


def _skill_row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "space_id": row["space_id"],
        "slug": row["slug"],
        "title": row["title"],
        "description": row["description"],
        "enabled": bool(row["enabled"]),
        "current_rev": int(row["current_rev"]),
        "promoted_skill_name": row["promoted_skill_name"],
        "promoted_at": row["promoted_at"],
        "updated_at": row["updated_at"],
    }


def _job_row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "job_id": row["job_id"],
        "space_id": row["space_id"],
        "trigger_kind": row["trigger_kind"],
        "coalesce_key": row["coalesce_key"],
        "payload": _json_loads(row["payload_json"], {}),
        "status": row["status"],
        "not_before_at": row["not_before_at"],
        "attempts": int(row["attempts"]),
        "max_attempts": int(row["max_attempts"]),
        "started_at": row["started_at"],
        "finished_at": row["finished_at"],
        "result_rev": row["result_rev"],
        "error_message": row["error_message"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _bot_msg_row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "msg_id": row["msg_id"],
        "space_id": row["space_id"],
        "role": row["role"],
        "content": row["content"],
        "quote": _json_loads(row["quote_json"], None),
        "revision_no": row["revision_no"],
        "created_at": row["created_at"],
    }


# ── Space CRUD ───────────────────────────────────────────────────────────


def create_space(
    *,
    name: str,
    description: str = "",
    icon: str = "beaker",
    bot_persona: str = "",
    auto_digest_enabled: bool = True,
    auto_evolve_skills: bool = True,
    idle_digest_delay_sec: int = 120,
    min_digest_turns: int = 2,
    home: Path | None = None,
) -> dict[str, Any]:
    now = utc_now_iso()
    space_id = f"spc_{uuid.uuid4().hex[:12]}"
    base_slug = slugify_name(name)
    with connect(home) as conn:
        slug = base_slug
        suffix = 2
        while conn.execute("SELECT 1 FROM study_spaces WHERE slug = ?", (slug,)).fetchone():
            slug = f"{base_slug}-{suffix}"
            suffix += 1
        conn.execute(
            """
            INSERT INTO study_spaces (
                space_id, slug, name, description, icon, bot_persona,
                auto_digest_enabled, auto_evolve_skills, idle_digest_delay_sec,
                min_digest_turns, current_rev, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'active', ?, ?)
            """,
            (
                space_id,
                slug,
                name.strip(),
                description.strip(),
                (icon or "beaker").strip()[:32],
                bot_persona.strip(),
                1 if auto_digest_enabled else 0,
                1 if auto_evolve_skills else 0,
                max(5, min(3600, int(idle_digest_delay_sec))),
                max(1, min(20, int(min_digest_turns))),
                now,
                now,
            ),
        )
        row = conn.execute("SELECT * FROM study_spaces WHERE space_id = ?", (space_id,)).fetchone()
        return _space_row_to_dict(row)


def get_space(space_id: str, home: Path | None = None) -> dict[str, Any] | None:
    with connect(home) as conn:
        row = conn.execute("SELECT * FROM study_spaces WHERE space_id = ?", (space_id,)).fetchone()
        return _space_row_to_dict(row) if row else None


def list_spaces(*, include_archived: bool = False, home: Path | None = None) -> list[dict[str, Any]]:
    with connect(home) as conn:
        where = "" if include_archived else "WHERE s.status = 'active'"
        rows = conn.execute(
            f"""
            SELECT s.*,
                (SELECT COUNT(*) FROM study_space_materials m WHERE m.space_id = s.space_id) AS material_count,
                (SELECT COUNT(*) FROM study_space_sessions ss WHERE ss.space_id = s.space_id) AS session_count,
                (SELECT COUNT(*) FROM study_space_skills sk WHERE sk.space_id = s.space_id AND sk.enabled = 1) AS skill_count,
                (SELECT COALESCE(SUM(ss.pending_user_turns), 0) FROM study_space_sessions ss WHERE ss.space_id = s.space_id) AS pending_turns_total,
                (SELECT status FROM study_space_digest_jobs j
                 WHERE j.space_id = s.space_id
                 ORDER BY CASE j.status WHEN 'RUNNING' THEN 0 WHEN 'QUEUED' THEN 1 ELSE 2 END, j.updated_at DESC
                 LIMIT 1) AS latest_job_status
            FROM study_spaces s
            {where}
            ORDER BY s.updated_at DESC
            """
        ).fetchall()
        result = []
        for row in rows:
            item = _space_row_to_dict(row)
            latest = (row["latest_job_status"] or "").upper()
            if latest == "RUNNING":
                digest_status = "running"
            elif latest == "QUEUED":
                digest_status = "queued"
            elif latest == "FAILED":
                digest_status = "failed"
            else:
                digest_status = "idle"
            item.update(
                material_count=int(row["material_count"] or 0),
                session_count=int(row["session_count"] or 0),
                skill_count=int(row["skill_count"] or 0),
                pending_turns_total=int(row["pending_turns_total"] or 0),
                active_digest_status=digest_status,
            )
            result.append(item)
        return result


def update_space(space_id: str, patch: dict[str, Any], home: Path | None = None) -> dict[str, Any] | None:
    allowed = {
        "name",
        "description",
        "icon",
        "bot_persona",
        "auto_digest_enabled",
        "auto_evolve_skills",
        "idle_digest_delay_sec",
        "min_digest_turns",
        "status",
    }
    updates: list[str] = []
    values: list[Any] = []
    for key, val in patch.items():
        if key not in allowed or val is None:
            continue
        if key in ("auto_digest_enabled", "auto_evolve_skills"):
            values.append(1 if val else 0)
        elif key == "idle_digest_delay_sec":
            values.append(max(5, min(3600, int(val))))
        elif key == "min_digest_turns":
            values.append(max(1, min(20, int(val))))
        elif key == "status":
            if val not in ("active", "archived"):
                raise ValueError("status must be 'active' or 'archived'")
            values.append(val)
        else:
            values.append(str(val).strip())
        updates.append(f"{key} = ?")
    if not updates:
        return get_space(space_id, home)
    updates.append("updated_at = ?")
    values.append(utc_now_iso())
    values.append(space_id)
    with connect(home) as conn:
        cur = conn.execute(f"UPDATE study_spaces SET {', '.join(updates)} WHERE space_id = ?", values)
        if cur.rowcount == 0:
            return None
        row = conn.execute("SELECT * FROM study_spaces WHERE space_id = ?", (space_id,)).fetchone()
        return _space_row_to_dict(row) if row else None


def delete_space(space_id: str, home: Path | None = None) -> bool:
    with connect(home) as conn:
        cur = conn.execute("DELETE FROM study_spaces WHERE space_id = ?", (space_id,))
        return cur.rowcount > 0


# ── Session Attachment & Lookup ──────────────────────────────────────────


def attach_session(
    space_id: str,
    hermes_session_id: str,
    *,
    title_override: str | None = None,
    home: Path | None = None,
) -> dict[str, Any]:
    now = utc_now_iso()
    sid = hermes_session_id.strip()
    if not sid:
        raise ValueError("hermes_session_id is required")
    with connect(home) as conn:
        if not conn.execute("SELECT 1 FROM study_spaces WHERE space_id = ?", (space_id,)).fetchone():
            raise KeyError(f"Space not found: {space_id}")
        # Move session if previously bound to another space
        existing = conn.execute(
            "SELECT * FROM study_space_sessions WHERE hermes_session_id = ?", (sid,)
        ).fetchone()
        if existing and existing["space_id"] != space_id:
            conn.execute("DELETE FROM study_space_sessions WHERE hermes_session_id = ?", (sid,))
            existing = None
        if existing:
            if title_override is not None:
                conn.execute(
                    "UPDATE study_space_sessions SET title_override = ?, last_activity_at = ? WHERE hermes_session_id = ?",
                    (title_override or None, now, sid),
                )
        else:
            conn.execute(
                """
                INSERT INTO study_space_sessions (
                    space_id, hermes_session_id, title_override, pinned,
                    last_digested_msg_count, pending_user_turns, last_activity_at,
                    last_digested_at, digest_summary, topic_tags_json, created_at
                ) VALUES (?, ?, ?, 0, 0, 0, ?, NULL, '', '[]', ?)
                """,
                (space_id, sid, (title_override or None), now, now),
            )
        conn.execute("UPDATE study_spaces SET updated_at = ? WHERE space_id = ?", (now, space_id))
        row = conn.execute(
            "SELECT * FROM study_space_sessions WHERE space_id = ? AND hermes_session_id = ?",
            (space_id, sid),
        ).fetchone()
        return _session_row_to_dict(row)


def update_space_session(
    space_id: str,
    hermes_session_id: str,
    *,
    title_override: str | None = None,
    pinned: bool | None = None,
    clear_title_override: bool = False,
    home: Path | None = None,
) -> dict[str, Any] | None:
    updates: list[str] = []
    values: list[Any] = []
    if clear_title_override:
        updates.append("title_override = NULL")
    elif title_override is not None:
        updates.append("title_override = ?")
        values.append(title_override.strip() or None)
    if pinned is not None:
        updates.append("pinned = ?")
        values.append(1 if pinned else 0)
    if not updates:
        with connect(home) as conn:
            row = conn.execute(
                "SELECT * FROM study_space_sessions WHERE space_id = ? AND hermes_session_id = ?",
                (space_id, hermes_session_id),
            ).fetchone()
            return _session_row_to_dict(row) if row else None
    values.extend([space_id, hermes_session_id])
    with connect(home) as conn:
        cur = conn.execute(
            f"UPDATE study_space_sessions SET {', '.join(updates)} WHERE space_id = ? AND hermes_session_id = ?",
            values,
        )
        if cur.rowcount == 0:
            return None
        row = conn.execute(
            "SELECT * FROM study_space_sessions WHERE space_id = ? AND hermes_session_id = ?",
            (space_id, hermes_session_id),
        ).fetchone()
        return _session_row_to_dict(row) if row else None


def detach_session(space_id: str, hermes_session_id: str, home: Path | None = None) -> bool:
    with connect(home) as conn:
        cur = conn.execute(
            "DELETE FROM study_space_sessions WHERE space_id = ? AND hermes_session_id = ?",
            (space_id, hermes_session_id),
        )
        return cur.rowcount > 0


def list_space_sessions(space_id: str, home: Path | None = None) -> list[dict[str, Any]]:
    with connect(home) as conn:
        rows = conn.execute(
            """
            SELECT * FROM study_space_sessions
            WHERE space_id = ?
            ORDER BY pinned DESC, last_activity_at DESC
            """,
            (space_id,),
        ).fetchall()
        sessions = [_session_row_to_dict(r) for r in rows]
    # Enrich with Hermes state.db titles/models (best-effort, read-only)
    meta = read_hermes_sessions_meta([s["hermes_session_id"] for s in sessions], home=home)
    for s in sessions:
        info = meta.get(s["hermes_session_id"])
        if info:
            s["hermes_title"] = info.get("title") or ""
            s["hermes_model"] = info.get("model") or ""
            s["hermes_source"] = info.get("source") or ""
            s["hermes_message_count"] = int(info.get("message_count") or 0)
    return sessions


def get_space_for_session(hermes_session_id: str, home: Path | None = None) -> tuple[dict[str, Any], dict[str, Any]] | None:
    if not hermes_session_id:
        return None
    with connect(home) as conn:
        srow = conn.execute(
            "SELECT * FROM study_space_sessions WHERE hermes_session_id = ?", (hermes_session_id,)
        ).fetchone()
        if not srow:
            return None
        space_row = conn.execute(
            "SELECT * FROM study_spaces WHERE space_id = ?", (srow["space_id"],)
        ).fetchone()
        if not space_row:
            return None
        return _space_row_to_dict(space_row), _session_row_to_dict(srow)


def session_space_map(home: Path | None = None) -> dict[str, dict[str, Any]]:
    with connect(home) as conn:
        rows = conn.execute(
            """
            SELECT ss.hermes_session_id, ss.space_id, ss.pending_user_turns, ss.title_override,
                   s.name AS space_name, s.icon AS space_icon, s.status AS space_status
            FROM study_space_sessions ss
            JOIN study_spaces s ON s.space_id = ss.space_id
            WHERE s.status = 'active'
            """
        ).fetchall()
        return {
            row["hermes_session_id"]: {
                "space_id": row["space_id"],
                "space_name": row["space_name"],
                "space_icon": row["space_icon"],
                "pending_user_turns": int(row["pending_user_turns"]),
                "title_override": row["title_override"],
            }
            for row in rows
        }


def record_session_turn_activity(hermes_session_id: str, home: Path | None = None) -> tuple[dict[str, Any], dict[str, Any]] | None:
    now = utc_now_iso()
    with connect(home) as conn:
        srow = conn.execute(
            "SELECT * FROM study_space_sessions WHERE hermes_session_id = ?", (hermes_session_id,)
        ).fetchone()
        if not srow:
            return None
        conn.execute(
            """
            UPDATE study_space_sessions
            SET pending_user_turns = pending_user_turns + 1, last_activity_at = ?
            WHERE hermes_session_id = ?
            """,
            (now, hermes_session_id),
        )
        updated_session = conn.execute(
            "SELECT * FROM study_space_sessions WHERE hermes_session_id = ?", (hermes_session_id,)
        ).fetchone()
        space_row = conn.execute(
            "SELECT * FROM study_spaces WHERE space_id = ?", (srow["space_id"],)
        ).fetchone()
        if not space_row or not updated_session:
            return None
        return _space_row_to_dict(space_row), _session_row_to_dict(updated_session)


# ── Materials CRUD ───────────────────────────────────────────────────────


def insert_material(record: dict[str, Any], home: Path | None = None) -> dict[str, Any]:
    now = utc_now_iso()
    with connect(home) as conn:
        conn.execute(
            """
            INSERT INTO study_space_materials (
                material_id, space_id, original_name, stored_rel_path, kind, mime,
                size_bytes, sha256, page_count, width_px, height_px, extract_status,
                extract_error, summary, outline_json, extracted_rel_dir, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                record["material_id"],
                record["space_id"],
                record["original_name"],
                record["stored_rel_path"],
                record["kind"],
                record["mime"],
                int(record["size_bytes"]),
                record["sha256"],
                record.get("page_count"),
                record.get("width_px"),
                record.get("height_px"),
                record.get("extract_status", "pending"),
                record.get("extract_error"),
                record.get("summary", ""),
                json.dumps(record.get("outline", []), ensure_ascii=False),
                record.get("extracted_rel_dir"),
                now,
                now,
            ),
        )
        conn.execute("UPDATE study_spaces SET updated_at = ? WHERE space_id = ?", (now, record["space_id"]))
        row = conn.execute(
            "SELECT * FROM study_space_materials WHERE material_id = ?", (record["material_id"],)
        ).fetchone()
        return _material_row_to_dict(row)


def update_material_extraction(
    material_id: str,
    *,
    extract_status: str,
    extract_error: str | None = None,
    page_count: int | None = None,
    width_px: int | None = None,
    height_px: int | None = None,
    summary: str | None = None,
    outline: list[dict[str, Any]] | None = None,
    extracted_rel_dir: str | None = None,
    home: Path | None = None,
) -> dict[str, Any] | None:
    now = utc_now_iso()
    with connect(home) as conn:
        conn.execute(
            """
            UPDATE study_space_materials
            SET extract_status = ?,
                extract_error = ?,
                page_count = COALESCE(?, page_count),
                width_px = COALESCE(?, width_px),
                height_px = COALESCE(?, height_px),
                summary = COALESCE(?, summary),
                outline_json = COALESCE(?, outline_json),
                extracted_rel_dir = COALESCE(?, extracted_rel_dir),
                updated_at = ?
            WHERE material_id = ?
            """,
            (
                extract_status,
                extract_error,
                page_count,
                width_px,
                height_px,
                summary,
                json.dumps(outline, ensure_ascii=False) if outline is not None else None,
                extracted_rel_dir,
                now,
                material_id,
            ),
        )
        row = conn.execute(
            "SELECT * FROM study_space_materials WHERE material_id = ?", (material_id,)
        ).fetchone()
        return _material_row_to_dict(row) if row else None


def get_material(space_id: str, material_id: str, home: Path | None = None) -> dict[str, Any] | None:
    with connect(home) as conn:
        row = conn.execute(
            "SELECT * FROM study_space_materials WHERE space_id = ? AND material_id = ?",
            (space_id, material_id),
        ).fetchone()
        return _material_row_to_dict(row) if row else None


def list_materials(space_id: str, home: Path | None = None) -> list[dict[str, Any]]:
    with connect(home) as conn:
        rows = conn.execute(
            "SELECT * FROM study_space_materials WHERE space_id = ? ORDER BY created_at DESC",
            (space_id,),
        ).fetchall()
        return [_material_row_to_dict(r) for r in rows]


def delete_material_row(space_id: str, material_id: str, home: Path | None = None) -> dict[str, Any] | None:
    with connect(home) as conn:
        row = conn.execute(
            "SELECT * FROM study_space_materials WHERE space_id = ? AND material_id = ?",
            (space_id, material_id),
        ).fetchone()
        if not row:
            return None
        conn.execute(
            "DELETE FROM study_space_materials WHERE space_id = ? AND material_id = ?",
            (space_id, material_id),
        )
        return _material_row_to_dict(row)


# ── Revisions & Skills ───────────────────────────────────────────────────


def record_revision(
    space_id: str,
    *,
    trigger_kind: str,
    summary: str,
    changes: list[dict[str, Any]],
    source_refs: list[dict[str, Any]] | None = None,
    reverted_from_rev: int | None = None,
    skill_deltas: list[dict[str, Any]] | None = None,
    session_updates: list[dict[str, Any]] | None = None,
    expected_rev: int | None = None,
    publish_files: Callable[[], ContextManager[None]] | None = None,
    home: Path | None = None,
) -> dict[str, Any]:
    now = utc_now_iso()
    with connect(home) as conn:
        conn.execute('BEGIN IMMEDIATE')
        srow = conn.execute(
            "SELECT current_rev FROM study_spaces WHERE space_id = ?", (space_id,)
        ).fetchone()
        if not srow:
            raise KeyError(f"Space not found: {space_id}")
        parent_rev = int(srow["current_rev"])
        if expected_rev is not None and parent_rev != expected_rev:
            raise ValueError('Space changed while preparing the revision. Reload and try again.')
        rev_no = parent_rev + 1
        conn.execute(
            """
            INSERT INTO study_space_revisions (
                space_id, rev_no, parent_rev, reverted_from_rev, trigger_kind,
                summary, source_refs_json, changes_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                space_id,
                rev_no,
                parent_rev,
                reverted_from_rev,
                trigger_kind,
                summary[:500],
                json.dumps(source_refs or [], ensure_ascii=False),
                json.dumps(changes, ensure_ascii=False),
                now,
            ),
        )
        conn.execute(
            "UPDATE study_spaces SET current_rev = ?, updated_at = ? WHERE space_id = ?",
            (rev_no, now, space_id),
        )
        for delta in skill_deltas or []:
            slug = delta["slug"]
            if delta.get("deleted"):
                conn.execute(
                    "DELETE FROM study_space_skills WHERE space_id = ? AND slug = ?",
                    (space_id, slug),
                )
            else:
                conn.execute(
                    """
                    INSERT INTO study_space_skills (
                        space_id, slug, title, description, enabled, current_rev, updated_at
                    ) VALUES (?, ?, ?, ?, 0, ?, ?)
                    ON CONFLICT(space_id, slug) DO UPDATE SET
                        enabled = 0,
                        title = excluded.title,
                        description = excluded.description,
                        current_rev = excluded.current_rev,
                        updated_at = excluded.updated_at
                    """,
                    (
                        space_id,
                        slug,
                        delta.get("title") or slug,
                        delta.get("description") or "",
                        rev_no,
                        now,
                    ),
                )
        for su in session_updates or []:
            sid = su.get("hermes_session_id")
            if not sid:
                continue
            updated = conn.execute(
                """
                UPDATE study_space_sessions
                SET digest_summary = COALESCE(?, digest_summary),
                    topic_tags_json = COALESCE(?, topic_tags_json),
                    last_digested_msg_count = COALESCE(?, last_digested_msg_count),
                    pending_user_turns = MAX(?, pending_user_turns - ?),
                    last_digested_at = ?
                WHERE space_id = ? AND hermes_session_id = ? AND last_digested_msg_count = ?
                """,
                (
                    su.get("summary"),
                    json.dumps(su["topic_tags"], ensure_ascii=False) if "topic_tags" in su else None,
                    su.get("msg_count"),
                    int(bool(su.get('has_more'))),
                    int(su['consumed_turns']),
                    now,
                    space_id,
                    sid,
                    int(su['start_offset']),
                ),
            )
            if updated.rowcount != 1:
                raise ValueError('Digest session changed or detached')
        row = conn.execute(
            "SELECT * FROM study_space_revisions WHERE space_id = ? AND rev_no = ?",
            (space_id, rev_no),
        ).fetchone()
        revision = _revision_row_to_dict(row)
        # Serialize publication with other writers and compensate before releasing the lock.
        with publish_files() if publish_files else nullcontext():
            conn.commit()
        return revision


def list_revisions(space_id: str, *, limit: int = 50, home: Path | None = None) -> list[dict[str, Any]]:
    with connect(home) as conn:
        rows = conn.execute(
            "SELECT * FROM study_space_revisions WHERE space_id = ? ORDER BY rev_no DESC LIMIT ?",
            (space_id, max(1, min(200, int(limit)))),
        ).fetchall()
        return [_revision_row_to_dict(r) for r in rows]


def get_revision(space_id: str, rev_no: int, home: Path | None = None) -> dict[str, Any] | None:
    with connect(home) as conn:
        row = conn.execute(
            "SELECT * FROM study_space_revisions WHERE space_id = ? AND rev_no = ?",
            (space_id, int(rev_no)),
        ).fetchone()
        return _revision_row_to_dict(row) if row else None


def list_revisions_asc(space_id: str, *, up_to_rev: int, home: Path | None = None) -> list[dict[str, Any]]:
    with connect(home) as conn:
        rows = conn.execute(
            "SELECT * FROM study_space_revisions WHERE space_id = ? AND rev_no <= ? ORDER BY rev_no ASC",
            (space_id, int(up_to_rev)),
        ).fetchall()
        return [_revision_row_to_dict(r) for r in rows]


def list_skills(space_id: str, home: Path | None = None) -> list[dict[str, Any]]:
    with connect(home) as conn:
        rows = conn.execute(
            "SELECT * FROM study_space_skills WHERE space_id = ? ORDER BY slug ASC",
            (space_id,),
        ).fetchall()
        return [_skill_row_to_dict(r) for r in rows]


def set_skill_enabled(space_id: str, slug: str, enabled: bool, home: Path | None = None) -> dict[str, Any] | None:
    now = utc_now_iso()
    with connect(home) as conn:
        cur = conn.execute(
            "UPDATE study_space_skills SET enabled = ?, updated_at = ? WHERE space_id = ? AND slug = ?",
            (1 if enabled else 0, now, space_id, slug),
        )
        if cur.rowcount == 0:
            return None
        row = conn.execute(
            "SELECT * FROM study_space_skills WHERE space_id = ? AND slug = ?",
            (space_id, slug),
        ).fetchone()
        return _skill_row_to_dict(row) if row else None


def mark_skill_promoted(space_id: str, slug: str, promoted_name: str, home: Path | None = None) -> dict[str, Any] | None:
    now = utc_now_iso()
    with connect(home) as conn:
        cur = conn.execute(
            """
            UPDATE study_space_skills
            SET promoted_skill_name = ?, promoted_at = ?, updated_at = ?
            WHERE space_id = ? AND slug = ?
            """,
            (promoted_name, now, now, space_id, slug),
        )
        if cur.rowcount == 0:
            return None
        row = conn.execute(
            "SELECT * FROM study_space_skills WHERE space_id = ? AND slug = ?",
            (space_id, slug),
        ).fetchone()
        return _skill_row_to_dict(row) if row else None


# ── Digest Jobs ──────────────────────────────────────────────────────────


def enqueue_digest_job(
    space_id: str,
    *,
    trigger_kind: str,
    coalesce_key: str = "",
    payload: dict[str, Any] | None = None,
    delay_sec: int = 0,
    claim_immediately: bool = False,
    home: Path | None = None,
) -> dict[str, Any]:
    now = utc_now_iso()
    not_before = utc_plus_seconds_iso(delay_sec) if delay_sec > 0 else now
    job_id = f"job_{uuid.uuid4().hex[:12]}"
    with connect(home) as conn:
        if coalesce_key:
            conn.execute(
                """
                UPDATE study_space_digest_jobs
                SET status = 'SUPERSEDED', updated_at = ?
                WHERE space_id = ? AND coalesce_key = ? AND status = 'QUEUED'
                """,
                (now, space_id, coalesce_key),
            )
        conn.execute(
            """
            INSERT INTO study_space_digest_jobs (
                job_id, space_id, trigger_kind, coalesce_key, payload_json,
                status, not_before_at, attempts, max_attempts, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, 'QUEUED', ?, 0, 3, ?, ?)
            """,
            (
                job_id,
                space_id,
                trigger_kind,
                coalesce_key,
                json.dumps(payload or {}, ensure_ascii=False),
                not_before,
                now,
                now,
            ),
        )
        if claim_immediately:
            conn.execute("UPDATE study_space_digest_jobs SET status='RUNNING', started_at=?, attempts=1 WHERE job_id=?", (now, job_id))
        row = conn.execute("SELECT * FROM study_space_digest_jobs WHERE job_id = ?", (job_id,)).fetchone()
        return _job_row_to_dict(row)


def expedite_queued_jobs(space_id: str, *, coalesce_key: str | None = None, home: Path | None = None) -> int:
    now = utc_now_iso()
    with connect(home) as conn:
        if coalesce_key:
            cur = conn.execute(
                """
                UPDATE study_space_digest_jobs
                SET not_before_at = ?, updated_at = ?
                WHERE space_id = ? AND coalesce_key = ? AND status = 'QUEUED'
                """,
                (now, now, space_id, coalesce_key),
            )
        else:
            cur = conn.execute(
                """
                UPDATE study_space_digest_jobs
                SET not_before_at = ?, updated_at = ?
                WHERE space_id = ? AND status = 'QUEUED'
                """,
                (now, now, space_id),
            )
        return cur.rowcount


def reclaim_stale_running_jobs(*, max_age_sec: int = 600, home: Path | None = None) -> int:
    """Fail orphaned RUNNING digest jobs left behind by a gateway crash or restart."""
    now = utc_now_iso()
    cutoff = utc_plus_seconds_iso(-max(60, int(max_age_sec)))
    with connect(home) as conn:
        cur = conn.execute(
            """
            UPDATE study_space_digest_jobs
            SET status = 'FAILED',
                error_message = COALESCE(error_message, 'Digest job interrupted or timed out'),
                finished_at = ?,
                updated_at = ?
            WHERE status = 'RUNNING' AND COALESCE(started_at, updated_at) <= ?
            """,
            (now, now, cutoff),
        )
        return cur.rowcount


def claim_next_due_digest_job(home: Path | None = None) -> dict[str, Any] | None:
    reclaim_stale_running_jobs(home=home)
    now = utc_now_iso()
    with connect(home) as conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            """
            SELECT * FROM study_space_digest_jobs
            WHERE status = 'QUEUED' AND not_before_at <= ?
            ORDER BY not_before_at ASC, created_at ASC
            LIMIT 1
            """,
            (now,),
        ).fetchone()
        if not row:
            return None
        cur = conn.execute(
            """
            UPDATE study_space_digest_jobs
            SET status = 'RUNNING', attempts = attempts + 1, started_at = ?, updated_at = ?
            WHERE job_id = ? AND status = 'QUEUED'
            """,
            (now, now, row["job_id"]),
        )
        if cur.rowcount == 0:
            return None
        claimed = conn.execute(
            "SELECT * FROM study_space_digest_jobs WHERE job_id = ?", (row["job_id"],)
        ).fetchone()
        return _job_row_to_dict(claimed) if claimed else None


def complete_digest_job(
    job_id: str,
    *,
    status: str,
    result_rev: int | None = None,
    error_message: str | None = None,
    home: Path | None = None,
) -> dict[str, Any] | None:
    now = utc_now_iso()
    with connect(home) as conn:
        conn.execute(
            """
            UPDATE study_space_digest_jobs
            SET status = ?, result_rev = ?, error_message = ?, finished_at = ?, updated_at = ?
            WHERE job_id = ?
            """,
            (status, result_rev, (error_message[:1000] if error_message else None), now, now, job_id),
        )
        row = conn.execute("SELECT * FROM study_space_digest_jobs WHERE job_id = ?", (job_id,)).fetchone()
        return _job_row_to_dict(row) if row else None


def list_recent_digest_jobs(space_id: str, *, limit: int = 10, home: Path | None = None) -> list[dict[str, Any]]:
    with connect(home) as conn:
        rows = conn.execute(
            "SELECT * FROM study_space_digest_jobs WHERE space_id = ? ORDER BY created_at DESC LIMIT ?",
            (space_id, max(1, min(50, int(limit)))),
        ).fetchall()
        return [_job_row_to_dict(r) for r in rows]


# ── Space @Bot Messages ──────────────────────────────────────────────────


def append_bot_message(
    space_id: str,
    *,
    role: str,
    content: str,
    quote: dict[str, Any] | None = None,
    revision_no: int | None = None,
    home: Path | None = None,
) -> dict[str, Any]:
    now = utc_now_iso()
    msg_id = f"bmsg_{uuid.uuid4().hex[:12]}"
    with connect(home) as conn:
        conn.execute(
            """
            INSERT INTO study_space_bot_messages (
                msg_id, space_id, role, content, quote_json, revision_no, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                msg_id,
                space_id,
                role,
                content,
                json.dumps(quote, ensure_ascii=False) if quote else None,
                revision_no,
                now,
            ),
        )
        row = conn.execute(
            "SELECT * FROM study_space_bot_messages WHERE msg_id = ?", (msg_id,)
        ).fetchone()
        return _bot_msg_row_to_dict(row)


def list_bot_messages(space_id: str, *, limit: int = 80, home: Path | None = None) -> list[dict[str, Any]]:
    with connect(home) as conn:
        rows = conn.execute(
            """
            SELECT * FROM (
                SELECT rowid AS _rid, * FROM study_space_bot_messages
                WHERE space_id = ?
                ORDER BY created_at DESC, rowid DESC
                LIMIT ?
            ) sub ORDER BY created_at ASC, _rid ASC
            """,
            (space_id, max(1, min(200, int(limit)))),
        ).fetchall()
        return [_bot_msg_row_to_dict(r) for r in rows]


def clear_bot_messages(space_id: str, home: Path | None = None) -> int:
    with connect(home) as conn:
        cur = conn.execute("DELETE FROM study_space_bot_messages WHERE space_id = ?", (space_id,))
        return cur.rowcount


# ── Read-only Hermes state.db helpers ────────────────────────────────────


def _open_hermes_state_ro(home: Path | None = None) -> sqlite3.Connection | None:
    state_file = resolve_hermes_home(home) / "state.db"
    if not state_file.is_file():
        return None
    try:
        conn = sqlite3.connect(f"file:{state_file}?mode=ro", uri=True, timeout=3.0)
        conn.row_factory = sqlite3.Row
        return conn
    except Exception:
        return None


def read_hermes_sessions_meta(session_ids: list[str], home: Path | None = None) -> dict[str, dict[str, Any]]:
    if not session_ids:
        return {}
    conn = _open_hermes_state_ro(home)
    if conn is None:
        return {}
    try:
        out: dict[str, dict[str, Any]] = {}
        chunk_size = 400
        for idx in range(0, len(session_ids), chunk_size):
            batch = session_ids[idx : idx + chunk_size]
            placeholders = ",".join("?" for _ in batch)
            rows = conn.execute(
                f"SELECT id, title, model, source, message_count, started_at FROM sessions WHERE id IN ({placeholders})",
                batch,
            ).fetchall()
            for r in rows:
                out[r["id"]] = dict(r)
        return out
    except Exception:
        return {}
    finally:
        conn.close()


def list_recent_hermes_sessions(*, limit: int = 40, home: Path | None = None) -> list[dict[str, Any]]:
    conn = _open_hermes_state_ro(home)
    if conn is None:
        return []
    try:
        rows = conn.execute(
            """
            SELECT id, title, model, source, message_count, started_at, last_activity_at
            FROM sessions
            WHERE COALESCE(hidden, 0) = 0 AND COALESCE(archived, 0) = 0
              AND source NOT IN ('cron', 'tool', 'subagent')
            ORDER BY COALESCE(last_activity_at, started_at) DESC
            LIMIT ?
            """,
            (max(1, min(100, int(limit))),),
        ).fetchall()
        return [dict(r) for r in rows]
    except Exception:
        return []
    finally:
        conn.close()


def read_hermes_session_messages(
    session_id: str,
    *,
    offset: int = 0,
    limit: int = 60,
    home: Path | None = None,
) -> tuple[list[dict[str, Any]], int]:
    """Read user/assistant messages from Hermes state.db (read-only)."""
    conn = _open_hermes_state_ro(home)
    if conn is None:
        return [], 0
    try:
        total_row = conn.execute(
            "SELECT COUNT(*) AS cnt FROM messages WHERE session_id = ? AND role IN ('user', 'assistant')",
            (session_id,),
        ).fetchone()
        total = int(total_row["cnt"]) if total_row else 0
        rows = conn.execute(
            """
            SELECT id, role, content, timestamp
            FROM messages
            WHERE session_id = ? AND role IN ('user', 'assistant')
            ORDER BY id ASC
            LIMIT ? OFFSET ?
            """,
            (session_id, max(1, min(200, int(limit))), max(0, int(offset))),
        ).fetchall()
        out: list[dict[str, Any]] = []
        for r in rows:
            content = r["content"]
            if isinstance(content, str) and content.startswith("["):
                parsed = _json_loads(content, None)
                if isinstance(parsed, list):
                    parts = [
                        p.get("text", "") if isinstance(p, dict) else str(p)
                        for p in parsed
                    ]
                    content = "\n".join(x for x in parts if x).strip()
            out.append({"id": r["id"], "role": r["role"], "content": str(content or "")})
        return out, total
    except Exception:
        return [], 0
    finally:
        conn.close()
