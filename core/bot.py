"""Dedicated Space @Bot assistant with persistent history, quote support, and Wiki patch commit."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

try:
    from . import digest, evolution, store
except ImportError:
    import digest  # type: ignore[no-redef]
    import evolution  # type: ignore[no-redef]
    import store  # type: ignore[no-redef]

logger = logging.getLogger("hermes.plugin.study_spaces.bot")

_DEFAULT_PERSONA = (
    "你是该学习空间的专属助教与知识库管家（@Bot）。"
    "你熟悉本空间的 Wiki 知识库、已上传的共享资料和技能规范。"
    "回答问题时做到准确、简洁、结构清晰，使用标准 Markdown 与 LaTeX 公式；"
    "引用资料时标注 `[mat:<material_id>#p<页码>]`。"
)


def _format_quote_prefix(quote: dict[str, Any] | None) -> str:
    if not quote or not isinstance(quote, dict):
        return ""
    text = str(quote.get("text") or "").strip()
    if not text:
        return ""
    label = str(quote.get("source_label") or quote.get("source_session_id") or "引用片段").strip()
    quoted_lines = "\n".join(f"> {line}" for line in text[:2500].splitlines())
    return f"[用户引用自 {label}]\n{quoted_lines}\n\n"


def chat_with_space_bot(
    space_id: str,
    message: str,
    *,
    quote: dict[str, Any] | None = None,
    home: Path | None = None,
) -> dict[str, Any]:
    """Send a user turn to the Space @Bot, optionally applying an emitted evolution patch."""
    space = store.get_space(space_id, home=home)
    if not space:
        raise KeyError(f"Space not found: {space_id}")
    clean_msg = (message or "").strip()
    if not clean_msg:
        raise ValueError("message is required")

    # Fetch recent history BEFORE appending current turn so we control formatting cleanly
    recent = store.list_bot_messages(space_id, limit=16, home=home)
    user_msg = store.append_bot_message(
        space_id,
        role="user",
        content=clean_msg,
        quote=quote,
        home=home,
    )

    persona = space.get("bot_persona") or _DEFAULT_PERSONA
    context_block = evolution.build_space_prompt_context(space_id, max_chars=8000, home=home)
    system_prompt = (
        f"{persona}\n\n"
        f"{context_block}\n\n"
        "【知识库修改能力】\n"
        "当用户要求你「记录、沉淀、整理、补充 Wiki、更新知识盲区、编写/演化空间技能」时，\n"
        "先在正文中清晰回答用户，然后在回复末尾附带一个 `<space_evolution_patch>` JSON 块：\n"
        "<space_evolution_patch>\n"
        '{"summary": "简短改动说明", "file_ops": [{"path": "wiki/INDEX.md", "op": "upsert", "content": "..."}]}\n'
        "</space_evolution_patch>\n"
        "仅允许写入 `wiki/**/*.md` 或 `skills/<slug>/SKILL.md`；如果是纯问答、无需修改知识库，则不要输出该标签。"
    )

    llm_messages: list[dict[str, Any]] = [{"role": "system", "content": system_prompt}]
    for m in recent:
        prefix = _format_quote_prefix(m.get("quote")) if m["role"] == "user" else ""
        llm_messages.append({"role": m["role"], "content": prefix + m["content"]})
    llm_messages.append({"role": "user", "content": _format_quote_prefix(quote) + clean_msg})

    raw_reply = digest.call_hermes_llm(
        llm_messages,
        space_id=space_id,
        temperature=0.3,
        max_tokens=4096,
    )

    patch = evolution.parse_evolution_patch(raw_reply, explicit_only=True)
    revision: dict[str, Any] | None = None
    patch_error: str | None = None
    if patch and patch.get("file_ops"):
        try:
            raw_ops = list(patch["file_ops"])[:20]
            if not space.get("auto_evolve_skills"):
                raw_ops = [
                    op for op in raw_ops
                    if isinstance(op, dict) and not str(op.get("path", "")).strip().lstrip("./").startswith("skills/")
                ]
            if any(
                not isinstance(op, dict)
                or not str(op.get("path") or "").strip()
                or (str(op.get("op") or "upsert").lower() != "delete" and not str(op.get("content") or "").strip())
                for op in raw_ops
            ):
                raise ValueError("Invalid file_ops entry in @Bot patch")
            if raw_ops:
                revision = evolution.apply_evolution_ops(
                    space_id,
                    file_ops=raw_ops,
                    trigger_kind="bot_chat",
                    expected_rev=space["current_rev"],
                    summary=str(patch.get("summary") or "空间 @Bot 更新知识库")[:200],
                    source_refs=[{"type": "bot_chat", "id": user_msg["msg_id"]}],
                    home=home,
                )
        except Exception as exc:
            logger.warning("Space bot patch rejected for %s: %s", space_id, exc)
            patch_error = str(exc)

    visible_reply = evolution.strip_patch_markup(raw_reply, explicit_only=True)
    if not visible_reply and revision:
        visible_reply = f"已更新空间知识库（修订 `r{revision['rev_no']}`）：{revision.get('summary', '')}"
    elif not visible_reply:
        visible_reply = "（已完成处理）"
    if patch_error:
        visible_reply += f"\n\n> ⚠️ 知识库补丁未应用：{patch_error}"

    rev_no = int(revision["rev_no"]) if revision and revision.get("rev_no") else None
    assistant_msg = store.append_bot_message(
        space_id,
        role="assistant",
        content=visible_reply,
        revision_no=rev_no,
        home=home,
    )
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
        "revision": revision,
    }
