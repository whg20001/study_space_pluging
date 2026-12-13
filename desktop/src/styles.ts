const STYLE_ELEMENT_ID = 'hermes-study-spaces-plugin-styles'

const PLUGIN_CSS = `
.ss-root {
  color: var(--ui-text-primary);
  font-family: var(--dt-font-sans, inherit);
  font-size: 13px;
  line-height: 1.5;
  box-sizing: border-box;
}
.ss-root *, .ss-root *::before, .ss-root *::after {
  box-sizing: border-box;
}

/* Inherit Portal shell's translucent canvas instead of painting opaque grey */
.ss-page {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background: transparent;
}
.ss-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 20px;
  border-bottom: 1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  background: transparent;
  flex-shrink: 0;
}
.ss-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--ui-text-primary);
}
.ss-muted {
  color: var(--ui-text-secondary);
}
.ss-subtle {
  color: var(--ui-text-tertiary);
  font-size: 12px;
}
.ss-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}
.ss-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 14px;
  padding: 18px 20px;
}
.ss-card {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-card)));
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  border-radius: 12px;
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
  box-shadow: 0 1px 3px color-mix(in srgb, var(--ui-text-primary) 5%, transparent);
  transition: border-color 0.14s ease, box-shadow 0.14s ease, transform 0.14s ease;
}
.ss-card:hover {
  border-color: color-mix(in srgb, var(--ui-accent) 55%, var(--portal-stroke-hairline, var(--ui-stroke-secondary)));
  box-shadow: 0 6px 18px color-mix(in srgb, var(--ui-text-primary) 8%, transparent);
  transform: translateY(-1px);
}
.ss-split {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
}
.ss-sidebar {
  width: 280px;
  min-width: 230px;
  max-width: 340px;
  border-right: 1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-elevated)) 42%, transparent);
}
.ss-main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: transparent;
}
.ss-tabbar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 14px;
  border-bottom: 1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  background: transparent;
  flex-shrink: 0;
}
.ss-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--ui-text-secondary);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}
.ss-tab:hover {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  color: var(--ui-text-primary);
}
.ss-tab--active {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  color: var(--ui-text-primary);
  box-shadow:
    0 1px 2px color-mix(in srgb, var(--ui-text-primary) 7%, transparent),
    inset 0 0 0 1px var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
}
.ss-tab--action:hover {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  box-shadow:
    0 2px 6px color-mix(in srgb, var(--ui-text-primary) 10%, transparent),
    inset 0 0 0 1px var(--portal-stroke-control, var(--ui-stroke-secondary));
}
.ss-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 1.35;
  background: var(--portal-surface-control, var(--ui-bg-quaternary));
  color: var(--ui-text-secondary);
  white-space: nowrap;
}
.ss-pill--accent {
  background: color-mix(in srgb, var(--ui-accent) 14%, transparent);
  color: var(--ui-accent);
}
.ss-pill--warn {
  background: color-mix(in srgb, var(--ui-status-warning, var(--ui-orange)) 14%, transparent);
  color: var(--ui-status-warning, var(--ui-orange));
}
.ss-pill--ok {
  background: color-mix(in srgb, var(--ui-success, var(--ui-green)) 14%, transparent);
  color: var(--ui-success, var(--ui-green));
}
.ss-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.12s ease;
}
.ss-row:hover {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
}
.ss-row--active {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-row-active-background)));
  box-shadow: inset 0 0 0 1px var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
}
.ss-box {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-card)));
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  border-radius: 10px;
  padding: 11px 13px;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--ui-text-primary) 4%, transparent);
}
.ss-dropzone {
  border: 1.5px dashed var(--portal-stroke-control, var(--ui-stroke-secondary));
  border-radius: 10px;
  padding: 13px;
  text-align: center;
  color: var(--ui-text-secondary);
  background: color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-elevated)) 55%, transparent);
  transition: border-color 0.14s ease, background 0.14s ease;
}
.ss-dropzone--over {
  border-color: var(--ui-accent);
  background: color-mix(in srgb, var(--ui-accent) 9%, var(--portal-composer-fill, transparent));
  color: var(--ui-text-primary);
}
.ss-page-img {
  width: 100%;
  height: auto;
  border-radius: 8px;
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  background: var(--portal-composer-fill, var(--ui-bg-primary));
  display: block;
}
.ss-pre {
  font-family: var(--dt-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 11.5px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
  margin: 0;
}

/* Collapsible Revision Summary Cards */
.ss-rev-card {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-card)));
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  border-radius: 10px;
  overflow: hidden;
  transition: border-color 0.14s ease, box-shadow 0.14s ease;
}
.ss-rev-card--open {
  border-color: color-mix(in srgb, var(--ui-accent) 35%, var(--portal-stroke-hairline, var(--ui-stroke-secondary)));
  box-shadow: 0 4px 14px color-mix(in srgb, var(--ui-text-primary) 6%, transparent);
}
.ss-rev-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  cursor: pointer;
  user-select: none;
  transition: background 0.12s ease;
}
.ss-rev-summary:hover {
  background: var(--portal-surface-control, var(--chrome-action-hover));
}
.ss-rev-body {
  padding: 10px 12px 12px;
  border-top: 1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-elevated)) 65%, transparent);
}

.ss-diff {
  font-family: var(--dt-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 11.5px;
  line-height: 1.45;
  border-radius: 8px;
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  overflow-x: auto;
  background: var(--portal-composer-fill, var(--ui-bg-primary));
}
.ss-diff-line {
  padding: 1px 8px;
  white-space: pre;
}
.ss-diff-line--add {
  background: var(--ui-diff-add-background, color-mix(in srgb, var(--ui-success, var(--ui-green)) 14%, transparent));
  color: var(--ui-diff-add-foreground, var(--ui-text-primary));
}
.ss-diff-line--del {
  background: var(--ui-diff-remove-background, color-mix(in srgb, var(--ui-danger, var(--dt-destructive)) 14%, transparent));
  color: var(--ui-diff-remove-foreground, var(--ui-text-primary));
}
.ss-diff-line--hunk {
  color: var(--ui-accent);
  background: color-mix(in srgb, var(--ui-accent) 8%, transparent);
}

/* Composer top inline bar (Dynamic Island space orb + optional Figure-3 quote pill) */
.ss-composer-top-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ss-composer-top-row:empty {
  display: none;
}
.ss-composer-top-row .ss-quote-chip-wrap {
  margin-bottom: 4px;
}

/* Dynamic Island bound-session indicator (circle at rest -> expands on hover) */
@keyframes ss-spin {
  to {
    transform: rotate(360deg);
  }
}
.ss-island {
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 28px;
  max-width: 28px;
  padding: 0;
  margin-bottom: 4px;
  border-radius: 999px;
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  box-shadow: 0 1px 4px color-mix(in srgb, var(--ui-text-primary) 7%, transparent);
  color: var(--ui-text-primary);
  overflow: hidden;
  transition:
    max-width 0.34s cubic-bezier(0.22, 1, 0.36, 1),
    padding-right 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.2s ease,
    box-shadow 0.24s ease;
}
.ss-island:hover,
.ss-island:focus-within,
.ss-island--busy {
  max-width: 240px;
  padding-right: 6px;
  border-color: color-mix(in srgb, var(--ui-accent) 42%, var(--portal-stroke-floating-menu, var(--ui-stroke-secondary)));
  box-shadow: 0 4px 14px color-mix(in srgb, var(--ui-text-primary) 11%, transparent);
}
.ss-island-orb {
  position: relative;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border: none;
  background: transparent;
  color: var(--ui-text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  cursor: pointer;
  padding: 0;
}
.ss-island-dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--ui-accent);
  box-shadow: 0 0 0 1.5px var(--portal-composer-fill, var(--ui-bg-elevated));
}
.ss-island-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding-left: 2px;
  opacity: 0;
  transform: translateX(-6px);
  pointer-events: none;
  white-space: nowrap;
  transition:
    opacity 0.2s ease 0.04s,
    transform 0.26s cubic-bezier(0.22, 1, 0.36, 1) 0.02s;
}
.ss-island:hover .ss-island-actions,
.ss-island:focus-within .ss-island-actions,
.ss-island--busy .ss-island-actions {
  opacity: 1;
  transform: translateX(0);
  pointer-events: auto;
}
.ss-island-sep {
  width: 1px;
  height: 12px;
  background: var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  margin: 0 2px;
  flex-shrink: 0;
}
.ss-island-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--ui-text-secondary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  padding: 4px 7px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}
.ss-island-btn:hover:not(:disabled) {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  color: var(--ui-text-primary);
}
.ss-island-btn:disabled {
  opacity: 0.6;
  cursor: default;
}
.ss-island-count {
  font-size: 10.5px;
  padding: 1px 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ui-accent) 14%, transparent);
  color: var(--ui-accent);
}
.ss-spin {
  display: inline-flex;
  animation: ss-spin 0.9s linear infinite;
}

/* Figure-3 style compact quote pill chip (shown ONLY after manual selection) */
.ss-quote-chip-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  margin-bottom: 6px;
}
.ss-quote-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  box-shadow: 0 2px 8px color-mix(in srgb, var(--ui-text-primary) 7%, transparent);
  color: var(--ui-text-primary);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.3;
  cursor: pointer;
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}
.ss-quote-chip:hover {
  border-color: var(--portal-stroke-strong, var(--ui-stroke-primary));
  box-shadow: 0 3px 12px color-mix(in srgb, var(--ui-text-primary) 10%, transparent);
}
.ss-quote-chip-close {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--ui-text-tertiary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  padding: 0;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}
.ss-quote-chip-close:hover {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  color: var(--ui-text-primary);
}
.ss-quote-preview-pop {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 0;
  z-index: 40;
  width: min(360px, 85vw);
  max-height: 220px;
  overflow-y: auto;
  padding: 8px 10px;
  border-radius: 12px;
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  box-shadow: 0 10px 28px color-mix(in srgb, var(--ui-text-primary) 14%, transparent);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* Floating selection popover above highlighted text */
@keyframes ss-pop-in {
  from {
    opacity: 0;
    transform: translate(-50%, 4px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0) scale(1);
  }
}
.ss-sel-popover {
  position: fixed;
  z-index: 10000;
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 10px;
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  box-shadow:
    0 6px 20px color-mix(in srgb, var(--ui-text-primary) 12%, transparent),
    0 1px 3px color-mix(in srgb, var(--ui-text-primary) 8%, transparent);
  font-family: var(--dt-font-sans, inherit);
  transform: translate(-50%, 0);
  animation: ss-pop-in 0.13s ease-out;
  user-select: none;
  -webkit-user-select: none;
}
.ss-sel-popover-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--ui-text-primary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.3;
  padding: 6px 12px;
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}
.ss-sel-popover-btn:hover {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
}
.ss-sel-popover-btn:active {
  background: var(--portal-surface-control-pressed, var(--ui-row-active-background));
}
.ss-sel-popover-sep {
  width: 1px;
  height: 16px;
  background: var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  flex-shrink: 0;
}

/* Frameless Retro Game Pixel Sprite Companion Stage (Right Sidebar) */
@keyframes ss-sprite-bob {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-2px);
  }
}
.ss-companion-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 10px 14px 4px;
  flex-shrink: 0;
}
.ss-companion-tools {
  position: absolute;
  top: 8px;
  right: 10px;
  display: flex;
  align-items: center;
  gap: 2px;
  opacity: 0.65;
  transition: opacity 0.15s ease;
}
.ss-companion-stage:hover .ss-companion-tools {
  opacity: 1;
}
.ss-companion-sprite {
  display: block;
  width: 128px;
  height: 128px;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  user-select: none;
  -webkit-user-select: none;
  cursor: pointer;
  filter: drop-shadow(0 3px 6px color-mix(in srgb, var(--ui-text-primary) 10%, transparent));
  transition: transform 0.14s ease, filter 0.2s ease;
}
.ss-companion-sprite:active {
  transform: scale(0.95);
}
.ss-companion-sprite--idle {
  animation: ss-sprite-bob 2.4s steps(2, end) infinite;
}
.ss-companion-sprite--working {
  filter: drop-shadow(0 3px 10px color-mix(in srgb, var(--ui-accent) 26%, transparent));
}
.ss-companion-sprite--organizing {
  animation: ss-sprite-bob 1.1s steps(2, end) infinite;
  filter: drop-shadow(0 3px 10px color-mix(in srgb, var(--ui-success, var(--ui-accent)) 26%, transparent));
}

/* Bot chat messages & clean Portal composer */
.ss-quote-block {
  border-left: 2.5px solid var(--ui-accent);
  padding: 4px 8px;
  margin-bottom: 6px;
  background: color-mix(in srgb, var(--ui-accent) 7%, transparent);
  border-radius: 0 6px 6px 0;
  font-size: 12px;
  color: var(--ui-text-secondary);
}
.ss-bot-msg {
  padding: 10px 12px;
  border-radius: 12px;
  margin-bottom: 9px;
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
}
.ss-bot-msg--user {
  background: color-mix(in srgb, var(--ui-accent) 9%, var(--portal-composer-fill, var(--ui-bg-elevated)));
}
.ss-bot-msg--assistant {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-card)));
  box-shadow: 0 1px 3px color-mix(in srgb, var(--ui-text-primary) 4%, transparent);
}
.ss-bot-composer-wrap {
  padding: 6px 12px 12px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  flex-shrink: 0;
  background: transparent;
}
.ss-bot-composer-card {
  width: 100%;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 7px 7px 7px 14px;
  border-radius: 22px;
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-input)));
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  box-shadow: 0 2px 10px color-mix(in srgb, var(--ui-text-primary) 5%, transparent);
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}
.ss-bot-composer-card:focus-within {
  border-color: color-mix(in srgb, var(--ui-accent) 55%, var(--portal-stroke-floating-menu, var(--ui-stroke-secondary)));
  box-shadow: 0 4px 16px color-mix(in srgb, var(--ui-accent) 10%, transparent);
}
.ss-bot-textarea {
  flex: 1;
  min-height: 28px;
  max-height: 128px;
  border: none;
  outline: none;
  background: transparent;
  color: var(--ui-text-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  resize: none;
  padding: 4px 0;
  overflow-y: auto;
}
.ss-bot-textarea::placeholder {
  color: var(--portal-composer-prompt-ink, var(--ui-text-tertiary));
}
.ss-bot-send-btn {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: none;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background: var(--portal-composer-cta-fill, var(--ui-text-primary));
  color: var(--portal-composer-cta-ink, var(--ui-bg-primary));
  transition: transform 0.14s ease, opacity 0.14s ease, box-shadow 0.14s ease;
}
.ss-bot-send-btn:hover:not(:disabled) {
  transform: scale(1.04);
  box-shadow: 0 3px 10px color-mix(in srgb, var(--ui-text-primary) 18%, transparent);
}
.ss-bot-send-btn:active:not(:disabled) {
  transform: scale(0.96);
}
.ss-bot-send-btn:disabled {
  opacity: 0.24;
  cursor: default;
  transform: none;
}

.ss-session-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 96px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10.5px;
  line-height: 1.4;
  background: color-mix(in srgb, var(--ui-accent) 13%, transparent);
  color: var(--ui-accent);
  pointer-events: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ss-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  background: var(--portal-surface-scrim, color-mix(in srgb, var(--ui-text-primary) 35%, transparent));
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.ss-modal {
  width: 100%;
  max-width: 480px;
  max-height: 85vh;
  overflow-y: auto;
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  border-radius: 14px;
  padding: 18px 20px;
  box-shadow: 0 16px 44px color-mix(in srgb, var(--ui-text-primary) 20%, transparent);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Figure-2 style clean upload modal using Hermes Portal palette */
.ss-upload-modal {
  width: 100%;
  max-width: 520px;
  max-height: 85vh;
  overflow-y: auto;
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  border-radius: 20px;
  padding: 22px 24px 20px;
  box-shadow: 0 18px 48px color-mix(in srgb, var(--ui-text-primary) 18%, transparent);
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ss-upload-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ss-upload-modal-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--ui-text-primary);
  letter-spacing: -0.01em;
}
.ss-upload-modal-section {
  font-size: 13px;
  font-weight: 500;
  color: var(--ui-text-primary);
}
.ss-upload-dropcard {
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  border-radius: 14px;
  padding: 28px 20px;
  background: color-mix(in srgb, var(--portal-surface-control, var(--ui-bg-secondary)) 42%, var(--portal-composer-fill, transparent));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.ss-upload-dropcard--over {
  border-color: var(--ui-accent);
  background: color-mix(in srgb, var(--ui-accent) 8%, var(--portal-composer-fill, transparent));
}
.ss-upload-add-pill {
  appearance: none;
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  background: var(--portal-surface-control, var(--ui-bg-quaternary));
  color: var(--ui-text-primary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  padding: 6px 15px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease;
}
.ss-upload-add-pill:hover {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  border-color: var(--portal-stroke-control, var(--ui-stroke-secondary));
}
.ss-upload-queue {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 160px;
  overflow-y: auto;
}
.ss-upload-queue-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 11px;
  border-radius: 10px;
  background: var(--portal-surface-control, var(--ui-bg-secondary));
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  font-size: 12.5px;
}
.ss-upload-modal-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  margin-top: 2px;
}
.ss-upload-cancel-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--ui-text-secondary);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 500;
  padding: 8px 10px;
  border-radius: 999px;
  cursor: pointer;
  transition: color 0.14s ease, background 0.14s ease;
}
.ss-upload-cancel-btn:hover {
  color: var(--ui-text-primary);
  background: var(--portal-surface-control, var(--chrome-action-hover));
}
.ss-upload-cta-btn {
  appearance: none;
  border: none;
  background: var(--portal-composer-cta-fill, var(--ui-text-primary));
  color: var(--portal-composer-cta-ink, var(--ui-bg-primary));
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 500;
  padding: 8px 20px;
  border-radius: 999px;
  cursor: pointer;
  transition: opacity 0.14s ease, transform 0.14s ease;
}
.ss-upload-cta-btn:hover:not(:disabled) {
  opacity: 0.9;
}
.ss-upload-cta-btn:active:not(:disabled) {
  transform: scale(0.98);
}
.ss-upload-cta-btn:disabled {
  opacity: 0.35;
  cursor: default;
}
.ss-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ss-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--ui-text-secondary);
}
.ss-textarea-code {
  width: 100%;
  min-height: 260px;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  background: var(--portal-composer-fill, var(--ui-bg-input));
  color: var(--ui-text-primary);
  font-family: var(--dt-font-mono, ui-monospace, monospace);
  font-size: 12px;
  line-height: 1.5;
  resize: vertical;
}
.ss-input-native {
  width: 100%;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  background: var(--portal-composer-fill, var(--ui-bg-input));
  color: var(--ui-text-primary);
  font-size: 13px;
  outline: none;
}
.ss-input-native:focus, .ss-textarea-code:focus {
  border-color: var(--ui-accent);
}
`

export function injectPluginStyles(): () => void {
  if (typeof document === 'undefined') return () => {}
  let el = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null
  if (!el) {
    el = document.createElement('style')
    el.id = STYLE_ELEMENT_ID
    document.head.appendChild(el)
  }
  el.textContent = PLUGIN_CSS
  return () => {
    const existing = document.getElementById(STYLE_ELEMENT_ID)
    if (existing) existing.remove()
  }
}
