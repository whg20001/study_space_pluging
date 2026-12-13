"""Hermes LLM bridge, PDF page AI analysis, and debounced background Digest worker."""

from __future__ import annotations

import logging
import threading
from pathlib import Path
from typing import Any, Callable

try:
    from . import evolution, extractor, store
    from .paths import resolve_hermes_home
except ImportError:
    import evolution  # type: ignore[no-redef]
    import extractor  # type: ignore[no-redef]
    import store  # type: ignore[no-redef]
    from paths import resolve_hermes_home  # type: ignore[no-redef]

logger = logging.getLogger("hermes.plugin.study_spaces.digest")

_LLM_OVERRIDE: Callable[[list[dict[str, Any]], dict[str, Any]], str] | None = None
_PLUGIN_LLM: Any = None
_SPACE_LOCKS_GUARD = threading.Lock()
_SPACE_LOCKS: dict[str, threading.Lock] = {}
_WORKERS_GUARD = threading.Lock()
_WORKERS: dict[str, "_ProfileDigestWorker"] = {}


def set_llm_override(fn: Callable[[list[dict[str, Any]], dict[str, Any]], str] | None) -> None:
    """Register a deterministic LLM handler for unit tests."""
    global _LLM_OVERRIDE
    _LLM_OVERRIDE = fn


def set_plugin_llm(llm: Any) -> None:
    """Bind Hermes's public ctx.llm (agent.plugin_llm.PluginLlm) facade."""
    global _PLUGIN_LLM
    _PLUGIN_LLM = llm


def _space_lock(space_id: str) -> threading.Lock:
    with _SPACE_LOCKS_GUARD:
        lock = _SPACE_LOCKS.get(space_id)
        if lock is None:
            lock = threading.Lock()
            _SPACE_LOCKS[space_id] = lock
        return lock


def _extract_llm_content(resp: Any) -> str:
    if resp is None:
        raise RuntimeError("Hermes auxiliary LLM returned None (provider not configured or unavailable)")
    if isinstance(resp, str):
        return resp.strip()
    choices = getattr(resp, "choices", None)
    if not choices:
        raise RuntimeError("LLM response contained no choices")
    msg = getattr(choices[0], "message", None)
    content = getattr(msg, "content", None)
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, dict) and item.get("text"):
                parts.append(str(item["text"]))
            elif isinstance(item, str):
                parts.append(item)
        return "\n".join(parts).strip()
    return str(content or "").strip()


def call_hermes_llm(
    messages: list[dict[str, Any]],
    *,
    space_id: str = "global",
    temperature: float = 0.2,
    max_tokens: int = 4096,
    timeout: int = 120,
) -> str:
    """Call Hermes's configured model through the public agent.plugin_llm.PluginLlm facade."""
    if _LLM_OVERRIDE is not None:
        return _LLM_OVERRIDE(
            messages,
            {
                "space_id": space_id,
                "temperature": temperature,
                "max_tokens": max_tokens,
                "timeout": timeout,
            },
        )

    llm = _PLUGIN_LLM
    if llm is None:
        from agent.plugin_llm import PluginLlm

        llm = PluginLlm(plugin_id="study-spaces")

    result = llm.complete(
        messages,
        temperature=temperature,
        max_tokens=max_tokens,
        timeout=float(timeout),
        purpose=f"study_spaces:{space_id}",
    )
    if hasattr(result, "text") and isinstance(result.text, str):
        return result.text.strip()
    return _extract_llm_content(result)


