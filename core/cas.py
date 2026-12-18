"""Content-addressed storage (CAS), atomic writes, diffs, and secret redaction."""

from __future__ import annotations

import difflib
import hashlib
import os
import re
import tempfile
from pathlib import Path

MAX_EVOLUTION_FILE_BYTES = 256 * 1024
MAX_WIKI_INDEX_CHARS = 6_000
MAX_DIFF_PREVIEW_CHARS = 8_000
MAX_MATERIAL_BYTES = 50 * 1024 * 1024

_SECRET_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"-----BEGIN [A-Z0-9 ]{1,32} PRIVATE KEY-----[\s\S]+?-----END [A-Z0-9 ]{1,32} PRIVATE KEY-----"), "[REDACTED_PRIVATE_KEY]"),
    (re.compile(r"\b(sk-[A-Za-z0-9_-]{20,})\b"), "[REDACTED_API_KEY]"),
    (re.compile(r"\b(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b"), "[REDACTED_GITHUB_TOKEN]"),
    (re.compile(r"\b(glpat-[A-Za-z0-9_-]{20,})\b"), "[REDACTED_GITLAB_TOKEN]"),
    (re.compile(r"\b(hf_[A-Za-z0-9]{20,})\b"), "[REDACTED_HF_TOKEN]"),
    (re.compile(r"\b((?:AKIA|ASIA)[0-9A-Z]{16})\b"), "[REDACTED_AWS_KEY]"),
    (re.compile(r"\b(xox[baprs]-[A-Za-z0-9-]{16,})\b"), "[REDACTED_SLACK_TOKEN]"),
    (re.compile(r"\b(AIza[0-9A-Za-z_-]{30,})\b"), "[REDACTED_GOOGLE_KEY]"),
    (re.compile(r"(?i)(authorization\s*:\s*(?:bearer|basic)\s+)[A-Za-z0-9._~+/=-]{12,}"), r"\1[REDACTED_TOKEN]"),
)


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_text(text: str) -> str:
    return sha256_bytes(text.encode("utf-8"))


def redact_sensitive_text(text: str) -> str:
    if not text:
        return text
    out = text
    for pattern, repl in _SECRET_PATTERNS:
        out = pattern.sub(repl, out)
    return out


def write_file_atomic(target: Path, data: bytes | str) -> None:
    """Atomically write ``data`` to ``target`` via a sibling temp file + os.replace."""
    target.parent.mkdir(parents=True, exist_ok=True)
    raw = data.encode("utf-8") if isinstance(data, str) else data
    fd, tmp_name = tempfile.mkstemp(prefix=".tmp-", dir=str(target.parent))
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(raw)
            fh.flush()
        os.replace(tmp_name, target)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


def _cas_object_path(cas_root: Path, digest: str) -> Path:
    if not re.fullmatch(r"[0-9a-f]{64}", digest or ""):
        raise ValueError(f"Invalid sha256 digest: {digest!r}")
    return cas_root / digest[:2] / digest


def put_cas_bytes(cas_root: Path, data: bytes) -> str:
    digest = sha256_bytes(data)
    obj_path = _cas_object_path(cas_root, digest)
    if not obj_path.exists():
        write_file_atomic(obj_path, data)
    return digest


def put_cas_text(cas_root: Path, text: str) -> str:
    return put_cas_bytes(cas_root, text.encode("utf-8"))


def read_cas_bytes(cas_root: Path, digest: str | None) -> bytes | None:
    if not digest:
        return None
    obj_path = _cas_object_path(cas_root, digest)
    if not obj_path.is_file():
        return None
    return obj_path.read_bytes()


def read_cas_text(cas_root: Path, digest: str | None) -> str | None:
    raw = read_cas_bytes(cas_root, digest)
    if raw is None:
        return None
    return raw.decode("utf-8", errors="replace")


def build_unified_diff(rel_path: str, before: str | None, after: str | None, *, max_chars: int = MAX_DIFF_PREVIEW_CHARS) -> str:
    before_lines = (before or "").splitlines(keepends=True)
    after_lines = (after or "").splitlines(keepends=True)
    diff_iter = difflib.unified_diff(
        before_lines,
        after_lines,
        fromfile=f"a/{rel_path}" if before is not None else "/dev/null",
        tofile=f"b/{rel_path}" if after is not None else "/dev/null",
        n=3,
    )
    diff_text = "".join(diff_iter)
    if len(diff_text) > max_chars:
        return diff_text[:max_chars] + "\n... (diff truncated)\n"
    return diff_text
