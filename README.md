# Study Spaces (`study-spaces`) — Unified Hermes Agent + Desktop Plugin

Multi-session **Study Spaces** (学习空间) for [Hermes Agent](https://github.com/NousResearch/hermes-agent) and Hermes Desktop / Web App. Organize related chats (Web, Desktop, or Telegram), shared PDF/image/Markdown/code materials, a CAS-versioned Wiki with Diff & rollback, auto-evolving space skills, select-to-quote, and a retro pixel-art companion sidebar in one zero-dependency unified plugin.

## Features

- **Multi-Session Knowledge Spaces**: Group multiple Hermes sessions (including Telegram chats) into topic-scoped Study Spaces. Bound sessions automatically receive ephemeral `pre_llm_call` context (`wiki/INDEX.md`, enabled space skills, and shared material index) without polluting chat history.
- **Shared Materials & PDF Page Close-Reading**: Upload PDFs, images, Markdown, and code files (deduplicated via SHA-256 CAS). Automatically extracts outlines and per-page text, renders PDF pages on demand, and provides AI close-reading per page with `[mat:<id>#p<page>]` citations and optional one-click Wiki saving.
- **CAS-Versioned Wiki, Diff & Rollback**: Every edit (manual, `@Bot`, agent tool, or auto-digest) is validated against a strict path allowlist (`wiki/**/*.md`, `skills/<slug>/SKILL.md`), secret-redacted, stored in an immutable SHA-256 CAS, and recorded as revision `rN`. View collapsible revision summaries, expand full colored Unified Diffs, single-step **Revert**, or full-snapshot **Restore**.
- **Auto-Digest & Space Skill Promotion**: `post_llm_call` tracks pending turns and schedules a debounced idle background digest to incrementally consolidate discussions into Wiki notes and reusable `skills/<slug>/SKILL.md`. Promote any space skill into `<HERMES_HOME>/skills/study-spaces/<slug>/SKILL.md` for global availability across all Hermes sessions.
- **Native Select-to-Quote & Dynamic Island Indicator**:
  - Highlight text in any chat message to pop up a floating **`Add to chat | Ask in sidebar`** bubble right above the selection.
  - Queued quotes appear as a compact **`N quotes ×`** pill and are prepended cleanly via `COMPOSER_AREAS.middleware` on send.
  - Bound sessions display a minimal circular beaker badge inside the composer that expands smoothly on hover like a Dynamic Island to reveal **Space Panel** and **Digest**.
- **Animated Retro Pixel Companion Sidebar**:
  - Frameless 32×32 pixel-art study companion with 3 live animated action modules: **Idle** (listening to music), **Working** (typing at desk when `@Bot` or the bound main chat is busy), and **Organizing** (sorting books while Digest or material indexing runs).
  - Ships with 100% original MIT-licensed pixel sprites and includes a built-in **Custom Skin Uploader** (stored locally in `ctx.storage`) so you can upload your own PNG/WebP/GIF character sprites for Idle, Working, and Organizing states.
- **Bilingual UI (English-first + Chinese)**: Automatically follows Hermes Desktop / Web App locale (`en` default, full `zh` localization).

## Installation

### Install directly via Hermes CLI

```bash
hermes plugins install https://github.com/whg20001/study_space_pluging
hermes plugins enable study-spaces
```

Restart the Hermes gateway / desktop backend and reload Hermes Web App or Desktop.

### Prerequisites

- **Hermes Agent** `>= 0.21` (tested on `v1.0.2` / `v1.0.3`, Python 3.11+)
- **Zero extra Python packages required** (uses Python stdlib + Hermes's bundled `fastapi`, `pydantic`, `starlette`, and `Pillow`)
- Optional system binaries for PDF extraction and page image rendering: `pdfinfo`, `pdftotext`, `pdftoppm` (`poppler-utils` on Debian/Ubuntu, `poppler` via Homebrew on macOS). Markdown, code, text, and image materials work without poppler.

## Quick Start

1. Open **Study Spaces** from the left navigation rail (or press `⌘K` → *Open Study Spaces*) and create a space.
2. Open any chat and press **`⌘⌥S`** (`Ctrl+Alt+S`) or click **Study Space** in the bottom status bar to open the right companion sidebar and attach the current chat.
3. Hover the circular beaker icon in the chat composer to open the **Space Panel** or trigger **Digest**.
4. Highlight any text in a chat message to **Add to chat** or **Ask in sidebar**.
5. Click the pixel companion sprite to preview its 3 poses, or click the palette icon in the top-right corner of the sidebar to upload custom sprites.

## Agent Tools & Lifecycle Hooks

When enabled, Hermes gains the `study_spaces` toolset across Web, Desktop, and messaging platforms (e.g. Telegram):

| Tool | Description |
| --- | --- |
| `study_space_get_context` | Inspect the bound Study Space overview, Wiki files, shared materials, and skills |
| `study_space_read_wiki` | Read a `wiki/**/*.md` or `skills/<slug>/SKILL.md` file |
| `study_space_read_material` | Read extracted page text (up to 6 pages per call) by `material_id` |
| `study_space_apply_patch` | Atomically apply `file_ops` to Wiki/Skills with CAS revision tracking |
| `study_space_trigger_digest` | Enqueue or run a knowledge digest for the current Study Space |

Lifecycle hooks registered (all fail-open): `pre_llm_call`, `post_llm_call`, `on_session_end`.

## Behavior & Security Disclosures (Hermes Catalog Rule 13)

- **Local storage**: Creates `<HERMES_HOME>/study-spaces/` per active Hermes profile containing `study_spaces.db` (SQLite WAL), `cas/` (SHA-256 content-addressed blobs), and `spaces/<space_id>/`. Promoting a skill writes `<HERMES_HOME>/skills/study-spaces/<slug>/SKILL.md`.
- **Read-only session history access**: Reads `<HERMES_HOME>/state.db` in read-only mode (`?mode=ro`) to list attachable sessions and fetch incremental messages for bound sessions during Digest. Never writes to `state.db`.
- **Model calls**: Uses Hermes's public `ctx.llm` (`agent.plugin_llm.PluginLlm`) facade against the user's configured model/auth for Space `@Bot`, PDF page AI analysis, and knowledge Digest. Never reads `.env`, `auth.json`, or raw API keys.
- **Local CLI subprocesses**: When a user uploads or previews a PDF, invokes local `pdfinfo`, `pdftotext`, and `pdftoppm` with argument arrays (`shell=False`, 25 s timeout).
- **Background worker**: Spawns a per-profile daemon thread (`agent.memory_provider.spawn_context_thread`) when auto-digest jobs are queued to process idle digests asynchronously.
- **Filesystem & secret safety**: Enforces strict path traversal & symlink checks, confines evolution writes to `wiki/**/*.md` and `skills/<slug>/SKILL.md` (max 256 KB/file), redacts common token/key patterns before writing, and relies on Hermes's built-in dashboard authentication for all `/api/plugins/study-spaces/*` endpoints.
- **No external telemetry or self-updating code**: Makes zero third-party network calls outside the user's configured Hermes LLM provider.

## Development & Building

```bash
# Run Python backend unit tests
python3 -m unittest discover -s tests -v

# Rebuild desktop/plugin.js from TypeScript / React TSX sources
cd desktop
npm install
npm run check

# Validate against Hermes plugin admission checks
hermes plugins validate .
```

## License

[MIT](LICENSE)