def analyze_material_page(
    space_id: str,
    material_id: str,
    page: int,
    *,
    force: bool = False,
    prompt: str | None = None,
    save_to_wiki: bool = False,
    home: Path | None = None,
) -> dict[str, Any]:
    """Run AI close-reading on a material page (multimodal image + text, with text fallback)."""
    space = store.get_space(space_id, home=home)
    if not space:
        raise KeyError(f"Space not found: {space_id}")
    material = store.get_material(space_id, material_id, home=home)
    if not material:
        raise KeyError(f"Material not found: {material_id}")
    page_no = max(1, int(page))
    max_pages = int(material.get("page_count") or 1)
    if page_no > max(1, max_pages):
        raise ValueError(f"Page {page_no} out of range (1..{max_pages})")

    anchor = f"[mat:{material_id}#p{page_no}]"
    cached_text = None if (force or prompt) else extractor.get_cached_page_analysis(
        space_id, material, page_no, home=home
    )

    if cached_text is not None:
        analysis = cached_text
        from_cache = True
    else:
        page_text = extractor.read_extracted_page_text(space_id, material, page_no, home=home)
        data_url: str | None = None
        try:
            _, data_url, _ = extractor.render_material_page_image(space_id, material, page_no, home=home)
        except Exception as exc:
            logger.debug("Page image render unavailable for %s p%s: %s", material_id, page_no, exc)

        sys_prompt = (
            "你是学习空间资料精读助教。请结合给定页面的图像和/或提取文本，输出结构化、准确的中文精读笔记：\n"
            "1. **核心要点**（3-6 条）\n"
            "2. **关键概念 / 公式 / 图表解读**（如有公式使用标准 LaTeX，如有图表请解读其传达的结论）\n"
            "3. **思考题 / 易错点**（1-3 条）\n"
            f"请在合适处保留资料锚点 `{anchor}`。"
        )
        user_instr = (
            f"学习空间：{space['name']}\n"
            f"资料：{material['original_name']}（第 {page_no}/{max_pages} 页，锚点 {anchor}）\n"
        )
        if prompt and prompt.strip():
            user_instr += f"用户重点问题：{prompt.strip()}\n"
        if page_text.strip():
            user_instr += f"\n--- 提取文本 ---\n{page_text[:10000]}\n"
        elif not data_url:
            user_instr += "\n（该页未能提取到文本或渲染图像，请基于文件名和已知上下文给出说明。）"

        if data_url:
            mm_messages: list[dict[str, Any]] = [
                {"role": "system", "content": sys_prompt},
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": user_instr},
                        {"type": "image_url", "image_url": {"url": data_url}},
                    ],
                },
            ]
            try:
                analysis = call_hermes_llm(mm_messages, space_id=space_id, temperature=0.2, max_tokens=2048)
            except Exception as exc:
                logger.warning("Multimodal page analysis failed, falling back to text-only: %s", exc)
                txt_messages = [
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": user_instr},
                ]
                analysis = call_hermes_llm(txt_messages, space_id=space_id, temperature=0.2, max_tokens=2048)
        else:
            txt_messages = [
                {"role": "system", "content": sys_prompt},
                {"role": "user", "content": user_instr},
            ]
            analysis = call_hermes_llm(txt_messages, space_id=space_id, temperature=0.2, max_tokens=2048)

        if not prompt:
            extractor.save_cached_page_analysis(space_id, material, page_no, analysis, home=home)
        from_cache = False

    revision = None
    if save_to_wiki and analysis.strip():
        wiki_rel = f"wiki/materials/{material_id}.md"
        existing = evolution.read_wiki_file(space_id, wiki_rel, home=home)
        header = f"# 资料精读：{material['original_name']}\n\n"
        section = f"\n## 第 {page_no} 页 {anchor}\n\n{analysis.strip()}\n"
        new_content = (existing.rstrip() + "\n" + section) if existing else (header + section.lstrip())
        revision = evolution.apply_evolution_ops(
            space_id,
            file_ops=[{"path": wiki_rel, "op": "upsert", "content": new_content}],
            trigger_kind="material_upload",
            summary=f"沉淀资料精读：{material['original_name']} 第 {page_no} 页",
            source_refs=[{"type": "material_page", "id": material_id, "page": page_no, "anchor": anchor}],
            home=home,
        )

    return {
        "material_id": material_id,
        "page": page_no,
        "anchor": anchor,
        "analysis": analysis,
        "cached": from_cache,
        "revision": revision,
    }


