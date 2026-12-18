const STYLE_ELEMENT_ID = 'hermes-study-spaces-plugin-styles'

const PLUGIN_CSS = `
.ss-root {
  color: var(--ui-text-primary);
  font-family: var(--portal-font-body, var(--dt-font-sans, inherit));
  font-weight: var(--portal-weight-regular, 400);
  font-size: 13px;
  line-height: 1.5;
  box-sizing: border-box;
}
.ss-root *, .ss-root *::before, .ss-root *::after {
  box-sizing: border-box;
}

/* Opt plugin reading/chat content back into text selection (Hermes sets user-select: none on body) */
.ss-selectable,
.ss-selectable *,
.ss-pre,
.ss-diff,
.ss-diff * {
  -webkit-user-select: text;
  user-select: text;
}
.ss-selectable button,
.ss-selectable [role='button'],
.ss-selectable [data-ss-no-quote='true'],
.ss-selectable [data-ss-no-quote='true'] * {
  -webkit-user-select: none;
  user-select: none;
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
  min-width: 240px;
  max-width: 340px;
  flex-shrink: 0;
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

/* Unified Hermes Portal rounded pill buttons */
.ss-btn {
  appearance: none;
  border: none;
  height: 28px;
  padding: 0 10px;
  border-radius: 8px;
  background: transparent;
  color: var(--ui-text-secondary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.14s ease, color 0.14s ease, box-shadow 0.14s ease, opacity 0.14s ease, transform 0.12s ease;
}
.ss-btn:hover:not(:disabled) {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  color: var(--ui-text-primary);
}
.ss-btn:active:not(:disabled) {
  transform: scale(0.98);
}
.ss-btn:disabled {
  opacity: 0.42;
  cursor: default;
  transform: none;
}
.ss-btn--sm {
  height: 26px;
  padding: 0 9px;
  border-radius: 7px;
  font-size: 11.5px;
  gap: 4px;
}
.ss-btn--md {
  height: 32px;
  padding: 0 14px;
  border-radius: 9px;
  font-size: 12.5px;
  gap: 6px;
}
.ss-btn--pill {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  color: var(--ui-text-primary);
  box-shadow:
    0 1px 2px color-mix(in srgb, var(--ui-text-primary) 6%, transparent),
    inset 0 0 0 1px var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
}
.ss-btn--pill:hover:not(:disabled) {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  color: var(--ui-text-primary);
  box-shadow:
    0 2px 6px color-mix(in srgb, var(--ui-text-primary) 10%, transparent),
    inset 0 0 0 1px var(--portal-stroke-control, var(--ui-stroke-secondary));
}
.ss-btn--subtle {
  background: var(--portal-surface-control, var(--ui-bg-quaternary));
  color: var(--ui-text-primary);
  box-shadow: inset 0 0 0 1px var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
}
.ss-btn--subtle:hover:not(:disabled) {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  color: var(--ui-text-primary);
  box-shadow: inset 0 0 0 1px var(--portal-stroke-control, var(--ui-stroke-secondary));
}
.ss-btn--active {
  background: color-mix(in srgb, var(--ui-accent) 12%, var(--portal-composer-fill, transparent));
  color: var(--ui-accent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 28%, transparent);
}
.ss-btn--active:hover:not(:disabled) {
  background: color-mix(in srgb, var(--ui-accent) 18%, var(--portal-composer-fill, transparent));
  color: var(--ui-accent);
}
.ss-btn--danger {
  background: color-mix(in srgb, var(--ui-danger, var(--dt-destructive)) 8%, var(--portal-composer-fill, transparent));
  color: var(--ui-danger, var(--dt-destructive));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-danger, var(--dt-destructive)) 22%, transparent);
}
.ss-btn--danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--ui-danger, var(--dt-destructive)) 14%, var(--portal-composer-fill, transparent));
  color: var(--ui-danger, var(--dt-destructive));
  box-shadow:
    0 2px 6px color-mix(in srgb, var(--ui-danger, var(--dt-destructive)) 14%, transparent),
    inset 0 0 0 1px color-mix(in srgb, var(--ui-danger, var(--dt-destructive)) 38%, transparent);
}
.ss-btn--primary {
  background: var(--portal-composer-cta-fill, var(--ui-text-primary));
  color: var(--portal-composer-cta-ink, var(--ui-bg-primary));
  box-shadow: 0 1px 3px color-mix(in srgb, var(--ui-text-primary) 14%, transparent);
}
.ss-btn--primary:hover:not(:disabled) {
  background: var(--portal-composer-cta-fill, var(--ui-text-primary));
  color: var(--portal-composer-cta-ink, var(--ui-bg-primary));
  opacity: 0.9;
  box-shadow: 0 3px 10px color-mix(in srgb, var(--ui-text-primary) 18%, transparent);
}
.ss-btn--icon {
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 8px;
}
.ss-btn--icon-sm {
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 7px;
}
.ss-btn--icon-danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--ui-danger, var(--dt-destructive)) 10%, transparent);
  color: var(--ui-danger, var(--dt-destructive));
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

/* Native Hermes Agent chat transcript & composer parity */
/* Recompute Hermes conversation font tokens inside plugin chat/prose scopes,
   since :root freezes --conversation-text-font-size at unscaled 0.8125rem (13px)
   while the main thread recomputes it with the active chat text scale. */
.ss-bot-transcript,
.ss-bot-composer-wrap,
.ss-prose-scale {
  --conversation-text-base-size: 0.8125rem;
  --conversation-tool-base-size: 0.6875rem;
  --conversation-caption-base-size: 0.75rem;
  --conversation-text-font-size: calc(var(--conversation-text-base-size) * var(--chat-text-scale, 1));
  --conversation-tool-font-size: calc(var(--conversation-tool-base-size) * var(--chat-text-scale, 1));
  --conversation-caption-font-size: calc(var(--conversation-caption-base-size) * var(--chat-text-scale, 1));
  --portal-conversation-body-size: calc(var(--portal-type-body-size, 0.875rem) * var(--chat-text-scale, 1));
  --portal-conversation-meta-size: calc(var(--portal-type-meta-size, 0.75rem) * var(--chat-text-scale, 1));
  --dt-line-height: 1.6;
}
:root[data-shell='portal'] .ss-bot-transcript,
:root[data-shell='portal'] .ss-bot-composer-wrap,
:root[data-shell='portal'] .ss-prose-scale {
  --conversation-text-base-size: var(--portal-type-body-size, 0.875rem);
  --conversation-tool-base-size: 0.75rem;
  --conversation-caption-base-size: 0.75rem;
  --conversation-text-font-size: calc(var(--conversation-text-base-size) * var(--chat-text-scale-relative, 1));
  --conversation-tool-font-size: calc(var(--conversation-tool-base-size) * var(--chat-text-scale-relative, 1));
  --conversation-caption-font-size: calc(var(--conversation-caption-base-size) * var(--chat-text-scale-relative, 1));
  --portal-conversation-body-size: calc(var(--portal-type-body-size, 0.875rem) * var(--chat-text-scale-relative, 1));
  --portal-conversation-meta-size: calc(var(--portal-type-meta-size, 0.75rem) * var(--chat-text-scale-relative, 1));
  --dt-line-height: 1.6;
}
.ss-bot-transcript {
  --ss-conv-fill: var(--portal-raw-ink-5, var(--portal-surface-control, var(--ui-bg-secondary)));
  --ss-conv-dash: var(--portal-raw-ink-10, var(--portal-stroke-divider, var(--ui-stroke-tertiary)));
  --paragraph-gap: 0.75rem;
  --turn-block-gap: 1.25rem;
  font-family: var(--portal-font-body, var(--dt-font-sans, inherit));
  font-weight: var(--portal-weight-regular, 400);
  font-size: var(--conversation-text-font-size);
  line-height: var(--dt-line-height, 1.6);
  color: var(--ui-text-primary, var(--dt-foreground));
  scrollbar-gutter: stable;
}
.ss-prose-scale {
  --ss-conv-fill: var(--portal-raw-ink-5, var(--portal-surface-control, var(--ui-bg-secondary)));
  --ss-conv-dash: var(--portal-raw-ink-10, var(--portal-stroke-divider, var(--ui-stroke-tertiary)));
  --paragraph-gap: 0.75rem;
  font-family: var(--portal-font-body, var(--dt-font-sans, inherit));
  font-size: var(--conversation-text-font-size);
  line-height: var(--dt-line-height, 1.6);
  color: var(--ui-text-primary, var(--dt-foreground));
}
:root:not(.dark) .ss-bot-transcript,
:root:not(.dark) .ss-prose-scale {
  --ss-conv-fill: var(--portal-raw-ink-2, var(--portal-surface-control, var(--ui-bg-secondary)));
  --ss-conv-dash: var(--portal-raw-ink-5, var(--portal-stroke-divider, var(--ui-stroke-tertiary)));
}
.ss-bot-column {
  width: 100%;
  max-width: min(var(--portal-column-conversation, 52rem), 100%);
  margin-inline: auto;
  padding: 20px 24px 28px;
  display: flex;
  flex-direction: column;
  min-height: 100%;
}
.ss-bot-column--companion {
  max-width: 100%;
  padding: 6px 14px 16px;
}
.ss-bot-empty {
  margin: auto 0;
  padding: 20px 16px;
  text-align: center;
  color: var(--ui-text-tertiary);
  font-size: var(--portal-conversation-meta-size, var(--portal-type-meta-size, 0.8125rem));
  line-height: 1.6;
}
.ss-bot-turn {
  display: flex;
  flex-direction: column;
  min-width: 0;
  width: 100%;
}
.ss-bot-turn + .ss-bot-turn--user {
  margin-top: var(--portal-conversation-turn-gap, 1.75rem);
}
.ss-bot-turn + .ss-bot-turn--assistant {
  margin-top: var(--turn-block-gap, 1.15rem);
}
.ss-bot-column--companion .ss-bot-turn + .ss-bot-turn--user {
  margin-top: 1.15rem;
}
.ss-bot-column--companion .ss-bot-turn + .ss-bot-turn--assistant {
  margin-top: 0.85rem;
}
.ss-bot-turn--user {
  align-items: flex-end;
}
.ss-bot-turn--assistant {
  align-items: flex-start;
}
.ss-bot-turn-time {
  font-size: var(--portal-conversation-meta-size, var(--portal-type-meta-size, 0.75rem));
  line-height: 1.4;
  letter-spacing: var(--portal-tracking-ui, 0);
  color: var(--ui-text-tertiary);
  font-variant-numeric: tabular-nums;
  user-select: none;
  -webkit-user-select: none;
}
.ss-bot-turn--user .ss-bot-turn-time {
  margin-bottom: 4px;
  padding-inline: 2px;
  opacity: 0;
  transition: opacity 0.14s ease;
}
.ss-bot-turn--user:hover .ss-bot-turn-time,
.ss-bot-turn--user:focus-within .ss-bot-turn-time {
  opacity: 1;
}
.ss-bot-user-bubble {
  width: fit-content;
  max-width: min(100%, max(23.75rem, 60%));
  min-width: 0;
  border-radius: var(--portal-radius-surface, 12px);
  padding: 0.45rem 0.78rem;
  border: 1px solid color-mix(
    in srgb,
    var(--portal-stroke-control, var(--ui-stroke-tertiary)) calc(100% - var(--user-bubble-keep, 100%)),
    var(--portal-stroke-hairline, transparent)
  );
  background-color: var(
    --dt-user-bubble,
    color-mix(in srgb, var(--ss-conv-fill) var(--user-bubble-keep, 100%), transparent)
  );
  color: var(--ui-text-primary, var(--dt-foreground));
  font-size: inherit;
  line-height: 1.6;
  overflow-wrap: anywhere;
  transition: border-color 0.14s ease;
}
.ss-bot-column--companion .ss-bot-user-bubble {
  max-width: 88%;
}
.ss-bot-user-bubble:hover {
  border-color: var(--portal-stroke-strong, var(--ui-stroke-secondary));
}
.ss-bot-assistant-body {
  width: 100%;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--ui-text-primary, var(--dt-foreground));
  font-size: inherit;
  line-height: inherit;
}
.ss-quote-block {
  border-inline-start: 2px solid var(--ui-stroke-secondary, var(--ui-accent));
  padding: 3px 0 3px 9px;
  margin-bottom: 6px;
  font-size: var(--portal-conversation-meta-size, 0.8rem);
  line-height: 1.45;
  color: var(--ui-text-secondary);
}
.ss-bot-transcript .aui-md,
.ss-bot-transcript .aui-md :where(p, li, blockquote, table, pre),
.ss-prose-scale .aui-md,
.ss-prose-scale .aui-md :where(p, li, blockquote, table, pre) {
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
}
.ss-bot-transcript .aui-md [data-streamdown='code-block'],
.ss-prose-scale .aui-md [data-streamdown='code-block'] {
  contain: none;
  overflow: visible;
  margin-block: var(--paragraph-gap, 0.75rem) 0 !important;
  padding: 0 !important;
  gap: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  color: inherit;
}
.ss-bot-transcript .aui-md [data-streamdown='code-block'] code,
.ss-prose-scale .aui-md [data-streamdown='code-block'] code {
  max-width: none;
  font-family: var(--portal-font-mono, var(--dt-font-mono, ui-monospace, monospace));
  font-size: inherit;
  padding: 0;
  border-radius: 0;
  background: transparent;
  color: inherit;
}
.ss-bot-transcript .aui-md :where(p) {
  margin-block: var(--paragraph-gap, 0.75rem) 0;
}
.ss-bot-transcript .aui-md > :first-child,
.ss-bot-transcript .aui-md > :first-child > :first-child {
  margin-top: 0;
}
.ss-bot-user-bubble .aui-md > :last-child,
.ss-bot-user-bubble .aui-md > :last-child > :last-child {
  margin-bottom: 0;
}
.ss-bot-transcript .aui-md :where(ul, ol) {
  margin-block: 0.25rem;
  padding-inline-start: 1.125rem;
}
.ss-bot-transcript .aui-md li {
  margin-block: 0.125rem;
  padding-inline-start: 0.125rem;
}
.ss-bot-transcript .aui-md li::marker {
  color: var(--ui-text-secondary);
  font-size: 0.85em;
}
.ss-bot-transcript .aui-md :where(h1, h2, h3, h4) {
  margin-block: 1.25rem 0.5rem;
  color: var(--ui-text-primary);
  font-weight: var(--portal-weight-semibold, 600);
  line-height: 1.3;
}
.ss-bot-transcript .aui-md :where(h1, h2) {
  font-size: 1.15em;
}
.ss-bot-transcript .aui-md :where(h3, h4) {
  font-size: 1em;
}
.ss-bot-transcript .aui-md a:not(.ref) {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: var(--ui-stroke-primary);
  text-underline-offset: 0.2em;
}
.ss-bot-transcript .aui-md a:not(.ref):hover {
  text-decoration-color: currentColor;
}
.ss-bot-transcript .aui-md blockquote {
  margin-block: var(--paragraph-gap, 0.75rem) 0;
  padding-inline-start: 0.75rem;
  border-inline-start: 2px solid var(--ui-stroke-secondary);
  color: var(--ui-text-secondary);
  font-style: normal;
}
.ss-bot-transcript .aui-md hr {
  margin-block: 1.25rem;
  border-color: var(--ss-conv-dash);
}
.ss-bot-transcript .aui-md :where(:not(pre) > code) {
  padding: 0.0625rem 0.25rem;
  border-radius: var(--portal-radius-control, 6px);
  background: var(--ss-conv-fill);
  font-family: var(--portal-font-mono, var(--dt-font-mono, ui-monospace, monospace));
  font-size: 0.9em;
}
.ss-bot-transcript .aui-md pre {
  border-radius: var(--portal-radius-surface, 8px);
}
.ss-bot-transcript .aui-md table {
  font-size: var(--conversation-tool-font-size, 0.75rem);
}
.ss-bot-transcript .aui-md :where(th, td) {
  border-color: var(--ss-conv-dash);
}
.ss-bot-transcript .aui-md th {
  color: var(--ui-text-secondary);
  font-weight: var(--portal-weight-medium, 500);
}
.ss-bot-msg-foot {
  width: 100%;
  margin-top: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  min-height: 24px;
  user-select: none;
  -webkit-user-select: none;
}
.ss-bot-msg-foot--hover {
  opacity: 0;
  transition: opacity 0.14s ease;
}
.ss-bot-turn--assistant:hover .ss-bot-msg-foot--hover,
.ss-bot-turn--assistant:focus-within .ss-bot-msg-foot--hover {
  opacity: 1;
}
.ss-bot-receipt {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--ss-conv-dash);
}
.ss-bot-thinking {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: var(--turn-block-gap, 1.15rem);
  color: var(--ui-text-tertiary);
  font-size: var(--portal-conversation-meta-size, var(--portal-type-meta-size, 0.8rem));
}
.ss-bot-composer-wrap {
  padding: 6px 24px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  background: transparent;
}
.ss-bot-composer-wrap--companion {
  padding: 6px 12px 12px;
}
.ss-bot-composer-inner {
  width: 100%;
  max-width: min(var(--portal-column-conversation, 52rem), 100%);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.ss-bot-composer-wrap--companion .ss-bot-composer-inner {
  max-width: 100%;
}
.ss-bot-composer-card {
  width: 100%;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 8px 8px 8px 15px;
  border-radius: var(--portal-radius-panel, 22px);
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-input)));
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  box-shadow: var(--portal-shadow-floating, 0 2px 10px color-mix(in srgb, var(--ui-text-primary) 5%, transparent));
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}
.ss-bot-composer-card:focus-within {
  border-color: var(--dt-composer-ring, var(--portal-stroke-strong, var(--ui-stroke-primary)));
}
.ss-bot-textarea {
  flex: 1;
  min-height: 28px;
  max-height: 144px;
  border: none;
  outline: none;
  background: transparent;
  color: var(--ui-text-primary);
  font-family: var(--portal-font-body, var(--dt-font-sans, inherit));
  font-size: var(--conversation-text-font-size);
  line-height: var(--dt-line-height, 1.5);
  resize: none;
  padding: 3px 0;
  overflow-y: auto;
}
:root[data-shell='portal'] .ss-bot-textarea {
  font-size: calc(var(--portal-type-composer-size, 0.9375rem) * var(--chat-text-scale-relative, 1));
  line-height: calc(var(--portal-type-composer-line, 1.375rem) * var(--chat-text-scale-relative, 1));
}
.ss-bot-composer-wrap--companion .ss-bot-textarea,
:root[data-shell='portal'] .ss-bot-composer-wrap--companion .ss-bot-textarea {
  font-size: var(--conversation-text-font-size);
  line-height: 1.5;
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

.ss-session-slot {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}
.ss-session-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 96px;
  padding: 1px 6px;
  border: 0;
  border-radius: 999px;
  font-size: 10.5px;
  line-height: 1.4;
  background: color-mix(in srgb, var(--ui-accent) 13%, transparent);
  color: var(--ui-accent);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: background-color 0.12s ease;
}
.ss-session-badge:hover,
.ss-session-badge[aria-expanded='true'] {
  background: color-mix(in srgb, var(--ui-accent) 22%, transparent);
}
.ss-session-badge-name {
  overflow: hidden;
  text-overflow: ellipsis;
}
.ss-session-add-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: var(--portal-radius-control, 6px);
  background: transparent;
  color: var(--ui-text-tertiary);
  opacity: 0.34;
  cursor: pointer;
  transition: opacity 0.12s ease, background-color 0.12s ease, color 0.12s ease;
}
.ss-session-add-btn:hover,
.ss-session-add-btn:focus-visible,
.ss-session-add-btn[aria-expanded='true'] {
  opacity: 1;
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  color: var(--ui-accent);
}
.ss-session-dropdown {
  min-width: 196px;
  max-width: 260px;
}
.ss-session-dropdown-header {
  padding: 4px 8px 3px;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--ui-text-tertiary);
  user-select: none;
}
.ss-session-dropdown-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ss-session-dropdown-check {
  display: inline-flex;
  align-items: center;
  margin-inline-start: auto;
  color: var(--ui-accent);
  flex-shrink: 0;
}
.ss-session-dropdown-empty {
  padding: 6px 10px;
  font-size: 11.5px;
  color: var(--ui-text-tertiary);
  text-align: center;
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

/* Bookshelf grid for Materials tab */
.ss-bookshelf-wrap {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 20px 22px 32px;
}
.ss-bookshelf {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(134px, 1fr));
  gap: 28px 22px;
  align-items: start;
}
.ss-book-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
  cursor: pointer;
  outline: none;
}
.ss-book-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 4;
  border-radius: 6px;
  overflow: hidden;
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-card)));
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  box-shadow:
    0 4px 12px color-mix(in srgb, var(--ui-text-primary) 9%, transparent),
    0 1px 2px color-mix(in srgb, var(--ui-text-primary) 5%, transparent);
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease, border-color 0.16s ease;
}
.ss-book-cover::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ui-text-primary) 11%, transparent) 0%,
    transparent 4.5%,
    color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-primary)) 26%, transparent) 6.5%,
    transparent 11%
  );
  border-radius: inherit;
}
.ss-book-card:hover .ss-book-cover,
.ss-book-card:focus-visible .ss-book-cover {
  transform: translateY(-4px);
  border-color: color-mix(in srgb, var(--ui-accent) 42%, var(--portal-stroke-hairline, var(--ui-stroke-secondary)));
  box-shadow:
    0 12px 24px color-mix(in srgb, var(--ui-text-primary) 14%, transparent),
    0 2px 6px color-mix(in srgb, var(--ui-text-primary) 7%, transparent);
}
.ss-book-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
  background: var(--portal-composer-fill, var(--ui-bg-primary));
}
.ss-book-cover-img--pdf {
  object-position: top center;
}
.ss-book-cover-doc {
  width: 100%;
  height: 100%;
  padding: 14px 13px 12px 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  position: relative;
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--ui-accent) 12%, var(--portal-composer-fill, var(--ui-bg-elevated))) 0%,
    var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-card))) 55%,
    color-mix(in srgb, var(--ui-text-primary) 4%, var(--portal-composer-fill, var(--ui-bg-elevated))) 100%
  );
}
.ss-book-cover-doc--pdf {
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--ui-status-warning, var(--ui-orange)) 14%, var(--portal-composer-fill, var(--ui-bg-elevated))) 0%,
    var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-card))) 60%
  );
}
.ss-book-cover-doc--code {
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--ui-success, var(--ui-green)) 13%, var(--portal-composer-fill, var(--ui-bg-elevated))) 0%,
    var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-card))) 60%
  );
}
.ss-book-cover-doc--markdown {
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--ui-accent) 16%, var(--portal-composer-fill, var(--ui-bg-elevated))) 0%,
    var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-card))) 62%
  );
}
.ss-book-cover-doc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ss-book-cover-ext {
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 2px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--ui-text-primary) 8%, transparent);
  color: var(--ui-text-secondary);
}
.ss-book-cover-name {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--ui-text-primary);
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.ss-book-cover-excerpt {
  font-size: 10.5px;
  line-height: 1.45;
  color: var(--ui-text-tertiary);
  border-top: 1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  padding-top: 7px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.ss-book-del-btn {
  position: absolute;
  top: 7px;
  right: 7px;
  z-index: 2;
  width: 26px;
  height: 26px;
  border-radius: 999px;
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  background: color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-elevated)) 90%, transparent);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: var(--ui-text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transform: scale(0.92);
  transition: opacity 0.14s ease, transform 0.14s ease, color 0.12s ease, background 0.12s ease;
}
.ss-book-card:hover .ss-book-del-btn,
.ss-book-card:focus-within .ss-book-del-btn {
  opacity: 1;
  transform: scale(1);
}
.ss-book-del-btn:hover {
  color: var(--ui-danger, var(--dt-destructive));
  background: var(--portal-composer-fill, var(--ui-bg-elevated));
}
.ss-book-badge {
  position: absolute;
  bottom: 7px;
  right: 7px;
  z-index: 1;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  padding: 2px 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-elevated)) 88%, transparent);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  color: var(--ui-text-secondary);
  pointer-events: none;
}
.ss-book-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 0 1px;
}
.ss-book-title {
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.38;
  color: var(--ui-text-primary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.ss-book-meta {
  font-size: 11px;
  color: var(--ui-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Original Content Reader Modal Overlay */
@keyframes ss-reader-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes ss-reader-scale {
  from {
    opacity: 0;
    transform: scale(0.985) translateY(6px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
.ss-reader-backdrop {
  position: fixed;
  inset: 0;
  z-index: 95;
  background: var(--portal-surface-scrim, color-mix(in srgb, var(--ui-text-primary) 42%, transparent));
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  animation: ss-reader-fade 0.14s ease-out;
}
.ss-reader-modal {
  width: min(1080px, calc(100vw - 40px));
  height: min(88vh, 920px);
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  border-radius: 18px;
  box-shadow: 0 22px 60px color-mix(in srgb, var(--ui-text-primary) 24%, transparent);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: ss-reader-scale 0.16s cubic-bezier(0.22, 1, 0.36, 1);
}
.ss-reader-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  flex-shrink: 0;
  flex-wrap: wrap;
}
.ss-reader-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 200px;
}
.ss-reader-head-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--ui-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ss-reader-head-controls {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
  flex-shrink: 0;
}
.ss-reader-sep {
  width: 1px;
  height: 16px;
  background: var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  margin: 0 3px;
  flex-shrink: 0;
}
.ss-reader-pager {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 2px;
  gap: 2px;
  border-radius: 8px;
  background: var(--portal-surface-control, var(--ui-bg-quaternary));
  box-shadow: inset 0 0 0 1px var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
}
.ss-reader-pager-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--ui-text-secondary);
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}
.ss-reader-pager-btn:hover:not(:disabled) {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  color: var(--ui-text-primary);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--ui-text-primary) 7%, transparent);
}
.ss-reader-pager-btn:disabled {
  opacity: 0.32;
  cursor: default;
}
.ss-reader-pager-label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--ui-text-secondary);
  padding: 0 6px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ss-reader-btn {
  appearance: none;
  border: none;
  height: 28px;
  padding: 0 10px;
  border-radius: 8px;
  background: transparent;
  color: var(--ui-text-secondary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease, box-shadow 0.12s ease, transform 0.12s ease;
}
.ss-reader-btn:hover:not(:disabled) {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  color: var(--ui-text-primary);
}
.ss-reader-btn:disabled {
  opacity: 0.4;
  cursor: default;
}
.ss-reader-btn--pill {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  color: var(--ui-text-primary);
  box-shadow:
    0 1px 2px color-mix(in srgb, var(--ui-text-primary) 6%, transparent),
    inset 0 0 0 1px var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
}
.ss-reader-btn--pill:hover:not(:disabled) {
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  box-shadow:
    0 2px 6px color-mix(in srgb, var(--ui-text-primary) 10%, transparent),
    inset 0 0 0 1px var(--portal-stroke-control, var(--ui-stroke-secondary));
}
.ss-reader-btn--active {
  background: color-mix(in srgb, var(--ui-accent) 12%, var(--portal-composer-fill, transparent));
  color: var(--ui-accent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 28%, transparent);
}
.ss-reader-btn--active:hover:not(:disabled) {
  background: color-mix(in srgb, var(--ui-accent) 18%, var(--portal-composer-fill, transparent));
  color: var(--ui-accent);
}
.ss-reader-icon-btn {
  appearance: none;
  border: none;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--ui-text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}
.ss-reader-icon-btn:hover {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  color: var(--ui-text-primary);
}
.ss-reader-icon-btn--danger:hover {
  background: color-mix(in srgb, var(--ui-danger, var(--dt-destructive)) 10%, transparent);
  color: var(--ui-danger, var(--dt-destructive));
}
.ss-reader-body {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
}
.ss-reader-outline {
  width: 240px;
  min-width: 200px;
  max-width: 280px;
  border-right: 1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  background: color-mix(in srgb, var(--portal-surface-control, var(--ui-bg-secondary)) 45%, var(--portal-composer-fill, transparent));
  overflow-y: auto;
  padding: 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex-shrink: 0;
}
.ss-reader-outline-item {
  appearance: none;
  border: none;
  background: transparent;
  text-align: left;
  width: 100%;
  padding: 6px 8px;
  border-radius: 7px;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.35;
  color: var(--ui-text-secondary);
  cursor: pointer;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  transition: background 0.12s ease, color 0.12s ease;
}
.ss-reader-outline-item:hover {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  color: var(--ui-text-primary);
}
.ss-reader-outline-item--active {
  background: var(--portal-composer-fill, var(--ui-bg-elevated));
  color: var(--ui-text-primary);
  font-weight: 600;
  box-shadow: inset 0 0 0 1px var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
}
.ss-reader-stage {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 20px 24px 28px;
  background: color-mix(in srgb, var(--portal-surface-control, var(--ui-bg-secondary)) 35%, var(--portal-composer-fill, transparent));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}
.ss-reader-page-img {
  max-width: 820px;
  width: 100%;
  height: auto;
  border-radius: 8px;
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  background: var(--portal-composer-fill, var(--ui-bg-primary));
  box-shadow: 0 6px 24px color-mix(in srgb, var(--ui-text-primary) 10%, transparent);
  display: block;
}
.ss-reader-image-full {
  max-width: 100%;
  max-height: 74vh;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 10px;
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  box-shadow: 0 6px 24px color-mix(in srgb, var(--ui-text-primary) 10%, transparent);
  display: block;
}
.ss-reader-doc-sheet {
  width: 100%;
  max-width: 840px;
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-card)));
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  border-radius: 12px;
  padding: 22px 26px;
  box-shadow: 0 4px 16px color-mix(in srgb, var(--ui-text-primary) 6%, transparent);
}
.ss-reader-ai-panel {
  border-top: 1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  background: var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-elevated)));
  padding: 12px 16px;
  max-height: 40%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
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

/* Obsidian-style Knowledge Graph View (100% Portal theme-adaptive) */
.ss-graph-shell {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: color-mix(
    in srgb,
    var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-primary))) 94%,
    var(--portal-surface-canvas, transparent)
  );
  user-select: none;
  -webkit-user-select: none;
}
.ss-graph-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}
.ss-graph-center-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  pointer-events: none;
}
.ss-graph-hud-tl {
  position: absolute;
  top: 12px;
  left: 14px;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  max-width: min(360px, calc(100% - 220px));
}
.ss-graph-search {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 8px 0 10px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-elevated)) 90%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  box-shadow: 0 4px 16px color-mix(in srgb, var(--ui-text-primary) 7%, transparent);
  color: var(--ui-text-tertiary);
  width: 210px;
  transition: border-color 0.14s ease, width 0.18s ease;
}
.ss-graph-search:focus-within {
  border-color: color-mix(in srgb, var(--ui-accent) 55%, var(--portal-stroke-floating-menu, var(--ui-stroke-secondary)));
  color: var(--ui-text-primary);
  width: 245px;
}
.ss-graph-search-input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--ui-text-primary);
  font-family: inherit;
  font-size: 12px;
  user-select: text;
  -webkit-user-select: text;
}
.ss-graph-search-input::placeholder {
  color: var(--ui-text-tertiary);
}
.ss-graph-hud-tr {
  position: absolute;
  top: 12px;
  right: 14px;
  z-index: 12;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}
.ss-graph-toolbar {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-elevated)) 90%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  box-shadow: 0 4px 16px color-mix(in srgb, var(--ui-text-primary) 7%, transparent);
}
.ss-graph-toolbar-sep {
  width: 1px;
  height: 16px;
  background: var(--portal-stroke-divider, var(--ui-stroke-tertiary));
  margin: 0 3px;
}
.ss-graph-drawer {
  width: 248px;
  max-height: calc(100vh - 220px);
  overflow-y: auto;
  padding: 12px 13px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-elevated)) 94%, transparent);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  box-shadow: 0 12px 32px color-mix(in srgb, var(--ui-text-primary) 13%, transparent);
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ss-graph-drawer-sec {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary));
}
.ss-graph-drawer-sec:last-child {
  padding-bottom: 0;
  border-bottom: none;
}
.ss-graph-drawer-title {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ui-text-tertiary);
}
.ss-graph-chip-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.ss-graph-filter-chip {
  appearance: none;
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  background: transparent;
  color: var(--ui-text-tertiary);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 500;
  padding: 3px 8px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  opacity: 0.58;
  transition: opacity 0.14s ease, background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}
.ss-graph-filter-chip--on {
  background: var(--portal-surface-control, var(--ui-bg-secondary));
  color: var(--ui-text-primary);
  border-color: var(--portal-stroke-control, var(--ui-stroke-secondary));
  opacity: 1;
}
.ss-graph-filter-chip:hover {
  opacity: 1;
}
.ss-graph-chip-count {
  font-size: 10.5px;
  color: var(--ui-text-tertiary);
  font-variant-numeric: tabular-nums;
}
.ss-graph-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--ui-text-secondary);
  cursor: pointer;
}
.ss-graph-slider-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11.5px;
  color: var(--ui-text-secondary);
}
.ss-graph-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ss-graph-slider-row input[type='range'] {
  width: 100%;
  accent-color: var(--ui-accent);
  cursor: pointer;
}
.ss-graph-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
  display: inline-block;
}
.ss-graph-dot--wiki {
  background: var(--ui-accent);
}
.ss-graph-dot--material {
  background: var(--ui-status-warning, var(--ui-orange, var(--ui-accent)));
}
.ss-graph-dot--skill {
  background: var(--ui-success, var(--ui-green, var(--ui-accent)));
}
.ss-graph-dot--session {
  background: var(--ui-text-secondary);
}
.ss-graph-dot--tag {
  background: transparent;
  border: 1.8px solid var(--ui-purple, var(--ui-accent));
}
.ss-graph-dot--unresolved {
  background: transparent;
  border: 1.5px dashed var(--ui-text-tertiary);
}
.ss-graph-inspector {
  position: absolute;
  left: 14px;
  bottom: 14px;
  z-index: 12;
  width: min(330px, calc(100% - 28px));
  max-height: 55%;
  overflow-y: auto;
  padding: 13px 14px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-elevated)) 94%, transparent);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--portal-stroke-floating-menu, var(--ui-stroke-secondary));
  box-shadow: 0 12px 32px color-mix(in srgb, var(--ui-text-primary) 13%, transparent);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ss-graph-inspector-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ss-graph-inspector-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--ui-text-primary);
  line-height: 1.35;
  word-break: break-word;
}
.ss-graph-inspector-sub {
  font-size: 12px;
  color: var(--ui-text-secondary);
  line-height: 1.48;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.ss-graph-neighbors {
  padding-top: 6px;
  border-top: 1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary));
}
.ss-graph-neighbor-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.ss-graph-neighbor-pill {
  appearance: none;
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  background: var(--portal-surface-control, var(--ui-bg-secondary));
  color: var(--ui-text-secondary);
  font-family: inherit;
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
}
.ss-graph-neighbor-pill:hover {
  background: var(--portal-surface-control-hover, var(--chrome-action-hover));
  color: var(--ui-text-primary);
  border-color: var(--portal-stroke-control, var(--ui-stroke-secondary));
}
.ss-graph-inspector-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding-top: 4px;
}
.ss-graph-legend {
  position: absolute;
  right: 14px;
  bottom: 14px;
  z-index: 9;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 5px 11px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--portal-composer-fill, var(--ui-bg-elevated)) 88%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--portal-stroke-hairline, var(--ui-stroke-tertiary));
  box-shadow: 0 4px 14px color-mix(in srgb, var(--ui-text-primary) 7%, transparent);
  font-size: 11px;
  color: var(--ui-text-secondary);
}
.ss-graph-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ss-graph-legend-sep {
  width: 1px;
  height: 11px;
  background: var(--portal-stroke-divider, var(--ui-stroke-tertiary));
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
