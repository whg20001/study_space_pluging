![Study Spaces — Unified Hermes Agent + Desktop Plugin](docs/banner.png)

# Study Spaces (`study-spaces`)

**Unified Hermes Agent + Desktop / Web App Plugin**

Multi-session **Study Spaces** (学习空间) for [Hermes Agent](https://github.com/NousResearch/hermes-agent) and Hermes Desktop / Web App. Unify related chats (Web, Desktop, or Telegram), a bookshelf of shared PDF/image/Markdown/code materials with modal close-reading, a CAS-versioned Wiki with Diff & rollback, auto-evolving space skills, select-to-quote, Dynamic Island composer badge, and a retro pixel-art companion sidebar — all in one zero-dependency plugin.

## Showcase

### Main Chat with Dynamic Island Badge & Pixel Companion Sidebar

Attach any Hermes chat to a Study Space to inject its live Wiki context automatically. Hover the circular beaker icon inside the composer to expand **Space Panel** and **Digest**, or highlight any message text to **Add to chat** or **Ask in sidebar**.

![Study Spaces — Main Chat with Dynamic Island Badge and Pixel Companion Sidebar](docs/images/chat-companion.jpg)

### Multi-Session Workbench — Wiki, Space Skills & Revision History

Group multiple Hermes sessions into a topic-scoped Study Space. Bound chats are automatically summarized into a CAS-versioned Wiki (`wiki/INDEX.md`, topic notes, gap trackers) and reusable Space Skills (`skills/<slug>/SKILL.md`), with full Unified Diff inspection and one-click rollback.

![Study Space Workbench — Bound Chats, Wiki, Skills, Revisions, and Companion Sidebar](docs/images/wiki-workbench.jpg)

### Bookshelf Materials & Modal Document Close-Reading

Upload PDFs, images, Markdown, or code via a clean Portal modal and browse them in a visual bookshelf grid with real page-1 covers. Click any material to open the frosted-glass reader modal with keyboard pagination (`←`/`→`), outline navigation, extracted text toggle, **Quote to Chat**, **Ask Companion**, and on-demand **AI Close-Reading**.

| Bookshelf Grid — Real PDF/image & typographic covers | Modal Reader — Original page view, Outline, Quote & AI Notes |
| :---: | :---: |
| ![Study Spaces Bookshelf Materials Grid](docs/images/materials-bookshelf.jpg) | ![Modal PDF & Material Reader Overlay](docs/images/reader-modal.jpg) |

### Animated Retro Pixel Companion (3 Action Modules + Custom Skins)

Your study companion lives framelessly in the right sidebar and animates in real time across 3 action modules (**Idle**, **Working**, **Organizing**). Ships with original MIT-licensed 32×32 pixel sprites, plus a built-in **Custom Skin Uploader** so you can drop in your own PNG/WebP/GIF character sprites locally.

![Animated 3-Pose Pixel Companion — Idle, Working, Organizing](docs/images/companion-sprites.gif)

## Features

- **Multi-Session Knowledge Spaces**: Group multiple Hermes sessions (including Telegram chats) into topic-scoped Study Spaces. Bound sessions automatically receive ephemeral `pre_llm_call` context (`wiki/INDEX.md`, enabled space skills, and shared material index) without polluting chat history.
- **Bookshelf Materials & Modal PDF Close-Reading**: Upload PDFs, images, Markdown, and code files (deduplicated via SHA-256 CAS). Browse uploads in a responsive bookshelf grid with real rendered page-1 covers; click any item to inspect the original document inside a frosted-glass modal reader with outline navigation, keyboard pagination, `[mat:<id>#p<page>]` citations, and per-page AI close-reading with optional one-click Wiki saving.
- **CAS-Versioned Wiki, Diff & Rollback**: Every edit (manual, `@Bot`, agent tool, or auto-digest) is validated against a strict path allowlist (`wiki/**/*.md`, `skills/<slug>/SKILL.md`), secret-redacted, stored in an immutable SHA-256 CAS, and recorded as revision `rN`. View collapsible revision summaries, expand full colored Unified Diffs, single-step **Revert**, or full-snapshot **Restore**.
- **Interactive Knowledge Graph (Obsidian Style)**: Visualize Wiki pages, shared materials, skills, bound chats, tags, and unresolved `[[wikilinks]]` in a 60fps force-directed canvas graph with spotlight hover, search, 1/2-hop Local Graph filtering, adjustable physics sliders, and click-to-jump navigation.
- **Auto-Digest & Space Skill Promotion**: `post_llm_call` tracks pending turns and schedules a debounced idle background digest to incrementally consolidate discussions into Wiki notes and reusable `skills/<slug>/SKILL.md`. Promote any space skill into `<HERMES_HOME>/skills/study-spaces/<slug>/SKILL.md` for global availability across all Hermes sessions.
- **Native Select-to-Quote, Sidebar Session Menu & Dynamic Island Indicator**:
  - Highlight text in main chat, Space `@Bot`, Wiki pages, or the Material reader to pop up a floating quote capsule right above the selection.
  - Queued quotes appear as a compact **`N quotes ×`** pill and are prepended cleanly via `COMPOSER_AREAS.middleware` on send.
  - Each chat row in the sidebar exposes a native SDK Study Space dropdown (`SESSION_ROW_AREAS.trailing`) to attach, switch, open, detach, or create a new Study Space in one click.
  - Bound sessions display a minimal circular beaker badge inside the composer that expands smoothly on hover like a Dynamic Island to reveal **Space Panel** and **Digest**.
- **Animated Retro Pixel Companion Sidebar**:
  - Frameless 32×32 pixel-art study companion with live **Idle**, **Working**, and **Organizing** animations that respond to main chat activity, `@Bot` turns, uploads, and background digests.
  - Built-in **Custom Skin Uploader** (palette icon in the sidebar top-right, persisted in `ctx.storage`).
- **Bilingual UI (English-first + Chinese)**: Automatically follows Hermes Desktop / Web App locale (`en` default, full `zh` localization) and inherits Hermes Portal light & dark themes.

## Installation

### Install via Hermes Plugin Catalog (Recommended)

```bash
hermes plugins install study-spaces
hermes plugins enable study-spaces
```

Or install directly from GitHub:

```bash
hermes plugins install https://github.com/whg20001/study_space_pluging
hermes plugins enable study-spaces
```

Restart the Hermes gateway / desktop backend and reload Hermes Web App or Desktop.

### Prerequisites

- **Hermes Agent** `>= 0.21.6` (Python 3.11+)
- **Zero extra Python packages required** (uses Python stdlib + Hermes's bundled `fastapi`, `pydantic`, `starlette`, and `Pillow`)
- Optional system binaries for PDF extraction and page image rendering: `pdfinfo`, `pdftotext`, `pdftoppm` (`poppler-utils` on Debian/Ubuntu, `poppler` via Homebrew on macOS). Markdown, code, text, and image materials work without poppler.

## Quick Start

1. Open **Study Spaces** from the left navigation rail (or press `⌘K` → *Open Study Spaces*) and create a space.
2. Open any chat and press **`⌘⌥S`** (`Ctrl+Alt+S`) or click **Study Space** in the bottom status bar to open the right companion sidebar and attach the current chat.
3. Hover the circular beaker icon in the chat composer to open the **Space Panel** or trigger **Digest**.
4. Highlight any text in a chat message to **Add to chat** or **Ask in sidebar**.
5. Upload PDFs/notes via **Upload Files** in the **Materials** tab, then click any cover on the bookshelf to read, quote, or run **AI Close-Reading**.
6. Click the pixel companion sprite to preview its 3 poses, or click the palette icon in the top-right corner of the sidebar to upload custom sprites.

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
- **Local CLI subprocesses**: When a user uploads or previews a PDF, invokes local `pdfinfo`, `pdftotext`, and `pdftoppm` with argument arrays (`shell=False`, `--` option terminator, 25 s timeout) and a sanitized minimal environment (API keys and gateway tokens stripped).
- **Background worker**: Spawns a per-profile daemon thread (`agent.memory_provider.spawn_context_thread`) when auto-digest jobs are queued to process idle digests asynchronously, with stale-job reclamation after restarts.
- **Filesystem, upload & XSS safety**: Enforces strict `space_id` / path traversal / symlink checks, confines evolution writes to `wiki/**/*.md` and `skills/<slug>/SKILL.md` (max 256 KB/file), bounds upload streams to 50 MB before buffering (HTTP 413), forces `Content-Disposition: attachment` + `X-Content-Type-Options: nosniff` + `application/octet-stream` for active files (HTML/SVG/JS), validates custom skin uploads strictly as raster images, redacts common token/key patterns (OpenAI, GitHub, GitLab, HuggingFace, AWS, Slack, Google, Basic/Bearer, PEM) before writing, and relies on Hermes's built-in dashboard authentication for all `/api/plugins/study-spaces/*` endpoints.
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