def _collect_digest_inputs(
    space_id: str,
    *,
    trigger_kind: str,
    session_ids: list[str] | None,
    material_ids: list[str] | None,
    home: Path | None,
) -> tuple[str, list[dict[str, Any]], list[dict[str, Any]]]:
    """Gather incremental session transcripts and material excerpts for Digest."""
    bound_sessions = store.list_space_sessions(space_id, home=home)
    if session_ids is not None:
        target_set = set(session_ids)
        selected_sessions = [s for s in bound_sessions if s["hermes_session_id"] in target_set]
    elif trigger_kind == "session_idle":
        selected_sessions = [s for s in bound_sessions if s.get("pending_user_turns", 0) > 0]
    else:
        pending = [s for s in bound_sessions if s.get("pending_user_turns", 0) > 0]
        selected_sessions = pending if pending else bound_sessions[:5]

    transcript_parts: list[str] = []
    source_refs: list[dict[str, Any]] = []
    session_msg_totals: list[dict[str, Any]] = []
    budget = 16_000

    for s in selected_sessions:
        sid = s["hermes_session_id"]
        offset = int(s.get("last_digested_msg_count") or 0)
        start = offset
        msgs, total = store.read_hermes_session_messages(sid, offset=offset, limit=60, home=home)
        if not msgs and total > 0 and trigger_kind == "manual":
            # Manual re-digest: sample the latest 24 messages
            start = max(0, total - 24)
            msgs, total = store.read_hermes_session_messages(sid, offset=start, limit=24, home=home)
        if not msgs:
            continue
        title = s.get("title_override") or s.get("hermes_title") or sid
        block = f"### 会话 {sid}（{title[:200]}，共 {total} 条消息）"
        processed = 0
        for m in msgs:
            role_label = "用户" if m["role"] == "user" else "助手"
            line = f"\n- **{role_label}**：{m['content'].strip()[:1200]}"
            if len(block) + len(line) > budget:
                break
            block += line
            processed += 1
        if not processed:
            break
        budget -= len(block)
        transcript_parts.append(block)
        cursor = max(offset, start + processed)
        source_refs.append({"type": "session", "id": sid, "label": title, "msg_count": cursor})
        session_msg_totals.append({
            'hermes_session_id': sid, 'start_offset': offset, 'msg_count': cursor,
            'consumed_turns': s.get('pending_user_turns', 0), 'has_more': cursor < total,
        })
        if budget <= 400:
            break

    materials = store.list_materials(space_id, home=home)
    if material_ids is not None:
        mat_set = set(material_ids)
        selected_mats = [m for m in materials if m["material_id"] in mat_set]
    else:
        selected_mats = materials[:6]

    mat_parts: list[str] = []
    for m in selected_mats:
        p1 = extractor.read_extracted_page_text(space_id, m, 1, home=home)[:1500]
        outline_titles = ", ".join(item.get("title", "") for item in (m.get("outline") or [])[:12])
        mat_parts.append(
            f"### 资料 [mat:{m['material_id']}] {m['original_name']} ({m['kind']}, pages={m.get('page_count')})\n"
            f"摘要：{m.get('summary', '')}\n"
            + (f"大纲：{outline_titles}\n" if outline_titles else "")
            + (f"首页摘录：\n{p1}\n" if p1.strip() else "")
        )
        if material_ids:
            source_refs.append({"type": "material", "id": m["material_id"], "label": m["original_name"]})

    sections: list[str] = []
    if transcript_parts:
        sections.append("## 待归纳会话记录\n\n" + "\n\n".join(transcript_parts))
    if mat_parts:
        sections.append("## 空间共享资料\n\n" + "\n\n".join(mat_parts))
    return "\n\n".join(sections), source_refs, session_msg_totals


