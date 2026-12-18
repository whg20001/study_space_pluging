"""Obsidian-style knowledge graph extraction for Study Spaces.

Extracts a typed node/edge graph for a study space from:
- Wiki markdown pages (`wiki/**/*.md`) and space skills (`skills/<slug>/SKILL.md`)
- Relative Markdown links (`[label](target.md)`), Obsidian `[[wikilinks]]`, and backticked paths
- Shared material citations (`[mat:<id>]` / `[mat:<id>#p<page>]`)
- Revision provenance (`source_refs` linking bound sessions / materials to updated Wiki/Skill pages)
- Topic tags (from bound session `topic_tags`, YAML frontmatter `tags`, and inline `#tags`)
- Unresolved `[[wikilink]]` targets (rendered as ghost nodes ready to create)
"""

from __future__ import annotations

import posixpath
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

try:
    from . import evolution, store
    from .paths import extract_skill_slug
except ImportError:
    import evolution  # type: ignore[no-redef]
    import store  # type: ignore[no-redef]
    from paths import extract_skill_slug  # type: ignore[no-redef]

_FRONTMATTER_RE = re.compile(r"^---\s*\n([\s\S]*?)\n---\s*\n?", re.MULTILINE)
_FENCED_CODE_RE = re.compile(r"```[\s\S]*?```", re.MULTILINE)
_INLINE_CODE_RE = re.compile(r"`([^`\n]+)`")
_MD_LINK_RE = re.compile(r"(?<!!)\[([^\]]+)\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
_WIKILINK_RE = re.compile(r"(?<!!)\[\[([^\]\n]+)\]\]")
_MAT_ANCHOR_RE = re.compile(r"\[mat:(mat_[a-zA-Z0-9_-]+)(?:#p(\d+))?\]")
_INTERNAL_PATH_RE = re.compile(r"\b((?:wiki|skills)/[a-zA-Z0-9_\-/]+\.md)\b")
_INLINE_TAG_RE = re.compile(r"(?:^|(?<=[\s,;(（]))#([A-Za-z\u4e00-\u9fff][A-Za-z0-9_\-/\u4e00-\u9fff]{1,39})\b")
_HEX_LITERAL_RE = re.compile(r"^[0-9a-fA-F]{3,8}$")

_EDGE_PRIORITY = {
    "wikilink": 5,
    "citation": 4,
    "digest": 3,
    "tag": 2,
    "mention": 1,
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _clean_doc_title(path: str, content: str) -> str:
    body = _FRONTMATTER_RE.sub("", content or "", count=1)
    for line in body.splitlines():
        s = line.strip()
        if s.startswith("# "):
            heading = s[2:].strip()
            if heading:
                return heading[:100]
    stem = Path(path).stem
    if stem.upper() == "SKILL":
        slug = extract_skill_slug(path)
        return slug or stem
    return stem


def _clean_doc_excerpt(content: str) -> str:
    body = _FRONTMATTER_RE.sub("", content or "", count=1)
    body = _FENCED_CODE_RE.sub("", body)
    for line in body.splitlines():
        s = line.strip()
        if not s or s.startswith("#") or s.startswith("---") or s.startswith("|"):
            continue
        s = re.sub(r"^>\s*", "", s)
        s = re.sub(r"^[-*+]\s+", "", s)
        s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)
        s = re.sub(r"\[\[([^\]|]+)\|([^\]]+)\]\]", r"\2", s)
        s = re.sub(r"\[\[([^\]]+)\]\]", r"\1", s)
        s = s.replace("**", "").replace("`", "").strip()
        if len(s) >= 4:
            return s[:160]
    return ""


def _clean_material_label(name: str) -> str:
    clean = re.sub(r"\.[a-zA-Z0-9]{1,8}$", "", name or "").strip()
    return (clean or name or "Material")[:90]


def _slugify_wiki(raw: str) -> str:
    cleaned = raw.strip().lower()
    cleaned = re.sub(r"^wiki/", "", cleaned)
    cleaned = re.sub(r"\.md$", "", cleaned)
    cleaned = re.sub(r"[^a-z0-9_\-/\u4e00-\u9fff]+", "-", cleaned).strip("-/")
    return cleaned or "note"


def _parse_frontmatter_tags(content: str) -> list[str]:
    fm = _FRONTMATTER_RE.match(content or "")
    if not fm:
        return []
    raw_fm = fm.group(1)
    tags: list[str] = []
    lines = raw_fm.splitlines()
    in_tags_list = False
    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue
        if stripped.lower().startswith("tags:"):
            rest = stripped.split(":", 1)[1].strip()
            if rest.startswith("[") and rest.endswith("]"):
                for item in rest[1:-1].split(","):
                    t = item.strip().strip('"').strip("'").lstrip("#")
                    if t:
                        tags.append(t)
                in_tags_list = False
            elif rest:
                for item in re.split(r"[,\s]+", rest):
                    t = item.strip().strip('"').strip("'").lstrip("#")
                    if t:
                        tags.append(t)
                in_tags_list = False
            else:
                in_tags_list = True
        elif in_tags_list:
            if stripped.startswith("- "):
                t = stripped[2:].strip().strip('"').strip("'").lstrip("#")
                if t:
                    tags.append(t)
            elif not line.startswith(" ") and not line.startswith("\t"):
                in_tags_list = False
    return tags


def _extract_inline_tags(content: str) -> list[str]:
    body = _FRONTMATTER_RE.sub("", content or "", count=1)
    body = _FENCED_CODE_RE.sub(" ", body)
    body = _INLINE_CODE_RE.sub(" ", body)
    body = _MD_LINK_RE.sub(" ", body)
    body = _MAT_ANCHOR_RE.sub(" ", body)
    tags: list[str] = []
    for line in body.splitlines():
        if line.lstrip().startswith("#"):
            # Skip markdown headings
            continue
        for match in _INLINE_TAG_RE.finditer(line):
            raw = match.group(1).strip()
            if not raw or _HEX_LITERAL_RE.match(raw):
                continue
            if re.match(r"^p\d+$", raw, re.IGNORECASE):
                continue
            tags.append(raw)
    return tags


def _resolve_relative_md_path(source_path: str, href: str) -> str | None:
    clean = (href or "").strip().split("#", 1)[0].split("?", 1)[0].strip()
    if not clean:
        return None
    low = clean.lower()
    if low.startswith(("http://", "https://", "mailto:", "tel:", "data:", "javascript:")):
        return None
    if clean.startswith("/"):
        norm = posixpath.normpath(clean.lstrip("/"))
    else:
        base_dir = posixpath.dirname(source_path)
        norm = posixpath.normpath(posixpath.join(base_dir, clean))
    if norm.startswith("..") or norm == ".":
        return None
    return norm


def build_space_graph(space_id: str, *, home: Path | None = None) -> dict[str, Any]:
    """Build an Obsidian-style typed knowledge graph for a Study Space."""
    space = store.get_space(space_id, home=home)
    if not space:
        raise KeyError(f"Study space not found: {space_id}")

    wiki_entries = evolution.list_wiki_files(space_id, home=home)
    skills = store.list_skills(space_id, home=home)
    materials = store.list_materials(space_id, home=home)
    sessions = store.list_space_sessions(space_id, home=home)
    revisions = store.list_revisions(space_id, limit=120, home=home)

    skills_by_slug = {sk["slug"]: sk for sk in skills}
    nodes: dict[str, dict[str, Any]] = {}
    path_to_node_id: dict[str, str] = {}
    stem_to_node_ids: dict[str, list[str]] = {}
    title_to_node_id: dict[str, str] = {}
    doc_contents: dict[str, tuple[str, str]] = {}  # node_id -> (rel_path, content)

    def _register_lookup(node_id: str, rel_path: str, label: str) -> None:
        path_to_node_id[rel_path.lower()] = node_id
        if rel_path.lower().endswith(".md"):
            path_to_node_id[rel_path[:-3].lower()] = node_id
        stem = Path(rel_path).stem.lower()
        if stem and stem != "skill":
            stem_to_node_ids.setdefault(stem, []).append(node_id)
        slug = extract_skill_slug(rel_path)
        if slug:
            stem_to_node_ids.setdefault(slug.lower(), []).append(node_id)
        if label:
            title_to_node_id[label.strip().lower()] = node_id

    # 1. Wiki & Skill nodes
    for entry in wiki_entries:
        rel_path = entry["path"]
        content = evolution.read_wiki_file(space_id, rel_path, home=home) or ""
        headings_count = sum(1 for ln in content.splitlines() if ln.lstrip().startswith("#"))
        excerpt = _clean_doc_excerpt(content)

        if entry["kind"] == "skill":
            slug = extract_skill_slug(rel_path) or Path(rel_path).parent.name
            sk = skills_by_slug.get(slug)
            node_id = f"skill:{slug}"
            label = (sk.get("title") if sk else None) or _clean_doc_title(rel_path, content)
            subtitle = (sk.get("description") if sk else None) or excerpt or rel_path
            nodes[node_id] = {
                "id": node_id,
                "kind": "skill",
                "label": label[:90],
                "subtitle": subtitle[:180],
                "target": {"type": "skill", "path": rel_path, "slug": slug},
                "degree": 0,
                "meta": {
                    "path": rel_path,
                    "slug": slug,
                    "enabled": bool(sk["enabled"]) if sk else True,
                    "promoted_skill_name": sk.get("promoted_skill_name") if sk else None,
                    "size_bytes": entry.get("size_bytes", 0),
                },
            }
            _register_lookup(node_id, rel_path, label)
            doc_contents[node_id] = (rel_path, content)
        else:
            node_id = f"wiki:{rel_path}"
            is_index = rel_path == "wiki/INDEX.md"
            label = _clean_doc_title(rel_path, content)
            nodes[node_id] = {
                "id": node_id,
                "kind": "wiki",
                "label": label[:90],
                "subtitle": excerpt or rel_path,
                "target": {"type": "wiki", "path": rel_path},
                "degree": 0,
                "meta": {
                    "path": rel_path,
                    "is_index": is_index,
                    "headings": headings_count,
                    "size_bytes": entry.get("size_bytes", 0),
                },
            }
            _register_lookup(node_id, rel_path, label)
            doc_contents[node_id] = (rel_path, content)

    # 2. Material nodes
    mat_ids_present: set[str] = set()
    for mat in materials:
        mid = mat["material_id"]
        mat_ids_present.add(mid)
        node_id = f"material:{mid}"
        label = _clean_material_label(mat.get("original_name") or mid)
        pages = mat.get("page_count")
        kind_tag = (mat.get("kind") or "file").upper()
        subtitle = mat.get("summary") or (f"{kind_tag} · {pages}p" if pages else kind_tag)
        nodes[node_id] = {
            "id": node_id,
            "kind": "material",
            "label": label,
            "subtitle": subtitle[:180],
            "target": {"type": "material", "material_id": mid, "page": 1},
            "degree": 0,
            "meta": {
                "material_id": mid,
                "original_name": mat.get("original_name"),
                "mat_kind": mat.get("kind"),
                "page_count": pages,
                "size_bytes": mat.get("size_bytes", 0),
            },
        }

    # 3. Bound Session nodes
    session_ids_present: set[str] = set()
    for sess in sessions:
        sid = sess["hermes_session_id"]
        session_ids_present.add(sid)
        node_id = f"session:{sid}"
        label = (sess.get("title_override") or sess.get("hermes_title") or sid)[:90]
        subtitle = sess.get("digest_summary") or f"{sess.get('hermes_source') or 'local'}"
        nodes[node_id] = {
            "id": node_id,
            "kind": "session",
            "label": label,
            "subtitle": subtitle[:180],
            "target": {"type": "session", "session_id": sid},
            "degree": 0,
            "meta": {
                "session_id": sid,
                "pinned": bool(sess.get("pinned")),
                "pending_user_turns": int(sess.get("pending_user_turns") or 0),
                "source": sess.get("hermes_source") or "local",
                "topic_tags": list(sess.get("topic_tags") or []),
            },
        }

    # Edge accumulator keyed by canonical (source, target) directed pair
    edges_map: dict[tuple[str, str], dict[str, Any]] = {}

    def _add_edge(src: str, dst: str, kind: str, *, weight: int = 1, label: str | None = None) -> None:
        if not src or not dst or src == dst:
            return
        if src not in nodes or dst not in nodes:
            return
        key = (src, dst)
        existing = edges_map.get(key)
        if existing is None:
            edges_map[key] = {
                "id": f"{src}->{dst}",
                "source": src,
                "target": dst,
                "kind": kind,
                "weight": max(1, int(weight)),
                **({"label": label} if label else {}),
            }
            return
        existing["weight"] = min(20, int(existing["weight"]) + max(1, int(weight)))
        if _EDGE_PRIORITY.get(kind, 0) > _EDGE_PRIORITY.get(existing["kind"], 0):
            existing["kind"] = kind
            if label:
                existing["label"] = label

    def _ensure_tag_node(raw_tag: str) -> str | None:
        clean = (raw_tag or "").strip().lstrip("#").strip()
        if not clean or len(clean) > 40:
            return None
        key = clean.lower()
        node_id = f"tag:{key}"
        if node_id not in nodes:
            nodes[node_id] = {
                "id": node_id,
                "kind": "tag",
                "label": f"#{clean}",
                "subtitle": clean,
                "target": {"type": "tag", "tag": clean},
                "degree": 0,
                "meta": {"tag": clean},
            }
        return node_id

    def _resolve_wikilink_target(source_path: str, raw_target: str) -> str | None:
        target = raw_target.split("|", 1)[0].split("#", 1)[0].strip()
        if not target:
            return None
        # Direct path match or relative resolution
        candidates: list[str] = []
        rel = _resolve_relative_md_path(source_path, target)
        if rel:
            candidates.append(rel.lower())
            if not rel.lower().endswith(".md"):
                candidates.append(f"{rel.lower()}.md")
        low = target.lower()
        candidates.extend([low, f"wiki/{low}", f"wiki/{low}.md", f"skills/{low}/skill.md"])
        for cand in candidates:
            hit = path_to_node_id.get(cand)
            if hit:
                return hit
        stem = Path(target).stem.lower()
        stem_hits = stem_to_node_ids.get(stem)
        if stem_hits:
            return stem_hits[0]
        title_hit = title_to_node_id.get(low)
        if title_hit:
            return title_hit
        return None

    # 4. Extract links, material citations, and tags from Wiki & Skill markdown
    for src_id, (rel_path, content) in doc_contents.items():
        # 4a. Markdown links `[text](href)`
        for match in _MD_LINK_RE.finditer(content):
            href = match.group(2)
            resolved = _resolve_relative_md_path(rel_path, href)
            if not resolved:
                continue
            dst_id = path_to_node_id.get(resolved.lower())
            if not dst_id and not resolved.lower().endswith(".md"):
                dst_id = path_to_node_id.get(f"{resolved.lower()}.md")
            if dst_id:
                _add_edge(src_id, dst_id, "wikilink")

        # 4b. Obsidian `[[wikilinks]]` (including unresolved ghost targets)
        for match in _WIKILINK_RE.finditer(content):
            raw = match.group(1).strip()
            if not raw:
                continue
            dst_id = _resolve_wikilink_target(rel_path, raw)
            if dst_id:
                _add_edge(src_id, dst_id, "wikilink")
            else:
                target_name = raw.split("|", 1)[0].split("#", 1)[0].strip()
                if target_name and not target_name.startswith(("http://", "https://")):
                    slug = _slugify_wiki(target_name)
                    ghost_id = f"unresolved:{slug}"
                    if ghost_id not in nodes:
                        nodes[ghost_id] = {
                            "id": ghost_id,
                            "kind": "unresolved",
                            "label": target_name[:80],
                            "subtitle": f"wiki/{slug}.md",
                            "target": {"type": "create_wiki", "slug": slug, "title": target_name[:80]},
                            "degree": 0,
                            "meta": {"slug": slug, "suggested_path": f"wiki/{slug}.md"},
                        }
                    _add_edge(src_id, ghost_id, "wikilink")

        # 4c. Inline backticked internal paths e.g. `wiki/gaps.md`, `skills/foo/SKILL.md`
        for match in _INTERNAL_PATH_RE.finditer(content):
            mentioned = match.group(1).lower()
            dst_id = path_to_node_id.get(mentioned)
            if dst_id:
                _add_edge(src_id, dst_id, "wikilink")

        # 4d. Material anchors `[mat:mat_xxx]` or `[mat:mat_xxx#p3]`
        mat_counts: dict[str, int] = {}
        for match in _MAT_ANCHOR_RE.finditer(content):
            mid = match.group(1)
            if mid in mat_ids_present:
                mat_counts[mid] = mat_counts.get(mid, 0) + 1
        for mid, cnt in mat_counts.items():
            _add_edge(src_id, f"material:{mid}", "citation", weight=cnt)

        # 4e. Frontmatter + inline tags
        doc_tags = _parse_frontmatter_tags(content) + _extract_inline_tags(content)
        seen_doc_tags: set[str] = set()
        for raw_tag in doc_tags:
            tag_id = _ensure_tag_node(raw_tag)
            if tag_id and tag_id not in seen_doc_tags:
                seen_doc_tags.add(tag_id)
                _add_edge(src_id, tag_id, "tag")

    # 5. Session tags + Revision provenance (`session/material -> wiki/skill`)
    for sess in sessions:
        sid = sess["hermes_session_id"]
        src_id = f"session:{sid}"
        for raw_tag in sess.get("topic_tags") or []:
            tag_id = _ensure_tag_node(str(raw_tag))
            if tag_id:
                _add_edge(src_id, tag_id, "tag")

    linked_sessions: set[str] = set()
    for rev in revisions:
        changed_node_ids: list[str] = []
        for ch in rev.get("changes") or []:
            cpath = str(ch.get("path") or "").lower()
            nid = path_to_node_id.get(cpath)
            if nid:
                changed_node_ids.append(nid)
        if not changed_node_ids:
            continue
        for ref in rev.get("source_refs") or []:
            if not isinstance(ref, dict):
                continue
            rtype = ref.get("type")
            rid = str(ref.get("id") or "")
            if rtype == "session" and rid in session_ids_present:
                src_id = f"session:{rid}"
                linked_sessions.add(rid)
                for dst_id in changed_node_ids:
                    _add_edge(src_id, dst_id, "digest")
            elif rtype == "material" and rid in mat_ids_present:
                src_id = f"material:{rid}"
                for dst_id in changed_node_ids:
                    _add_edge(src_id, dst_id, "citation")

    # Connect space hub (wiki/INDEX.md) to built-in gaps.md, bound sessions, and uncited materials
    index_node_id = path_to_node_id.get("wiki/index.md")
    if index_node_id:
        gaps_node_id = path_to_node_id.get("wiki/gaps.md")
        if gaps_node_id and (index_node_id, gaps_node_id) not in edges_map and (gaps_node_id, index_node_id) not in edges_map:
            _add_edge(index_node_id, gaps_node_id, "wikilink")

        for sess in sessions:
            sid = sess["hermes_session_id"]
            if sid not in linked_sessions:
                _add_edge(f"session:{sid}", index_node_id, "digest")

        cited_materials = {e["target"] for e in edges_map.values() if e["target"].startswith("material:")}
        cited_materials |= {e["source"] for e in edges_map.values() if e["source"].startswith("material:")}
        for mid in mat_ids_present:
            mat_nid = f"material:{mid}"
            if mat_nid not in cited_materials:
                _add_edge(index_node_id, mat_nid, "mention")

    # 6. Compute degrees & stats
    edges = list(edges_map.values())
    for edge in edges:
        nodes[edge["source"]]["degree"] += 1
        nodes[edge["target"]]["degree"] += 1

    kind_order = {"wiki": 0, "skill": 1, "material": 2, "session": 3, "tag": 4, "unresolved": 5}
    sorted_nodes = sorted(
        nodes.values(),
        key=lambda n: (
            0 if n.get("meta", {}).get("is_index") else 1,
            -int(n.get("degree", 0)),
            kind_order.get(n["kind"], 9),
            n["label"].lower(),
        ),
    )

    counts_by_kind: dict[str, int] = {}
    for n in sorted_nodes:
        k = n["kind"]
        counts_by_kind[k] = counts_by_kind.get(k, 0) + 1

    return {
        "space_id": space["space_id"],
        "space_name": space["name"],
        "current_rev": space["current_rev"],
        "generated_at": _now_iso(),
        "stats": {
            "total_nodes": len(sorted_nodes),
            "total_edges": len(edges),
            "counts_by_kind": counts_by_kind,
        },
        "nodes": sorted_nodes,
        "edges": edges,
    }