def run_digest_job(
    space_id: str,
    *,
    trigger_kind: str = "manual",
    session_ids: list[str] | None = None,
    material_ids: list[str] | None = None,
    prompt: str | None = None,
    job_id: str | None = None,
    home: Path | None = None,
) -> dict[str, Any]:
    """Synchronously execute a Digest evolution cycle for a Study Space."""
    with _space_lock(space_id):
        try:
            space = store.get_space(space_id, home=home)
            if not space:
                raise KeyError(f"Space not found: {space_id}")

            digest_input, source_refs, session_msg_totals = _collect_digest_inputs(
                space_id,
                trigger_kind=trigger_kind,
                session_ids=session_ids,
                material_ids=material_ids,
                home=home,
            )
            if not digest_input.strip() and not (prompt and prompt.strip()):
                if job_id:
                    store.complete_digest_job(job_id, status="SUCCEEDED", result_rev=space["current_rev"], home=home)
                return {
                    "job_id": job_id,
                    "space_id": space_id,
                    "status": "SUCCEEDED",
                    "skipped": True,
                    "summary": "暂无新的会话消息或资料需要归纳",
                    "revision": None,
                }

            existing_files = evolution.list_wiki_files(space_id, home=home)
            index_md = evolution.read_wiki_file(space_id, "wiki/INDEX.md", home=home) or ""
            gaps_md = evolution.read_wiki_file(space_id, "wiki/gaps.md", home=home) or ""

            skill_rule = (
                "如果发现了可复用的解题套路、代码规范、复习模板或排查清单，可以创建/更新 `skills/<kebab-slug>/SKILL.md`（包含 `---\\nname: ...\\ndescription: ...\\n---` frontmatter）。"
                if space.get("auto_evolve_skills")
                else "本次不要修改 `skills/` 目录，仅更新 `wiki/**/*.md`。"
            )
            sys_prompt = (
                "你是学习空间知识库维护引擎（Digest Worker）。你的任务是将学习空间内的最新对话与资料增量归纳到结构化 Markdown Wiki 中。\n"
                "路径白名单：仅允许 `wiki/**/*.md` 与 `skills/<slug>/SKILL.md`。\n"
                f"{skill_rule}\n"
                "请务必保留已有正确知识（增量融合而非清空重写），更新 `wiki/INDEX.md` 的主题索引与 `wiki/gaps.md` 的知识盲区/待复习项，并按需创建专题文件 `wiki/<topic>.md`。\n"
                "输出格式：先用 1-3 句中文总结本次收获，然后输出一个 `<space_evolution_patch>` JSON 块：\n"
                "<space_evolution_patch>\n"
                "{\n"
                '  "summary": "简短修订说明（<=60字）",\n'
                '  "file_ops": [\n'
                '    {"path": "wiki/INDEX.md", "op": "upsert", "content": "..."},\n'
                '    {"path": "wiki/gaps.md", "op": "upsert", "content": "..."}\n'
                "  ],\n"
                '  "session_summaries": [\n'
                '    {"hermes_session_id": "<sid>", "summary": "一句话总结", "topic_tags": ["tag1", "tag2"]}\n'
                "  ]\n"
                "}\n"
                "</space_evolution_patch>"
            )

            user_prompt = (
                f"学习空间：{space['name']} ({space['space_id']})\n"
                f"说明：{space.get('description', '')}\n"
                f"现有文件：{', '.join(f['path'] for f in existing_files[:30])}\n\n"
                f"--- 当前 wiki/INDEX.md ---\n{index_md[:5000]}\n\n"
                f"--- 当前 wiki/gaps.md ---\n{gaps_md[:2500]}\n\n"
                f"{digest_input}\n"
            )
            if prompt and prompt.strip():
                user_prompt += f"\n## 用户补充归纳指令\n{prompt.strip()}\n"

            raw = call_hermes_llm(
                [
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                space_id=space_id,
                temperature=0.2,
                max_tokens=4096,
            )
            patch = evolution.parse_evolution_patch(raw)
            if not patch:
                raise ValueError('Missing or invalid digest patch')
            file_ops = list(patch['file_ops'])
            if any(not isinstance(op, dict) or not op.get('path') or
                   (op.get('op') != 'delete' and not str(op.get('content') or '').strip()) for op in file_ops):
                raise ValueError('Invalid digest file operation')
            if not space.get("auto_evolve_skills"):
                file_ops = [op for op in file_ops if not str(op.get("path", "")).startswith("skills/")]

            # Merge LLM session summaries with exact message totals read from state.db
            summary_by_sid: dict[str, dict[str, Any]] = {}
            for item in patch.get("session_summaries") or []:
                if isinstance(item, dict) and item.get("hermes_session_id"):
                    summary_by_sid[str(item["hermes_session_id"])] = item
            session_updates: list[dict[str, Any]] = []
            for sm in session_msg_totals:
                sid = sm["hermes_session_id"]
                llm_s = summary_by_sid.get(sid, {})
                if not file_ops and not str(llm_s.get('summary') or '').strip():
                    raise ValueError('No digest for the selected session')
                entry: dict[str, Any] = dict(sm)
                if llm_s.get("summary"):
                    entry["summary"] = str(llm_s["summary"])[:300]
                if isinstance(llm_s.get("topic_tags"), list):
                    entry["topic_tags"] = [str(t)[:40] for t in llm_s["topic_tags"][:8]]
                session_updates.append(entry)

            if not file_ops and not session_updates:
                raise ValueError('Empty digest result')
            summary = str(patch.get("summary") or "").strip() or evolution.strip_patch_markup(raw)[:120] or "空间自动归纳"
            rev = evolution.apply_evolution_ops(
                space_id,
                file_ops=file_ops,
                trigger_kind=trigger_kind,
                summary=summary,
                source_refs=source_refs,
                session_updates=session_updates,
                expected_rev=space['current_rev'],
                home=home,
            )
            if job_id:
                store.complete_digest_job(
                    job_id,
                    status="SUCCEEDED",
                    result_rev=int(rev.get("rev_no") or space["current_rev"]),
                    home=home,
                )
            return {
                "job_id": job_id,
                "space_id": space_id,
                "status": "SUCCEEDED",
                "summary": summary,
                "revision": rev,
            }
        except Exception as exc:
            logger.exception("Digest job failed for space %s: %s", space_id, exc)
            if job_id:
                store.complete_digest_job(job_id, status="FAILED", error_message=str(exc), home=home)
            raise


class _ProfileDigestWorker:
    """Single background worker thread bound to a specific HERMES_HOME profile."""

    def __init__(self, home: Path) -> None:
        self.home = home
        self._wake = threading.Event()
        self._started = False
        self._lock = threading.Lock()

    def ensure_started(self) -> None:
        with self._lock:
            if self._started:
                return
            self._started = True
            name = f"study-spaces-digest:{self.home.name}"
            try:
                from agent.memory_provider import spawn_context_thread

                spawn_context_thread(self._loop, name=name, daemon=True)
            except Exception:
                t = threading.Thread(target=self._loop, name=name, daemon=True)
                t.start()

    def kick(self) -> None:
        self.ensure_started()
        self._wake.set()

    def _loop(self) -> None:
        while True:
            self._wake.wait(timeout=10.0)
            self._wake.clear()
            while True:
                job = store.claim_next_due_digest_job(home=self.home)
                if not job:
                    break
                payload = job.get("payload") or {}
                try:
                    run_digest_job(
                        job["space_id"],
                        trigger_kind=job["trigger_kind"],
                        session_ids=payload.get("session_ids"),
                        material_ids=payload.get("material_ids"),
                        prompt=payload.get("prompt"),
                        job_id=job["job_id"],
                        home=self.home,
                    )
                except Exception:
                    # Already marked FAILED inside run_digest_job
                    pass


def _worker_for(home: Path | None = None) -> _ProfileDigestWorker:
    resolved = resolve_hermes_home(home)
    key = str(resolved)
    with _WORKERS_GUARD:
        worker = _WORKERS.get(key)
        if worker is None:
            worker = _ProfileDigestWorker(resolved)
            _WORKERS[key] = worker
        return worker


def schedule_idle_digest(
    space_id: str,
    *,
    session_id: str,
    delay_sec: int,
    start_worker: bool = True,
    home: Path | None = None,
) -> dict[str, Any]:
    job = store.enqueue_digest_job(
        space_id,
        trigger_kind="session_idle",
        coalesce_key=f"idle:{space_id}",
        payload={"session_ids": [session_id]},
        delay_sec=delay_sec,
        home=home,
    )
    if start_worker:
        _worker_for(home).kick()
    return job


def expedite_session_digest(
    space_id: str,
    *,
    session_id: str | None = None,
    start_worker: bool = True,
    home: Path | None = None,
) -> int:
    count = store.expedite_queued_jobs(space_id, coalesce_key=f"idle:{space_id}", home=home)
    if count == 0 and session_id:
        store.enqueue_digest_job(
            space_id,
            trigger_kind="session_idle",
            coalesce_key=f"idle:{space_id}",
            payload={"session_ids": [session_id]},
            delay_sec=0,
            home=home,
        )
        count = 1
    if count > 0 and start_worker:
        _worker_for(home).kick()
    return count


def enqueue_manual_digest(
    space_id: str,
    *,
    session_ids: list[str] | None = None,
    material_ids: list[str] | None = None,
    prompt: str | None = None,
    immediate: bool = False,
    home: Path | None = None,
) -> dict[str, Any]:
    job = store.enqueue_digest_job(
        space_id,
        trigger_kind="manual",
        coalesce_key=f"manual:{space_id}" if not prompt else "",
        payload={
            "session_ids": session_ids,
            "material_ids": material_ids,
            "prompt": prompt,
        },
        delay_sec=0,
        claim_immediately=immediate,
        home=home,
    )
    if immediate:
        return run_digest_job(
            space_id,
            trigger_kind="manual",
            session_ids=session_ids,
            material_ids=material_ids,
            prompt=prompt,
            job_id=job["job_id"],
            home=home,
        )
    _worker_for(home).kick()
    return {"job_id": job["job_id"], "space_id": space_id, "status": "QUEUED", "job": job}
