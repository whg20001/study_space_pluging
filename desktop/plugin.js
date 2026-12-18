// src/plugin.tsx
import {
  cn,
  Codicon as Codicon11,
  COMPOSER_AREAS,
  host as host13,
  KEYBINDS_AREA,
  PALETTE_AREA,
  ROUTES_AREA,
  SESSION_ROW_AREAS,
  SIDEBAR_NAV_AREA,
  STATUSBAR_AREAS,
  Tip,
  useQuery as useQuery9,
  useValue as useValue10
} from "@hermes/plugin-sdk";

// src/api.ts
import { host, queryClient, useValue } from "@hermes/plugin-sdk";
var boundRest = null;
function bindApi(rest) {
  boundRest = rest;
  return () => {
    boundRest = null;
  };
}
function req(path, opts) {
  if (!boundRest) {
    return Promise.reject(new Error("Study Spaces API is not bound"));
  }
  return boundRest(path, opts);
}
function useStudyScope() {
  const conn = useValue(host.state.connectionId) ?? "local";
  const profile = useValue(host.state.profile) || "default";
  return `${conn}:${profile}`;
}
var studyKeys = {
  all: ["study-spaces"],
  spaces: (scope, includeArchived = false) => ["study-spaces", scope, "spaces", includeArchived],
  sessionMap: (scope) => ["study-spaces", scope, "session-map"],
  availableSessions: (scope) => ["study-spaces", scope, "available-sessions"],
  detail: (scope, spaceId) => ["study-spaces", scope, "detail", spaceId],
  wiki: (scope, spaceId) => ["study-spaces", scope, "wiki", spaceId],
  wikiFile: (scope, spaceId, path) => ["study-spaces", scope, "wiki-file", spaceId, path],
  graph: (scope, spaceId) => ["study-spaces", scope, "graph", spaceId],
  revisions: (scope, spaceId) => ["study-spaces", scope, "revisions", spaceId],
  revisionDiff: (scope, spaceId, revNo) => ["study-spaces", scope, "rev-diff", spaceId, revNo],
  materialPage: (scope, spaceId, materialId, page) => ["study-spaces", scope, "material-page", spaceId, materialId, page],
  botMessages: (scope, spaceId) => ["study-spaces", scope, "bot-messages", spaceId]
};
async function invalidateStudySpace(_spaceId) {
  await queryClient.invalidateQueries({ queryKey: studyKeys.all });
}
var listSpaces = (includeArchived = false) => req(`/spaces?include_archived=${includeArchived ? "true" : "false"}`);
var createSpace = (body) => req("/spaces", { method: "POST", body });
var getSpaceDetail = (spaceId) => req(`/spaces/${encodeURIComponent(spaceId)}`);
var updateSpace = (spaceId, body) => req(`/spaces/${encodeURIComponent(spaceId)}`, { method: "PATCH", body });
var deleteSpace = (spaceId) => req(`/spaces/${encodeURIComponent(spaceId)}`, { method: "DELETE" });
var getSessionSpaceMap = () => req("/sessions/map");
var getAvailableSessions = (limit = 40) => req(`/sessions/available?limit=${limit}`);
var attachSession = (spaceId, hermesSessionId, titleOverride) => req(`/spaces/${encodeURIComponent(spaceId)}/sessions/attach`, {
  method: "POST",
  body: { hermes_session_id: hermesSessionId, title_override: titleOverride || null }
});
var updateSpaceSession = (spaceId, sessionId, body) => req(
  `/spaces/${encodeURIComponent(spaceId)}/sessions/${encodeURIComponent(sessionId)}`,
  { method: "PATCH", body }
);
var detachSession = (spaceId, sessionId) => req(
  `/spaces/${encodeURIComponent(spaceId)}/sessions/${encodeURIComponent(sessionId)}`,
  { method: "DELETE" }
);
async function uploadMaterial(spaceId, file) {
  const bytes = await file.arrayBuffer();
  return req(
    `/spaces/${encodeURIComponent(spaceId)}/materials`,
    {
      method: "POST",
      upload: {
        filename: file.name,
        contentType: file.type || "application/octet-stream",
        bytes
      },
      timeoutMs: 12e4
    }
  );
}
var getMaterialPage = (spaceId, materialId, page) => req(
  `/spaces/${encodeURIComponent(spaceId)}/materials/${encodeURIComponent(materialId)}/page/${page}`,
  { timeoutMs: 6e4 }
);
var analyzeMaterialPage = (spaceId, materialId, page, body = {}) => req(
  `/spaces/${encodeURIComponent(spaceId)}/materials/${encodeURIComponent(materialId)}/page/${page}/analyze`,
  { method: "POST", body, timeoutMs: 15e4 }
);
var deleteMaterial = (spaceId, materialId) => req(
  `/spaces/${encodeURIComponent(spaceId)}/materials/${encodeURIComponent(materialId)}`,
  { method: "DELETE" }
);
var getWiki = (spaceId) => req(
  `/spaces/${encodeURIComponent(spaceId)}/wiki`
);
var getSpaceGraph = (spaceId) => req(`/spaces/${encodeURIComponent(spaceId)}/graph`);
var readWikiFile = (spaceId, path) => req(
  `/spaces/${encodeURIComponent(spaceId)}/wiki/file?path=${encodeURIComponent(path)}`
);
var saveWikiFile = (spaceId, body) => req(
  `/spaces/${encodeURIComponent(spaceId)}/wiki/file`,
  { method: "PUT", body }
);
var getRevisionDiff = (spaceId, revNo) => req(`/spaces/${encodeURIComponent(spaceId)}/revisions/${revNo}/diff`);
var revertRevision = (spaceId, revNo) => req(`/spaces/${encodeURIComponent(spaceId)}/revisions/${revNo}/revert`, { method: "POST" });
var restoreRevision = (spaceId, revNo) => req(`/spaces/${encodeURIComponent(spaceId)}/revisions/${revNo}/restore`, { method: "POST" });
var toggleSkill = (spaceId, slug, enabled) => req(
  `/spaces/${encodeURIComponent(spaceId)}/skills/${encodeURIComponent(slug)}`,
  { method: "PATCH", body: { enabled } }
);
var promoteSkill = (spaceId, slug) => req(
  `/spaces/${encodeURIComponent(spaceId)}/skills/${encodeURIComponent(slug)}/promote`,
  { method: "POST" }
);
var getBotMessages = (spaceId) => req(`/spaces/${encodeURIComponent(spaceId)}/bot/messages`);
var sendBotMessage = (spaceId, body) => req(
  `/spaces/${encodeURIComponent(spaceId)}/bot/chat`,
  { method: "POST", body, timeoutMs: 15e4 }
);
var clearBotMessages = (spaceId) => req(`/spaces/${encodeURIComponent(spaceId)}/bot/messages`, { method: "DELETE" });
var triggerDigest = (spaceId, body = {}) => req(
  `/spaces/${encodeURIComponent(spaceId)}/digest`,
  { method: "POST", body: { immediate: true, ...body }, timeoutMs: 18e4 }
);

// src/components/SelectionQuoteBar.tsx
import { host as host3, useComposerSession, useValue as useValue3 } from "@hermes/plugin-sdk";

// src/state.ts
import { atom, host as host2 } from "@hermes/plugin-sdk";
var COMPANION_PANE_ID = "study-spaces:companion";
var $selectedSpaceId = atom(null);
var $rightPaneTab = atom("materials");
var $wikiSubTab = atom("files");
var $focusedRevisionNo = atom(null);
var $focusedWikiPath = atom(null);
var $focusedMaterialTarget = atom(null);
var $pendingCreateAttachSessionId = atom(null);
var $liveSelection = atom(null);
var $pendingMainQuotes = atom([]);
var $pendingBotQuotes = atom([]);
var $companionOpen = atom(false);
var $botFocusRequest = atom({ tick: 0 });
function requestBotFocus(mode) {
  const prev = $botFocusRequest.get();
  $botFocusRequest.set({ tick: prev.tick + 1, mode });
}
var $digestingSpaces = atom({});
var $uploadingSpaces = atom({});
function setSpaceDigesting(spaceId, active) {
  const prev = $digestingSpaces.get();
  if (Boolean(prev[spaceId]) === active) return;
  const next = { ...prev };
  if (active) next[spaceId] = true;
  else delete next[spaceId];
  $digestingSpaces.set(next);
}
function setSpaceUploading(spaceId, active) {
  const prev = $uploadingSpaces.get();
  if (Boolean(prev[spaceId]) === active) return;
  const next = { ...prev };
  if (active) next[spaceId] = true;
  else delete next[spaceId];
  $uploadingSpaces.set(next);
}
var quoteSeq = 0;
function nextQuoteId() {
  quoteSeq += 1;
  return `q_${Date.now()}_${quoteSeq}`;
}
function addMainQuote(quote, targetSessionKey) {
  const clean = quote.text.trim();
  if (!clean) return;
  $pendingMainQuotes.set([
    ...$pendingMainQuotes.get(),
    { ...quote, text: clean, id: nextQuoteId(), targetSessionKey }
  ]);
}
function removeMainQuote(id) {
  $pendingMainQuotes.set($pendingMainQuotes.get().filter((q) => q.id !== id));
}
function clearMainQuotes(targetSessionKey) {
  if (!targetSessionKey) {
    $pendingMainQuotes.set([]);
    return;
  }
  $pendingMainQuotes.set(
    $pendingMainQuotes.get().filter((q) => q.targetSessionKey && q.targetSessionKey !== targetSessionKey)
  );
}
function addBotQuote(quote) {
  const clean = quote.text.trim();
  if (!clean) return;
  $pendingBotQuotes.set([...$pendingBotQuotes.get(), { ...quote, text: clean, id: nextQuoteId() }]);
}
function removeBotQuote(id) {
  $pendingBotQuotes.set($pendingBotQuotes.get().filter((q) => q.id !== id));
}
function removeBotQuotesByIds(ids) {
  const drop = new Set(ids);
  if (drop.size === 0) return;
  $pendingBotQuotes.set($pendingBotQuotes.get().filter((q) => !drop.has(q.id)));
}
function clearBotQuotes() {
  $pendingBotQuotes.set([]);
}
var companionOpener = null;
var companionCloser = null;
function registerCompanionControls(opener, closer) {
  companionOpener = opener;
  companionCloser = closer;
  return () => {
    companionOpener = null;
    companionCloser = null;
  };
}
function openCompanionPane(opts) {
  if (opts?.spaceId !== void 0) {
    $selectedSpaceId.set(opts.spaceId);
  }
  if (opts?.tab) {
    $rightPaneTab.set(opts.tab);
  }
  if ($companionOpen.get()) {
    host2.revealPane(COMPANION_PANE_ID);
    return;
  }
  if (companionOpener) {
    companionOpener();
  }
}
var SKINS_STORAGE_KEY = "companionSkins.v1";
var MAX_SKIN_DATA_URL_LEN = 75e4;
var SAFE_SKIN_DATA_URL_RE = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
var VALID_SKIN_ACTIONS = ["idle", "working", "organizing"];
var boundStorage = null;
function isSafeCompanionSkinDataUrl(url) {
  return typeof url === "string" && url.length <= MAX_SKIN_DATA_URL_LEN && SAFE_SKIN_DATA_URL_RE.test(url);
}
function sanitizeSkinsRecord(raw) {
  if (!raw || typeof raw !== "object") return {};
  const src = raw;
  const clean = {};
  for (const action of VALID_SKIN_ACTIONS) {
    const val = src[action];
    if (isSafeCompanionSkinDataUrl(val)) {
      clean[action] = val;
    }
  }
  return clean;
}
var $customSkins = atom({});
function bindStorage(storage) {
  boundStorage = storage;
  try {
    const saved = storage.get(SKINS_STORAGE_KEY, {});
    $customSkins.set(sanitizeSkinsRecord(saved));
  } catch {
    $customSkins.set({});
  }
  return () => {
    boundStorage = null;
  };
}
function setCustomSkin(action, dataUrl) {
  const next = { ...$customSkins.get() };
  if (dataUrl) {
    if (!isSafeCompanionSkinDataUrl(dataUrl)) {
      return false;
    }
    next[action] = dataUrl;
  } else {
    delete next[action];
  }
  $customSkins.set(next);
  try {
    boundStorage?.set(SKINS_STORAGE_KEY, next);
  } catch {
  }
  return true;
}
function resetCustomSkins() {
  $customSkins.set({});
  try {
    boundStorage?.remove(SKINS_STORAGE_KEY);
  } catch {
  }
}
function formatQuoteMarkdown(quote) {
  const clean = quote.text.trim();
  if (!clean) return "";
  const label = quote.source_label ? `> [${quote.source_label}]` : "";
  const lines = clean.split(/\r?\n/).map((line) => `> ${line}`);
  return label ? `${label}
${lines.join("\n")}` : lines.join("\n");
}
function combineQuotesForBot(quotes) {
  if (quotes.length === 0) return null;
  if (quotes.length === 1) return quotes[0];
  return {
    text: quotes.map((q, idx) => `[\u5F15\u7528 ${idx + 1}${q.source_label ? ` \xB7 ${q.source_label}` : ""}]
${q.text}`).join("\n\n"),
    source_session_id: quotes[0].source_session_id,
    source_label: `${quotes.length} \u6761\u5F15\u7528\u5185\u5BB9`
  };
}

// src/components/QuotePillChip.tsx
import { Codicon } from "@hermes/plugin-sdk";
import { useState } from "react";

// src/i18n.ts
import { atom as atom2, useValue as useValue2 } from "@hermes/plugin-sdk";
var STUDY_SPACES_LOCALES = {
  en: {
    nav: "Study Spaces",
    pluginDesc: "Multi-session Study Spaces with shared PDF/material close-reading, CAS-versioned Wiki & Diff/rollback, auto-digest, select-to-quote, Dynamic Island composer badge, and animated pixel companion.",
    openPage: "Open Study Spaces",
    openCompanion: "Toggle Study Space Side Panel",
    companionTitle: "Study Space",
    statusBarTipBound: "Study Space: {name} (click to open side panel)",
    statusBarTipDefault: "Open Study Space side panel (\u2318\u2325S)",
    statusBarLabel: "Study Space",
    selectAddToChat: "Add to chat",
    selectAskSidebar: "Ask in sidebar",
    selectQuoteBot: "Quote to @Bot",
    selectAskBot: "Ask @Bot",
    selectAddMainChat: "Add to main chat",
    selectMainQuoteToast: "Added quote to main chat",
    selectBotQuoteToast: "Added quote to @Bot",
    selectSourceLabel: "Selected chat text",
    quoteCount: "{n} quote",
    quoteCountPlural: "{n} quotes",
    quoteSelectedTitle: "Selected quotes ({n})",
    quoteInsertInput: "Insert into input",
    quoteClearAll: "Clear all",
    quoteRemoveOne: "Remove quote",
    quotePreviewTip: "Click to preview or manage quotes",
    quoteClearTip: "Clear quotes",
    quoteDefaultLabel: "Selection",
    islandSpacePanel: "Space Panel",
    islandDigest: "Digest",
    islandDigesting: "Digesting",
    islandPendingTip: "{name} \xB7 {n} pending turns",
    islandDigestDone: "Session digested into Study Space Wiki",
    islandDigestFail: "Digest failed",
    badgeTitle: "Study Space: {name}",
    menuAddToSpace: "Add to Space",
    menuNoSpaces: "No Study Spaces yet",
    menuAddedToSpace: 'Added chat to "{name}"',
    menuOpenSpace: 'Open "{name}"',
    menuRemoveFromSpace: "Remove from Space",
    menuRemovedFromSpace: 'Removed chat from "{name}"',
    menuNewSpace: "New Study Space\u2026",
    companionIdle: "Idle \xB7 Listening to music",
    companionWorking: "Working \xB7 Thinking & replying",
    companionOrganizing: "Organizing \xB7 Digesting knowledge base",
    companionPreviewHint: "(click sprite to preview poses)",
    companionClearTip: "Clear companion chat history",
    companionFullPageTip: "Open full Study Space workbench",
    companionSkinTip: "Customize companion sprite / skin",
    companionSkinTitle: "Companion Sprite Skin",
    companionSkinDesc: "Upload custom PNG/WebP/GIF sprites for each action (or upload only Idle to use one image for all states). Stored locally in your browser.",
    companionSkinIdle: "Idle sprite",
    companionSkinWorking: "Working sprite",
    companionSkinOrganizing: "Organizing sprite",
    companionSkinUpload: "Upload image",
    companionSkinClear: "Clear",
    companionSkinResetAll: "Reset to default",
    companionSkinTooLarge: "Image must be 512 KB or smaller",
    companionSkinInvalidType: "Only PNG, JPEG, WebP, or GIF images are supported",
    companionSkinSaved: "Custom companion skin updated",
    companionSkinResetDone: "Restored default pixel companion",
    unboundTitleChat: "This chat is not linked to a Study Space yet",
    unboundTitleIdle: "Choose a Study Space to begin",
    unboundDesc: "Attach this chat to a Study Space to auto-inject its Wiki & materials and chat with your study companion in the sidebar.",
    unboundJoinBtn: "Attach Current Chat",
    unboundJoining: "Attaching\u2026",
    unboundOpenBtn: "Chat Here",
    unboundCreateFirst: "Create First Study Space",
    unboundJoined: "Current chat attached to Study Space",
    unboundJoinFail: "Failed to attach chat",
    loadingSpace: "Loading Study Space\u2026",
    botEmptySidebar: 'Highlight any text in the main chat and click "Ask in sidebar" to quote it here, or ask me directly to explain concepts and update "{name}".',
    botEmptyFull: 'Dedicated @Bot for "{name}" (persisted separately without cluttering your sidebar session list). Ask questions, send quotes, or request Wiki updates.',
    botPlaceholderSidebar: "Ask companion\u2026",
    botPlaceholderFull: "Ask Space @Bot or request Wiki updates\u2026",
    botSendTip: "Send (Enter \xB7 Shift+Enter for newline)",
    botRoleUser: "You",
    botRoleCompanion: "Companion",
    botThinkingSidebar: "Thinking\u2026",
    botThinkingFull: "@Bot is reading Space Wiki & materials\u2026",
    botQuotedFrom: "Quoted from {label}",
    botRevCommitted: "Committed revision r{rev}",
    botViewDiff: "View Diff",
    botUndo: "Undo",
    botCopy: "Copy",
    botCopied: "Copied",
    botClearConfirm: "Clear companion chat history for this space? Wiki and main sessions are unaffected.",
    botCleared: "Cleared companion chat history",
    botClearFail: "Failed to clear chat history",
    botReplyFail: "Space @Bot reply failed",
    botRevUpdated: "Updated Wiki revision r{rev}",
    botUndoDone: "Reverted change (now r{rev})",
    botUndoFail: "Revert failed",
    botDigestAll: "Digest Whole Space",
    botDigesting: "Digesting\u2026",
    botDigestDone: "Space digest completed",
    botQuickGaps: "Review Gaps",
    botQuickGapsPrompt: "Review our current Wiki and materials to identify key knowledge gaps and common pitfalls, and update wiki/gaps.md.",
    botQuickOutline: "Study Outline",
    botQuickOutlinePrompt: "Generate a structured review outline and 3 self-test questions based on this Study Space.",
    botQuickSkill: "Extract Skill",
    botQuickSkillPrompt: "Distill the most reusable methodology or checklist from this Study Space into a new space skill at `skills/<slug>/SKILL.md`.",
    matUploadBtn: "Upload Files",
    matModalTitle: "Upload Files",
    matModalSection: "Source files",
    matModalDropHint: "Add files from this computer, or drop PDF / images / Markdown / code here",
    matModalAddBtn: "Add",
    matModalConfirm: "Upload Files",
    matModalConfirmCount: "Upload ({n})",
    matModalUploading: "Uploading\u2026",
    matDropHint: "Drop PDF / images / Markdown / code files here",
    matChooseFiles: "Choose Files",
    matUploading: "Uploading & extracting\u2026",
    matUploaded: "Indexed material: {name}",
    matUploadFail: "Upload failed",
    matFileTooLarge: 'File "{name}" exceeds the 50 MB upload limit',
    matEmpty: "No shared materials yet. Uploaded PDFs, images, Markdown, and code are indexed into the Space Wiki automatically.",
    matDeleteConfirm: 'Delete material "{name}"?',
    matDeleted: "Material deleted",
    matDeleteFail: "Failed to delete material",
    matPages: "{n}p",
    matPageCounter: "Page {page} / {max}",
    matShowText: "Extracted Text",
    matShowRender: "Rendered Page",
    matQuoteMain: "Quote to Chat",
    matQuoteBot: "Ask Companion",
    matQuoteAdded: "Added quote: {anchor}",
    matOutlineTitle: "Outline ({n})",
    matLoadingPage: "Loading page {page}\u2026",
    matPageError: "Failed to load page: {err}",
    matNoPreview: "No text or image preview available for this page.",
    matCloseReader: "Close (Esc)",
    matOutlineBtn: "Outline",
    matAiToggle: "AI Close-Reading",
    matPrevPage: "Previous page (\u2190)",
    matNextPage: "Next page (\u2192)",
    matOpenHint: "Click to read",
    matAiTitle: "Page AI Close-Reading",
    matAiSaveWiki: "Save to Wiki",
    matAiRun: "Analyze Page",
    matAiRerun: "Re-analyze",
    matAiRunning: "Analyzing\u2026",
    matAiPromptPlaceholder: "Optional focus prompt (e.g. derive Equation 3 step by step)",
    matAiCached: "Loaded cached page notes",
    matAiDone: "Page analysis complete",
    matAiDoneWiki: "Page analysis saved to Wiki (r{rev})",
    matAiFail: "Page analysis failed",
    wikiTabFiles: "Wiki ({n})",
    wikiTabSkills: "Skills ({n})",
    wikiTabRevs: "Revisions ({n})",
    wikiNewPage: "New Page",
    wikiNewPagePlaceholder: "e.g. attention-math or topics/kv-cache",
    wikiCreate: "Create",
    wikiEdit: "Edit",
    wikiCancel: "Cancel",
    wikiSave: "Commit Save",
    wikiSaving: "Saving\u2026",
    wikiSummaryPlaceholder: "Optional revision summary (e.g. Add RoPE derivation)",
    wikiSaved: "Saved {path} (r{rev})",
    wikiSaveFail: "Save failed",
    wikiCreateFail: "Failed to create page",
    wikiNotFound: "File not found: {path}",
    wikiLoading: "Loading\u2026",
    skillsEmpty: "No space skills yet. Enable Auto Skills or ask @Bot to distill reusable workflows into `skills/<slug>/SKILL.md`.",
    skillsView: "View File",
    skillsPromoted: "Promoted: {name}",
    skillsPromote: "Promote to Global Skill",
    skillsRepromote: "Re-sync Global",
    skillsPromoteDone: "Promoted to global Hermes skill: {name}",
    skillsPromoteFail: "Skill promotion failed",
    skillsToggleFail: "Failed to update skill status",
    revEmpty: "No revisions yet.",
    revExpand: "Expand",
    revCollapse: "Collapse",
    revFilesSummary: "{n} files: {list}",
    revNoTextDiff: "No file text changes",
    revMeta: "Revision r{rev} (parent r{parent})",
    revMetaRollback: " \xB7 rolled back from r{from}",
    revRevert: "Revert",
    revRestore: "Restore Snapshot",
    revRevertConfirm: "Revert file changes introduced by revision r{rev}?",
    revRestoreConfirm: "Restore the entire Wiki/Skills tree to snapshot r{rev}?",
    revRevertDone: "Reverted and committed r{rev}",
    revRestoreDone: "Restored snapshot as r{rev}",
    revDiffLoading: "Loading full diff\u2026",
    revDiffEmpty: "No file text differences in this revision.",
    trig_material_upload: "Material",
    trig_session_idle: "Idle Digest",
    trig_manual: "Manual",
    trig_bot_chat: "@Bot Edit",
    trig_user_edit: "Manual Edit",
    trig_agent_tool: "Agent Tool",
    trig_rollback: "Rollback",
    pageTitle: "Study Spaces",
    pageSearchPlaceholder: "Search spaces\u2026",
    pageShowArchived: "Show archived",
    pageNewSpace: "New Study Space",
    pageEmptyTitle: "No Study Spaces yet",
    pageEmptyDesc: "Create a Study Space to unify multi-session discussions, shared PDFs, auto-evolving Wiki notes, reusable skills, and a dedicated study companion.",
    pageCreateFirst: "Create First Space",
    pageBack: "All Spaces",
    pageSettings: "Settings",
    pageArchive: "Archive",
    pageRestore: "Restore",
    pageArchivedBadge: "Archived",
    pageDelete: "Delete",
    pageDeleteConfirm: 'Permanently delete Study Space "{name}" and its Wiki & uploaded materials? Original Hermes chats are preserved.',
    pageDeleted: "Study Space deleted",
    pageSessionsCount: "Bound Chats ({n})",
    pageAttachSession: "Attach Chat",
    pagePickSession: "Pick a recent Hermes session to attach:",
    pageNoAvailSessions: "No recent sessions available.",
    pageBoundBadge: "Bound",
    pageAlreadyIn: 'in "{name}"',
    pageSessionsEmpty: 'No chats attached yet. Click "Attach Chat" above or bind from any chat side panel.',
    pageSessionPin: "Pin",
    pageSessionUnpin: "Unpin",
    pageSessionDetach: "Detach",
    pageSessionAttached: "Session attached to Study Space",
    pageSessionDetached: "Session detached (original chat preserved)",
    pageTabMaterials: "Materials ({n})",
    pageTabWiki: "Wiki / Skills / Revisions",
    pageTabGraph: "Knowledge Graph",
    pageTabBot: "Space @Bot",
    graphTitle: "Knowledge Graph",
    graphLoading: "Building knowledge graph\u2026",
    graphEmpty: 'No knowledge nodes in "{name}" yet. Add Wiki pages, upload materials, or attach chats to grow your graph.',
    graphSearchPlaceholder: "Search nodes\u2026",
    graphSettings: "Display",
    graphFilters: "Filters",
    graphDisplay: "Display",
    graphForces: "Forces",
    graphShowOrphans: "Show orphans",
    graphShowLabels: "Show labels",
    graphShowArrows: "Directional arrows",
    graphForceCenter: "Center gravity",
    graphForceRepel: "Repel force",
    graphForceDistance: "Link distance",
    graphZoomIn: "Zoom in",
    graphZoomOut: "Zoom out",
    graphFitView: "Fit to view",
    graphRelayout: "Re-run physics layout",
    graphKind_wiki: "Wiki",
    graphKind_material: "Material",
    graphKind_skill: "Skill",
    graphKind_session: "Chat",
    graphKind_tag: "Tag",
    graphKind_unresolved: "Unresolved",
    graphLinksCount: "{n} links",
    graphConnectedNodes: "Connected ({n})",
    graphOpenWiki: "Open in Wiki",
    graphOpenSkill: "View Skill",
    graphOpenMaterial: "Read Material",
    graphOpenSession: "Open Chat",
    graphCreateNote: "Create Wiki Page",
    graphFilterLocal: "Focus Tag",
    graphLocal1: "Local \xB7 1-hop",
    graphLocal2: "Local \xB7 2-hop",
    graphLocalAll: "Show Global",
    graphLocalBadge: "Local {depth}-hop: {name}",
    graphExitLocal: "Return to full graph",
    graphAskBot: "Ask @Bot",
    graphStats: "{nodes} nodes \xB7 {edges} links",
    pageCardSessions: "{n} chats",
    pageCardMaterials: "{n} files",
    pageCardSkills: "{n} skills",
    pageCardPending: "{n} pending",
    pageNoDesc: "No description",
    modalEditTitle: "Study Space Settings",
    modalCreateTitle: "New Study Space",
    modalName: "Space Name *",
    modalNamePlaceholder: "e.g. LLM Inference Systems / Paper Reading",
    modalDesc: "Goal & Description",
    modalDescPlaceholder: "Topics, textbooks, or research focus for this space",
    modalPersona: "Companion @Bot Persona (optional)",
    modalPersonaPlaceholder: "e.g. Derive equations from first principles and end with 2 check questions",
    modalAutoDigest: "Auto-Digest on Idle",
    modalAutoDigestHint: "Consolidate bound chats into Wiki when idle",
    modalAutoSkills: "Auto-Evolve Space Skills",
    modalAutoSkillsHint: "Allow digest to distill `skills/<slug>/SKILL.md`",
    modalDelay: "Idle Delay (sec)",
    modalMinTurns: "Min Turns to Trigger",
    modalSave: "Save Changes",
    modalCreate: "Create Space",
    modalSaved: "Space settings saved",
    modalCreated: 'Created Study Space "{name}"',
    close: "Close"
  },
  zh: {
    nav: "\u5B66\u4E60\u7A7A\u95F4",
    pluginDesc: "\u5B66\u4E60\u7A7A\u95F4\uFF1A\u591A\u4F1A\u8BDD\u77E5\u8BC6\u5E93\u3001\u5171\u4EAB PDF/\u56FE\u7247\u8D44\u6599\u7CBE\u8BFB\u3001CAS \u4FEE\u8BA2\u5386\u53F2\u4E0E Diff \u56DE\u6EDA\u3001\u81EA\u52A8\u5F52\u7EB3\u3001\u9009\u4E2D\u5F15\u7528\u3001\u7075\u52A8\u5C9B\u5165\u53E3\u4E0E\u590D\u53E4\u50CF\u7D20\u4F34\u8BFB\u7CBE\u7075\u3002",
    openPage: "\u6253\u5F00\u5B66\u4E60\u7A7A\u95F4",
    openCompanion: "\u6253\u5F00/\u5207\u6362\u5B66\u4E60\u7A7A\u95F4\u4FA7\u8FB9\u680F",
    companionTitle: "\u5B66\u4E60\u7A7A\u95F4",
    statusBarTipBound: "\u5B66\u4E60\u7A7A\u95F4\uFF1A{name}\uFF08\u70B9\u51FB\u6253\u5F00\u53F3\u4FA7\u4F34\u8BFB\u9762\u677F\uFF09",
    statusBarTipDefault: "\u6253\u5F00\u5B66\u4E60\u7A7A\u95F4\u4FA7\u8FB9\u9762\u677F (\u2318\u2325S)",
    statusBarLabel: "\u5B66\u4E60\u7A7A\u95F4",
    selectAddToChat: "\u6DFB\u52A0\u5230\u5BF9\u8BDD",
    selectAskSidebar: "\u5728\u4FA7\u8FB9\u680F\u63D0\u95EE",
    selectQuoteBot: "\u5F15\u7528\u56DE\u590D",
    selectAskBot: "\u95EE\u7A7A\u95F4 @Bot",
    selectAddMainChat: "\u6DFB\u52A0\u5230\u4E3B\u5BF9\u8BDD",
    selectMainQuoteToast: "\u5DF2\u6DFB\u52A0\u5230\u4E3B\u5BF9\u8BDD\u5F15\u7528",
    selectBotQuoteToast: "\u5DF2\u6DFB\u52A0\u5230 @Bot \u5F15\u7528",
    selectSourceLabel: "\u5BF9\u8BDD\u9009\u4E2D\u5185\u5BB9",
    quoteCount: "{n} \u6761\u5F15\u7528",
    quoteCountPlural: "{n} \u6761\u5F15\u7528",
    quoteSelectedTitle: "\u5DF2\u9009\u5F15\u7528\uFF08{n}\uFF09",
    quoteInsertInput: "\u63D2\u5165\u8F93\u5165\u6846",
    quoteClearAll: "\u5168\u90E8\u6E05\u9664",
    quoteRemoveOne: "\u79FB\u9664\u6B64\u6761\u5F15\u7528",
    quotePreviewTip: "\u70B9\u51FB\u9884\u89C8\u6216\u7BA1\u7406\u5F15\u7528\u5185\u5BB9",
    quoteClearTip: "\u6E05\u9664\u5F15\u7528",
    quoteDefaultLabel: "\u9009\u4E2D\u5185\u5BB9",
    islandSpacePanel: "\u7A7A\u95F4\u9762\u677F",
    islandDigest: "\u5F52\u7EB3",
    islandDigesting: "\u5F52\u7EB3\u4E2D",
    islandPendingTip: "{name} \xB7 \u5F85\u6D88\u5316 {n} \u8F6E",
    islandDigestDone: "\u672C\u4F1A\u8BDD\u5DF2\u5F52\u7EB3\u5230\u5B66\u4E60\u7A7A\u95F4 Wiki",
    islandDigestFail: "\u5F52\u7EB3\u5931\u8D25",
    badgeTitle: "\u5B66\u4E60\u7A7A\u95F4\uFF1A{name}",
    menuAddToSpace: "\u52A0\u5165\u5B66\u4E60\u7A7A\u95F4",
    menuNoSpaces: "\u6682\u65E0\u5B66\u4E60\u7A7A\u95F4",
    menuAddedToSpace: "\u5DF2\u52A0\u5165\u5B66\u4E60\u7A7A\u95F4\u300C{name}\u300D",
    menuOpenSpace: "\u6253\u5F00\u300C{name}\u300D",
    menuRemoveFromSpace: "\u79FB\u51FA\u5B66\u4E60\u7A7A\u95F4",
    menuRemovedFromSpace: "\u5DF2\u4ECE\u5B66\u4E60\u7A7A\u95F4\u300C{name}\u300D\u79FB\u51FA",
    menuNewSpace: "\u65B0\u5EFA\u5B66\u4E60\u7A7A\u95F4\u2026",
    companionIdle: "\u5F85\u673A \xB7 \u542C\u6B4C\u4F11\u606F\u4E2D",
    companionWorking: "\u5DE5\u4F5C\u4E2D \xB7 \u6B63\u5728\u601D\u8003\u56DE\u590D",
    companionOrganizing: "\u540E\u53F0\u6574\u7406 \xB7 \u6B63\u5728\u5F52\u7EB3\u77E5\u8BC6\u5E93",
    companionPreviewHint: "\uFF08\u70B9\u51FB\u53EF\u9884\u89C8\u5207\u6362\u52A8\u4F5C\uFF09",
    companionClearTip: "\u6E05\u7A7A\u5F53\u524D\u4F34\u5B66\u5BF9\u8BDD",
    companionFullPageTip: "\u6253\u5F00\u5B66\u4E60\u7A7A\u95F4\u5B8C\u6574\u9875\u9762",
    companionSkinTip: "\u81EA\u5B9A\u4E49\u4F34\u8BFB\u89D2\u8272\u76AE\u80A4",
    companionSkinTitle: "\u81EA\u5B9A\u4E49\u4F34\u8BFB\u89D2\u8272\u76AE\u80A4",
    companionSkinDesc: "\u53EF\u4E3A\u4E09\u79CD\u72B6\u6001\u5206\u522B\u4E0A\u4F20 PNG/WebP/GIF \u56FE\u7247\uFF08\u6216\u4EC5\u4E0A\u4F20\u300C\u5F85\u673A\u300D\u56FE\u4F5C\u4E3A\u901A\u7528\u5F62\u8C61\uFF09\uFF0C\u4FDD\u5B58\u5728\u5F53\u524D\u6D4F\u89C8\u5668\u672C\u5730\u3002",
    companionSkinIdle: "\u5F85\u673A\u72B6\u6001\u56FE",
    companionSkinWorking: "\u5DE5\u4F5C\u72B6\u6001\u56FE",
    companionSkinOrganizing: "\u6574\u7406\u72B6\u6001\u56FE",
    companionSkinUpload: "\u4E0A\u4F20\u56FE\u7247",
    companionSkinClear: "\u6E05\u9664",
    companionSkinResetAll: "\u6062\u590D\u9ED8\u8BA4\u50CF\u7D20\u89D2\u8272",
    companionSkinTooLarge: "\u5355\u5F20\u56FE\u7247\u4E0D\u80FD\u8D85\u8FC7 512 KB",
    companionSkinInvalidType: "\u4EC5\u652F\u6301 PNG\u3001JPEG\u3001WebP \u6216 GIF \u4F4D\u56FE\u683C\u5F0F",
    companionSkinSaved: "\u5DF2\u66F4\u65B0\u4F34\u8BFB\u89D2\u8272\u76AE\u80A4",
    companionSkinResetDone: "\u5DF2\u6062\u590D\u9ED8\u8BA4\u50CF\u7D20\u4F34\u8BFB\u89D2\u8272",
    unboundTitleChat: "\u5F53\u524D\u4F1A\u8BDD\u5C1A\u672A\u52A0\u5165\u5B66\u4E60\u7A7A\u95F4",
    unboundTitleIdle: "\u9009\u62E9\u4E00\u4E2A\u5B66\u4E60\u7A7A\u95F4\u5F00\u59CB\u4F34\u5B66",
    unboundDesc: "\u52A0\u5165\u5B66\u4E60\u7A7A\u95F4\u540E\uFF0C\u4F1A\u81EA\u52A8\u6CE8\u5165\u7A7A\u95F4 Wiki \u4E0E\u8D44\u6599\uFF0C\u5E76\u53EF\u968F\u65F6\u5728\u4FA7\u8FB9\u680F\u4F34\u8BFB\u8BA8\u8BBA\u3002",
    unboundJoinBtn: "\u52A0\u5165\u5F53\u524D\u4F1A\u8BDD",
    unboundJoining: "\u52A0\u5165\u4E2D\u2026",
    unboundOpenBtn: "\u76F4\u63A5\u5BF9\u8BDD",
    unboundCreateFirst: "\u521B\u5EFA\u7B2C\u4E00\u4E2A\u5B66\u4E60\u7A7A\u95F4",
    unboundJoined: "\u5DF2\u5C06\u5F53\u524D\u4F1A\u8BDD\u52A0\u5165\u5B66\u4E60\u7A7A\u95F4",
    unboundJoinFail: "\u7ED1\u5B9A\u4F1A\u8BDD\u5931\u8D25",
    loadingSpace: "\u52A0\u8F7D\u5B66\u4E60\u7A7A\u95F4\u2026",
    botEmptySidebar: "\u5212\u9009\u5DE6\u4FA7\u5BF9\u8BDD\u5185\u5BB9\u70B9\u51FB\u300C\u5728\u4FA7\u8FB9\u680F\u63D0\u95EE\u300D\u5373\u53EF\u5F15\u7528\u8BA8\u8BBA\uFF0C\u4E5F\u53EF\u4EE5\u76F4\u63A5\u63D0\u95EE\u6216\u8BA9\u6211\u6574\u7406\u7B14\u8BB0\u5230\u300C{name}\u300D\u3002",
    botEmptyFull: "\u8FD9\u662F\u300C{name}\u300D\u7684\u4E13\u5C5E @Bot \u52A9\u6559\uFF08\u72EC\u7ACB\u6301\u4E45\u5316\uFF0C\u4E0D\u6C61\u67D3\u5DE6\u4FA7\u4F1A\u8BDD\u5217\u8868\uFF09\u3002\u53EF\u63A5\u6536\u9009\u4E2D\u5F15\u7528\uFF0C\u4E5F\u53EF\u76F4\u63A5\u6574\u7406\u5E76\u63D0\u4EA4 Wiki \u66F4\u65B0\u3002",
    botPlaceholderSidebar: "\u5411\u4F34\u8BFB\u63D0\u95EE\u2026",
    botPlaceholderFull: "\u5411\u7A7A\u95F4 @Bot \u63D0\u95EE\uFF0C\u6216\u6574\u7406\u66F4\u65B0 Wiki\u2026",
    botSendTip: "\u53D1\u9001\uFF08Enter \u53D1\u9001\uFF0CShift+Enter \u6362\u884C\uFF09",
    botRoleUser: "\u4F60",
    botRoleCompanion: "\u4F34\u8BFB",
    botThinkingSidebar: "\u6B63\u5728\u601D\u8003\u2026",
    botThinkingFull: "@Bot \u6B63\u5728\u7ED3\u5408\u7A7A\u95F4 Wiki \u4E0E\u8D44\u6599\u601D\u8003\u2026",
    botQuotedFrom: "\u5F15\u7528\u81EA {label}",
    botRevCommitted: "\u5DF2\u63D0\u4EA4\u4FEE\u8BA2 r{rev}",
    botViewDiff: "\u67E5\u770B Diff",
    botUndo: "\u4E00\u952E\u64A4\u56DE",
    botCopy: "\u590D\u5236",
    botCopied: "\u5DF2\u590D\u5236",
    botClearConfirm: "\u786E\u8BA4\u6E05\u7A7A\u5F53\u524D\u7A7A\u95F4\u7684\u4F34\u5B66\u5BF9\u8BDD\u5386\u53F2\uFF1F\u4E0D\u4F1A\u5F71\u54CD Wiki \u4E0E\u4E3B\u4F1A\u8BDD\u3002",
    botCleared: "\u5DF2\u6E05\u7A7A\u4F34\u5B66\u5BF9\u8BDD\u5386\u53F2",
    botClearFail: "\u6E05\u7A7A\u5931\u8D25",
    botReplyFail: "\u7A7A\u95F4 @Bot \u56DE\u590D\u5931\u8D25",
    botRevUpdated: "\u5DF2\u66F4\u65B0\u77E5\u8BC6\u5E93\u4FEE\u8BA2 r{rev}",
    botUndoDone: "\u5DF2\u64A4\u56DE\u6539\u52A8\uFF0C\u5F53\u524D\u4FEE\u8BA2 r{rev}",
    botUndoFail: "\u64A4\u56DE\u5931\u8D25",
    botDigestAll: "\u7ACB\u5373\u5F52\u7EB3\u5168\u7A7A\u95F4",
    botDigesting: "\u5F52\u7EB3\u4E2D\u2026",
    botDigestDone: "\u5168\u7A7A\u95F4\u5F52\u7EB3\u5B8C\u6210",
    botQuickGaps: "\u68B3\u7406\u77E5\u8BC6\u76F2\u533A",
    botQuickGapsPrompt: "\u8BF7\u7ED3\u5408\u672C\u7A7A\u95F4\u76EE\u524D\u7684 Wiki \u548C\u8D44\u6599\uFF0C\u5E2E\u6211\u68B3\u7406\u6700\u5173\u952E\u7684\u77E5\u8BC6\u76F2\u533A\u4E0E\u6613\u9519\u70B9\uFF0C\u5E76\u66F4\u65B0 wiki/gaps.md\u3002",
    botQuickOutline: "\u751F\u6210\u590D\u4E60\u63D0\u7EB2",
    botQuickOutlinePrompt: "\u8BF7\u57FA\u4E8E\u672C\u7A7A\u95F4\u77E5\u8BC6\u5E93\u4E3A\u6211\u751F\u6210\u4E00\u4EFD\u7ED3\u6784\u5316\u7684\u590D\u4E60\u63D0\u7EB2\u548C 3 \u9053\u81EA\u6D4B\u9898\u3002",
    botQuickSkill: "\u6C89\u6DC0\u4E3A\u7A7A\u95F4\u6280\u80FD",
    botQuickSkillPrompt: "\u8BF7\u63D0\u70BC\u672C\u7A7A\u95F4\u4E2D\u6700\u503C\u5F97\u590D\u7528\u7684\u5206\u6790\u5957\u8DEF\u6216\u89E3\u9898\u6E05\u5355\uFF0C\u6C89\u6DC0\u4E3A\u4E00\u4E2A\u65B0\u7684\u7A7A\u95F4\u6280\u80FD `skills/<slug>/SKILL.md`\u3002",
    matUploadBtn: "\u4E0A\u4F20\u6587\u4EF6",
    matModalTitle: "\u4E0A\u4F20\u6587\u4EF6",
    matModalSection: "\u6E90\u6587\u4EF6",
    matModalDropHint: "\u4ECE\u6B64\u7535\u8111\u6DFB\u52A0\u6587\u4EF6\uFF0C\u6216\u62D6\u62FD PDF / \u56FE\u7247 / Markdown / \u4EE3\u7801\u5230\u6B64\u5904",
    matModalAddBtn: "\u6DFB\u52A0",
    matModalConfirm: "\u4E0A\u4F20\u6587\u4EF6",
    matModalConfirmCount: "\u4E0A\u4F20\u6587\u4EF6 ({n})",
    matModalUploading: "\u4E0A\u4F20\u4E2D\u2026",
    matDropHint: "\u62D6\u62FD PDF / \u56FE\u7247 / Markdown / \u4EE3\u7801\u5230\u6B64\u5904",
    matChooseFiles: "\u9009\u62E9\u6587\u4EF6",
    matUploading: "\u4E0A\u4F20\u89E3\u6790\u4E2D\u2026",
    matUploaded: "\u5DF2\u5165\u5E93\u8D44\u6599\uFF1A{name}",
    matUploadFail: "\u8D44\u6599\u4E0A\u4F20\u5931\u8D25",
    matFileTooLarge: "\u6587\u4EF6\u300C{name}\u300D\u8D85\u8FC7 50 MB \u4E0A\u4F20\u4E0A\u9650",
    matEmpty: "\u6682\u65E0\u5171\u4EAB\u8D44\u6599\u3002\u4E0A\u4F20\u540E\u5C06\u81EA\u52A8\u63D0\u53D6\u9875\u6570\u3001\u5927\u7EB2\u4E0E\u6587\u672C\uFF0C\u5E76\u7D22\u5F15\u5230\u7A7A\u95F4 Wiki\u3002",
    matDeleteConfirm: "\u786E\u8BA4\u5220\u9664\u8D44\u6599\u300C{name}\u300D\uFF1F",
    matDeleted: "\u5DF2\u5220\u9664\u8D44\u6599",
    matDeleteFail: "\u5220\u9664\u8D44\u6599\u5931\u8D25",
    matPages: "{n} \u9875",
    matPageCounter: "\u7B2C {page} / {max} \u9875",
    matShowText: "\u770B\u63D0\u53D6\u6587\u672C",
    matShowRender: "\u770B\u9875\u9762\u6E32\u67D3",
    matQuoteMain: "\u5F15\u7528\u5230\u4E3B\u5BF9\u8BDD",
    matQuoteBot: "\u95EE\u4F34\u8BFB",
    matQuoteAdded: "\u5DF2\u6DFB\u52A0\u5F15\u7528\uFF1A{anchor}",
    matOutlineTitle: "\u76EE\u5F55\u5927\u7EB2\uFF08{n} \u9879\uFF09",
    matLoadingPage: "\u6B63\u5728\u52A0\u8F7D\u7B2C {page} \u9875\u2026",
    matPageError: "\u9875\u9762\u52A0\u8F7D\u5931\u8D25\uFF1A{err}",
    matNoPreview: "\u8BE5\u9875\u6CA1\u6709\u53EF\u9884\u89C8\u7684\u6587\u672C\u6216\u56FE\u50CF\u3002",
    matCloseReader: "\u5173\u95ED (Esc)",
    matOutlineBtn: "\u76EE\u5F55",
    matAiToggle: "AI \u7CBE\u8BFB",
    matPrevPage: "\u4E0A\u4E00\u9875 (\u2190)",
    matNextPage: "\u4E0B\u4E00\u9875 (\u2192)",
    matOpenHint: "\u70B9\u51FB\u9605\u8BFB\u539F\u6587",
    matAiTitle: "\u5355\u9875 AI \u7CBE\u8BFB",
    matAiSaveWiki: "\u540C\u65F6\u5199\u5165 Wiki",
    matAiRun: "AI \u7CBE\u8BFB\u672C\u9875",
    matAiRerun: "\u91CD\u65B0\u7CBE\u8BFB",
    matAiRunning: "\u7CBE\u8BFB\u5206\u6790\u4E2D\u2026",
    matAiPromptPlaceholder: "\u53EF\u9009\uFF1A\u6307\u5B9A\u672C\u9875\u7CBE\u8BFB\u4FA7\u91CD\u70B9\uFF08\u4F8B\u5982\uFF1A\u63A8\u5BFC\u516C\u5F0F (3) \u7684\u6BCF\u4E00\u6B65\uFF09",
    matAiCached: "\u5DF2\u52A0\u8F7D\u7F13\u5B58\u7CBE\u8BFB\u7B14\u8BB0",
    matAiDone: "\u672C\u9875 AI \u7CBE\u8BFB\u5B8C\u6210",
    matAiDoneWiki: "AI \u7CBE\u8BFB\u5B8C\u6210\u5E76\u5DF2\u5199\u5165 Wiki (r{rev})",
    matAiFail: "\u672C\u9875 AI \u7CBE\u8BFB\u5931\u8D25",
    wikiTabFiles: "Wiki ({n})",
    wikiTabSkills: "\u7A7A\u95F4\u6280\u80FD ({n})",
    wikiTabRevs: "\u4FEE\u8BA2\u5386\u53F2 ({n})",
    wikiNewPage: "\u65B0\u9875\u9762",
    wikiNewPagePlaceholder: "\u4F8B\u5982\uFF1Aattention-math \u6216 topics/kv-cache",
    wikiCreate: "\u521B\u5EFA",
    wikiEdit: "\u7F16\u8F91",
    wikiCancel: "\u53D6\u6D88",
    wikiSave: "\u63D0\u4EA4\u4FDD\u5B58",
    wikiSaving: "\u4FDD\u5B58\u4E2D\u2026",
    wikiSummaryPlaceholder: "\u53EF\u9009\uFF1A\u4FEE\u8BA2\u6458\u8981\uFF08\u4F8B\u5982\uFF1A\u8865\u5145 RoPE \u63A8\u5BFC\uFF09",
    wikiSaved: "\u5DF2\u4FDD\u5B58 {path} (r{rev})",
    wikiSaveFail: "\u4FDD\u5B58\u5931\u8D25",
    wikiCreateFail: "\u521B\u5EFA\u9875\u9762\u5931\u8D25",
    wikiNotFound: "\u672A\u627E\u5230\u6587\u4EF6\uFF1A{path}",
    wikiLoading: "\u8BFB\u53D6\u4E2D\u2026",
    skillsEmpty: "\u6682\u65E0\u7A7A\u95F4\u6F14\u5316\u6280\u80FD\u3002\u5F00\u542F\u81EA\u52A8\u6F14\u5316\u6216\u5411\u7A7A\u95F4 @Bot \u8981\u6C42\u300C\u603B\u7ED3\u4E3A\u6280\u80FD\u300D\u540E\uFF0C\u5C06\u81EA\u52A8\u751F\u6210\u53EF\u590D\u7528\u7684 `SKILL.md`\u3002",
    skillsView: "\u67E5\u770B\u5185\u5BB9",
    skillsPromoted: "\u5DF2\u63D0\u5347\uFF1A{name}",
    skillsPromote: "\u63D0\u5347\u4E3A\u5168\u5C40\u6280\u80FD",
    skillsRepromote: "\u91CD\u65B0\u540C\u6B65\u5168\u5C40",
    skillsPromoteDone: "\u5DF2\u63D0\u5347\u4E3A\u5168\u5C40 Hermes \u6280\u80FD\uFF1A{name}",
    skillsPromoteFail: "\u63D0\u5347\u6280\u80FD\u5931\u8D25",
    skillsToggleFail: "\u5207\u6362\u6280\u80FD\u72B6\u6001\u5931\u8D25",
    revEmpty: "\u6682\u65E0\u4FEE\u8BA2\u5386\u53F2\u3002",
    revExpand: "\u5C55\u5F00",
    revCollapse: "\u6536\u8D77",
    revFilesSummary: "{n} \u4E2A\u6587\u4EF6\uFF1A{list}",
    revNoTextDiff: "\u65E0\u6587\u4EF6\u6587\u672C\u53D8\u52A8",
    revMeta: "\u4FEE\u8BA2 r{rev}\uFF08\u7236\u7248\u672C r{parent}\uFF09",
    revMetaRollback: " \xB7 \u56DE\u6EDA\u81EA r{from}",
    revRevert: "\u64A4\u56DE\u672C\u6B21",
    revRestore: "\u6062\u590D\u5230\u6B64\u7248\u672C",
    revRevertConfirm: "\u786E\u8BA4\u64A4\u56DE\u4FEE\u8BA2 r{rev} \u7684\u6587\u4EF6\u53D8\u66F4\uFF1F",
    revRestoreConfirm: "\u786E\u8BA4\u5C06\u6574\u4E2A\u7A7A\u95F4 Wiki/\u6280\u80FD\u6062\u590D\u5230 r{rev} \u65F6\u523B\u7684\u5FEB\u7167\uFF1F",
    revRevertDone: "\u5DF2\u64A4\u56DE\u4FEE\u8BA2\u5E76\u63D0\u4EA4\u65B0\u7248\u672C r{rev}",
    revRestoreDone: "\u5DF2\u6062\u590D\u5230\u5FEB\u7167\u5E76\u63D0\u4EA4 r{rev}",
    revDiffLoading: "\u6B63\u5728\u52A0\u8F7D\u5B8C\u6574\u53D8\u66F4\u5185\u5BB9\u2026",
    revDiffEmpty: "\u8BE5\u4FEE\u8BA2\u65E0\u6587\u4EF6\u6587\u672C\u5DEE\u5F02\uFF08\u53EF\u80FD\u4EC5\u66F4\u65B0\u4E86\u4F1A\u8BDD\u6458\u8981\uFF09\u3002",
    trig_material_upload: "\u8D44\u6599\u5165\u5E93",
    trig_session_idle: "\u7A7A\u95F2\u5F52\u7EB3",
    trig_manual: "\u624B\u52A8\u5F52\u7EB3",
    trig_bot_chat: "@Bot \u66F4\u65B0",
    trig_user_edit: "\u624B\u52A8\u7F16\u8F91",
    trig_agent_tool: "Agent \u5DE5\u5177",
    trig_rollback: "\u7248\u672C\u56DE\u6EDA",
    pageTitle: "\u5B66\u4E60\u7A7A\u95F4\uFF08Study Spaces\uFF09",
    pageSearchPlaceholder: "\u641C\u7D22\u5B66\u4E60\u7A7A\u95F4\u2026",
    pageShowArchived: "\u663E\u793A\u5DF2\u5F52\u6863",
    pageNewSpace: "\u65B0\u5EFA\u5B66\u4E60\u7A7A\u95F4",
    pageEmptyTitle: "\u8FD8\u6CA1\u6709\u5B66\u4E60\u7A7A\u95F4",
    pageEmptyDesc: "\u521B\u5EFA\u4E00\u4E2A\u5B66\u4E60\u7A7A\u95F4\uFF0C\u628A\u540C\u4E00\u95E8\u8BFE\u3001\u540C\u4E00\u7BC7\u8BBA\u6587\u6216\u540C\u4E00\u4E2A\u7814\u7A76\u4E3B\u9898\u4E0B\u7684\u591A\u6BB5\u5BF9\u8BDD\u3001PDF \u8D44\u6599\u3001Wiki \u7B14\u8BB0\u548C\u7A7A\u95F4\u6280\u80FD\u7EDF\u4E00\u7EC4\u7EC7\u5728\u4E00\u8D77\u3002",
    pageCreateFirst: "\u65B0\u5EFA\u7B2C\u4E00\u4E2A\u5B66\u4E60\u7A7A\u95F4",
    pageBack: "\u8FD4\u56DE\u5217\u8868",
    pageSettings: "\u8BBE\u7F6E",
    pageArchive: "\u5F52\u6863",
    pageRestore: "\u6062\u590D",
    pageArchivedBadge: "\u5DF2\u5F52\u6863",
    pageDelete: "\u5220\u9664",
    pageDeleteConfirm: "\u786E\u8BA4\u6C38\u4E45\u5220\u9664\u5B66\u4E60\u7A7A\u95F4\u300C{name}\u300D\u53CA\u5176 Wiki \u4E0E\u4E0A\u4F20\u8D44\u6599\uFF1F\uFF08\u539F Hermes \u4F1A\u8BDD\u4E0D\u53D7\u5F71\u54CD\uFF09",
    pageDeleted: "\u5DF2\u5220\u9664\u5B66\u4E60\u7A7A\u95F4",
    pageSessionsCount: "\u7ED1\u5B9A\u4F1A\u8BDD\uFF08{n}\uFF09",
    pageAttachSession: "\u7ED1\u5B9A\u4F1A\u8BDD",
    pagePickSession: "\u9009\u62E9\u6700\u8FD1\u7684 Hermes \u4F1A\u8BDD\u52A0\u5165\u6B64\u7A7A\u95F4\uFF1A",
    pageNoAvailSessions: "\u6682\u65E0\u53EF\u7ED1\u5B9A\u4F1A\u8BDD\u3002",
    pageBoundBadge: "\u5DF2\u7ED1\u5B9A",
    pageAlreadyIn: "\u5DF2\u5728\u300C{name}\u300D",
    pageSessionsEmpty: "\u5C1A\u672A\u7ED1\u5B9A\u4EFB\u4F55\u5BF9\u8BDD\u3002\u70B9\u51FB\u53F3\u4E0A\u89D2\u300C\u7ED1\u5B9A\u4F1A\u8BDD\u300D\uFF0C\u6216\u5728\u4EFB\u610F\u804A\u5929\u53F3\u4FA7\u9762\u677F\u4E2D\u4E00\u952E\u52A0\u5165\u3002",
    pageSessionPin: "\u7F6E\u9876",
    pageSessionUnpin: "\u53D6\u6D88\u7F6E\u9876",
    pageSessionDetach: "\u89E3\u7ED1\u4F1A\u8BDD",
    pageSessionAttached: "\u4F1A\u8BDD\u5DF2\u7ED1\u5B9A\u5230\u5B66\u4E60\u7A7A\u95F4",
    pageSessionDetached: "\u5DF2\u89E3\u7ED1\u4F1A\u8BDD\uFF08\u539F\u5BF9\u8BDD\u4FDD\u7559\u5728 Hermes \u4E2D\uFF09",
    pageTabMaterials: "\u5171\u4EAB\u8D44\u6599 ({n})",
    pageTabWiki: "\u77E5\u8BC6\u5E93 / \u6280\u80FD / \u4FEE\u8BA2\u5386\u53F2",
    pageTabGraph: "\u77E5\u8BC6\u56FE\u8C31",
    pageTabBot: "\u7A7A\u95F4 @Bot",
    graphTitle: "\u77E5\u8BC6\u56FE\u8C31",
    graphLoading: "\u6B63\u5728\u6784\u5EFA\u77E5\u8BC6\u56FE\u8C31\u2026",
    graphEmpty: "\u300C{name}\u300D\u6682\u65E0\u77E5\u8BC6\u8282\u70B9\u3002\u521B\u5EFA Wiki \u7B14\u8BB0\u3001\u4E0A\u4F20\u8D44\u6599\u6216\u7ED1\u5B9A\u5BF9\u8BDD\u540E\uFF0C\u4F1A\u81EA\u52A8\u7EC7\u6210\u77E5\u8BC6\u56FE\u8C31\u3002",
    graphSearchPlaceholder: "\u641C\u7D22\u8282\u70B9\u2026",
    graphSettings: "\u56FE\u8C31\u8BBE\u7F6E",
    graphFilters: "\u8282\u70B9\u7B5B\u9009",
    graphDisplay: "\u663E\u793A\u9009\u9879",
    graphForces: "\u529B\u5B66\u5E03\u5C40",
    graphShowOrphans: "\u663E\u793A\u5B64\u7ACB\u8282\u70B9",
    graphShowLabels: "\u663E\u793A\u8282\u70B9\u540D\u79F0",
    graphShowArrows: "\u663E\u793A\u6709\u5411\u7BAD\u5934",
    graphForceCenter: "\u4E2D\u5FC3\u5F15\u529B",
    graphForceRepel: "\u8282\u70B9\u65A5\u529B",
    graphForceDistance: "\u8FDE\u7EBF\u8DDD\u79BB",
    graphZoomIn: "\u653E\u5927",
    graphZoomOut: "\u7F29\u5C0F",
    graphFitView: "\u81EA\u9002\u5E94\u5C45\u4E2D",
    graphRelayout: "\u91CD\u65B0\u5E03\u5C40",
    graphKind_wiki: "Wiki",
    graphKind_material: "\u8D44\u6599",
    graphKind_skill: "\u6280\u80FD",
    graphKind_session: "\u4F1A\u8BDD",
    graphKind_tag: "\u6807\u7B7E",
    graphKind_unresolved: "\u5F85\u5EFA",
    graphLinksCount: "{n} \u6761\u5173\u8054",
    graphConnectedNodes: "\u5173\u8054\u8282\u70B9\uFF08{n}\uFF09",
    graphOpenWiki: "\u6253\u5F00 Wiki",
    graphOpenSkill: "\u67E5\u770B\u6280\u80FD",
    graphOpenMaterial: "\u9605\u8BFB\u8D44\u6599",
    graphOpenSession: "\u6253\u5F00\u4F1A\u8BDD",
    graphCreateNote: "\u65B0\u5EFA\u6B64\u9875\u9762",
    graphFilterLocal: "\u805A\u7126\u6B64\u6807\u7B7E",
    graphLocal1: "\u5C40\u90E8 \xB7 1\u8DF3",
    graphLocal2: "\u5C40\u90E8 \xB7 2\u8DF3",
    graphLocalAll: "\u6062\u590D\u5168\u5C40",
    graphLocalBadge: "\u5C40\u90E8 {depth}\u8DF3\uFF1A{name}",
    graphExitLocal: "\u9000\u51FA\u5C40\u90E8\u89C6\u56FE",
    graphAskBot: "\u95EE @Bot",
    graphStats: "{nodes} \u8282\u70B9 \xB7 {edges} \u8FDE\u7EBF",
    pageCardSessions: "{n} \u4F1A\u8BDD",
    pageCardMaterials: "{n} \u8D44\u6599",
    pageCardSkills: "{n} \u6280\u80FD",
    pageCardPending: "\u5F85\u6D88\u5316 {n} \u8F6E",
    pageNoDesc: "\uFF08\u65E0\u63CF\u8FF0\uFF09",
    modalEditTitle: "\u7F16\u8F91\u5B66\u4E60\u7A7A\u95F4\u8BBE\u7F6E",
    modalCreateTitle: "\u65B0\u5EFA\u5B66\u4E60\u7A7A\u95F4",
    modalName: "\u7A7A\u95F4\u540D\u79F0 *",
    modalNamePlaceholder: "\u4F8B\u5982\uFF1ALLM \u63A8\u7406\u7CFB\u7EDF\u7CBE\u8BFB / \u8BBA\u6587\u7B14\u8BB0",
    modalDesc: "\u5B66\u4E60\u76EE\u6807\u4E0E\u8BF4\u660E",
    modalDescPlaceholder: "\u63CF\u8FF0\u8BE5\u7A7A\u95F4\u7684\u4E3B\u9898\u3001\u6838\u5FC3\u6559\u6750\u6216\u5173\u6CE8\u91CD\u70B9",
    modalPersona: "\u7A7A\u95F4 @Bot \u4EBA\u8BBE / \u6307\u5BFC\u504F\u597D\uFF08\u53EF\u9009\uFF09",
    modalPersonaPlaceholder: "\u4F8B\u5982\uFF1A\u6309\u7B2C\u4E00\u6027\u539F\u7406\u63A8\u5BFC\u516C\u5F0F\uFF0C\u6BCF\u6B21\u603B\u7ED3\u540E\u5217\u51FA 2 \u9053\u601D\u8003\u9898",
    modalAutoDigest: "\u4F1A\u8BDD\u7A7A\u95F2\u81EA\u52A8\u5F52\u7EB3\uFF08Auto Digest\uFF09",
    modalAutoDigestHint: "\u5BF9\u8BDD\u505C\u6B62\u540E\u81EA\u52A8\u6C89\u6DC0\u5230\u7A7A\u95F4 Wiki",
    modalAutoSkills: "\u81EA\u52A8\u6F14\u5316\u7A7A\u95F4\u6280\u80FD\uFF08Auto Skills\uFF09",
    modalAutoSkillsHint: "\u5F52\u7EB3\u65F6\u5141\u8BB8\u63D0\u70BC `skills/<slug>/SKILL.md`",
    modalDelay: "\u7A7A\u95F2\u5EF6\u8FDF\uFF08\u79D2\uFF09",
    modalMinTurns: "\u89E6\u53D1\u6700\u5C11\u8F6E\u6B21",
    modalSave: "\u4FDD\u5B58\u66F4\u6539",
    modalCreate: "\u521B\u5EFA\u7A7A\u95F4",
    modalSaved: "\u7A7A\u95F4\u8BBE\u7F6E\u5DF2\u4FDD\u5B58",
    modalCreated: "\u5DF2\u521B\u5EFA\u5B66\u4E60\u7A7A\u95F4\u300C{name}\u300D",
    close: "\u5173\u95ED"
  }
};
var boundI18n = null;
var $localeTick = atom2(0);
function bindI18n(i18n) {
  boundI18n = i18n;
  i18n.register(STUDY_SPACES_LOCALES);
  const unsub = i18n.onLocaleChange(() => {
    $localeTick.set($localeTick.get() + 1);
  });
  return () => {
    unsub();
    boundI18n = null;
  };
}
function interpolate(template, params) {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => k in params ? String(params[k]) : `{${k}}`);
}
function t(key, params) {
  const raw = boundI18n ? boundI18n.t(key, params) : "";
  if (raw && raw !== key) {
    return interpolate(raw, params);
  }
  const fallback = STUDY_SPACES_LOCALES.en[key] ?? key;
  return interpolate(fallback, params);
}
function useT() {
  useValue2($localeTick);
  return t;
}

// src/components/QuotePillChip.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function QuotePillChip({ quotes, onRemoveOne, onClearAll, onInsertInline }) {
  const t2 = useT();
  const [open, setOpen] = useState(false);
  if (quotes.length === 0) return null;
  const label = quotes.length === 1 ? t2("quoteCount", { n: 1 }) : t2("quoteCountPlural", { n: quotes.length });
  return /* @__PURE__ */ jsxs("div", { className: "ss-quote-chip-wrap", children: [
    open && /* @__PURE__ */ jsxs("div", { className: "ss-quote-preview-pop", children: [
      /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }, children: [
        /* @__PURE__ */ jsx("span", { className: "ss-subtle", style: { fontWeight: 600 }, children: t2("quoteSelectedTitle", { n: quotes.length }) }),
        /* @__PURE__ */ jsxs("div", { style: { display: "flex", alignItems: "center", gap: 4 }, children: [
          onInsertInline && /* @__PURE__ */ jsx(
            "button",
            {
              className: "ss-btn ss-btn--sm",
              onClick: () => {
                setOpen(false);
                onInsertInline();
              },
              type: "button",
              children: t2("quoteInsertInput")
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              className: "ss-btn ss-btn--sm",
              onClick: () => {
                setOpen(false);
                onClearAll();
              },
              type: "button",
              children: t2("quoteClearAll")
            }
          )
        ] })
      ] }),
      quotes.map((q, idx) => /* @__PURE__ */ jsxs(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 6,
            padding: "6px 8px",
            borderRadius: 8,
            background: "var(--portal-surface-control, var(--ui-bg-secondary))"
          },
          children: [
            /* @__PURE__ */ jsxs("div", { style: { minWidth: 0, flex: 1 }, children: [
              /* @__PURE__ */ jsxs("div", { className: "ss-subtle", style: { marginBottom: 2 }, children: [
                "#",
                idx + 1,
                " \xB7 ",
                q.source_label || t2("quoteDefaultLabel")
              ] }),
              /* @__PURE__ */ jsx(
                "div",
                {
                  style: {
                    fontSize: 12,
                    color: "var(--ui-text-primary)",
                    display: "-webkit-box",
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                    whiteSpace: "pre-wrap"
                  },
                  children: q.text
                }
              )
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                className: "ss-quote-chip-close",
                title: t2("quoteRemoveOne"),
                onClick: () => {
                  onRemoveOne(q.id);
                  if (quotes.length <= 1) setOpen(false);
                },
                type: "button",
                children: /* @__PURE__ */ jsx(Codicon, { name: "close", size: "0.72rem" })
              }
            )
          ]
        },
        q.id
      ))
    ] }),
    /* @__PURE__ */ jsxs(
      "div",
      {
        className: "ss-quote-chip",
        role: "button",
        tabIndex: 0,
        title: t2("quotePreviewTip"),
        onClick: () => setOpen((v) => !v),
        onKeyDown: (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((v) => !v);
          }
        },
        children: [
          /* @__PURE__ */ jsxs(
            "svg",
            {
              width: "14",
              height: "14",
              viewBox: "0 0 16 16",
              fill: "none",
              "aria-hidden": "true",
              style: { color: "var(--ui-text-tertiary)", flexShrink: 0 },
              children: [
                /* @__PURE__ */ jsx(
                  "path",
                  {
                    d: "M3 3.25C3 2.56 3.56 2 4.25 2h7.5C12.44 2 13 2.56 13 3.25v6.5c0 .69-.56 1.25-1.25 1.25H7.2l-2.62 2.18a.5.5 0 0 1-.83-.38V11h-.5A1.25 1.25 0 0 1 2 9.75v-6.5C2 2.56 2.56 2 3.25 2",
                    stroke: "currentColor",
                    strokeWidth: "1.25",
                    strokeLinecap: "round",
                    strokeLinejoin: "round"
                  }
                ),
                /* @__PURE__ */ jsx("path", { d: "M5.25 5.5h5.5M5.25 8h3.5", stroke: "currentColor", strokeWidth: "1.2", strokeLinecap: "round" })
              ]
            }
          ),
          /* @__PURE__ */ jsx("span", { children: label }),
          /* @__PURE__ */ jsx(
            "button",
            {
              className: "ss-quote-chip-close",
              title: t2("quoteClearTip"),
              onClick: (e) => {
                e.stopPropagation();
                setOpen(false);
                onClearAll();
              },
              type: "button",
              children: /* @__PURE__ */ jsx(Codicon, { name: "close", size: "0.72rem" })
            }
          )
        ]
      }
    )
  ] });
}

// src/components/SelectionQuoteBar.tsx
import { jsx as jsx2 } from "react/jsx-runtime";
function SelectionQuoteBar() {
  const composerSession = useComposerSession();
  const sid = composerSession.storedSessionId ?? composerSession.sessionId;
  const allQuotes = useValue3($pendingMainQuotes);
  const matching = allQuotes.filter((q) => !q.targetSessionKey || !sid || q.targetSessionKey === sid);
  if (matching.length === 0) return null;
  const insertInline = () => {
    const combined = matching.map(formatQuoteMarkdown).filter(Boolean).join("\n\n");
    if (!combined) return;
    void host3.composer.insertText(sid, `${combined}

`, { mode: "prefix" }).then((ok) => {
      if (ok) {
        clearMainQuotes(sid);
        host3.composer.focus(sid);
      }
    });
  };
  return /* @__PURE__ */ jsx2("div", { className: "ss-root", children: /* @__PURE__ */ jsx2(
    QuotePillChip,
    {
      quotes: matching,
      onRemoveOne: removeMainQuote,
      onClearAll: () => clearMainQuotes(sid),
      onInsertInline: insertInline
    }
  ) });
}

// src/components/SessionSpaceBadge.tsx
import {
  Codicon as Codicon2,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  host as host4,
  useMutation,
  useQuery
} from "@hermes/plugin-sdk";
import { useState as useState2 } from "react";
import { Fragment, jsx as jsx3, jsxs as jsxs2 } from "react/jsx-runtime";
function SessionSpaceBadge({ sessionId }) {
  const t2 = useT();
  const scope = useStudyScope();
  const [menuOpen, setMenuOpen] = useState2(false);
  const mapQuery = useQuery({
    queryKey: studyKeys.sessionMap(scope),
    queryFn: getSessionSpaceMap,
    refetchInterval: 45e3,
    staleTime: 1e4
  });
  const spacesQuery = useQuery({
    queryKey: studyKeys.spaces(scope, false),
    queryFn: () => listSpaces(false),
    enabled: menuOpen,
    staleTime: 15e3
  });
  const attachMut = useMutation({
    mutationFn: ({ spaceId }) => attachSession(spaceId, sessionId),
    onSuccess: async (_res, vars) => {
      await invalidateStudySpace(vars.spaceId);
      host4.notify({ kind: "success", message: t2("menuAddedToSpace", { name: vars.spaceName }) });
    },
    onError: (err) => host4.notifyError(err, t2("unboundJoinFail"))
  });
  const detachMut = useMutation({
    mutationFn: ({ spaceId }) => detachSession(spaceId, sessionId),
    onSuccess: async (_res, vars) => {
      await invalidateStudySpace(vars.spaceId);
      host4.notify({ kind: "info", message: t2("menuRemovedFromSpace", { name: vars.spaceName }) });
    },
    onError: (err) => host4.notifyError(err, t2("botUndoFail"))
  });
  const entry = mapQuery.data?.map?.[sessionId] ?? null;
  const spaces = spacesQuery.data?.spaces ?? [];
  const busy = attachMut.isPending || detachMut.isPending;
  const stopRowClick = (e) => {
    e.stopPropagation();
  };
  return /* @__PURE__ */ jsx3(
    "span",
    {
      className: "ss-session-slot",
      onClick: stopRowClick,
      onPointerDown: stopRowClick,
      onMouseDown: stopRowClick,
      children: /* @__PURE__ */ jsxs2(DropdownMenu, { open: menuOpen, onOpenChange: setMenuOpen, children: [
        /* @__PURE__ */ jsx3(DropdownMenuTrigger, { asChild: true, children: entry ? /* @__PURE__ */ jsxs2(
          "button",
          {
            className: "ss-session-badge",
            type: "button",
            title: `${t2("badgeTitle", { name: entry.space_name })} \xB7 ${t2("menuAddToSpace")}`,
            "aria-label": `${t2("badgeTitle", { name: entry.space_name })} \xB7 ${t2("menuAddToSpace")}`,
            children: [
              /* @__PURE__ */ jsx3(Codicon2, { name: "beaker", size: "0.65rem" }),
              /* @__PURE__ */ jsx3("span", { className: "ss-session-badge-name", children: entry.space_name })
            ]
          }
        ) : /* @__PURE__ */ jsx3(
          "button",
          {
            className: "ss-session-add-btn",
            type: "button",
            title: t2("menuAddToSpace"),
            "aria-label": t2("menuAddToSpace"),
            children: /* @__PURE__ */ jsx3(Codicon2, { name: "beaker", size: "0.72rem" })
          }
        ) }),
        /* @__PURE__ */ jsxs2(
          DropdownMenuContent,
          {
            align: "end",
            side: "right",
            sideOffset: 6,
            className: "ss-session-dropdown",
            onClick: stopRowClick,
            onPointerDown: stopRowClick,
            children: [
              /* @__PURE__ */ jsx3("div", { className: "ss-session-dropdown-header", children: t2("menuAddToSpace") }),
              spacesQuery.isLoading && spaces.length === 0 ? /* @__PURE__ */ jsx3("div", { className: "ss-session-dropdown-empty", children: t2("wikiLoading") }) : spaces.length === 0 ? /* @__PURE__ */ jsx3("div", { className: "ss-session-dropdown-empty", children: t2("menuNoSpaces") }) : spaces.map((sp) => {
                const isCurrent = entry?.space_id === sp.space_id;
                return /* @__PURE__ */ jsxs2(
                  DropdownMenuItem,
                  {
                    disabled: busy,
                    onSelect: () => {
                      if (isCurrent) {
                        $selectedSpaceId.set(sp.space_id);
                        host4.navigate("/study-spaces");
                        return;
                      }
                      attachMut.mutate({ spaceId: sp.space_id, spaceName: sp.name });
                    },
                    children: [
                      /* @__PURE__ */ jsx3(Codicon2, { name: "beaker", size: "0.78rem" }),
                      /* @__PURE__ */ jsx3("span", { className: "ss-session-dropdown-label", children: sp.name }),
                      isCurrent && /* @__PURE__ */ jsx3("span", { className: "ss-session-dropdown-check", children: /* @__PURE__ */ jsx3(Codicon2, { name: "check", size: "0.76rem" }) })
                    ]
                  },
                  sp.space_id
                );
              }),
              entry && /* @__PURE__ */ jsxs2(Fragment, { children: [
                /* @__PURE__ */ jsx3(DropdownMenuSeparator, {}),
                /* @__PURE__ */ jsxs2(
                  DropdownMenuItem,
                  {
                    onSelect: () => {
                      $selectedSpaceId.set(entry.space_id);
                      host4.navigate("/study-spaces");
                    },
                    children: [
                      /* @__PURE__ */ jsx3(Codicon2, { name: "link-external", size: "0.78rem" }),
                      /* @__PURE__ */ jsx3("span", { className: "ss-session-dropdown-label", children: t2("menuOpenSpace", { name: entry.space_name }) })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxs2(
                  DropdownMenuItem,
                  {
                    variant: "destructive",
                    disabled: busy,
                    onSelect: () => detachMut.mutate({ spaceId: entry.space_id, spaceName: entry.space_name }),
                    children: [
                      /* @__PURE__ */ jsx3(Codicon2, { name: "close", size: "0.78rem" }),
                      /* @__PURE__ */ jsx3("span", { className: "ss-session-dropdown-label", children: t2("menuRemoveFromSpace") })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsx3(DropdownMenuSeparator, {}),
              /* @__PURE__ */ jsxs2(
                DropdownMenuItem,
                {
                  onSelect: () => {
                    $pendingCreateAttachSessionId.set(sessionId);
                    $selectedSpaceId.set(null);
                    host4.navigate("/study-spaces");
                  },
                  children: [
                    /* @__PURE__ */ jsx3(Codicon2, { name: "add", size: "0.78rem" }),
                    /* @__PURE__ */ jsx3("span", { className: "ss-session-dropdown-label", children: t2("menuNewSpace") })
                  ]
                }
              )
            ]
          }
        )
      ] })
    }
  );
}

// src/components/SpaceContextBanner.tsx
import { Codicon as Codicon3, host as host5, useComposerSession as useComposerSession2, useMutation as useMutation2, useQuery as useQuery2 } from "@hermes/plugin-sdk";
import { jsx as jsx4, jsxs as jsxs3 } from "react/jsx-runtime";
function SpaceContextBanner() {
  const t2 = useT();
  const scope = useStudyScope();
  const composerSession = useComposerSession2();
  const sid = composerSession.storedSessionId ?? composerSession.sessionId;
  const mapQuery = useQuery2({
    queryKey: studyKeys.sessionMap(scope),
    queryFn: getSessionSpaceMap,
    refetchInterval: 3e4,
    staleTime: 5e3,
    enabled: Boolean(sid)
  });
  const bound = sid ? mapQuery.data?.map?.[sid] ?? null : null;
  const digestMut = useMutation2({
    mutationFn: async () => {
      const spId = bound.space_id;
      setSpaceDigesting(spId, true);
      try {
        return await triggerDigest(spId, { session_ids: sid ? [sid] : void 0, immediate: true });
      } finally {
        setSpaceDigesting(spId, false);
      }
    },
    onSuccess: async (res) => {
      await invalidateStudySpace(bound?.space_id);
      host5.notify({ kind: "success", message: res.summary || t2("islandDigestDone") });
    },
    onError: (err) => host5.notifyError(err, t2("islandDigestFail"))
  });
  if (!bound) return null;
  const pending = bound.pending_user_turns;
  const tip = pending > 0 ? t2("islandPendingTip", { name: bound.space_name, n: pending }) : bound.space_name;
  return /* @__PURE__ */ jsxs3(
    "div",
    {
      className: `ss-root ss-island${digestMut.isPending ? " ss-island--busy" : ""}`,
      title: tip,
      children: [
        /* @__PURE__ */ jsxs3(
          "button",
          {
            className: "ss-island-orb",
            "aria-label": t2("badgeTitle", { name: bound.space_name }),
            onClick: () => openCompanionPane({ spaceId: bound.space_id }),
            type: "button",
            children: [
              /* @__PURE__ */ jsx4("span", { className: digestMut.isPending ? "ss-spin" : void 0, children: /* @__PURE__ */ jsx4(Codicon3, { name: digestMut.isPending ? "sync" : "beaker", size: "0.82rem" }) }),
              pending > 0 && !digestMut.isPending && /* @__PURE__ */ jsx4("span", { className: "ss-island-dot" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs3("div", { className: "ss-island-actions", children: [
          /* @__PURE__ */ jsx4("span", { className: "ss-island-sep", "aria-hidden": "true" }),
          /* @__PURE__ */ jsx4(
            "button",
            {
              className: "ss-island-btn",
              onClick: () => openCompanionPane({ spaceId: bound.space_id }),
              type: "button",
              children: t2("islandSpacePanel")
            }
          ),
          /* @__PURE__ */ jsx4("span", { className: "ss-island-sep", "aria-hidden": "true" }),
          /* @__PURE__ */ jsxs3(
            "button",
            {
              className: "ss-island-btn",
              disabled: digestMut.isPending,
              onClick: () => digestMut.mutate(),
              type: "button",
              children: [
                /* @__PURE__ */ jsx4("span", { children: digestMut.isPending ? t2("islandDigesting") : t2("islandDigest") }),
                pending > 0 && !digestMut.isPending && /* @__PURE__ */ jsx4("span", { className: "ss-island-count", children: pending })
              ]
            }
          )
        ] })
      ]
    }
  );
}

// src/components/SpacePage.tsx
import { Codicon as Codicon9, GlyphSpinner as GlyphSpinner5, host as host11, Switch as Switch2, useMutation as useMutation7, useQuery as useQuery7, useValue as useValue8 } from "@hermes/plugin-sdk";
import { useEffect as useEffect6, useState as useState8 } from "react";

// src/components/SpaceBotTab.tsx
import { Codicon as Codicon5, GlyphSpinner, host as host7, MessageTextContent, useMutation as useMutation3, useQuery as useQuery3, useValue as useValue5 } from "@hermes/plugin-sdk";
import { useEffect as useEffect2, useRef as useRef2, useState as useState4 } from "react";

// src/components/CompanionAvatar.tsx
import { Codicon as Codicon4, host as host6, useValue as useValue4 } from "@hermes/plugin-sdk";
import { useEffect, useRef, useState as useState3 } from "react";

// src/assets/companionSprite.ts
var COMPANION_SPRITES = {
  idle: [
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABgklEQVR42u1WMW7DMAyUDE99gGEEHVzDk9EndGiAblnzhgwZOvUtfYXXbgXSoW8IOgSxhyAw/IBMBpSJAStLFikr7RICBmyJ5lEUeaQQN7nJP4vkKCdppkzrXdvIqzoAwMdDbdyf3T94OyIp4AAMQLrgfa4TEQc8L8rLSQEoL8qLY8dDbb0msgNJmindCAY36WAnuBLr4MvPWlQvv41hcPxu05mUA3Cyrm1kkmaKa3i/27LyIKaW1ffXx6ihp+eFVwQiW53jdxc41smL0phHTgfg/rGs1m+DesfJpn/b/iNdQdc28v3Rm9C8JaYqnqrNgAnh+1RtxN1yHpaK4Q7zohzkACYeUyLud1syNcspPSBETyD1AlPYdVDfzkjKAdwPXn/G94N2Q9yMbCc27U9mwjGm06kZ1ilkNckBGyv6UjA7CV1NiVN65IGEa9BnJIvEFYTTjNg5AKG2DSLaDKFcUfGKAJ4JbeDcwcQZ0r5Xqu+V0mcGvI6f4GVoYzm8HuzEfylnzu3UM+8bCWMAAAAASUVORK5CYII=",
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABj0lEQVR42u1XPU7DMBR2opwhihBDGmWKOAIDAxsrZ2BgYOIsnCIrG1IZOEPFUDUdoqjqATpVCgO86vPDf69xWailSPZ7tr/P78+OUud2bv+9JTjIi3LE8XazTk5NIOOC+7dOKaVUezv7NZkTjE4UAXg/L8pxvx+NH+knWcC2QV6U49B/W+XicmbcBPSj1BopgZDpkQwHr+rmYHICqurmQGzoOyW1REobvlwlyXazTjgZDo4uoTGSmByEP2Q0SyA49rHZ5KI0NPlfuvFquRBlRRY68eP91am/vrk7ygJpSEr6wHFOVTdKkpapS/nw+KwFoinQTHJcN4kAggx9p4a+08Bs8igu4IVm1861ooP9XTvX5FGyAFOQxwAWHlMgrpaL4DvCm4YmIJerpJeTdyKPZk6G+156F2ShMUBgT59uffRK6DuxSX+SSkgBxkszyUOK1SQCtqp4bAkWB6HvUuKpR+t87vBagN4IIadBcCDsfCWJXUAnNb0DuLWkV7PTDfgAtcnxix6EthxH+V/8R0RvX+b9ATkVpEtkAAAAAElFTkSuQmCC"
  ],
  working: [
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABmklEQVR42u1WvU7DMBA+V5kyMlRV1aG1smDxCAywgsSAmHgABoSYeIyOVYc+Q9WhEl3LwDMEhiphiCLEA2Q1Q3TVNXH81yCQ6C2JY5+/L3ef7wxwsIP9d2O+jt3eUKq+f31+sB8lgMB5lirn+4ORExHmCo7ACFQ1Om9DouMLziOx/VME4pHYEsuztDFNXgRoiBEciVEgSsLGAlcCFJy+N61pTQPd3lC6bAwAkGxiow5qEYgLKUXItE6vL89a4NOzS2uSnSr4JCmfTWfeBE7X8EjUNKIlIELGHnj5rC68u3+qiZGKrTpu8jOeAlP427bAx6mYr2uVEMfFfA3hzXm7pwBzyCNR0wAtPCohJptYW5qZbYMx9QDfnhBQ8MVypVx0fXUhcaP+YCRVoa8Ce2vg6OQYAAAmSTm+Ld5gsVztkKA94fFd35C8RIjguoaEQFUQxbzUpYHZpICkAvIsNVY6FKpNS2Y68bVh1iI0VSwfm03HdnXgNyOwowGMwmw6dr5c+voHLgD73H5buZLxSIDrpcS6F5j+cN/5P2vfQ8jYFolzj98AAAAASUVORK5CYII=",
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABgklEQVR42mNgGAWjYKQDRnI1ikko/Mcm/urFA0aaOgBm8bMn97HKS8kokuQQRlIth1kMswgdIMsT4wgmci1XUtGC+xRmkZKKFtxhz57cxxlNZDkAOYhhlsMchmwRsiOIASy4JLKu/P8/TYcRIwiRLUdm41JDVghkXfn/P0cJQiOL2zh4E20wsWqxhsA0HUZGBhwhwMDAwHDkwFaqWE50LoDFsZKKFkHL0R1x7841vNmS6ESYllWCkhCxJTRs4sj6SEqE+ACuQgiXOFWzIQMDA8O3NfvJkqNJGkAueMhJA4zEVjCE6gBy6wQWZMvXbdqGVVGQn9d/mEFSMor/8cU7KaUg1kS4jEuTgYGBgSFHCcJ/d+U6w7pN21AcgVwn5N3AXyGRVRDBLCcmN6BbghwiUPn/+KKBkZgoQIoKosp6WEIlpkpmxJf4qAGIToSESixywKxpPcSVAwMZAihpABYKs6b1kNy4JFc/CykWUNL6pUpdoKSiRVJrh6S6gJAPKZUftAAATfjMjFCa51kAAAAASUVORK5CYII="
  ],
  organizing: [
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABbUlEQVR42mNgGAWjYKQDRlI1iEko/Mcm/urFA0aaOgBm8bMn97HKS8kokuUQRmIth1kMswgdIMuT4ggmUi1XUtGC+xRmkZKKFtxhz57cxxlNZDkAOYhhlsMchmwRsiNIASzEKkS2HJmNSw3V0oCYhMJ/Ug2+d+ca0emAhRSDjxzYilfexsGb5BBgIjbPE7IcWY2SihZGGiE7EaZllWAkRuTEhs7HpY/iXEArQFIa+LZmP0ZJCON/W7OfgSvEkbq5ABaHSipaGGkAueDBlhDv3blGVNFMVDbEVwdQWiewEFvb4fIxVdOAmITC/5A99wn6ELluwKYeKv+fmIqJEVfFQ4wDsNWO6PoJOQLDAYTy76xpPQTLfFiCpVkIEHIAsTkAay4gVHwSYzkpDRKSmmSkWk5M+5GFnKwDC2J8oYIvPc2a1vMf5ggWcvMvzAB8UdZQlY0zIVPUHkDPerjE825QuTLC1ebDJb7GRZFh0AMAGYW/uPfSmF8AAAAASUVORK5CYII=",
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABoklEQVR42mNgGAWjYKQDRlI1iEko/Mcm/urFA0aaOgBm8bMn97HKS8kokuUQRmIth1kMswgdIMuT4ggmUi1XUtGC+xRmkZKKFtxhz57cxxlNZDkAOYhhlsMchmwRsiNIASzEKkS2HJmNSw3V0oCYhMJ/Ug2+d+ca0emAhRSDjxzYilfexsGb5BBgIjbPE7IcWY2SihZGGiE7EaZllWAkRuTEhs7HpY/iXEArQFIa+LZmP0ZJCON/W7OfgSvEkbq5ABaHSipaGGkAueDBlhDv3blGVNGMIXnt2///WlyMjMTWAZTWCYzolk+5x8CQo8TAgM0R6MGObik5NSNKGtDiYmREDwFslU3eDfyVEdVLQkI+xiZPk5IQlsDQi2aYOLbCilADhoUYxeQCMQmF/yF7MBPvGhdFzBAQk1D4j6v0ggU5oUoJWw6YpIGpbg2uKGioysZq8KxpPQQtx1UDNrRNJT4NYEvd2CwipQ2AzVOzpvVgdwBy3OADMJ8Sk2YIhQDRienPn/////z5j1LF4hLHJo+MkdUSnQ1xFTCECh5y2ol0BQB+mOAHS+fDAgAAAABJRU5ErkJggg=="
  ]
};

// src/components/CompanionAvatar.tsx
import { jsx as jsx5, jsxs as jsxs4 } from "react/jsx-runtime";
var ACTION_ORDER = ["idle", "working", "organizing"];
var MAX_SKIN_BYTES = 512 * 1024;
var ALLOWED_SKIN_MIMES = /* @__PURE__ */ new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}
function CompanionAvatar({
  action,
  spaceName,
  onOpenFullPage,
  onClearHistory,
  showClear = false
}) {
  const t2 = useT();
  const customSkins = useValue4($customSkins);
  const [frameIdx, setFrameIdx] = useState3(0);
  const [previewAction, setPreviewAction] = useState3(null);
  const [skinModalOpen, setSkinModalOpen] = useState3(false);
  const idleRef = useRef(null);
  const workRef = useRef(null);
  const orgRef = useRef(null);
  useEffect(() => {
    if (action !== "idle") {
      setPreviewAction(null);
    }
  }, [action]);
  useEffect(() => {
    if (!previewAction) return;
    const timer = window.setTimeout(() => setPreviewAction(null), 4e3);
    return () => window.clearTimeout(timer);
  }, [previewAction]);
  const effectiveAction = previewAction ?? action;
  useEffect(() => {
    setFrameIdx(0);
    let cancelled = false;
    let timer = 0;
    const schedule = (current) => {
      const delay = effectiveAction === "idle" ? current === 0 ? 1250 : 520 : effectiveAction === "working" ? 380 : 540;
      timer = window.setTimeout(() => {
        if (cancelled) return;
        const next = current === 0 ? 1 : 0;
        setFrameIdx(next);
        schedule(next);
      }, delay);
    };
    schedule(0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [effectiveAction]);
  const customForAction = customSkins[effectiveAction] || customSkins.idle || null;
  const src = customForAction || COMPANION_SPRITES[effectiveAction][frameIdx];
  const cyclePreview = () => {
    const cur = previewAction ?? action;
    const next = ACTION_ORDER[(ACTION_ORDER.indexOf(cur) + 1) % ACTION_ORDER.length];
    setPreviewAction(next === action ? null : next);
  };
  const actionLabel = effectiveAction === "idle" ? t2("companionIdle") : effectiveAction === "working" ? t2("companionWorking") : t2("companionOrganizing");
  const tip = `${actionLabel}${spaceName ? ` \xB7 ${spaceName}` : ""} ${t2("companionPreviewHint")}`;
  const handleUploadSkin = async (target, file) => {
    if (!file) return;
    if (file.type && !ALLOWED_SKIN_MIMES.has(file.type.toLowerCase())) {
      host6.notify({ kind: "warning", message: t2("companionSkinInvalidType") });
      return;
    }
    if (file.size > MAX_SKIN_BYTES) {
      host6.notify({ kind: "warning", message: t2("companionSkinTooLarge") });
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (!isSafeCompanionSkinDataUrl(dataUrl) || !setCustomSkin(target, dataUrl)) {
        host6.notify({ kind: "warning", message: t2("companionSkinInvalidType") });
        return;
      }
      host6.notify({ kind: "success", message: t2("companionSkinSaved") });
    } catch (err) {
      host6.notifyError(err, "Failed to load image");
    }
  };
  const skinSlots = [
    { key: "idle", label: t2("companionSkinIdle"), ref: idleRef },
    { key: "working", label: t2("companionSkinWorking"), ref: workRef },
    { key: "organizing", label: t2("companionSkinOrganizing"), ref: orgRef }
  ];
  return /* @__PURE__ */ jsxs4("div", { className: "ss-companion-stage", children: [
    /* @__PURE__ */ jsxs4("div", { className: "ss-companion-tools", children: [
      /* @__PURE__ */ jsx5("button", { className: "ss-btn ss-btn--icon-sm", title: t2("companionSkinTip"), onClick: () => setSkinModalOpen(true), type: "button", children: /* @__PURE__ */ jsx5(Codicon4, { name: "symbol-color", size: "0.8rem" }) }),
      showClear && onClearHistory && /* @__PURE__ */ jsx5("button", { className: "ss-btn ss-btn--icon-sm ss-btn--icon-danger", title: t2("companionClearTip"), onClick: onClearHistory, type: "button", children: /* @__PURE__ */ jsx5(Codicon4, { name: "clear-all", size: "0.8rem" }) }),
      onOpenFullPage && /* @__PURE__ */ jsx5(
        "button",
        {
          className: "ss-btn ss-btn--icon-sm",
          title: t2("companionFullPageTip"),
          onClick: onOpenFullPage,
          type: "button",
          children: /* @__PURE__ */ jsx5(Codicon4, { name: "screen-full", size: "0.8rem" })
        }
      )
    ] }),
    /* @__PURE__ */ jsx5(
      "img",
      {
        className: `ss-companion-sprite ss-companion-sprite--${effectiveAction}`,
        src,
        width: 128,
        height: 128,
        alt: actionLabel,
        title: tip,
        draggable: false,
        onClick: cyclePreview
      }
    ),
    skinModalOpen && /* @__PURE__ */ jsx5("div", { className: "ss-modal-backdrop", onClick: () => setSkinModalOpen(false), children: /* @__PURE__ */ jsxs4("div", { className: "ss-modal", style: { maxWidth: 420 }, onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxs4("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
        /* @__PURE__ */ jsxs4("div", { className: "ss-title", children: [
          /* @__PURE__ */ jsx5(Codicon4, { name: "symbol-color", size: "0.95rem" }),
          t2("companionSkinTitle")
        ] }),
        /* @__PURE__ */ jsx5("button", { className: "ss-btn ss-btn--icon", onClick: () => setSkinModalOpen(false), title: t2("close"), type: "button", children: /* @__PURE__ */ jsx5(Codicon4, { name: "close", size: "0.85rem" }) })
      ] }),
      /* @__PURE__ */ jsx5("div", { className: "ss-muted", children: t2("companionSkinDesc") }),
      /* @__PURE__ */ jsx5("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: skinSlots.map((slot) => {
        const current = customSkins[slot.key];
        return /* @__PURE__ */ jsxs4(
          "div",
          {
            className: "ss-box",
            style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "8px 10px" },
            children: [
              /* @__PURE__ */ jsxs4("div", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [
                /* @__PURE__ */ jsx5(
                  "img",
                  {
                    src: current || COMPANION_SPRITES[slot.key][0],
                    width: 40,
                    height: 40,
                    alt: slot.label,
                    style: { imageRendering: "pixelated", objectFit: "contain" }
                  }
                ),
                /* @__PURE__ */ jsx5("span", { style: { fontWeight: 500 }, children: slot.label })
              ] }),
              /* @__PURE__ */ jsxs4("div", { style: { display: "flex", alignItems: "center", gap: 6 }, children: [
                /* @__PURE__ */ jsx5(
                  "input",
                  {
                    ref: slot.ref,
                    type: "file",
                    accept: "image/png,image/webp,image/gif,image/jpeg",
                    style: { display: "none" },
                    onChange: (e) => {
                      void handleUploadSkin(slot.key, e.target.files?.[0]);
                      e.target.value = "";
                    }
                  }
                ),
                /* @__PURE__ */ jsx5("button", { className: "ss-btn ss-btn--sm ss-btn--pill", onClick: () => slot.ref.current?.click(), type: "button", children: t2("companionSkinUpload") }),
                current && /* @__PURE__ */ jsx5("button", { className: "ss-btn ss-btn--sm", onClick: () => setCustomSkin(slot.key, null), type: "button", children: t2("companionSkinClear") })
              ] })
            ]
          },
          slot.key
        );
      }) }),
      /* @__PURE__ */ jsxs4("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, marginTop: 4 }, children: [
        /* @__PURE__ */ jsx5(
          "button",
          {
            className: "ss-btn ss-btn--md ss-btn--subtle",
            onClick: () => {
              resetCustomSkins();
              host6.notify({ kind: "info", message: t2("companionSkinResetDone") });
            },
            type: "button",
            children: t2("companionSkinResetAll")
          }
        ),
        /* @__PURE__ */ jsx5("button", { className: "ss-btn ss-btn--md ss-btn--primary", onClick: () => setSkinModalOpen(false), type: "button", children: t2("close") })
      ] })
    ] }) })
  ] });
}

// src/components/SpaceBotTab.tsx
import { jsx as jsx6, jsxs as jsxs5 } from "react/jsx-runtime";
function SpaceBotTab({
  spaceId,
  spaceName,
  mode = "full",
  externalWorking = false,
  externalOrganizing = false,
  onOpenFullPage
}) {
  const t2 = useT();
  const scope = useStudyScope();
  const pendingQuotes = useValue5($pendingBotQuotes);
  const botFocusReq = useValue5($botFocusRequest);
  const digestingMap = useValue5($digestingSpaces);
  const uploadingMap = useValue5($uploadingSpaces);
  const [input, setInput] = useState4("");
  const [copiedId, setCopiedId] = useState4(null);
  const bottomRef = useRef2(null);
  const textareaRef = useRef2(null);
  const copyTimerRef = useRef2(null);
  const isCompanion = mode === "companion";
  useEffect2(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);
  const handleCopy = (msgId, text) => {
    if (!navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(text).then(() => {
      setCopiedId(msgId);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedId((prev) => prev === msgId ? null : prev);
      }, 1500);
    }).catch(() => {
    });
  };
  useEffect2(() => {
    if (botFocusReq.tick > 0 && (!botFocusReq.mode || botFocusReq.mode === mode)) {
      textareaRef.current?.focus();
    }
  }, [botFocusReq, mode]);
  useEffect2(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(128, Math.max(28, el.scrollHeight))}px`;
  }, [input]);
  const msgsQuery = useQuery3({
    queryKey: studyKeys.botMessages(scope, spaceId),
    queryFn: () => getBotMessages(spaceId)
  });
  const messages = msgsQuery.data?.messages ?? [];
  useEffect2(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);
  const sendMut = useMutation3({
    mutationFn: (vars) => sendBotMessage(spaceId, {
      message: vars.text,
      quote: combineQuotesForBot(vars.quotes)
    }),
    onSuccess: async (res, vars) => {
      if (vars.clearInput) {
        setInput((cur) => cur.trim() === vars.text ? "" : cur);
      }
      removeBotQuotesByIds(vars.quotes.map((q) => q.id));
      await invalidateStudySpace(spaceId);
      if (res.revision) {
        host7.notify({ kind: "success", message: t2("botRevUpdated", { rev: res.revision.rev_no }) });
      }
    },
    onError: (err) => host7.notifyError(err, t2("botReplyFail"))
  });
  const digestMut = useMutation3({
    mutationFn: async () => {
      setSpaceDigesting(spaceId, true);
      try {
        return await triggerDigest(spaceId, { immediate: true });
      } finally {
        setSpaceDigesting(spaceId, false);
      }
    },
    onSuccess: async (res) => {
      await invalidateStudySpace(spaceId);
      host7.notify({ kind: "success", message: res.summary || t2("botDigestDone") });
    },
    onError: (err) => host7.notifyError(err, t2("islandDigestFail"))
  });
  const clearMut = useMutation3({
    mutationFn: () => clearBotMessages(spaceId),
    onSuccess: async () => {
      await invalidateStudySpace(spaceId);
      host7.notify({ kind: "info", message: t2("botCleared") });
    },
    onError: (err) => host7.notifyError(err, t2("botClearFail"))
  });
  const undoRevMut = useMutation3({
    mutationFn: (revNo) => revertRevision(spaceId, revNo),
    onSuccess: async (res) => {
      await invalidateStudySpace(spaceId);
      host7.notify({ kind: "info", message: t2("botUndoDone", { rev: res.revision.rev_no }) });
    },
    onError: (err) => host7.notifyError(err, t2("botUndoFail"))
  });
  const handleSubmit = () => {
    const clean = input.trim();
    if (!clean || sendMut.isPending) return;
    sendMut.mutate({ text: clean, quotes: [...pendingQuotes], clearInput: true });
  };
  const handleClear = () => {
    if (window.confirm(t2("botClearConfirm"))) {
      clearMut.mutate();
    }
  };
  const handleInspectRevision = (revNo) => {
    $selectedSpaceId.set(spaceId);
    $focusedRevisionNo.set(revNo);
    $wikiSubTab.set("revisions");
    $rightPaneTab.set("wiki");
    if (isCompanion) {
      host7.navigate("/study-spaces");
    }
  };
  const quickPrompts = [
    { label: t2("botQuickGaps"), text: t2("botQuickGapsPrompt") },
    { label: t2("botQuickOutline"), text: t2("botQuickOutlinePrompt") },
    { label: t2("botQuickSkill"), text: t2("botQuickSkillPrompt") }
  ];
  const companionAction = externalOrganizing || digestMut.isPending || Boolean(digestingMap[spaceId]) || Boolean(uploadingMap[spaceId]) ? "organizing" : sendMut.isPending || externalWorking ? "working" : "idle";
  return /* @__PURE__ */ jsxs5("div", { className: "ss-root", style: { display: "flex", flexDirection: "column", height: "100%", minHeight: 0, background: "transparent" }, children: [
    isCompanion ? /* @__PURE__ */ jsx6(
      CompanionAvatar,
      {
        action: companionAction,
        spaceName,
        onOpenFullPage,
        onClearHistory: handleClear,
        showClear: messages.length > 0
      }
    ) : /* @__PURE__ */ jsxs5(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 6,
          padding: "8px 14px",
          borderBottom: "1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary))",
          flexWrap: "wrap",
          flexShrink: 0
        },
        children: [
          /* @__PURE__ */ jsxs5("div", { style: { display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }, children: [
            /* @__PURE__ */ jsxs5(
              "button",
              {
                className: "ss-btn ss-btn--pill",
                disabled: digestMut.isPending,
                onClick: () => digestMut.mutate(),
                type: "button",
                children: [
                  /* @__PURE__ */ jsx6("span", { className: digestMut.isPending ? "ss-spin" : void 0, style: { display: "inline-flex" }, children: /* @__PURE__ */ jsx6(Codicon5, { name: "sync", size: "0.76rem" }) }),
                  digestMut.isPending ? t2("botDigesting") : t2("botDigestAll")
                ]
              }
            ),
            quickPrompts.map((qp) => /* @__PURE__ */ jsx6(
              "button",
              {
                className: "ss-btn",
                disabled: sendMut.isPending,
                onClick: () => sendMut.mutate({ text: qp.text, quotes: [...pendingQuotes], clearInput: false }),
                type: "button",
                children: qp.label
              },
              qp.label
            ))
          ] }),
          messages.length > 0 && /* @__PURE__ */ jsx6(
            "button",
            {
              className: "ss-btn ss-btn--icon ss-btn--icon-danger",
              title: t2("companionClearTip"),
              disabled: clearMut.isPending,
              onClick: handleClear,
              type: "button",
              children: /* @__PURE__ */ jsx6(Codicon5, { name: "clear-all", size: "0.82rem" })
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsx6("div", { className: "ss-scroll ss-bot-transcript", children: /* @__PURE__ */ jsxs5("div", { className: `ss-bot-column${isCompanion ? " ss-bot-column--companion" : ""}`, children: [
      msgsQuery.isLoading ? /* @__PURE__ */ jsxs5("div", { style: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: 24 }, children: [
        /* @__PURE__ */ jsx6(GlyphSpinner, {}),
        /* @__PURE__ */ jsx6("span", { className: "ss-muted", children: t2("wikiLoading") })
      ] }) : messages.length === 0 ? /* @__PURE__ */ jsx6("div", { className: "ss-bot-empty", children: isCompanion ? t2("botEmptySidebar", { name: spaceName }) : t2("botEmptyFull", { name: spaceName }) }) : messages.map((m) => {
        const roleLabel = m.role === "user" ? t2("botRoleUser") : isCompanion ? t2("botRoleCompanion") : `@Bot \xB7 ${spaceName}`;
        const timeLabel = m.created_at.slice(11, 16);
        const isUser = m.role === "user";
        if (isUser) {
          return /* @__PURE__ */ jsxs5(
            "div",
            {
              className: "ss-bot-turn ss-bot-turn--user",
              "data-ss-quote-context": "bot",
              "data-ss-quote-source": roleLabel,
              "data-ss-bot-mode": mode,
              children: [
                /* @__PURE__ */ jsx6("span", { className: "ss-bot-turn-time", "data-ss-no-quote": "true", children: timeLabel }),
                /* @__PURE__ */ jsxs5("div", { className: "ss-bot-user-bubble ss-selectable", "data-selectable-text": "true", dir: "auto", children: [
                  m.quote && m.quote.text && /* @__PURE__ */ jsxs5("div", { className: "ss-quote-block", children: [
                    /* @__PURE__ */ jsx6("div", { className: "ss-subtle", style: { marginBottom: 2 }, children: t2("botQuotedFrom", { label: m.quote.source_label || t2("quoteDefaultLabel") }) }),
                    /* @__PURE__ */ jsx6("div", { style: { whiteSpace: "pre-wrap" }, children: m.quote.text.slice(0, 260) })
                  ] }),
                  /* @__PURE__ */ jsx6(MessageTextContent, { text: m.content })
                ] })
              ]
            },
            m.msg_id
          );
        }
        const hasRevision = Boolean(m.revision_no);
        const isCopied = copiedId === m.msg_id;
        return /* @__PURE__ */ jsxs5(
          "div",
          {
            className: "ss-bot-turn ss-bot-turn--assistant",
            "data-ss-quote-context": "bot",
            "data-ss-quote-source": roleLabel,
            "data-ss-bot-mode": mode,
            children: [
              /* @__PURE__ */ jsx6("div", { className: "ss-bot-assistant-body ss-selectable", "data-selectable-text": "true", dir: "auto", children: /* @__PURE__ */ jsx6(MessageTextContent, { text: m.content }) }),
              /* @__PURE__ */ jsxs5(
                "div",
                {
                  className: `ss-bot-msg-foot${hasRevision ? " ss-bot-receipt" : " ss-bot-msg-foot--hover"}`,
                  "data-ss-no-quote": "true",
                  children: [
                    /* @__PURE__ */ jsxs5("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [
                      hasRevision && /* @__PURE__ */ jsxs5("span", { className: "ss-pill ss-pill--ok", children: [
                        /* @__PURE__ */ jsx6(Codicon5, { name: "git-commit", size: "0.72rem" }),
                        t2("botRevCommitted", { rev: m.revision_no })
                      ] }),
                      /* @__PURE__ */ jsx6(
                        "button",
                        {
                          className: "ss-btn ss-btn--icon-sm",
                          title: isCopied ? t2("botCopied") : t2("botCopy"),
                          "aria-label": isCopied ? t2("botCopied") : t2("botCopy"),
                          onClick: () => handleCopy(m.msg_id, m.content),
                          type: "button",
                          children: isCopied ? /* @__PURE__ */ jsx6("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", children: /* @__PURE__ */ jsx6(
                            "path",
                            {
                              d: "M3.5 8.5 6.5 11.5 12.5 4.5",
                              stroke: "currentColor",
                              strokeWidth: "1.5",
                              strokeLinecap: "round",
                              strokeLinejoin: "round"
                            }
                          ) }) : /* @__PURE__ */ jsxs5("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", children: [
                            /* @__PURE__ */ jsx6(
                              "rect",
                              {
                                x: "5.5",
                                y: "5.5",
                                width: "7.5",
                                height: "8.5",
                                rx: "1.5",
                                stroke: "currentColor",
                                strokeWidth: "1.25"
                              }
                            ),
                            /* @__PURE__ */ jsx6(
                              "path",
                              {
                                d: "M10.5 5.5V3.5A1.5 1.5 0 0 0 9 2H4.5A1.5 1.5 0 0 0 3 3.5V10A1.5 1.5 0 0 0 4.5 11.5H5.5",
                                stroke: "currentColor",
                                strokeWidth: "1.25",
                                strokeLinecap: "round"
                              }
                            )
                          ] })
                        }
                      ),
                      /* @__PURE__ */ jsx6("span", { className: "ss-bot-turn-time", children: timeLabel })
                    ] }),
                    hasRevision && /* @__PURE__ */ jsxs5("div", { style: { display: "flex", alignItems: "center", gap: 6 }, children: [
                      /* @__PURE__ */ jsxs5(
                        "button",
                        {
                          className: "ss-btn ss-btn--sm",
                          onClick: () => handleInspectRevision(m.revision_no),
                          type: "button",
                          children: [
                            /* @__PURE__ */ jsx6(Codicon5, { name: "history", size: "0.72rem" }),
                            t2("botViewDiff")
                          ]
                        }
                      ),
                      /* @__PURE__ */ jsxs5(
                        "button",
                        {
                          className: "ss-btn ss-btn--sm ss-btn--danger",
                          disabled: undoRevMut.isPending,
                          onClick: () => undoRevMut.mutate(m.revision_no),
                          type: "button",
                          children: [
                            /* @__PURE__ */ jsx6(Codicon5, { name: "discard", size: "0.72rem" }),
                            t2("botUndo")
                          ]
                        }
                      )
                    ] })
                  ]
                }
              )
            ]
          },
          m.msg_id
        );
      }),
      sendMut.isPending && /* @__PURE__ */ jsxs5("div", { className: "ss-bot-thinking", children: [
        /* @__PURE__ */ jsx6(GlyphSpinner, {}),
        /* @__PURE__ */ jsx6("span", { children: isCompanion ? t2("botThinkingSidebar") : t2("botThinkingFull") })
      ] }),
      /* @__PURE__ */ jsx6("div", { ref: bottomRef })
    ] }) }),
    /* @__PURE__ */ jsx6("div", { className: `ss-bot-composer-wrap${isCompanion ? " ss-bot-composer-wrap--companion" : ""}`, children: /* @__PURE__ */ jsxs5("div", { className: "ss-bot-composer-inner", children: [
      /* @__PURE__ */ jsx6(
        QuotePillChip,
        {
          quotes: pendingQuotes,
          onRemoveOne: removeBotQuote,
          onClearAll: clearBotQuotes
        }
      ),
      /* @__PURE__ */ jsxs5("div", { className: "ss-bot-composer-card", children: [
        /* @__PURE__ */ jsx6(
          "textarea",
          {
            ref: textareaRef,
            className: "ss-bot-textarea",
            rows: 1,
            title: t2("botSendTip"),
            placeholder: isCompanion ? t2("botPlaceholderSidebar") : t2("botPlaceholderFull"),
            value: input,
            onChange: (e) => setInput(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSubmit();
              }
            }
          }
        ),
        /* @__PURE__ */ jsx6(
          "button",
          {
            className: "ss-bot-send-btn",
            "aria-label": t2("botSendTip"),
            title: t2("botSendTip"),
            disabled: !input.trim() || sendMut.isPending,
            onClick: handleSubmit,
            type: "button",
            children: sendMut.isPending ? /* @__PURE__ */ jsx6("span", { className: "ss-spin", children: /* @__PURE__ */ jsx6(Codicon5, { name: "sync", size: "0.82rem" }) }) : /* @__PURE__ */ jsx6(Codicon5, { name: "arrow-up", size: "0.92rem" })
          }
        )
      ] })
    ] }) })
  ] });
}

// src/components/SpaceGraphTab.tsx
import { Codicon as Codicon6, GlyphSpinner as GlyphSpinner2, host as host8, useMutation as useMutation4, useQuery as useQuery4 } from "@hermes/plugin-sdk";
import { useCallback, useEffect as useEffect3, useMemo, useRef as useRef3, useState as useState5 } from "react";
import { jsx as jsx7, jsxs as jsxs6 } from "react/jsx-runtime";
var ALL_KINDS = ["wiki", "material", "skill", "session", "tag", "unresolved"];
function hashString(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}
function nodeRadiusFor(node) {
  const deg = Math.max(0, node.degree || 0);
  if (node.kind === "wiki" && node.meta?.is_index) {
    return 11 + Math.min(5, Math.sqrt(deg) * 1.4);
  }
  if (node.kind === "wiki") return 6.5 + Math.min(6, Math.sqrt(deg) * 1.8);
  if (node.kind === "skill") return 7 + Math.min(4.5, Math.sqrt(deg) * 1.4);
  if (node.kind === "material") return 6.8 + Math.min(4.5, Math.sqrt(deg) * 1.4);
  if (node.kind === "session") return 6 + Math.min(3.5, Math.sqrt(deg) * 1.2);
  if (node.kind === "tag") return 5 + Math.min(3, Math.sqrt(deg) * 1.1);
  return 5.5;
}
function readVar(cs, names, fallback) {
  for (const name of names) {
    const val = cs.getPropertyValue(name).trim();
    if (val) return val;
  }
  return fallback;
}
function readThemePalette(el) {
  if (!el || typeof window === "undefined") {
    return {
      wiki: "currentColor",
      skill: "currentColor",
      material: "currentColor",
      session: "currentColor",
      tag: "currentColor",
      unresolved: "currentColor",
      textPrimary: "currentColor",
      textSecondary: "currentColor",
      textTertiary: "currentColor",
      surface: "transparent",
      edge: "currentColor",
      accent: "currentColor",
      fontBody: "sans-serif"
    };
  }
  const cs = window.getComputedStyle(el);
  const probe = document.createElement("span");
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.pointerEvents = "none";
  el.appendChild(probe);
  const resolveColor = (cssExpr, fallback) => {
    probe.style.color = "";
    probe.style.color = cssExpr;
    const computed = window.getComputedStyle(probe).color;
    return computed || fallback;
  };
  const fallbackInk = cs.color || "currentColor";
  const primary = resolveColor("var(--ui-text-primary, var(--dt-foreground))", fallbackInk);
  const secondary = resolveColor("var(--ui-text-secondary, var(--ui-text-primary))", primary);
  const tertiary = resolveColor("var(--ui-text-tertiary, var(--ui-text-secondary))", secondary);
  const accent = resolveColor("var(--ui-accent, var(--portal-text-brand, var(--ui-text-primary)))", primary);
  const skill = resolveColor("var(--ui-success, var(--ui-green, var(--portal-status-online, var(--ui-accent))))", accent);
  const material = resolveColor(
    "var(--ui-status-warning, var(--ui-orange, var(--portal-status-pending, var(--ui-accent))))",
    accent
  );
  const tag = resolveColor("var(--ui-purple, var(--ui-accent))", accent);
  const surface = resolveColor(
    "var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-primary)))",
    cs.backgroundColor || "transparent"
  );
  probe.remove();
  const fontBody = readVar(cs, ["--portal-font-body", "--dt-font-sans"], cs.fontFamily || "sans-serif");
  return {
    wiki: accent,
    skill,
    material,
    session: secondary,
    tag,
    unresolved: tertiary,
    textPrimary: primary,
    textSecondary: secondary,
    textTertiary: tertiary,
    surface,
    edge: secondary,
    accent,
    fontBody
  };
}
function colorForKind(palette, kind) {
  switch (kind) {
    case "wiki":
      return palette.wiki;
    case "skill":
      return palette.skill;
    case "material":
      return palette.material;
    case "session":
      return palette.session;
    case "tag":
      return palette.tag;
    case "unresolved":
      return palette.unresolved;
  }
}
function truncateLabel(label, maxLen) {
  if (label.length <= maxLen) return label;
  return `${label.slice(0, maxLen - 1)}\u2026`;
}
function SpaceGraphTab({ spaceId, spaceName }) {
  const t2 = useT();
  const scope = useStudyScope();
  const graphQuery = useQuery4({
    queryKey: studyKeys.graph(scope, spaceId),
    queryFn: () => getSpaceGraph(spaceId),
    staleTime: 15e3
  });
  const createWikiMut = useMutation4({
    mutationFn: ({ slug, title }) => {
      const path = `wiki/${slug}.md`;
      return saveWikiFile(spaceId, {
        path,
        content: `# ${title}

`,
        summary: `Create ${path} from Knowledge Graph`
      });
    },
    onSuccess: async (res) => {
      await invalidateStudySpace(spaceId);
      $focusedWikiPath.set(res.path);
      $wikiSubTab.set("files");
      $rightPaneTab.set("wiki");
      host8.notify({ kind: "success", message: t2("wikiSaved", { path: res.path, rev: res.revision.rev_no }) });
    },
    onError: (err) => host8.notifyError(err, t2("wikiCreateFail"))
  });
  const [search, setSearch] = useState5("");
  const [settingsOpen, setSettingsOpen] = useState5(false);
  const [visibleKinds, setVisibleKinds] = useState5({
    wiki: true,
    material: true,
    skill: true,
    session: true,
    tag: true,
    unresolved: true
  });
  const [showOrphans, setShowOrphans] = useState5(true);
  const [showLabels, setShowLabels] = useState5(true);
  const [showArrows, setShowArrows] = useState5(true);
  const [localDepth, setLocalDepth] = useState5(0);
  const [centerForce, setCenterForce] = useState5(0.026);
  const [repelForce, setRepelForce] = useState5(260);
  const [linkDistance, setLinkDistance] = useState5(112);
  const [selectedId, setSelectedId] = useState5(null);
  const [hoveredId, setHoveredId] = useState5(null);
  const [layoutTick, setLayoutTick] = useState5(0);
  const containerRef = useRef3(null);
  const canvasRef = useRef3(null);
  const rawNodes = graphQuery.data?.nodes ?? [];
  const rawEdges = graphQuery.data?.edges ?? [];
  const adjacency = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const n of rawNodes) map.set(n.id, /* @__PURE__ */ new Set());
    for (const e of rawEdges) {
      map.get(e.source)?.add(e.target);
      map.get(e.target)?.add(e.source);
    }
    return map;
  }, [rawNodes, rawEdges]);
  const filteredGraph = useMemo(() => {
    let allowedIds = null;
    if (localDepth > 0 && selectedId && adjacency.has(selectedId)) {
      allowedIds = /* @__PURE__ */ new Set([selectedId]);
      let frontier = /* @__PURE__ */ new Set([selectedId]);
      for (let step = 0; step < localDepth; step += 1) {
        const next = /* @__PURE__ */ new Set();
        for (const id of frontier) {
          for (const nb of adjacency.get(id) ?? []) {
            if (!allowedIds.has(nb)) {
              allowedIds.add(nb);
              next.add(nb);
            }
          }
        }
        frontier = next;
      }
    }
    const candidates = rawNodes.filter((n) => {
      if (!visibleKinds[n.kind]) return false;
      if (allowedIds && !allowedIds.has(n.id)) return false;
      return true;
    });
    const candSet = new Set(candidates.map((n) => n.id));
    const edges = rawEdges.filter((e) => candSet.has(e.source) && candSet.has(e.target));
    if (showOrphans) {
      return { nodes: candidates, edges };
    }
    const connected = /* @__PURE__ */ new Set();
    for (const e of edges) {
      connected.add(e.source);
      connected.add(e.target);
    }
    const nonOrphans = candidates.filter((n) => connected.has(n.id) || n.id === selectedId);
    return { nodes: nonOrphans, edges };
  }, [rawNodes, rawEdges, visibleKinds, showOrphans, localDepth, selectedId, adjacency]);
  const searchQuery = search.trim().toLowerCase();
  const searchMatchIds = useMemo(() => {
    if (!searchQuery) return null;
    const matched = /* @__PURE__ */ new Set();
    for (const n of filteredGraph.nodes) {
      if (n.label.toLowerCase().includes(searchQuery) || n.subtitle.toLowerCase().includes(searchQuery)) {
        matched.add(n.id);
      }
    }
    return matched;
  }, [filteredGraph.nodes, searchQuery]);
  const simNodesRef = useRef3([]);
  const simEdgesRef = useRef3([]);
  const nodeByIdRef = useRef3(/* @__PURE__ */ new Map());
  const alphaRef = useRef3(1);
  const cameraRef = useRef3({ x: 0, y: 0, scale: 1, targetX: null, targetY: null });
  const paletteRef = useRef3(readThemePalette(null));
  const sizeRef = useRef3({ width: 800, height: 540, dpr: 1 });
  const wakeRef = useRef3(() => {
  });
  const stateMirrorRef = useRef3({
    hoveredId: null,
    selectedId: null,
    searchMatchIds: null,
    showLabels: true,
    showArrows: true,
    centerForce: 0.026,
    repelForce: 260,
    linkDistance: 112
  });
  stateMirrorRef.current = {
    hoveredId,
    selectedId,
    searchMatchIds,
    showLabels,
    showArrows,
    centerForce,
    repelForce,
    linkDistance
  };
  useEffect3(() => {
    const prevPos = /* @__PURE__ */ new Map();
    if (layoutTick === 0) {
      for (const old of simNodesRef.current) {
        prevPos.set(old.id, { x: old.x, y: old.y, vx: old.vx, vy: old.vy });
      }
    }
    const kindRadiusBand = {
      wiki: 85,
      skill: 155,
      material: 165,
      session: 210,
      tag: 235,
      unresolved: 190
    };
    const simNodes = filteredGraph.nodes.map((node, idx) => {
      const preserved = prevPos.get(node.id);
      const radius = nodeRadiusFor(node);
      if (preserved) {
        return { ...node, x: preserved.x, y: preserved.y, vx: preserved.vx, vy: preserved.vy, radius };
      }
      if (node.kind === "wiki" && node.meta?.is_index) {
        return { ...node, x: 0, y: 0, vx: 0, vy: 0, radius };
      }
      const angle = hashString(`${node.id}:${layoutTick}`) * Math.PI * 2 + idx * 0.61803398875;
      const band = kindRadiusBand[node.kind] * (0.72 + hashString(`r:${node.id}:${layoutTick}`) * 0.56);
      return {
        ...node,
        x: Math.cos(angle) * band,
        y: Math.sin(angle) * band,
        vx: 0,
        vy: 0,
        radius
      };
    });
    const map = /* @__PURE__ */ new Map();
    for (const n of simNodes) map.set(n.id, n);
    const simEdges = [];
    for (const e of filteredGraph.edges) {
      const s = map.get(e.source);
      const d = map.get(e.target);
      if (s && d) {
        simEdges.push({ ...e, sourceNode: s, targetNode: d });
      }
    }
    simNodesRef.current = simNodes;
    simEdgesRef.current = simEdges;
    nodeByIdRef.current = map;
    alphaRef.current = 1;
    wakeRef.current();
  }, [filteredGraph, layoutTick]);
  useEffect3(() => {
    setSelectedId(null);
    setHoveredId(null);
    setLocalDepth(0);
    cameraRef.current = { x: 0, y: 0, scale: 1, targetX: null, targetY: null };
  }, [spaceId]);
  useEffect3(() => {
    alphaRef.current = Math.max(alphaRef.current, 0.55);
    wakeRef.current();
  }, [centerForce, repelForce, linkDistance]);
  useEffect3(() => {
    wakeRef.current();
  }, [hoveredId, selectedId, searchMatchIds, showLabels, showArrows]);
  const fitView = useCallback(() => {
    const nodes = simNodesRef.current;
    const { width, height } = sizeRef.current;
    if (!nodes.length || width < 40 || height < 40) {
      cameraRef.current = { x: 0, y: 0, scale: 1, targetX: null, targetY: null };
      wakeRef.current();
      return;
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of nodes) {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }
    const spanX = Math.max(120, maxX - minX + 120);
    const spanY = Math.max(120, maxY - minY + 120);
    const nextScale = Math.max(0.42, Math.min(1.65, Math.min((width - 80) / spanX, (height - 80) / spanY)));
    cameraRef.current = {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      scale: nextScale,
      targetX: null,
      targetY: null
    };
    wakeRef.current();
  }, []);
  const flyToNode = useCallback((nodeId) => {
    const target = nodeByIdRef.current.get(nodeId);
    if (!target) return;
    cameraRef.current.targetX = target.x;
    cameraRef.current.targetY = target.y;
    if (cameraRef.current.scale < 0.95) {
      cameraRef.current.scale = 1.05;
    }
    wakeRef.current();
  }, []);
  const openNodeTarget = useCallback(
    (node) => {
      const tgt = node.target;
      if (tgt.type === "wiki" || tgt.type === "skill") {
        $focusedWikiPath.set(tgt.path);
        $wikiSubTab.set("files");
        $rightPaneTab.set("wiki");
        return;
      }
      if (tgt.type === "material") {
        $focusedMaterialTarget.set({ materialId: tgt.material_id, page: tgt.page || 1 });
        $rightPaneTab.set("materials");
        return;
      }
      if (tgt.type === "session") {
        void host8.openSession(tgt.session_id);
        return;
      }
      if (tgt.type === "create_wiki") {
        createWikiMut.mutate({ slug: tgt.slug, title: tgt.title });
        return;
      }
      if (tgt.type === "tag") {
        setSelectedId(node.id);
        setLocalDepth(1);
        flyToNode(node.id);
      }
    },
    [createWikiMut, flyToNode]
  );
  const askBotAboutNode = useCallback(
    (node) => {
      const kindLabel = t2(`graphKind_${node.kind}`);
      const summary = node.subtitle ? `
${node.subtitle}` : "";
      addBotQuote({
        text: `[${kindLabel}] ${node.label}${summary}`,
        source_label: `${t2("graphTitle")} \xB7 ${node.label}`
      });
      $rightPaneTab.set("bot");
      requestBotFocus("full");
    },
    [t2]
  );
  useEffect3(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    let themeRafId = null;
    const syncThemeNow = () => {
      paletteRef.current = readThemePalette(container);
      wakeRef.current();
    };
    const scheduleThemeSync = () => {
      if (themeRafId !== null) return;
      themeRafId = window.requestAnimationFrame(() => {
        themeRafId = null;
        syncThemeNow();
      });
    };
    syncThemeNow();
    const mo = new MutationObserver(scheduleThemeSync);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-shell", "data-theme", "data-color-scheme"]
    });
    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const width = Math.max(100, Math.floor(rect.width));
      const height = Math.max(100, Math.floor(rect.height));
      sizeRef.current = { width, height, dpr };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      wakeRef.current();
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);
    let rafId = null;
    let destroyed = false;
    const stepPhysics = () => {
      const nodes = simNodesRef.current;
      const edges = simEdgesRef.current;
      const alpha = alphaRef.current;
      if (alpha < 25e-4 || nodes.length === 0) return false;
      const { centerForce: cForce, repelForce: rForce, linkDistance: lDist } = stateMirrorRef.current;
      const nCount = nodes.length;
      for (let i = 0; i < nCount; i += 1) {
        const n = nodes[i];
        if (n.pinned) continue;
        n.vx += -n.x * cForce * alpha;
        n.vy += -n.y * cForce * alpha;
      }
      for (let i = 0; i < nCount; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nCount; j += 1) {
          const b = nodes[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let distSq = dx * dx + dy * dy;
          if (distSq < 0.01) {
            dx = (hashString(`${a.id}${j}`) - 0.5) * 2;
            dy = (hashString(`${b.id}${i}`) - 0.5) * 2;
            distSq = dx * dx + dy * dy + 1;
          }
          const dist = Math.sqrt(distSq);
          const rep = rForce * alpha / (distSq + 72);
          const minDist = a.radius + b.radius + 14;
          const col = dist < minDist ? (minDist - dist) / dist * 0.28 : 0;
          const fx = dx / dist * (rep * dist + col * dist);
          const fy = dy / dist * (rep * dist + col * dist);
          if (!a.pinned) {
            a.vx -= fx;
            a.vy -= fy;
          }
          if (!b.pinned) {
            b.vx += fx;
            b.vy += fy;
          }
        }
      }
      for (let i = 0; i < edges.length; i += 1) {
        const e = edges[i];
        const a = e.sourceNode;
        const b = e.targetNode;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1e-3;
        const targetLen = e.kind === "wikilink" ? lDist * 0.92 : e.kind === "citation" ? lDist * 1.02 : e.kind === "tag" ? lDist * 1.15 : lDist * 1.08;
        const strength = (e.kind === "wikilink" ? 0.068 : 0.048) * alpha;
        const force = (dist - targetLen) * strength;
        const fx = dx / dist * force;
        const fy = dy / dist * force;
        if (!a.pinned) {
          a.vx += fx;
          a.vy += fy;
        }
        if (!b.pinned) {
          b.vx -= fx;
          b.vy -= fy;
        }
      }
      const damping = 0.84;
      const maxSpeed = 24;
      for (let i = 0; i < nCount; i += 1) {
        const n = nodes[i];
        if (n.pinned) {
          n.vx = 0;
          n.vy = 0;
          continue;
        }
        n.vx *= damping;
        n.vy *= damping;
        const spd = Math.hypot(n.vx, n.vy);
        if (spd > maxSpeed) {
          n.vx = n.vx / spd * maxSpeed;
          n.vy = n.vy / spd * maxSpeed;
        }
        n.x += n.vx;
        n.y += n.vy;
      }
      alphaRef.current = alpha * 0.986;
      return alphaRef.current >= 25e-4;
    };
    const draw = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const { width, height, dpr } = sizeRef.current;
      const pal = paletteRef.current;
      const cam = cameraRef.current;
      const nodes = simNodesRef.current;
      const edges = simEdgesRef.current;
      const { hoveredId: hId, selectedId: sId, searchMatchIds: sMatches, showLabels: labelsOn, showArrows: arrowsOn } = stateMirrorRef.current;
      let cameraMoving = false;
      if (cam.targetX !== null && cam.targetY !== null) {
        const dx = cam.targetX - cam.x;
        const dy = cam.targetY - cam.y;
        if (Math.hypot(dx, dy) < 0.8) {
          cam.x = cam.targetX;
          cam.y = cam.targetY;
          cam.targetX = null;
          cam.targetY = null;
        } else {
          cam.x += dx * 0.16;
          cam.y += dy * 0.16;
          cameraMoving = true;
        }
      }
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const gridStep = 30 * cam.scale;
      if (gridStep >= 14) {
        const offsetX = ((width / 2 - cam.x * cam.scale) % gridStep + gridStep) % gridStep;
        const offsetY = ((height / 2 - cam.y * cam.scale) % gridStep + gridStep) % gridStep;
        ctx.fillStyle = pal.textTertiary;
        ctx.globalAlpha = Math.min(0.2, Math.max(0.08, (gridStep - 14) / 140));
        for (let gx = offsetX; gx < width; gx += gridStep) {
          for (let gy = offsetY; gy < height; gy += gridStep) {
            ctx.beginPath();
            ctx.arc(Math.round(gx), Math.round(gy), 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      const focusId = hId ?? sId;
      const focusNeighbors = /* @__PURE__ */ new Set();
      if (focusId) {
        focusNeighbors.add(focusId);
        for (const e of edges) {
          if (e.source === focusId) focusNeighbors.add(e.target);
          else if (e.target === focusId) focusNeighbors.add(e.source);
        }
      }
      const toScreenX = (wx) => width / 2 + (wx - cam.x) * cam.scale;
      const toScreenY = (wy) => height / 2 + (wy - cam.y) * cam.scale;
      for (let i = 0; i < edges.length; i += 1) {
        const e = edges[i];
        const sx = toScreenX(e.sourceNode.x);
        const sy = toScreenY(e.sourceNode.y);
        const tx = toScreenX(e.targetNode.x);
        const ty = toScreenY(e.targetNode.y);
        const isFocusedEdge = Boolean(focusId && (e.source === focusId || e.target === focusId));
        const isSearchDimmed = Boolean(sMatches && !sMatches.has(e.source) && !sMatches.has(e.target));
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        if (isFocusedEdge) {
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = Math.min(2.6, (1.5 + Math.log2(e.weight + 1) * 0.4) * Math.min(1.25, cam.scale));
          ctx.globalAlpha = 0.95;
        } else if (focusId || isSearchDimmed) {
          ctx.strokeStyle = pal.edge;
          ctx.lineWidth = 1;
          ctx.globalAlpha = 0.14;
        } else {
          ctx.strokeStyle = pal.edge;
          ctx.lineWidth = Math.min(1.9, 1.25 + Math.log2(e.weight + 1) * 0.22);
          ctx.globalAlpha = e.kind === "wikilink" ? 0.52 : e.kind === "citation" ? 0.46 : 0.34;
        }
        if (e.kind === "digest" || e.kind === "tag" || e.kind === "mention") {
          ctx.setLineDash([4, 3.5]);
        } else {
          ctx.setLineDash([]);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        if (arrowsOn && (isFocusedEdge || !focusId && cam.scale >= 0.65)) {
          const dx = tx - sx;
          const dy = ty - sy;
          const len = Math.hypot(dx, dy);
          const targetR = e.targetNode.radius * Math.pow(cam.scale, 0.72) + 4;
          if (len > targetR + 14) {
            const ux = dx / len;
            const uy = dy / len;
            const tipX = tx - ux * targetR;
            const tipY = ty - uy * targetR;
            const arrowSize = isFocusedEdge ? 7 : 5.6;
            ctx.beginPath();
            ctx.moveTo(tipX, tipY);
            ctx.lineTo(tipX - ux * arrowSize - uy * (arrowSize * 0.48), tipY - uy * arrowSize + ux * (arrowSize * 0.48));
            ctx.lineTo(tipX - ux * arrowSize + uy * (arrowSize * 0.48), tipY - uy * arrowSize - ux * (arrowSize * 0.48));
            ctx.closePath();
            ctx.fillStyle = isFocusedEdge ? pal.accent : pal.edge;
            ctx.globalAlpha = isFocusedEdge ? 0.96 : 0.55;
            ctx.fill();
          }
        }
      }
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const sx = toScreenX(n.x);
        const sy = toScreenY(n.y);
        const r = Math.max(4, n.radius * Math.pow(cam.scale, 0.72));
        const baseColor = colorForKind(pal, n.kind);
        const isFocused = n.id === focusId;
        const isSelected = n.id === sId;
        const isNeighbor = Boolean(focusId && focusNeighbors.has(n.id));
        const isSearchHit = Boolean(sMatches && sMatches.has(n.id));
        const isDimmed = Boolean(focusId && !isNeighbor || sMatches && !isSearchHit && !isFocused && !isSelected);
        if ((isFocused || isSelected || isSearchHit || n.meta?.is_index && !isDimmed) && !isDimmed) {
          ctx.beginPath();
          ctx.arc(sx, sy, r + (isFocused || isSelected ? 7.5 : 5), 0, Math.PI * 2);
          ctx.fillStyle = baseColor;
          ctx.globalAlpha = isFocused || isSelected ? 0.2 : 0.12;
          ctx.fill();
        }
        if (!isDimmed) {
          ctx.beginPath();
          ctx.arc(sx, sy, r + 1.6, 0, Math.PI * 2);
          ctx.fillStyle = pal.surface;
          ctx.globalAlpha = 0.96;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        if (n.kind === "unresolved") {
          ctx.fillStyle = pal.surface;
          ctx.globalAlpha = isDimmed ? 0.16 : 1;
          ctx.fill();
          ctx.strokeStyle = baseColor;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([3, 2.5]);
          ctx.globalAlpha = isDimmed ? 0.2 : 0.95;
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (n.kind === "tag") {
          ctx.fillStyle = pal.surface;
          ctx.globalAlpha = isDimmed ? 0.16 : 1;
          ctx.fill();
          ctx.strokeStyle = baseColor;
          ctx.lineWidth = isFocused || isSelected ? 2.5 : 2;
          ctx.globalAlpha = isDimmed ? 0.2 : 1;
          ctx.stroke();
        } else {
          ctx.fillStyle = baseColor;
          ctx.globalAlpha = isDimmed ? 0.18 : 1;
          ctx.fill();
          if (n.meta?.is_index || isFocused || isSelected || isSearchHit) {
            ctx.beginPath();
            ctx.arc(sx, sy, r + 2.4, 0, Math.PI * 2);
            ctx.strokeStyle = isFocused || isSelected || isSearchHit ? pal.textPrimary : baseColor;
            ctx.lineWidth = isFocused || isSelected ? 1.8 : 1.3;
            ctx.globalAlpha = isDimmed ? 0.16 : isFocused || isSelected ? 0.92 : 0.65;
            ctx.stroke();
          }
        }
      }
      if (labelsOn) {
        const fontSize = Math.round(Math.max(11.5, Math.min(14, 12.5 * Math.pow(cam.scale, 0.25))));
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.lineJoin = "round";
        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i];
          const isFocused = n.id === focusId;
          const isSelected = n.id === sId;
          const isNeighbor = Boolean(focusId && focusNeighbors.has(n.id));
          const isSearchHit = Boolean(sMatches && sMatches.has(n.id));
          const isHub = Boolean(n.meta?.is_index) || n.degree >= 2;
          let labelAlpha = 0;
          if (isFocused || isSelected || isSearchHit) {
            labelAlpha = 1;
          } else if (focusId) {
            labelAlpha = isNeighbor ? 0.96 : 0.14;
          } else if (sMatches) {
            labelAlpha = 0.18;
          } else if (isHub) {
            labelAlpha = cam.scale >= 0.42 ? 1 : 0.72;
          } else {
            labelAlpha = Math.max(0, Math.min(0.94, (cam.scale - 0.46) * 2.1));
          }
          if (labelAlpha < 0.08) continue;
          const sx = Math.round(toScreenX(n.x));
          const r = Math.max(4, n.radius * Math.pow(cam.scale, 0.72));
          const sy = Math.round(toScreenY(n.y) + r + 6);
          const text = truncateLabel(n.label, isFocused || isSelected ? 34 : 24);
          ctx.font = `${isFocused || isSelected || n.meta?.is_index ? 600 : 500} ${fontSize}px ${pal.fontBody}`;
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = pal.surface;
          ctx.globalAlpha = labelAlpha * 0.92;
          ctx.strokeText(text, sx, sy);
          ctx.fillStyle = pal.textPrimary;
          ctx.globalAlpha = labelAlpha;
          ctx.fillText(text, sx, sy);
        }
      }
      ctx.restore();
      return cameraMoving;
    };
    const tick = () => {
      if (destroyed) return;
      rafId = null;
      const simActive = stepPhysics();
      const camActive = draw();
      if (simActive || camActive) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    wakeRef.current = () => {
      if (destroyed || rafId !== null) return;
      rafId = window.requestAnimationFrame(tick);
    };
    wakeRef.current();
    return () => {
      destroyed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (themeRafId !== null) window.cancelAnimationFrame(themeRafId);
      mo.disconnect();
      ro.disconnect();
    };
  }, []);
  useEffect3(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const screenToWorld = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const { width, height } = sizeRef.current;
      const cam = cameraRef.current;
      return {
        sx,
        sy,
        wx: cam.x + (sx - width / 2) / cam.scale,
        wy: cam.y + (sy - height / 2) / cam.scale
      };
    };
    const hitTest = (wx, wy) => {
      const nodes = simNodesRef.current;
      const cam = cameraRef.current;
      const pad = 7 / cam.scale;
      for (let i = nodes.length - 1; i >= 0; i -= 1) {
        const n = nodes[i];
        const hitR = n.radius + pad;
        const dx = wx - n.x;
        const dy = wy - n.y;
        if (dx * dx + dy * dy <= hitR * hitR) return n;
      }
      return null;
    };
    let mode = "none";
    let draggedNode = null;
    let downX = 0;
    let downY = 0;
    let startCamX = 0;
    let startCamY = 0;
    let movedDist = 0;
    let lastClickId = null;
    let lastClickAt = 0;
    const onPointerDown = (e) => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      const pt = screenToWorld(e.clientX, e.clientY);
      downX = e.clientX;
      downY = e.clientY;
      movedDist = 0;
      cameraRef.current.targetX = null;
      cameraRef.current.targetY = null;
      const hit = hitTest(pt.wx, pt.wy);
      if (hit) {
        mode = "drag-node";
        draggedNode = hit;
        hit.pinned = true;
        alphaRef.current = Math.max(alphaRef.current, 0.4);
        wakeRef.current();
      } else {
        mode = "pan";
        startCamX = cameraRef.current.x;
        startCamY = cameraRef.current.y;
        canvas.style.cursor = "grabbing";
      }
    };
    const onPointerMove = (e) => {
      const pt = screenToWorld(e.clientX, e.clientY);
      if (mode === "drag-node" && draggedNode) {
        movedDist = Math.max(movedDist, Math.hypot(e.clientX - downX, e.clientY - downY));
        draggedNode.x = pt.wx;
        draggedNode.y = pt.wy;
        alphaRef.current = Math.max(alphaRef.current, 0.35);
        wakeRef.current();
        return;
      }
      if (mode === "pan") {
        const dx = e.clientX - downX;
        const dy = e.clientY - downY;
        movedDist = Math.max(movedDist, Math.hypot(dx, dy));
        cameraRef.current.x = startCamX - dx / cameraRef.current.scale;
        cameraRef.current.y = startCamY - dy / cameraRef.current.scale;
        wakeRef.current();
        return;
      }
      const hit = hitTest(pt.wx, pt.wy);
      const nextHover = hit ? hit.id : null;
      canvas.style.cursor = hit ? "pointer" : "grab";
      if (nextHover !== stateMirrorRef.current.hoveredId) {
        setHoveredId(nextHover);
      }
    };
    const onPointerUp = (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      const wasClick = movedDist < 5;
      if (mode === "drag-node" && draggedNode) {
        const clickedNode = draggedNode;
        draggedNode.pinned = false;
        draggedNode = null;
        if (wasClick) {
          const now = Date.now();
          if (lastClickId === clickedNode.id && now - lastClickAt < 340) {
            lastClickId = null;
            openNodeTarget(clickedNode);
          } else {
            lastClickId = clickedNode.id;
            lastClickAt = now;
            setSelectedId(clickedNode.id);
          }
        }
      } else if (mode === "pan" && wasClick) {
        setSelectedId(null);
        setLocalDepth(0);
      }
      mode = "none";
      canvas.style.cursor = stateMirrorRef.current.hoveredId ? "pointer" : "grab";
      wakeRef.current();
    };
    const onPointerLeave = () => {
      if (mode === "none" && stateMirrorRef.current.hoveredId !== null) {
        setHoveredId(null);
      }
    };
    const onWheel = (e) => {
      e.preventDefault();
      const pt = screenToWorld(e.clientX, e.clientY);
      const cam = cameraRef.current;
      cam.targetX = null;
      cam.targetY = null;
      const factor = Math.exp(-e.deltaY * 14e-4);
      const nextScale = Math.max(0.3, Math.min(3.2, cam.scale * factor));
      const { width, height } = sizeRef.current;
      cam.x = pt.wx - (pt.sx - width / 2) / nextScale;
      cam.y = pt.wy - (pt.sy - height / 2) / nextScale;
      cam.scale = nextScale;
      wakeRef.current();
    };
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [openNodeTarget]);
  const selectedNode = useMemo(
    () => selectedId ? rawNodes.find((n) => n.id === selectedId) ?? null : null,
    [rawNodes, selectedId]
  );
  const selectedNeighbors = useMemo(() => {
    if (!selectedNode) return [];
    const ids = adjacency.get(selectedNode.id);
    if (!ids || ids.size === 0) return [];
    const byId = new Map(rawNodes.map((n) => [n.id, n]));
    return Array.from(ids).map((id) => byId.get(id)).filter((n) => Boolean(n)).sort((a, b) => b.degree - a.degree);
  }, [selectedNode, adjacency, rawNodes]);
  const zoomBy = (factor) => {
    const cam = cameraRef.current;
    cam.scale = Math.max(0.3, Math.min(3.2, cam.scale * factor));
    wakeRef.current();
  };
  const toggleKind = (kind) => {
    setVisibleKinds((prev) => ({ ...prev, [kind]: !prev[kind] }));
  };
  const openActionLabel = (node) => {
    switch (node.target.type) {
      case "wiki":
        return t2("graphOpenWiki");
      case "skill":
        return t2("graphOpenSkill");
      case "material":
        return t2("graphOpenMaterial");
      case "session":
        return t2("graphOpenSession");
      case "create_wiki":
        return t2("graphCreateNote");
      case "tag":
        return t2("graphFilterLocal");
    }
  };
  return /* @__PURE__ */ jsxs6("div", { className: "ss-root ss-graph-shell", ref: containerRef, children: [
    /* @__PURE__ */ jsx7("canvas", { className: "ss-graph-canvas", ref: canvasRef }),
    graphQuery.isLoading && rawNodes.length === 0 && /* @__PURE__ */ jsxs6("div", { className: "ss-graph-center-state", children: [
      /* @__PURE__ */ jsx7(GlyphSpinner2, {}),
      /* @__PURE__ */ jsx7("span", { className: "ss-muted", children: t2("graphLoading") })
    ] }),
    !graphQuery.isLoading && rawNodes.length === 0 && /* @__PURE__ */ jsx7("div", { className: "ss-graph-center-state", children: /* @__PURE__ */ jsx7("div", { className: "ss-box ss-muted", style: { maxWidth: 360, textAlign: "center", padding: 20 }, children: t2("graphEmpty", { name: spaceName }) }) }),
    /* @__PURE__ */ jsxs6("div", { className: "ss-graph-hud-tl", children: [
      /* @__PURE__ */ jsxs6("div", { className: "ss-graph-search", children: [
        /* @__PURE__ */ jsx7(Codicon6, { name: "search", size: "0.8rem" }),
        /* @__PURE__ */ jsx7(
          "input",
          {
            className: "ss-graph-search-input",
            placeholder: t2("graphSearchPlaceholder"),
            value: search,
            onChange: (e) => setSearch(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter" && searchMatchIds && searchMatchIds.size > 0) {
                const firstId = Array.from(searchMatchIds)[0];
                setSelectedId(firstId);
                flyToNode(firstId);
              } else if (e.key === "Escape") {
                setSearch("");
              }
            }
          }
        ),
        search && /* @__PURE__ */ jsx7(
          "button",
          {
            className: "ss-btn ss-btn--icon-sm",
            title: t2("close"),
            onClick: () => setSearch(""),
            type: "button",
            children: /* @__PURE__ */ jsx7(Codicon6, { name: "close", size: "0.72rem" })
          }
        )
      ] }),
      localDepth > 0 && selectedNode && /* @__PURE__ */ jsxs6(
        "button",
        {
          className: "ss-btn ss-btn--sm ss-btn--active",
          onClick: () => setLocalDepth(0),
          title: t2("graphExitLocal"),
          type: "button",
          children: [
            /* @__PURE__ */ jsx7("span", { children: t2("graphLocalBadge", { depth: localDepth, name: truncateLabel(selectedNode.label, 14) }) }),
            /* @__PURE__ */ jsx7(Codicon6, { name: "close", size: "0.72rem" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs6("div", { className: "ss-graph-hud-tr", children: [
      /* @__PURE__ */ jsxs6("div", { className: "ss-graph-toolbar", children: [
        /* @__PURE__ */ jsx7(
          "button",
          {
            className: "ss-btn ss-btn--icon",
            title: t2("graphZoomIn"),
            onClick: () => zoomBy(1.22),
            type: "button",
            children: /* @__PURE__ */ jsx7(Codicon6, { name: "add", size: "0.8rem" })
          }
        ),
        /* @__PURE__ */ jsx7(
          "button",
          {
            className: "ss-btn ss-btn--icon",
            title: t2("graphZoomOut"),
            onClick: () => zoomBy(0.82),
            type: "button",
            children: /* @__PURE__ */ jsx7("svg", { width: "12", height: "12", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", children: /* @__PURE__ */ jsx7("path", { d: "M3.5 8h9", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" }) })
          }
        ),
        /* @__PURE__ */ jsx7(
          "button",
          {
            className: "ss-btn ss-btn--icon",
            title: t2("graphFitView"),
            onClick: fitView,
            type: "button",
            children: /* @__PURE__ */ jsx7(Codicon6, { name: "screen-full", size: "0.78rem" })
          }
        ),
        /* @__PURE__ */ jsx7(
          "button",
          {
            className: "ss-btn ss-btn--icon",
            title: t2("graphRelayout"),
            onClick: () => setLayoutTick((v) => v + 1),
            type: "button",
            children: /* @__PURE__ */ jsx7(Codicon6, { name: "refresh", size: "0.78rem" })
          }
        ),
        /* @__PURE__ */ jsx7("div", { className: "ss-graph-toolbar-sep" }),
        /* @__PURE__ */ jsxs6(
          "button",
          {
            className: `ss-btn ss-btn--sm${settingsOpen ? " ss-btn--active" : ""}`,
            onClick: () => setSettingsOpen((v) => !v),
            type: "button",
            children: [
              /* @__PURE__ */ jsx7(Codicon6, { name: "settings-gear", size: "0.78rem" }),
              t2("graphSettings")
            ]
          }
        )
      ] }),
      settingsOpen && /* @__PURE__ */ jsxs6("div", { className: "ss-graph-drawer", children: [
        /* @__PURE__ */ jsxs6("div", { className: "ss-graph-drawer-sec", children: [
          /* @__PURE__ */ jsx7("div", { className: "ss-graph-drawer-title", children: t2("graphFilters") }),
          /* @__PURE__ */ jsx7("div", { className: "ss-graph-chip-grid", children: ALL_KINDS.map((kind) => {
            const count = graphQuery.data?.stats.counts_by_kind?.[kind] ?? 0;
            const active = visibleKinds[kind];
            return /* @__PURE__ */ jsxs6(
              "button",
              {
                className: `ss-graph-filter-chip${active ? " ss-graph-filter-chip--on" : ""}`,
                onClick: () => toggleKind(kind),
                type: "button",
                children: [
                  /* @__PURE__ */ jsx7("span", { className: `ss-graph-dot ss-graph-dot--${kind}` }),
                  /* @__PURE__ */ jsx7("span", { children: t2(`graphKind_${kind}`) }),
                  /* @__PURE__ */ jsx7("span", { className: "ss-graph-chip-count", children: count })
                ]
              },
              kind
            );
          }) }),
          /* @__PURE__ */ jsxs6("label", { className: "ss-graph-toggle-row", children: [
            /* @__PURE__ */ jsx7("span", { children: t2("graphShowOrphans") }),
            /* @__PURE__ */ jsx7("input", { type: "checkbox", checked: showOrphans, onChange: (e) => setShowOrphans(e.target.checked) })
          ] })
        ] }),
        /* @__PURE__ */ jsxs6("div", { className: "ss-graph-drawer-sec", children: [
          /* @__PURE__ */ jsx7("div", { className: "ss-graph-drawer-title", children: t2("graphDisplay") }),
          /* @__PURE__ */ jsxs6("label", { className: "ss-graph-toggle-row", children: [
            /* @__PURE__ */ jsx7("span", { children: t2("graphShowLabels") }),
            /* @__PURE__ */ jsx7("input", { type: "checkbox", checked: showLabels, onChange: (e) => setShowLabels(e.target.checked) })
          ] }),
          /* @__PURE__ */ jsxs6("label", { className: "ss-graph-toggle-row", children: [
            /* @__PURE__ */ jsx7("span", { children: t2("graphShowArrows") }),
            /* @__PURE__ */ jsx7("input", { type: "checkbox", checked: showArrows, onChange: (e) => setShowArrows(e.target.checked) })
          ] })
        ] }),
        /* @__PURE__ */ jsxs6("div", { className: "ss-graph-drawer-sec", children: [
          /* @__PURE__ */ jsx7("div", { className: "ss-graph-drawer-title", children: t2("graphForces") }),
          /* @__PURE__ */ jsxs6("label", { className: "ss-graph-slider-row", children: [
            /* @__PURE__ */ jsxs6("div", { className: "ss-graph-slider-head", children: [
              /* @__PURE__ */ jsx7("span", { children: t2("graphForceCenter") }),
              /* @__PURE__ */ jsx7("span", { className: "ss-subtle", children: Math.round(centerForce * 1e3) })
            ] }),
            /* @__PURE__ */ jsx7(
              "input",
              {
                type: "range",
                min: 5,
                max: 70,
                value: Math.round(centerForce * 1e3),
                onChange: (e) => setCenterForce(Number(e.target.value) / 1e3)
              }
            )
          ] }),
          /* @__PURE__ */ jsxs6("label", { className: "ss-graph-slider-row", children: [
            /* @__PURE__ */ jsxs6("div", { className: "ss-graph-slider-head", children: [
              /* @__PURE__ */ jsx7("span", { children: t2("graphForceRepel") }),
              /* @__PURE__ */ jsx7("span", { className: "ss-subtle", children: repelForce })
            ] }),
            /* @__PURE__ */ jsx7(
              "input",
              {
                type: "range",
                min: 80,
                max: 600,
                step: 10,
                value: repelForce,
                onChange: (e) => setRepelForce(Number(e.target.value))
              }
            )
          ] }),
          /* @__PURE__ */ jsxs6("label", { className: "ss-graph-slider-row", children: [
            /* @__PURE__ */ jsxs6("div", { className: "ss-graph-slider-head", children: [
              /* @__PURE__ */ jsx7("span", { children: t2("graphForceDistance") }),
              /* @__PURE__ */ jsx7("span", { className: "ss-subtle", children: linkDistance })
            ] }),
            /* @__PURE__ */ jsx7(
              "input",
              {
                type: "range",
                min: 55,
                max: 220,
                step: 5,
                value: linkDistance,
                onChange: (e) => setLinkDistance(Number(e.target.value))
              }
            )
          ] })
        ] })
      ] })
    ] }),
    selectedNode && /* @__PURE__ */ jsxs6("div", { className: "ss-graph-inspector", children: [
      /* @__PURE__ */ jsxs6("div", { className: "ss-graph-inspector-head", children: [
        /* @__PURE__ */ jsxs6("div", { style: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 }, children: [
          /* @__PURE__ */ jsx7("span", { className: `ss-graph-dot ss-graph-dot--${selectedNode.kind}` }),
          /* @__PURE__ */ jsx7("span", { className: "ss-pill", children: t2(`graphKind_${selectedNode.kind}`) }),
          /* @__PURE__ */ jsx7("span", { className: "ss-subtle", children: t2("graphLinksCount", { n: selectedNode.degree }) })
        ] }),
        /* @__PURE__ */ jsx7(
          "button",
          {
            className: "ss-btn ss-btn--icon-sm",
            title: t2("close"),
            onClick: () => {
              setSelectedId(null);
              setLocalDepth(0);
            },
            type: "button",
            children: /* @__PURE__ */ jsx7(Codicon6, { name: "close", size: "0.72rem" })
          }
        )
      ] }),
      /* @__PURE__ */ jsx7("div", { className: "ss-graph-inspector-title", children: selectedNode.label }),
      selectedNode.subtitle && /* @__PURE__ */ jsx7("div", { className: "ss-graph-inspector-sub", children: selectedNode.subtitle }),
      selectedNeighbors.length > 0 && /* @__PURE__ */ jsxs6("div", { className: "ss-graph-neighbors", children: [
        /* @__PURE__ */ jsx7("div", { className: "ss-subtle", style: { marginBottom: 4 }, children: t2("graphConnectedNodes", { n: selectedNeighbors.length }) }),
        /* @__PURE__ */ jsx7("div", { className: "ss-graph-neighbor-list", children: selectedNeighbors.slice(0, 8).map((nb) => /* @__PURE__ */ jsxs6(
          "button",
          {
            className: "ss-graph-neighbor-pill",
            onClick: () => {
              setSelectedId(nb.id);
              flyToNode(nb.id);
            },
            type: "button",
            children: [
              /* @__PURE__ */ jsx7("span", { className: `ss-graph-dot ss-graph-dot--${nb.kind}` }),
              /* @__PURE__ */ jsx7("span", { children: truncateLabel(nb.label, 20) })
            ]
          },
          nb.id
        )) })
      ] }),
      /* @__PURE__ */ jsxs6("div", { className: "ss-graph-inspector-actions", children: [
        /* @__PURE__ */ jsxs6(
          "button",
          {
            className: "ss-btn ss-btn--sm ss-btn--primary",
            disabled: createWikiMut.isPending,
            onClick: () => openNodeTarget(selectedNode),
            type: "button",
            children: [
              /* @__PURE__ */ jsx7(Codicon6, { name: "link-external", size: "0.72rem" }),
              openActionLabel(selectedNode)
            ]
          }
        ),
        /* @__PURE__ */ jsx7(
          "button",
          {
            className: `ss-btn ss-btn--sm${localDepth > 0 ? " ss-btn--active" : " ss-btn--pill"}`,
            onClick: () => setLocalDepth((d) => d === 0 ? 1 : d === 1 ? 2 : 0),
            type: "button",
            children: localDepth === 0 ? t2("graphLocal1") : localDepth === 1 ? t2("graphLocal2") : t2("graphLocalAll")
          }
        ),
        selectedNode.kind !== "tag" && /* @__PURE__ */ jsxs6(
          "button",
          {
            className: "ss-btn ss-btn--sm ss-btn--pill",
            onClick: () => askBotAboutNode(selectedNode),
            type: "button",
            children: [
              /* @__PURE__ */ jsx7(Codicon6, { name: "comment-discussion", size: "0.72rem" }),
              t2("graphAskBot")
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs6("div", { className: "ss-graph-legend", children: [
      ["wiki", "material", "skill", "session", "tag"].map((kind) => /* @__PURE__ */ jsxs6("span", { className: "ss-graph-legend-item", children: [
        /* @__PURE__ */ jsx7("span", { className: `ss-graph-dot ss-graph-dot--${kind}` }),
        /* @__PURE__ */ jsx7("span", { children: t2(`graphKind_${kind}`) })
      ] }, kind)),
      /* @__PURE__ */ jsx7("span", { className: "ss-graph-legend-sep" }),
      /* @__PURE__ */ jsx7("span", { className: "ss-subtle", style: { fontVariantNumeric: "tabular-nums" }, children: t2("graphStats", { nodes: filteredGraph.nodes.length, edges: filteredGraph.edges.length }) })
    ] })
  ] });
}

// src/components/SpaceMaterialsTab.tsx
import { Codicon as Codicon7, GlyphSpinner as GlyphSpinner3, host as host9, MessageTextContent as MessageTextContent2, useMutation as useMutation5, useQuery as useQuery5, useValue as useValue6 } from "@hermes/plugin-sdk";
import { useEffect as useEffect4, useRef as useRef4, useState as useState6 } from "react";
import { jsx as jsx8, jsxs as jsxs7 } from "react/jsx-runtime";
function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
function kindIcon(kind) {
  switch (kind) {
    case "pdf":
      return "file-pdf";
    case "image":
      return "file-media";
    case "code":
      return "file-code";
    case "markdown":
      return "markdown";
    default:
      return "file-text";
  }
}
function extractExt(name, kind) {
  const dot = name.lastIndexOf(".");
  if (dot > 0 && dot < name.length - 1) {
    const ext = name.slice(dot + 1).toUpperCase();
    if (ext.length <= 6) return ext;
  }
  switch (kind) {
    case "pdf":
      return "PDF";
    case "image":
      return "IMG";
    case "markdown":
      return "MD";
    case "code":
      return "CODE";
    case "text":
      return "TXT";
    default:
      return "FILE";
  }
}
function displayBookTitle(material) {
  const name = material.original_name;
  if (material.kind === "pdf" || material.kind === "markdown" || material.kind === "text") {
    const stripped = name.replace(/\.(pdf|md|markdown|txt)$/i, "");
    if (stripped.trim()) return stripped;
  }
  return name;
}
var MAX_MATERIAL_UPLOAD_BYTES = 50 * 1024 * 1024;
function UploadMaterialModal({ uploading, onClose, onUpload }) {
  const t2 = useT();
  const fileInputRef = useRef4(null);
  const [dragOver, setDragOver] = useState6(false);
  const [queuedFiles, setQueuedFiles] = useState6([]);
  const appendFiles = (list) => {
    if (!list || list.length === 0) return;
    const incoming = [];
    for (const f of Array.from(list)) {
      if (f.size > MAX_MATERIAL_UPLOAD_BYTES) {
        host9.notify({ kind: "warning", message: t2("matFileTooLarge", { name: f.name }) });
        continue;
      }
      incoming.push(f);
    }
    if (incoming.length === 0) return;
    setQueuedFiles((prev) => {
      const seen = new Set(prev.map((f) => `${f.name}:${f.size}:${f.lastModified}`));
      const next = [...prev];
      for (const f of incoming) {
        const key = `${f.name}:${f.size}:${f.lastModified}`;
        if (!seen.has(key)) {
          seen.add(key);
          next.push(f);
        }
      }
      return next;
    });
  };
  const removeAt = (idx) => {
    setQueuedFiles((prev) => prev.filter((_, i) => i !== idx));
  };
  const handleConfirm = () => {
    if (queuedFiles.length === 0 || uploading) return;
    void onUpload(queuedFiles).then((failed) => {
      if (failed.length === 0) {
        setQueuedFiles([]);
        onClose();
      } else {
        setQueuedFiles(failed);
      }
    });
  };
  return /* @__PURE__ */ jsx8(
    "div",
    {
      className: "ss-modal-backdrop",
      onClick: () => {
        if (!uploading) onClose();
      },
      children: /* @__PURE__ */ jsxs7("div", { className: "ss-upload-modal", onClick: (e) => e.stopPropagation(), children: [
        /* @__PURE__ */ jsxs7("div", { className: "ss-upload-modal-head", children: [
          /* @__PURE__ */ jsx8("div", { className: "ss-upload-modal-title", children: t2("matModalTitle") }),
          /* @__PURE__ */ jsx8(
            "button",
            {
              className: "ss-btn ss-btn--icon",
              disabled: uploading,
              title: t2("close"),
              onClick: onClose,
              type: "button",
              children: /* @__PURE__ */ jsx8(Codicon7, { name: "close", size: "0.9rem" })
            }
          )
        ] }),
        /* @__PURE__ */ jsx8("div", { className: "ss-upload-modal-section", children: t2("matModalSection") }),
        /* @__PURE__ */ jsxs7(
          "div",
          {
            className: `ss-upload-dropcard${dragOver ? " ss-upload-dropcard--over" : ""}`,
            onDragOver: (e) => {
              e.preventDefault();
              setDragOver(true);
            },
            onDragLeave: () => setDragOver(false),
            onDrop: (e) => {
              e.preventDefault();
              setDragOver(false);
              appendFiles(e.dataTransfer.files);
            },
            children: [
              /* @__PURE__ */ jsx8(
                "input",
                {
                  ref: fileInputRef,
                  type: "file",
                  multiple: true,
                  style: { display: "none" },
                  onChange: (e) => {
                    appendFiles(e.target.files);
                    e.target.value = "";
                  }
                }
              ),
              /* @__PURE__ */ jsx8("div", { className: "ss-muted", style: { fontSize: 13 }, children: t2("matModalDropHint") }),
              /* @__PURE__ */ jsxs7(
                "button",
                {
                  className: "ss-upload-add-pill",
                  disabled: uploading,
                  onClick: () => fileInputRef.current?.click(),
                  type: "button",
                  children: [
                    /* @__PURE__ */ jsx8(Codicon7, { name: "new-folder", size: "0.88rem" }),
                    /* @__PURE__ */ jsx8("span", { children: t2("matModalAddBtn") })
                  ]
                }
              )
            ]
          }
        ),
        queuedFiles.length > 0 && /* @__PURE__ */ jsx8("div", { className: "ss-upload-queue", children: queuedFiles.map((f, idx) => /* @__PURE__ */ jsxs7("div", { className: "ss-upload-queue-item", children: [
          /* @__PURE__ */ jsxs7("div", { style: { display: "flex", alignItems: "center", gap: 7, minWidth: 0, flex: 1 }, children: [
            /* @__PURE__ */ jsx8(Codicon7, { name: "file", size: "0.82rem" }),
            /* @__PURE__ */ jsx8("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: f.name }),
            /* @__PURE__ */ jsx8("span", { className: "ss-subtle", style: { flexShrink: 0 }, children: formatBytes(f.size) })
          ] }),
          /* @__PURE__ */ jsx8(
            "button",
            {
              className: "ss-quote-chip-close",
              disabled: uploading,
              title: t2("close"),
              onClick: () => removeAt(idx),
              type: "button",
              children: /* @__PURE__ */ jsx8(Codicon7, { name: "close", size: "0.72rem" })
            }
          )
        ] }, `${f.name}-${f.size}-${idx}`)) }),
        /* @__PURE__ */ jsxs7("div", { className: "ss-upload-modal-foot", children: [
          /* @__PURE__ */ jsx8(
            "button",
            {
              className: "ss-upload-cancel-btn",
              disabled: uploading,
              onClick: onClose,
              type: "button",
              children: t2("wikiCancel")
            }
          ),
          /* @__PURE__ */ jsx8(
            "button",
            {
              className: "ss-upload-cta-btn",
              disabled: queuedFiles.length === 0 || uploading,
              onClick: handleConfirm,
              type: "button",
              children: uploading ? t2("matModalUploading") : queuedFiles.length > 0 ? t2("matModalConfirmCount", { n: queuedFiles.length }) : t2("matModalConfirm")
            }
          )
        ] })
      ] })
    }
  );
}
function MaterialBookCard({ spaceId, scope, material, onOpen, onDelete }) {
  const t2 = useT();
  const hasVisualCover = material.kind === "pdf" || material.kind === "image";
  const coverQuery = useQuery5({
    queryKey: studyKeys.materialPage(scope, spaceId, material.material_id, 1),
    queryFn: () => getMaterialPage(spaceId, material.material_id, 1),
    enabled: hasVisualCover,
    staleTime: 5 * 6e4
  });
  const coverUrl = coverQuery.data?.data_url ?? null;
  const ext = extractExt(material.original_name, material.kind);
  const title = displayBookTitle(material);
  const badgeText = material.kind === "pdf" && material.page_count ? t2("matPages", { n: material.page_count }) : ext;
  const metaText = material.kind === "pdf" && material.page_count ? `${ext} \xB7 ${t2("matPages", { n: material.page_count })} \xB7 ${formatBytes(material.size_bytes)}` : `${ext} \xB7 ${formatBytes(material.size_bytes)}`;
  return /* @__PURE__ */ jsxs7(
    "div",
    {
      className: "ss-book-card",
      role: "button",
      tabIndex: 0,
      title: `${material.original_name} \u2014 ${t2("matOpenHint")}`,
      onClick: () => onOpen(material),
      onKeyDown: (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(material);
        }
      },
      children: [
        /* @__PURE__ */ jsxs7("div", { className: "ss-book-cover", children: [
          coverUrl ? /* @__PURE__ */ jsx8(
            "img",
            {
              className: `ss-book-cover-img${material.kind === "pdf" ? " ss-book-cover-img--pdf" : ""}`,
              src: coverUrl,
              alt: material.original_name,
              loading: "lazy"
            }
          ) : /* @__PURE__ */ jsxs7("div", { className: `ss-book-cover-doc ss-book-cover-doc--${material.kind}`, children: [
            /* @__PURE__ */ jsxs7("div", { className: "ss-book-cover-doc-top", children: [
              /* @__PURE__ */ jsx8("span", { className: "ss-book-cover-ext", children: ext }),
              /* @__PURE__ */ jsx8(Codicon7, { name: kindIcon(material.kind), size: "0.9rem" })
            ] }),
            hasVisualCover && coverQuery.isLoading ? /* @__PURE__ */ jsx8("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flex: 1, gap: 6 }, children: /* @__PURE__ */ jsx8(GlyphSpinner3, {}) }) : /* @__PURE__ */ jsx8("div", { className: "ss-book-cover-name", children: title }),
            /* @__PURE__ */ jsx8("div", { className: "ss-book-cover-excerpt", children: material.summary || formatBytes(material.size_bytes) })
          ] }),
          /* @__PURE__ */ jsx8(
            "button",
            {
              className: "ss-book-del-btn",
              title: t2("pageDelete"),
              onClick: (e) => {
                e.stopPropagation();
                onDelete(material);
              },
              type: "button",
              children: /* @__PURE__ */ jsx8(Codicon7, { name: "trash", size: "0.78rem" })
            }
          ),
          /* @__PURE__ */ jsx8("span", { className: "ss-book-badge", children: badgeText })
        ] }),
        /* @__PURE__ */ jsxs7("div", { className: "ss-book-info", children: [
          /* @__PURE__ */ jsx8("div", { className: "ss-book-title", title: material.original_name, children: title }),
          /* @__PURE__ */ jsx8("div", { className: "ss-book-meta", children: metaText })
        ] })
      ]
    }
  );
}
function MaterialReaderModal({ spaceId, scope, material, initialPage, onClose, onDelete }) {
  const t2 = useT();
  const maxPages = Math.max(1, material.page_count ?? 1);
  const [page, setPage] = useState6(Math.max(1, Math.min(maxPages, initialPage)));
  const [viewMode, setViewMode] = useState6("preview");
  const [showOutline, setShowOutline] = useState6(false);
  const [showAiPanel, setShowAiPanel] = useState6(false);
  const [saveAnalysisToWiki, setSaveAnalysisToWiki] = useState6(false);
  const [customPrompt, setCustomPrompt] = useState6("");
  const [analysisText, setAnalysisText] = useState6(null);
  useEffect4(() => {
    setPage(Math.max(1, Math.min(maxPages, initialPage)));
    setViewMode("preview");
    setShowOutline(false);
  }, [material.material_id, initialPage, maxPages]);
  useEffect4(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      const tag = (document.activeElement?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || maxPages <= 1) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setPage((p) => Math.max(1, p - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setPage((p) => Math.min(maxPages, p + 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [maxPages, onClose]);
  const pageQuery = useQuery5({
    queryKey: studyKeys.materialPage(scope, spaceId, material.material_id, page),
    queryFn: () => getMaterialPage(spaceId, material.material_id, page),
    staleTime: 5 * 6e4
  });
  useEffect4(() => {
    setAnalysisText(pageQuery.data?.cached_analysis ?? null);
  }, [pageQuery.data?.cached_analysis, material.material_id, page]);
  const analyzeMut = useMutation5({
    mutationFn: (opts) => analyzeMaterialPage(spaceId, material.material_id, page, {
      force: opts.force,
      prompt: customPrompt.trim() || void 0,
      save_to_wiki: saveAnalysisToWiki
    }),
    onSuccess: async (res) => {
      setAnalysisText(res.analysis);
      if (res.revision) {
        await invalidateStudySpace(spaceId);
        host9.notify({ kind: "success", message: t2("matAiDoneWiki", { rev: res.revision.rev_no }) });
      } else {
        host9.notify({ kind: "success", message: res.cached ? t2("matAiCached") : t2("matAiDone") });
      }
    },
    onError: (err) => host9.notifyError(err, t2("matAiFail"))
  });
  const quotePageTo = (target) => {
    if (!pageQuery.data) return;
    const snippet = (pageQuery.data.text || material.summary || material.original_name).trim().slice(0, 1200);
    const payload = {
      text: `${pageQuery.data.anchor}
${snippet}`,
      source_label: `${material.original_name} p.${page}`,
      material_id: material.material_id,
      page
    };
    if (target === "main") {
      const sid = host9.state.focusedStoredSessionId.get() ?? host9.state.activeSessionId.get();
      addMainQuote(payload, sid);
      host9.composer.focus(sid);
      host9.notify({ kind: "info", message: t2("matQuoteAdded", { anchor: pageQuery.data.anchor }) });
    } else {
      addBotQuote(payload);
      $rightPaneTab.set("bot");
      onClose();
    }
  };
  const hasOutline = Boolean(material.outline && material.outline.length > 0);
  return /* @__PURE__ */ jsx8("div", { className: "ss-reader-backdrop", onClick: onClose, children: /* @__PURE__ */ jsxs7("div", { className: "ss-reader-modal", onClick: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs7("div", { className: "ss-reader-header", children: [
      /* @__PURE__ */ jsxs7("div", { className: "ss-reader-head-left", children: [
        /* @__PURE__ */ jsx8(Codicon7, { name: kindIcon(material.kind), size: "0.95rem" }),
        /* @__PURE__ */ jsx8("span", { className: "ss-reader-head-title", title: material.original_name, children: material.original_name }),
        /* @__PURE__ */ jsxs7("span", { className: "ss-pill", style: { flexShrink: 0 }, children: [
          material.page_count ? t2("matPages", { n: material.page_count }) : material.kind,
          " \xB7 ",
          formatBytes(material.size_bytes)
        ] })
      ] }),
      /* @__PURE__ */ jsxs7("div", { className: "ss-reader-head-controls", children: [
        maxPages > 1 && /* @__PURE__ */ jsxs7("div", { className: "ss-reader-pager", children: [
          /* @__PURE__ */ jsx8(
            "button",
            {
              className: "ss-reader-pager-btn",
              title: t2("matPrevPage"),
              disabled: page <= 1,
              onClick: () => setPage((p) => Math.max(1, p - 1)),
              type: "button",
              children: /* @__PURE__ */ jsx8(Codicon7, { name: "chevron-left", size: "0.8rem" })
            }
          ),
          /* @__PURE__ */ jsx8("span", { className: "ss-reader-pager-label", children: t2("matPageCounter", { page, max: maxPages }) }),
          /* @__PURE__ */ jsx8(
            "button",
            {
              className: "ss-reader-pager-btn",
              title: t2("matNextPage"),
              disabled: page >= maxPages,
              onClick: () => setPage((p) => Math.min(maxPages, p + 1)),
              type: "button",
              children: /* @__PURE__ */ jsx8(Codicon7, { name: "chevron-right", size: "0.8rem" })
            }
          )
        ] }),
        material.kind === "pdf" && /* @__PURE__ */ jsxs7(
          "button",
          {
            className: `ss-reader-btn${viewMode === "text" ? " ss-reader-btn--active" : ""}`,
            onClick: () => setViewMode((m) => m === "preview" ? "text" : "preview"),
            type: "button",
            children: [
              /* @__PURE__ */ jsx8(Codicon7, { name: viewMode === "preview" ? "file-text" : "file-pdf", size: "0.8rem" }),
              viewMode === "preview" ? t2("matShowText") : t2("matShowRender")
            ]
          }
        ),
        hasOutline && /* @__PURE__ */ jsxs7(
          "button",
          {
            className: `ss-reader-btn${showOutline ? " ss-reader-btn--active" : ""}`,
            onClick: () => setShowOutline((v) => !v),
            type: "button",
            children: [
              /* @__PURE__ */ jsx8(Codicon7, { name: "book", size: "0.8rem" }),
              /* @__PURE__ */ jsxs7("span", { children: [
                t2("matOutlineBtn"),
                " (",
                material.outline.length,
                ")"
              ] })
            ]
          }
        ),
        /* @__PURE__ */ jsx8("span", { className: "ss-reader-sep", "aria-hidden": "true" }),
        /* @__PURE__ */ jsxs7(
          "button",
          {
            className: "ss-reader-btn ss-reader-btn--pill",
            disabled: !pageQuery.data,
            onClick: () => quotePageTo("main"),
            type: "button",
            children: [
              /* @__PURE__ */ jsx8(Codicon7, { name: "quote", size: "0.78rem" }),
              /* @__PURE__ */ jsx8("span", { children: t2("matQuoteMain") })
            ]
          }
        ),
        /* @__PURE__ */ jsxs7(
          "button",
          {
            className: "ss-reader-btn ss-reader-btn--pill",
            disabled: !pageQuery.data,
            onClick: () => quotePageTo("bot"),
            type: "button",
            children: [
              /* @__PURE__ */ jsx8(Codicon7, { name: "comment-discussion", size: "0.78rem" }),
              /* @__PURE__ */ jsx8("span", { children: t2("matQuoteBot") })
            ]
          }
        ),
        /* @__PURE__ */ jsxs7(
          "button",
          {
            className: `ss-reader-btn${showAiPanel || analysisText ? " ss-reader-btn--active" : ""}`,
            onClick: () => setShowAiPanel((v) => !v),
            type: "button",
            children: [
              /* @__PURE__ */ jsx8(Codicon7, { name: "sparkle", size: "0.8rem" }),
              /* @__PURE__ */ jsx8("span", { children: t2("matAiToggle") })
            ]
          }
        ),
        /* @__PURE__ */ jsx8("span", { className: "ss-reader-sep", "aria-hidden": "true" }),
        /* @__PURE__ */ jsx8(
          "button",
          {
            className: "ss-reader-icon-btn ss-reader-icon-btn--danger",
            title: t2("pageDelete"),
            onClick: () => onDelete(material),
            type: "button",
            children: /* @__PURE__ */ jsx8(Codicon7, { name: "trash", size: "0.82rem" })
          }
        ),
        /* @__PURE__ */ jsx8(
          "button",
          {
            className: "ss-reader-icon-btn",
            title: t2("matCloseReader"),
            onClick: onClose,
            type: "button",
            children: /* @__PURE__ */ jsx8(Codicon7, { name: "close", size: "0.92rem" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs7("div", { className: "ss-reader-body", children: [
      showOutline && hasOutline && /* @__PURE__ */ jsxs7("div", { className: "ss-reader-outline", children: [
        /* @__PURE__ */ jsx8("div", { className: "ss-subtle", style: { padding: "4px 8px 6px", fontWeight: 600 }, children: t2("matOutlineTitle", { n: material.outline.length }) }),
        material.outline.map((item, idx) => {
          const targetPage = Math.max(1, Math.min(maxPages, item.page || 1));
          const isCurrent = targetPage === page;
          const indent = Math.max(0, Math.min(3, (item.level || 1) - 1)) * 10;
          return /* @__PURE__ */ jsxs7(
            "button",
            {
              className: `ss-reader-outline-item${isCurrent ? " ss-reader-outline-item--active" : ""}`,
              style: { paddingLeft: 8 + indent },
              onClick: () => setPage(targetPage),
              type: "button",
              children: [
                /* @__PURE__ */ jsx8("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }, children: item.title }),
                /* @__PURE__ */ jsxs7("span", { className: "ss-subtle", style: { flexShrink: 0, fontSize: 10.5 }, children: [
                  "p.",
                  targetPage
                ] })
              ]
            },
            `${item.title}-${idx}`
          );
        })
      ] }),
      /* @__PURE__ */ jsx8("div", { className: "ss-reader-stage", children: pageQuery.isLoading ? /* @__PURE__ */ jsxs7("div", { className: "ss-box", style: { display: "flex", alignItems: "center", gap: 10, marginTop: 40 }, children: [
        /* @__PURE__ */ jsx8(GlyphSpinner3, {}),
        /* @__PURE__ */ jsx8("span", { className: "ss-muted", children: t2("matLoadingPage", { page }) })
      ] }) : pageQuery.error ? /* @__PURE__ */ jsx8("div", { className: "ss-box ss-muted", style: { marginTop: 40 }, children: t2("matPageError", { err: String(pageQuery.error) }) }) : pageQuery.data ? pageQuery.data.data_url && (viewMode === "preview" || material.kind === "image") ? /* @__PURE__ */ jsx8(
        "img",
        {
          className: material.kind === "image" ? "ss-reader-image-full" : "ss-reader-page-img",
          src: pageQuery.data.data_url,
          alt: `${material.original_name} p.${page}`
        }
      ) : pageQuery.data.text ? /* @__PURE__ */ jsx8(
        "div",
        {
          className: "ss-reader-doc-sheet ss-selectable ss-prose-scale",
          "data-selectable-text": "true",
          "data-ss-quote-context": "doc",
          "data-ss-quote-source": `${material.original_name} p.${page}`,
          children: material.kind === "markdown" ? /* @__PURE__ */ jsx8(MessageTextContent2, { text: pageQuery.data.text }) : /* @__PURE__ */ jsx8("pre", { className: "ss-pre", children: pageQuery.data.text })
        }
      ) : /* @__PURE__ */ jsx8("div", { className: "ss-box ss-muted", style: { marginTop: 40 }, children: pageQuery.data.image_error || t2("matNoPreview") }) : null })
    ] }),
    showAiPanel && /* @__PURE__ */ jsxs7("div", { className: "ss-reader-ai-panel", children: [
      /* @__PURE__ */ jsxs7("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsxs7("span", { style: { fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }, children: [
          /* @__PURE__ */ jsx8(Codicon7, { name: "sparkle", size: "0.85rem" }),
          t2("matAiTitle")
        ] }),
        /* @__PURE__ */ jsxs7("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [
          /* @__PURE__ */ jsxs7("label", { style: { display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11.5, cursor: "pointer" }, children: [
            /* @__PURE__ */ jsx8(
              "input",
              {
                type: "checkbox",
                checked: saveAnalysisToWiki,
                onChange: (e) => setSaveAnalysisToWiki(e.target.checked)
              }
            ),
            t2("matAiSaveWiki")
          ] }),
          /* @__PURE__ */ jsx8(
            "button",
            {
              className: "ss-btn ss-btn--sm ss-btn--primary",
              disabled: analyzeMut.isPending,
              onClick: () => analyzeMut.mutate({ force: Boolean(analysisText && customPrompt.trim()) }),
              type: "button",
              children: analyzeMut.isPending ? t2("matAiRunning") : analysisText ? t2("matAiRerun") : t2("matAiRun")
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsx8(
        "input",
        {
          className: "ss-input-native",
          placeholder: t2("matAiPromptPlaceholder"),
          value: customPrompt,
          onChange: (e) => setCustomPrompt(e.target.value)
        }
      ),
      analysisText && /* @__PURE__ */ jsx8(
        "div",
        {
          className: "ss-selectable ss-prose-scale",
          "data-selectable-text": "true",
          "data-ss-quote-context": "doc",
          "data-ss-quote-source": `${material.original_name} p.${page} AI`,
          style: { paddingTop: 6, borderTop: "1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary))" },
          children: /* @__PURE__ */ jsx8(MessageTextContent2, { text: analysisText })
        }
      )
    ] })
  ] }) });
}
function SpaceMaterialsTab({
  spaceId,
  materials,
  uploadModalOpen = false,
  onCloseUploadModal
}) {
  const t2 = useT();
  const scope = useStudyScope();
  const focusedTarget = useValue6($focusedMaterialTarget);
  const [openMaterialId, setOpenMaterialId] = useState6(null);
  const [readerInitialPage, setReaderInitialPage] = useState6(1);
  const [batchUploading, setBatchUploading] = useState6(false);
  useEffect4(() => {
    if (focusedTarget && materials.some((m) => m.material_id === focusedTarget.materialId)) {
      setOpenMaterialId(focusedTarget.materialId);
      setReaderInitialPage(focusedTarget.page);
      $focusedMaterialTarget.set(null);
    }
  }, [focusedTarget, materials]);
  useEffect4(() => {
    if (openMaterialId && !materials.some((m) => m.material_id === openMaterialId)) {
      setOpenMaterialId(null);
    }
  }, [materials, openMaterialId]);
  const openMat = materials.find((m) => m.material_id === openMaterialId) ?? null;
  const uploadMut = useMutation5({
    mutationFn: async (file) => {
      setSpaceUploading(spaceId, true);
      try {
        return await uploadMaterial(spaceId, file);
      } finally {
        setSpaceUploading(spaceId, false);
      }
    },
    onSuccess: async (res) => {
      await invalidateStudySpace(spaceId);
      host9.notify({ kind: "success", message: t2("matUploaded", { name: res.material.original_name }) });
    },
    onError: (err) => host9.notifyError(err, t2("matUploadFail"))
  });
  const handleBatchUpload = async (files) => {
    setBatchUploading(true);
    const failed = [];
    try {
      for (const f of files) {
        try {
          await uploadMut.mutateAsync(f);
        } catch {
          failed.push(f);
        }
      }
    } finally {
      setBatchUploading(false);
    }
    return failed;
  };
  const deleteMut = useMutation5({
    mutationFn: (matId) => deleteMaterial(spaceId, matId),
    onSuccess: async (_, deletedId) => {
      if (openMaterialId === deletedId) {
        setOpenMaterialId(null);
      }
      await invalidateStudySpace(spaceId);
      host9.notify({ kind: "info", message: t2("matDeleted") });
    },
    onError: (err) => host9.notifyError(err, t2("matDeleteFail"))
  });
  const confirmDelete = (material) => {
    if (window.confirm(t2("matDeleteConfirm", { name: material.original_name }))) {
      deleteMut.mutate(material.material_id);
    }
  };
  return /* @__PURE__ */ jsxs7("div", { className: "ss-root", style: { display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }, children: [
    materials.length === 0 ? /* @__PURE__ */ jsx8("div", { style: { padding: 14 }, children: /* @__PURE__ */ jsx8("div", { className: "ss-box ss-muted", style: { textAlign: "center", padding: 28 }, children: t2("matEmpty") }) }) : /* @__PURE__ */ jsx8("div", { className: "ss-bookshelf-wrap", children: /* @__PURE__ */ jsx8("div", { className: "ss-bookshelf", children: materials.map((m) => /* @__PURE__ */ jsx8(
      MaterialBookCard,
      {
        spaceId,
        scope,
        material: m,
        onOpen: (mat) => {
          setReaderInitialPage(1);
          setOpenMaterialId(mat.material_id);
        },
        onDelete: confirmDelete
      },
      m.material_id
    )) }) }),
    openMat && /* @__PURE__ */ jsx8(
      MaterialReaderModal,
      {
        spaceId,
        scope,
        material: openMat,
        initialPage: readerInitialPage,
        onClose: () => setOpenMaterialId(null),
        onDelete: confirmDelete
      }
    ),
    uploadModalOpen && onCloseUploadModal && /* @__PURE__ */ jsx8(
      UploadMaterialModal,
      {
        uploading: batchUploading || uploadMut.isPending,
        onClose: onCloseUploadModal,
        onUpload: handleBatchUpload
      }
    )
  ] });
}

// src/components/SpaceWikiTab.tsx
import { Codicon as Codicon8, GlyphSpinner as GlyphSpinner4, host as host10, MessageTextContent as MessageTextContent3, Switch, useMutation as useMutation6, useQuery as useQuery6, useValue as useValue7 } from "@hermes/plugin-sdk";
import { useEffect as useEffect5, useState as useState7 } from "react";
import { jsx as jsx9, jsxs as jsxs8 } from "react/jsx-runtime";
function formatShortTime(iso) {
  if (!iso) return "";
  return iso.length >= 16 ? `${iso.slice(5, 10)} ${iso.slice(11, 16)}` : iso;
}
function UnifiedDiffView({ diff }) {
  const lines = (diff || "").split("\n");
  return /* @__PURE__ */ jsx9("div", { className: "ss-diff ss-selectable", "data-selectable-text": "true", children: lines.map((line, i) => {
    let cls = "ss-diff-line";
    if (line.startsWith("+") && !line.startsWith("+++")) cls += " ss-diff-line--add";
    else if (line.startsWith("-") && !line.startsWith("---")) cls += " ss-diff-line--del";
    else if (line.startsWith("@@")) cls += " ss-diff-line--hunk";
    return /* @__PURE__ */ jsx9("div", { className: cls, children: line || " " }, i);
  }) });
}
function RevisionAccordionItem({
  spaceId,
  rev,
  expanded,
  onToggle,
  onRevert,
  onRestore,
  mutating
}) {
  const t2 = useT();
  const scope = useStudyScope();
  const diffQuery = useQuery6({
    queryKey: studyKeys.revisionDiff(scope, spaceId, rev.rev_no),
    queryFn: () => getRevisionDiff(spaceId, rev.rev_no),
    enabled: expanded
  });
  const changedPaths = rev.changes.map((c) => c.path.replace(/^wiki\//, ""));
  const trigKey = `trig_${rev.trigger_kind}`;
  const trigLabel = t2(trigKey) === trigKey ? rev.trigger_kind : t2(trigKey);
  return /* @__PURE__ */ jsxs8("div", { className: `ss-rev-card${expanded ? " ss-rev-card--open" : ""}`, children: [
    /* @__PURE__ */ jsxs8("div", { className: "ss-rev-summary", onClick: onToggle, children: [
      /* @__PURE__ */ jsxs8("div", { style: { display: "flex", flexDirection: "column", gap: 3, minWidth: 0, flex: 1 }, children: [
        /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 }, children: [
          /* @__PURE__ */ jsxs8("span", { className: "ss-pill ss-pill--accent", children: [
            "r",
            rev.rev_no
          ] }),
          /* @__PURE__ */ jsx9("span", { className: "ss-pill", children: trigLabel }),
          /* @__PURE__ */ jsx9("span", { style: { fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: rev.summary || "Update" })
        ] }),
        /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }, children: [
          /* @__PURE__ */ jsx9("span", { className: "ss-subtle", children: formatShortTime(rev.created_at) }),
          /* @__PURE__ */ jsx9("span", { className: "ss-subtle", children: rev.changes.length > 0 ? t2("revFilesSummary", {
            n: rev.changes.length,
            list: changedPaths.slice(0, 3).join(", ") + (changedPaths.length > 3 ? "\u2026" : "")
          }) : t2("revNoTextDiff") })
        ] })
      ] }),
      /* @__PURE__ */ jsxs8(
        "button",
        {
          className: "ss-btn ss-btn--sm",
          onClick: (e) => {
            e.stopPropagation();
            onToggle();
          },
          type: "button",
          children: [
            /* @__PURE__ */ jsx9(Codicon8, { name: expanded ? "chevron-up" : "chevron-down", size: "0.78rem" }),
            expanded ? t2("revCollapse") : t2("revExpand")
          ]
        }
      )
    ] }),
    expanded && /* @__PURE__ */ jsxs8("div", { className: "ss-rev-body", children: [
      /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ jsxs8("span", { className: "ss-subtle", children: [
          t2("revMeta", { rev: rev.rev_no, parent: rev.parent_rev }),
          rev.reverted_from_rev ? t2("revMetaRollback", { from: rev.reverted_from_rev }) : ""
        ] }),
        /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 6 }, children: [
          /* @__PURE__ */ jsxs8(
            "button",
            {
              className: "ss-btn ss-btn--sm ss-btn--danger",
              disabled: mutating,
              onClick: () => {
                if (window.confirm(t2("revRevertConfirm", { rev: rev.rev_no }))) {
                  onRevert(rev.rev_no);
                }
              },
              type: "button",
              children: [
                /* @__PURE__ */ jsx9(Codicon8, { name: "discard", size: "0.72rem" }),
                t2("revRevert")
              ]
            }
          ),
          /* @__PURE__ */ jsxs8(
            "button",
            {
              className: "ss-btn ss-btn--sm ss-btn--pill",
              disabled: mutating,
              onClick: () => {
                if (window.confirm(t2("revRestoreConfirm", { rev: rev.rev_no }))) {
                  onRestore(rev.rev_no);
                }
              },
              type: "button",
              children: [
                /* @__PURE__ */ jsx9(Codicon8, { name: "history", size: "0.72rem" }),
                t2("revRestore")
              ]
            }
          )
        ] })
      ] }),
      diffQuery.isLoading ? /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", gap: 8, padding: "6px 0" }, children: [
        /* @__PURE__ */ jsx9(GlyphSpinner4, {}),
        /* @__PURE__ */ jsx9("span", { className: "ss-muted", children: t2("revDiffLoading") })
      ] }) : diffQuery.data?.files.length ? diffQuery.data.files.map((f) => /* @__PURE__ */ jsxs8("div", { style: { display: "flex", flexDirection: "column", gap: 4 }, children: [
        /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", gap: 6 }, children: [
          /* @__PURE__ */ jsx9("span", { className: "ss-pill", children: f.op }),
          /* @__PURE__ */ jsx9("span", { className: "ss-subtle", style: { fontFamily: "var(--dt-font-mono, monospace)" }, children: f.path })
        ] }),
        /* @__PURE__ */ jsx9(UnifiedDiffView, { diff: f.diff })
      ] }, f.path)) : /* @__PURE__ */ jsx9("div", { className: "ss-muted", children: t2("revDiffEmpty") })
    ] })
  ] });
}
function SpaceWikiTab({ spaceId, revisions }) {
  const t2 = useT();
  const scope = useStudyScope();
  const subTab = useValue7($wikiSubTab);
  const focusedRev = useValue7($focusedRevisionNo);
  const focusedWikiPath = useValue7($focusedWikiPath);
  const [activePath, setActivePath] = useState7("wiki/INDEX.md");
  const [editing, setEditing] = useState7(false);
  const [draftContent, setDraftContent] = useState7("");
  const [editSummary, setEditSummary] = useState7("");
  const [newPageSlug, setNewPageSlug] = useState7("");
  const [creatingPage, setCreatingPage] = useState7(false);
  const [expandedRevs, setExpandedRevs] = useState7({});
  useEffect5(() => {
    if (focusedWikiPath) {
      setActivePath(focusedWikiPath);
      setEditing(false);
      $wikiSubTab.set("files");
      $focusedWikiPath.set(null);
    }
  }, [focusedWikiPath]);
  useEffect5(() => {
    if (focusedRev !== null) {
      $wikiSubTab.set("revisions");
      setExpandedRevs((prev) => ({ ...prev, [focusedRev]: true }));
      $focusedRevisionNo.set(null);
    }
  }, [focusedRev]);
  const toggleRevExpanded = (revNo) => {
    setExpandedRevs((prev) => ({ ...prev, [revNo]: !prev[revNo] }));
  };
  const wikiQuery = useQuery6({
    queryKey: studyKeys.wiki(scope, spaceId),
    queryFn: () => getWiki(spaceId)
  });
  const fileQuery = useQuery6({
    queryKey: studyKeys.wikiFile(scope, spaceId, activePath),
    queryFn: () => readWikiFile(spaceId, activePath),
    enabled: subTab === "files" && Boolean(activePath)
  });
  const saveMut = useMutation6({
    mutationFn: () => saveWikiFile(spaceId, { path: activePath, content: draftContent, summary: editSummary.trim() || void 0 }),
    onSuccess: async (res) => {
      setEditing(false);
      setEditSummary("");
      await invalidateStudySpace(spaceId);
      host10.notify({ kind: "success", message: t2("wikiSaved", { path: res.path, rev: res.revision.rev_no }) });
    },
    onError: (err) => host10.notifyError(err, t2("wikiSaveFail"))
  });
  const createPageMut = useMutation6({
    mutationFn: (rawSlug) => {
      const cleaned = rawSlug.trim().replace(/^wiki\//, "").replace(/\.md$/i, "").replace(/[^a-zA-Z0-9_\-/]/g, "-");
      const path = `wiki/${cleaned || "note"}.md`;
      return saveWikiFile(spaceId, {
        path,
        content: `# ${rawSlug.trim() || "Note"}

`,
        summary: `Create ${path}`
      });
    },
    onSuccess: async (res) => {
      setCreatingPage(false);
      setNewPageSlug("");
      setActivePath(res.path);
      setDraftContent(`# ${res.path}

`);
      setEditing(true);
      await invalidateStudySpace(spaceId);
    },
    onError: (err) => host10.notifyError(err, t2("wikiCreateFail"))
  });
  const toggleSkillMut = useMutation6({
    mutationFn: ({ slug, enabled }) => toggleSkill(spaceId, slug, enabled),
    onSuccess: async () => {
      await invalidateStudySpace(spaceId);
    },
    onError: (err) => host10.notifyError(err, t2("skillsToggleFail"))
  });
  const promoteSkillMut = useMutation6({
    mutationFn: (slug) => promoteSkill(spaceId, slug),
    onSuccess: async (res) => {
      await invalidateStudySpace(spaceId);
      host10.notify({ kind: "success", message: t2("skillsPromoteDone", { name: res.promoted_skill_name }) });
    },
    onError: (err) => host10.notifyError(err, t2("skillsPromoteFail"))
  });
  const revertMut = useMutation6({
    mutationFn: (revNo) => revertRevision(spaceId, revNo),
    onSuccess: async (res) => {
      await invalidateStudySpace(spaceId);
      host10.notify({ kind: "success", message: t2("revRevertDone", { rev: res.revision.rev_no }) });
    },
    onError: (err) => host10.notifyError(err, t2("botUndoFail"))
  });
  const restoreMut = useMutation6({
    mutationFn: (revNo) => restoreRevision(spaceId, revNo),
    onSuccess: async (res) => {
      await invalidateStudySpace(spaceId);
      host10.notify({ kind: "success", message: t2("revRestoreDone", { rev: res.revision.rev_no }) });
    },
    onError: (err) => host10.notifyError(err, t2("botUndoFail"))
  });
  const files = wikiQuery.data?.files ?? [];
  const skills = wikiQuery.data?.skills ?? [];
  return /* @__PURE__ */ jsxs8("div", { className: "ss-root", style: { display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }, children: [
    /* @__PURE__ */ jsxs8("div", { className: "ss-tabbar", children: [
      /* @__PURE__ */ jsxs8(
        "button",
        {
          className: `ss-tab${subTab === "files" ? " ss-tab--active" : ""}`,
          onClick: () => $wikiSubTab.set("files"),
          type: "button",
          children: [
            /* @__PURE__ */ jsx9(Codicon8, { name: "book", size: "0.8rem" }),
            t2("wikiTabFiles", { n: files.length })
          ]
        }
      ),
      /* @__PURE__ */ jsxs8(
        "button",
        {
          className: `ss-tab${subTab === "skills" ? " ss-tab--active" : ""}`,
          onClick: () => $wikiSubTab.set("skills"),
          type: "button",
          children: [
            /* @__PURE__ */ jsx9(Codicon8, { name: "sparkle", size: "0.8rem" }),
            t2("wikiTabSkills", { n: skills.length })
          ]
        }
      ),
      /* @__PURE__ */ jsxs8(
        "button",
        {
          className: `ss-tab${subTab === "revisions" ? " ss-tab--active" : ""}`,
          onClick: () => $wikiSubTab.set("revisions"),
          type: "button",
          children: [
            /* @__PURE__ */ jsx9(Codicon8, { name: "history", size: "0.8rem" }),
            t2("wikiTabRevs", { n: revisions.length })
          ]
        }
      )
    ] }),
    subTab === "files" && /* @__PURE__ */ jsxs8("div", { className: "ss-scroll", style: { padding: 14, display: "flex", flexDirection: "column", gap: 10 }, children: [
      /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }, children: [
        files.map((f) => /* @__PURE__ */ jsxs8(
          "button",
          {
            className: `ss-tab${activePath === f.path ? " ss-tab--active" : ""}`,
            style: { padding: "4px 9px", fontSize: 11.5 },
            onClick: () => {
              setActivePath(f.path);
              setEditing(false);
            },
            type: "button",
            children: [
              /* @__PURE__ */ jsx9(Codicon8, { name: f.kind === "skill" ? "sparkle" : "markdown", size: "0.75rem" }),
              f.path.replace(/^wiki\//, "")
            ]
          },
          f.path
        )),
        /* @__PURE__ */ jsxs8("button", { className: "ss-btn ss-btn--sm", onClick: () => setCreatingPage((v) => !v), type: "button", children: [
          /* @__PURE__ */ jsx9(Codicon8, { name: "add", size: "0.72rem" }),
          t2("wikiNewPage")
        ] })
      ] }),
      creatingPage && /* @__PURE__ */ jsxs8("div", { className: "ss-box", style: { display: "flex", gap: 6, alignItems: "center" }, children: [
        /* @__PURE__ */ jsx9(
          "input",
          {
            className: "ss-input-native",
            placeholder: t2("wikiNewPagePlaceholder"),
            value: newPageSlug,
            onChange: (e) => setNewPageSlug(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter" && newPageSlug.trim()) createPageMut.mutate(newPageSlug);
            }
          }
        ),
        /* @__PURE__ */ jsx9(
          "button",
          {
            className: "ss-btn ss-btn--primary",
            disabled: !newPageSlug.trim() || createPageMut.isPending,
            onClick: () => createPageMut.mutate(newPageSlug),
            type: "button",
            children: t2("wikiCreate")
          }
        )
      ] }),
      /* @__PURE__ */ jsxs8("div", { className: "ss-box", style: { display: "flex", flexDirection: "column", gap: 8 }, children: [
        /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }, children: [
          /* @__PURE__ */ jsx9("span", { className: "ss-subtle", style: { fontFamily: "var(--dt-font-mono, monospace)" }, children: activePath }),
          !editing ? /* @__PURE__ */ jsxs8(
            "button",
            {
              className: "ss-btn ss-btn--sm ss-btn--pill",
              disabled: !fileQuery.data,
              onClick: () => {
                setDraftContent(fileQuery.data?.content ?? "");
                setEditing(true);
              },
              type: "button",
              children: [
                /* @__PURE__ */ jsx9(Codicon8, { name: "edit", size: "0.72rem" }),
                t2("wikiEdit")
              ]
            }
          ) : /* @__PURE__ */ jsxs8("div", { style: { display: "flex", gap: 6 }, children: [
            /* @__PURE__ */ jsx9("button", { className: "ss-btn ss-btn--sm", onClick: () => setEditing(false), type: "button", children: t2("wikiCancel") }),
            /* @__PURE__ */ jsx9("button", { className: "ss-btn ss-btn--sm ss-btn--primary", disabled: saveMut.isPending, onClick: () => saveMut.mutate(), type: "button", children: saveMut.isPending ? t2("wikiSaving") : t2("wikiSave") })
          ] })
        ] }),
        fileQuery.isLoading ? /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", gap: 8, padding: 12 }, children: [
          /* @__PURE__ */ jsx9(GlyphSpinner4, {}),
          /* @__PURE__ */ jsx9("span", { className: "ss-muted", children: t2("wikiLoading") })
        ] }) : editing ? /* @__PURE__ */ jsxs8("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: [
          /* @__PURE__ */ jsx9(
            "input",
            {
              className: "ss-input-native",
              placeholder: t2("wikiSummaryPlaceholder"),
              value: editSummary,
              onChange: (e) => setEditSummary(e.target.value)
            }
          ),
          /* @__PURE__ */ jsx9(
            "textarea",
            {
              className: "ss-textarea-code",
              value: draftContent,
              onChange: (e) => setDraftContent(e.target.value)
            }
          )
        ] }) : fileQuery.data ? /* @__PURE__ */ jsx9(
          "div",
          {
            className: "ss-selectable ss-prose-scale",
            "data-selectable-text": "true",
            "data-ss-quote-context": "doc",
            "data-ss-quote-source": activePath,
            children: /* @__PURE__ */ jsx9(MessageTextContent3, { text: fileQuery.data.content })
          }
        ) : /* @__PURE__ */ jsx9("div", { className: "ss-muted", children: t2("wikiNotFound", { path: activePath }) })
      ] })
    ] }),
    subTab === "skills" && /* @__PURE__ */ jsx9("div", { className: "ss-scroll", style: { padding: 14, display: "flex", flexDirection: "column", gap: 8 }, children: skills.length === 0 ? /* @__PURE__ */ jsx9("div", { className: "ss-box ss-muted", style: { textAlign: "center", padding: 20 }, children: t2("skillsEmpty") }) : skills.map((sk) => /* @__PURE__ */ jsxs8("div", { className: "ss-box", style: { display: "flex", flexDirection: "column", gap: 6 }, children: [
      /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }, children: [
        /* @__PURE__ */ jsxs8("div", { style: { minWidth: 0 }, children: [
          /* @__PURE__ */ jsx9("div", { style: { fontWeight: 600 }, children: sk.title || sk.slug }),
          /* @__PURE__ */ jsxs8("div", { className: "ss-subtle", children: [
            "skills/",
            sk.slug,
            "/SKILL.md \xB7 r",
            sk.current_rev
          ] })
        ] }),
        /* @__PURE__ */ jsx9("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: /* @__PURE__ */ jsx9(
          Switch,
          {
            checked: sk.enabled,
            onCheckedChange: (checked) => toggleSkillMut.mutate({ slug: sk.slug, enabled: checked })
          }
        ) })
      ] }),
      sk.description && /* @__PURE__ */ jsx9("div", { className: "ss-muted", children: sk.description }),
      /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 2 }, children: [
        /* @__PURE__ */ jsx9(
          "button",
          {
            className: "ss-btn ss-btn--sm",
            onClick: () => {
              setActivePath(`skills/${sk.slug}/SKILL.md`);
              setEditing(false);
              $wikiSubTab.set("files");
            },
            type: "button",
            children: t2("skillsView")
          }
        ),
        /* @__PURE__ */ jsxs8("div", { style: { display: "flex", alignItems: "center", gap: 6 }, children: [
          sk.promoted_skill_name && /* @__PURE__ */ jsx9("span", { className: "ss-pill ss-pill--ok", children: t2("skillsPromoted", { name: sk.promoted_skill_name }) }),
          /* @__PURE__ */ jsxs8(
            "button",
            {
              className: "ss-btn ss-btn--sm ss-btn--pill",
              disabled: promoteSkillMut.isPending,
              onClick: () => promoteSkillMut.mutate(sk.slug),
              type: "button",
              children: [
                /* @__PURE__ */ jsx9(Codicon8, { name: "rocket", size: "0.72rem" }),
                sk.promoted_skill_name ? t2("skillsRepromote") : t2("skillsPromote")
              ]
            }
          )
        ] })
      ] })
    ] }, sk.slug)) }),
    subTab === "revisions" && /* @__PURE__ */ jsx9("div", { className: "ss-scroll", style: { padding: 14, display: "flex", flexDirection: "column", gap: 8 }, children: revisions.length === 0 ? /* @__PURE__ */ jsx9("div", { className: "ss-box ss-muted", children: t2("revEmpty") }) : revisions.map((rev) => /* @__PURE__ */ jsx9(
      RevisionAccordionItem,
      {
        spaceId,
        rev,
        expanded: Boolean(expandedRevs[rev.rev_no]),
        onToggle: () => toggleRevExpanded(rev.rev_no),
        onRevert: (revNo) => revertMut.mutate(revNo),
        onRestore: (revNo) => restoreMut.mutate(revNo),
        mutating: revertMut.isPending || restoreMut.isPending
      },
      rev.rev_no
    )) })
  ] });
}

// src/components/SpacePage.tsx
import { jsx as jsx10, jsxs as jsxs9 } from "react/jsx-runtime";
function SpaceFormModal({ initial, onClose, onSaved }) {
  const t2 = useT();
  const [name, setName] = useState8(initial?.name ?? "");
  const [description, setDescription] = useState8(initial?.description ?? "");
  const [botPersona, setBotPersona] = useState8(initial?.bot_persona ?? "");
  const [autoDigest, setAutoDigest] = useState8(initial?.auto_digest_enabled ?? true);
  const [autoSkills, setAutoSkills] = useState8(initial?.auto_evolve_skills ?? true);
  const [delaySec, setDelaySec] = useState8(String(initial?.idle_digest_delay_sec ?? 120));
  const [minTurns, setMinTurns] = useState8(String(initial?.min_digest_turns ?? 2));
  const saveMut = useMutation7({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        bot_persona: botPersona.trim(),
        auto_digest_enabled: autoDigest,
        auto_evolve_skills: autoSkills,
        idle_digest_delay_sec: Math.max(5, Math.min(3600, Number(delaySec) || 120)),
        min_digest_turns: Math.max(1, Math.min(20, Number(minTurns) || 2))
      };
      if (initial) {
        const res2 = await updateSpace(initial.space_id, payload);
        return res2.space;
      }
      const res = await createSpace(payload);
      return res.space;
    },
    onSuccess: async (space) => {
      await invalidateStudySpace(space.space_id);
      onSaved(space);
    },
    onError: (err) => host11.notifyError(err, t2("wikiSaveFail"))
  });
  return /* @__PURE__ */ jsx10("div", { className: "ss-modal-backdrop", onClick: onClose, children: /* @__PURE__ */ jsxs9("div", { className: "ss-modal", onClick: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
      /* @__PURE__ */ jsxs9("div", { className: "ss-title", children: [
        /* @__PURE__ */ jsx10(Codicon9, { name: "beaker", size: "1rem" }),
        initial ? t2("modalEditTitle") : t2("modalCreateTitle")
      ] }),
      /* @__PURE__ */ jsx10("button", { className: "ss-btn ss-btn--icon", onClick: onClose, title: t2("close"), type: "button", children: /* @__PURE__ */ jsx10(Codicon9, { name: "close", size: "0.85rem" }) })
    ] }),
    /* @__PURE__ */ jsxs9("div", { className: "ss-field", children: [
      /* @__PURE__ */ jsx10("label", { className: "ss-label", children: t2("modalName") }),
      /* @__PURE__ */ jsx10(
        "input",
        {
          className: "ss-input-native",
          placeholder: t2("modalNamePlaceholder"),
          value: name,
          onChange: (e) => setName(e.target.value),
          autoFocus: true
        }
      )
    ] }),
    /* @__PURE__ */ jsxs9("div", { className: "ss-field", children: [
      /* @__PURE__ */ jsx10("label", { className: "ss-label", children: t2("modalDesc") }),
      /* @__PURE__ */ jsx10(
        "textarea",
        {
          className: "ss-input-native",
          rows: 2,
          placeholder: t2("modalDescPlaceholder"),
          value: description,
          onChange: (e) => setDescription(e.target.value)
        }
      )
    ] }),
    /* @__PURE__ */ jsxs9("div", { className: "ss-field", children: [
      /* @__PURE__ */ jsx10("label", { className: "ss-label", children: t2("modalPersona") }),
      /* @__PURE__ */ jsx10(
        "textarea",
        {
          className: "ss-input-native",
          rows: 2,
          placeholder: t2("modalPersonaPlaceholder"),
          value: botPersona,
          onChange: (e) => setBotPersona(e.target.value)
        }
      )
    ] }),
    /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
      /* @__PURE__ */ jsxs9("div", { children: [
        /* @__PURE__ */ jsx10("div", { style: { fontWeight: 500 }, children: t2("modalAutoDigest") }),
        /* @__PURE__ */ jsx10("div", { className: "ss-subtle", children: t2("modalAutoDigestHint") })
      ] }),
      /* @__PURE__ */ jsx10(Switch2, { checked: autoDigest, onCheckedChange: setAutoDigest })
    ] }),
    /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
      /* @__PURE__ */ jsxs9("div", { children: [
        /* @__PURE__ */ jsx10("div", { style: { fontWeight: 500 }, children: t2("modalAutoSkills") }),
        /* @__PURE__ */ jsx10("div", { className: "ss-subtle", children: t2("modalAutoSkillsHint") })
      ] }),
      /* @__PURE__ */ jsx10(Switch2, { checked: autoSkills, onCheckedChange: setAutoSkills })
    ] }),
    /* @__PURE__ */ jsxs9("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }, children: [
      /* @__PURE__ */ jsxs9("div", { className: "ss-field", children: [
        /* @__PURE__ */ jsx10("label", { className: "ss-label", children: t2("modalDelay") }),
        /* @__PURE__ */ jsx10(
          "input",
          {
            className: "ss-input-native",
            type: "number",
            min: 5,
            max: 3600,
            value: delaySec,
            onChange: (e) => setDelaySec(e.target.value)
          }
        )
      ] }),
      /* @__PURE__ */ jsxs9("div", { className: "ss-field", children: [
        /* @__PURE__ */ jsx10("label", { className: "ss-label", children: t2("modalMinTurns") }),
        /* @__PURE__ */ jsx10(
          "input",
          {
            className: "ss-input-native",
            type: "number",
            min: 1,
            max: 20,
            value: minTurns,
            onChange: (e) => setMinTurns(e.target.value)
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs9("div", { style: { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }, children: [
      /* @__PURE__ */ jsx10("button", { className: "ss-btn ss-btn--md", onClick: onClose, type: "button", children: t2("wikiCancel") }),
      /* @__PURE__ */ jsx10(
        "button",
        {
          className: "ss-btn ss-btn--md ss-btn--primary",
          disabled: !name.trim() || saveMut.isPending,
          onClick: () => saveMut.mutate(),
          type: "button",
          children: saveMut.isPending ? t2("wikiSaving") : initial ? t2("modalSave") : t2("modalCreate")
        }
      )
    ] })
  ] }) });
}
function SpacePage() {
  const t2 = useT();
  const scope = useStudyScope();
  const selectedSpaceId = useValue8($selectedSpaceId);
  const activeTab = useValue8($rightPaneTab);
  const pendingCreateAttachSid = useValue8($pendingCreateAttachSessionId);
  const [search, setSearch] = useState8("");
  const [includeArchived, setIncludeArchived] = useState8(false);
  const [modalMode, setModalMode] = useState8("none");
  const [uploadModalOpen, setUploadModalOpen] = useState8(false);
  const [showAttachPicker, setShowAttachPicker] = useState8(false);
  useEffect6(() => {
    if (pendingCreateAttachSid) {
      setModalMode("create");
    }
  }, [pendingCreateAttachSid]);
  const spacesQuery = useQuery7({
    queryKey: studyKeys.spaces(scope, includeArchived),
    queryFn: () => listSpaces(includeArchived),
    refetchInterval: 3e4
  });
  const detailQuery = useQuery7({
    queryKey: studyKeys.detail(scope, selectedSpaceId ?? ""),
    queryFn: () => getSpaceDetail(selectedSpaceId),
    enabled: Boolean(selectedSpaceId),
    refetchInterval: 25e3
  });
  const availSessionsQuery = useQuery7({
    queryKey: studyKeys.availableSessions(scope),
    queryFn: () => getAvailableSessions(50),
    enabled: showAttachPicker && Boolean(selectedSpaceId)
  });
  const attachMut = useMutation7({
    mutationFn: (sid) => attachSession(selectedSpaceId, sid),
    onSuccess: async () => {
      await invalidateStudySpace(selectedSpaceId);
      setShowAttachPicker(false);
      host11.notify({ kind: "success", message: t2("pageSessionAttached") });
    },
    onError: (err) => host11.notifyError(err, t2("unboundJoinFail"))
  });
  const detachMut = useMutation7({
    mutationFn: (sid) => detachSession(selectedSpaceId, sid),
    onSuccess: async () => {
      await invalidateStudySpace(selectedSpaceId);
      host11.notify({ kind: "info", message: t2("pageSessionDetached") });
    },
    onError: (err) => host11.notifyError(err, t2("botUndoFail"))
  });
  const pinMut = useMutation7({
    mutationFn: ({ sid, pinned }) => updateSpaceSession(selectedSpaceId, sid, { pinned }),
    onSuccess: () => invalidateStudySpace(selectedSpaceId),
    onError: (err) => host11.notifyError(err, t2("wikiSaveFail"))
  });
  const digestMut = useMutation7({
    mutationFn: async () => {
      const spId = selectedSpaceId;
      setSpaceDigesting(spId, true);
      try {
        return await triggerDigest(spId, { immediate: true });
      } finally {
        setSpaceDigesting(spId, false);
      }
    },
    onSuccess: async (res) => {
      await invalidateStudySpace(selectedSpaceId);
      host11.notify({ kind: "success", message: res.summary || t2("botDigestDone") });
    },
    onError: (err) => host11.notifyError(err, t2("islandDigestFail"))
  });
  const archiveMut = useMutation7({
    mutationFn: (space) => updateSpace(space.space_id, { status: space.status === "active" ? "archived" : "active" }),
    onSuccess: async (res) => {
      await invalidateStudySpace(res.space.space_id);
      host11.notify({ kind: "info", message: res.space.status === "archived" ? t2("pageArchive") : t2("pageRestore") });
    },
    onError: (err) => host11.notifyError(err, t2("wikiSaveFail"))
  });
  const deleteMut = useMutation7({
    mutationFn: (spaceId) => deleteSpace(spaceId),
    onSuccess: async () => {
      $selectedSpaceId.set(null);
      await invalidateStudySpace();
      host11.notify({ kind: "info", message: t2("pageDeleted") });
    },
    onError: (err) => host11.notifyError(err, t2("matDeleteFail"))
  });
  const spaces = (spacesQuery.data?.spaces ?? []).filter((sp) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return sp.name.toLowerCase().includes(q) || sp.description.toLowerCase().includes(q);
  });
  if (selectedSpaceId) {
    const detail = detailQuery.data;
    const space = detail?.space;
    return /* @__PURE__ */ jsxs9("div", { className: "ss-root ss-page h-full", children: [
      /* @__PURE__ */ jsxs9("div", { className: "ss-header", children: [
        /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", gap: 8, minWidth: 0 }, children: [
          /* @__PURE__ */ jsxs9("button", { className: "ss-btn", onClick: () => $selectedSpaceId.set(null), type: "button", children: [
            /* @__PURE__ */ jsx10(Codicon9, { name: "arrow-left", size: "0.85rem" }),
            t2("pageBack")
          ] }),
          /* @__PURE__ */ jsxs9("div", { className: "ss-title", style: { minWidth: 0 }, children: [
            /* @__PURE__ */ jsx10(Codicon9, { name: "beaker", size: "1rem" }),
            /* @__PURE__ */ jsx10("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: space?.name ?? t2("wikiLoading") }),
            space && /* @__PURE__ */ jsxs9("span", { className: "ss-pill ss-pill--accent", children: [
              "r",
              space.current_rev
            ] }),
            space?.status === "archived" && /* @__PURE__ */ jsx10("span", { className: "ss-pill ss-pill--warn", children: t2("pageArchivedBadge") })
          ] })
        ] }),
        space && /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }, children: [
          /* @__PURE__ */ jsxs9(
            "button",
            {
              className: "ss-btn ss-btn--pill",
              disabled: digestMut.isPending,
              onClick: () => digestMut.mutate(),
              type: "button",
              children: [
                /* @__PURE__ */ jsx10("span", { className: digestMut.isPending ? "ss-spin" : void 0, style: { display: "inline-flex" }, children: /* @__PURE__ */ jsx10(Codicon9, { name: "sync", size: "0.78rem" }) }),
                digestMut.isPending ? t2("botDigesting") : t2("islandDigest")
              ]
            }
          ),
          /* @__PURE__ */ jsxs9("button", { className: "ss-btn", onClick: () => setModalMode("edit"), type: "button", children: [
            /* @__PURE__ */ jsx10(Codicon9, { name: "settings-gear", size: "0.82rem" }),
            t2("pageSettings")
          ] }),
          /* @__PURE__ */ jsx10("button", { className: "ss-btn", onClick: () => archiveMut.mutate(space), type: "button", children: space.status === "active" ? t2("pageArchive") : t2("pageRestore") }),
          /* @__PURE__ */ jsxs9(
            "button",
            {
              className: "ss-btn ss-btn--danger",
              onClick: () => {
                if (window.confirm(t2("pageDeleteConfirm", { name: space.name }))) {
                  deleteMut.mutate(space.space_id);
                }
              },
              type: "button",
              children: [
                /* @__PURE__ */ jsx10(Codicon9, { name: "trash", size: "0.76rem" }),
                t2("pageDelete")
              ]
            }
          )
        ] })
      ] }),
      detailQuery.isLoading || !detail || !space ? /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", gap: 10, padding: 24 }, children: [
        /* @__PURE__ */ jsx10(GlyphSpinner5, {}),
        /* @__PURE__ */ jsx10("span", { className: "ss-muted", children: t2("loadingSpace") })
      ] }) : /* @__PURE__ */ jsxs9("div", { className: "ss-split", children: [
        /* @__PURE__ */ jsxs9("div", { className: "ss-sidebar", children: [
          /* @__PURE__ */ jsxs9(
            "div",
            {
              style: {
                padding: "10px 12px",
                borderBottom: "1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary))",
                display: "flex",
                flexDirection: "column",
                gap: 8
              },
              children: [
                space.description && /* @__PURE__ */ jsx10("div", { className: "ss-muted", children: space.description }),
                /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }, children: [
                  /* @__PURE__ */ jsx10("span", { style: { fontWeight: 600, fontSize: 12, minWidth: 0 }, children: t2("pageSessionsCount", { n: detail.sessions.length }) }),
                  /* @__PURE__ */ jsxs9(
                    "button",
                    {
                      className: `ss-btn ss-btn--sm${showAttachPicker ? " ss-btn--active" : " ss-btn--pill"}`,
                      onClick: () => setShowAttachPicker((v) => !v),
                      type: "button",
                      children: [
                        /* @__PURE__ */ jsx10(Codicon9, { name: "add", size: "0.72rem" }),
                        t2("pageAttachSession")
                      ]
                    }
                  )
                ] }),
                showAttachPicker && /* @__PURE__ */ jsxs9("div", { className: "ss-box", style: { display: "flex", flexDirection: "column", gap: 6, maxHeight: 220, overflowY: "auto" }, children: [
                  /* @__PURE__ */ jsx10("div", { className: "ss-subtle", children: t2("pagePickSession") }),
                  availSessionsQuery.isLoading ? /* @__PURE__ */ jsx10("div", { className: "ss-subtle", children: t2("wikiLoading") }) : (availSessionsQuery.data?.sessions ?? []).length === 0 ? /* @__PURE__ */ jsx10("div", { className: "ss-subtle", children: t2("pageNoAvailSessions") }) : (availSessionsQuery.data?.sessions ?? []).map((s) => {
                    const alreadyHere = s.bound_space?.space_id === space.space_id;
                    return /* @__PURE__ */ jsxs9(
                      "div",
                      {
                        className: "ss-row",
                        style: { padding: "5px 7px" },
                        onClick: () => {
                          if (!alreadyHere) attachMut.mutate(s.id);
                        },
                        children: [
                          /* @__PURE__ */ jsxs9("div", { style: { minWidth: 0, flex: 1 }, children: [
                            /* @__PURE__ */ jsx10("div", { style: { fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: s.title || s.id }),
                            /* @__PURE__ */ jsxs9("div", { className: "ss-subtle", children: [
                              s.source || "local",
                              " \xB7 ",
                              s.message_count,
                              s.bound_space ? ` \xB7 ${t2("pageAlreadyIn", { name: s.bound_space.space_name })}` : ""
                            ] })
                          ] }),
                          alreadyHere ? /* @__PURE__ */ jsx10("span", { className: "ss-pill ss-pill--ok", children: t2("pageBoundBadge") }) : /* @__PURE__ */ jsx10(Codicon9, { name: "add", size: "0.75rem" })
                        ]
                      },
                      s.id
                    );
                  })
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsx10("div", { className: "ss-scroll", style: { padding: 8, display: "flex", flexDirection: "column", gap: 4 }, children: detail.sessions.length === 0 ? /* @__PURE__ */ jsx10("div", { className: "ss-subtle", style: { padding: 12, textAlign: "center" }, children: t2("pageSessionsEmpty") }) : detail.sessions.map((sess) => /* @__PURE__ */ jsxs9(
            "div",
            {
              className: "ss-box",
              style: { padding: "8px 10px", cursor: "pointer", display: "flex", flexDirection: "column", gap: 4 },
              onClick: () => void host11.openSession(sess.hermes_session_id),
              children: [
                /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }, children: [
                  /* @__PURE__ */ jsxs9(
                    "span",
                    {
                      style: {
                        fontWeight: 500,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        flex: 1
                      },
                      children: [
                        sess.pinned ? "\u{1F4CC} " : "",
                        sess.title_override || sess.hermes_title || sess.hermes_session_id
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxs9("div", { style: { display: "flex", gap: 2, flexShrink: 0 }, onClick: (e) => e.stopPropagation(), children: [
                    /* @__PURE__ */ jsx10(
                      "button",
                      {
                        className: `ss-btn ss-btn--icon-sm${sess.pinned ? " ss-btn--active" : ""}`,
                        title: sess.pinned ? t2("pageSessionUnpin") : t2("pageSessionPin"),
                        onClick: () => pinMut.mutate({ sid: sess.hermes_session_id, pinned: !sess.pinned }),
                        type: "button",
                        children: /* @__PURE__ */ jsx10(Codicon9, { name: "pin", size: "0.75rem" })
                      }
                    ),
                    /* @__PURE__ */ jsx10(
                      "button",
                      {
                        className: "ss-btn ss-btn--icon-sm ss-btn--icon-danger",
                        title: t2("pageSessionDetach"),
                        onClick: () => detachMut.mutate(sess.hermes_session_id),
                        type: "button",
                        children: /* @__PURE__ */ jsx10(Codicon9, { name: "close", size: "0.75rem" })
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }, children: [
                  sess.pending_user_turns > 0 && /* @__PURE__ */ jsx10("span", { className: "ss-pill ss-pill--warn", children: t2("pageCardPending", { n: sess.pending_user_turns }) }),
                  sess.hermes_source && /* @__PURE__ */ jsx10("span", { className: "ss-pill", children: sess.hermes_source }),
                  sess.topic_tags.slice(0, 3).map((tag) => /* @__PURE__ */ jsxs9("span", { className: "ss-pill", children: [
                    "#",
                    tag
                  ] }, tag))
                ] }),
                sess.digest_summary && /* @__PURE__ */ jsx10("div", { className: "ss-subtle", children: sess.digest_summary })
              ]
            },
            sess.hermes_session_id
          )) })
        ] }),
        /* @__PURE__ */ jsxs9("div", { className: "ss-main", children: [
          /* @__PURE__ */ jsxs9("div", { className: "ss-tabbar", style: { justifyContent: "space-between" }, children: [
            /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", gap: 4 }, children: [
              /* @__PURE__ */ jsxs9(
                "button",
                {
                  className: `ss-tab${activeTab === "materials" ? " ss-tab--active" : ""}`,
                  onClick: () => $rightPaneTab.set("materials"),
                  type: "button",
                  children: [
                    /* @__PURE__ */ jsx10(Codicon9, { name: "file-pdf", size: "0.85rem" }),
                    t2("pageTabMaterials", { n: detail.materials.length })
                  ]
                }
              ),
              /* @__PURE__ */ jsxs9(
                "button",
                {
                  className: `ss-tab${activeTab === "wiki" ? " ss-tab--active" : ""}`,
                  onClick: () => $rightPaneTab.set("wiki"),
                  type: "button",
                  children: [
                    /* @__PURE__ */ jsx10(Codicon9, { name: "book", size: "0.85rem" }),
                    t2("pageTabWiki")
                  ]
                }
              ),
              /* @__PURE__ */ jsxs9(
                "button",
                {
                  className: `ss-tab${activeTab === "graph" ? " ss-tab--active" : ""}`,
                  onClick: () => $rightPaneTab.set("graph"),
                  type: "button",
                  children: [
                    /* @__PURE__ */ jsxs9("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", children: [
                      /* @__PURE__ */ jsx10(
                        "path",
                        {
                          d: "M5.2 4.6 10.6 3.5M4.6 5.6 6.2 11M10.9 4.7 7.6 11.1M7.9 11.9 12.1 10.7",
                          stroke: "currentColor",
                          strokeWidth: "1.2",
                          strokeLinecap: "round",
                          opacity: "0.72"
                        }
                      ),
                      /* @__PURE__ */ jsx10("circle", { cx: "4", cy: "4.7", r: "1.7", fill: "currentColor" }),
                      /* @__PURE__ */ jsx10("circle", { cx: "11.6", cy: "3.5", r: "1.5", fill: "currentColor" }),
                      /* @__PURE__ */ jsx10("circle", { cx: "6.7", cy: "12", r: "1.9", fill: "currentColor" }),
                      /* @__PURE__ */ jsx10("circle", { cx: "12.9", cy: "10.4", r: "1.35", fill: "currentColor" })
                    ] }),
                    t2("pageTabGraph")
                  ]
                }
              ),
              /* @__PURE__ */ jsxs9(
                "button",
                {
                  className: `ss-tab${activeTab === "bot" ? " ss-tab--active" : ""}`,
                  onClick: () => $rightPaneTab.set("bot"),
                  type: "button",
                  children: [
                    /* @__PURE__ */ jsx10(Codicon9, { name: "comment-discussion", size: "0.85rem" }),
                    t2("pageTabBot")
                  ]
                }
              )
            ] }),
            activeTab === "materials" && /* @__PURE__ */ jsxs9(
              "button",
              {
                className: "ss-tab ss-tab--active ss-tab--action",
                onClick: () => setUploadModalOpen(true),
                type: "button",
                children: [
                  /* @__PURE__ */ jsx10(Codicon9, { name: "cloud-upload", size: "0.85rem" }),
                  t2("matUploadBtn")
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsx10("div", { style: { flex: 1, minHeight: 0, overflow: "hidden" }, children: activeTab === "materials" ? /* @__PURE__ */ jsx10(
            SpaceMaterialsTab,
            {
              spaceId: space.space_id,
              materials: detail.materials,
              uploadModalOpen,
              onCloseUploadModal: () => setUploadModalOpen(false)
            }
          ) : activeTab === "wiki" ? /* @__PURE__ */ jsx10(SpaceWikiTab, { spaceId: space.space_id, revisions: detail.revisions }) : activeTab === "graph" ? /* @__PURE__ */ jsx10(SpaceGraphTab, { spaceId: space.space_id, spaceName: space.name }) : /* @__PURE__ */ jsx10(SpaceBotTab, { spaceId: space.space_id, spaceName: space.name }) })
        ] })
      ] }),
      modalMode === "edit" && space && /* @__PURE__ */ jsx10(
        SpaceFormModal,
        {
          initial: space,
          onClose: () => setModalMode("none"),
          onSaved: () => {
            setModalMode("none");
            host11.notify({ kind: "success", message: t2("modalSaved") });
          }
        }
      )
    ] });
  }
  return /* @__PURE__ */ jsxs9("div", { className: "ss-root ss-page h-full", children: [
    /* @__PURE__ */ jsxs9("div", { className: "ss-header", children: [
      /* @__PURE__ */ jsxs9("div", { className: "ss-title", children: [
        /* @__PURE__ */ jsx10(Codicon9, { name: "beaker", size: "1.05rem" }),
        /* @__PURE__ */ jsx10("span", { children: t2("pageTitle") }),
        /* @__PURE__ */ jsx10("span", { className: "ss-pill", children: spaces.length })
      ] }),
      /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [
        /* @__PURE__ */ jsx10(
          "input",
          {
            className: "ss-input-native",
            style: { width: 220 },
            placeholder: t2("pageSearchPlaceholder"),
            value: search,
            onChange: (e) => setSearch(e.target.value)
          }
        ),
        /* @__PURE__ */ jsxs9("label", { style: { display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, cursor: "pointer" }, children: [
          /* @__PURE__ */ jsx10(
            "input",
            {
              type: "checkbox",
              checked: includeArchived,
              onChange: (e) => setIncludeArchived(e.target.checked)
            }
          ),
          t2("pageShowArchived")
        ] }),
        /* @__PURE__ */ jsxs9("button", { className: "ss-btn ss-btn--md ss-btn--primary", onClick: () => setModalMode("create"), type: "button", children: [
          /* @__PURE__ */ jsx10(Codicon9, { name: "add", size: "0.82rem" }),
          t2("pageNewSpace")
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx10("div", { className: "ss-scroll", children: spacesQuery.isLoading ? /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", gap: 8, padding: 24 }, children: [
      /* @__PURE__ */ jsx10(GlyphSpinner5, {}),
      /* @__PURE__ */ jsx10("span", { className: "ss-muted", children: t2("loadingSpace") })
    ] }) : spaces.length === 0 ? /* @__PURE__ */ jsxs9("div", { style: { padding: 48, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }, children: [
      /* @__PURE__ */ jsx10(Codicon9, { name: "beaker", size: "2rem" }),
      /* @__PURE__ */ jsx10("div", { style: { fontSize: 15, fontWeight: 600 }, children: t2("pageEmptyTitle") }),
      /* @__PURE__ */ jsx10("div", { className: "ss-muted", style: { maxWidth: 420 }, children: t2("pageEmptyDesc") }),
      /* @__PURE__ */ jsxs9("button", { className: "ss-btn ss-btn--md ss-btn--primary", onClick: () => setModalMode("create"), type: "button", children: [
        /* @__PURE__ */ jsx10(Codicon9, { name: "add", size: "0.82rem" }),
        t2("pageCreateFirst")
      ] })
    ] }) : /* @__PURE__ */ jsx10("div", { className: "ss-grid", children: spaces.map((sp) => /* @__PURE__ */ jsxs9("div", { className: "ss-card", onClick: () => $selectedSpaceId.set(sp.space_id), children: [
      /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }, children: [
        /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", gap: 7, minWidth: 0 }, children: [
          /* @__PURE__ */ jsx10(Codicon9, { name: "beaker", size: "1rem" }),
          /* @__PURE__ */ jsx10("span", { style: { fontWeight: 600, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: sp.name })
        ] }),
        /* @__PURE__ */ jsxs9("span", { className: "ss-pill ss-pill--accent", children: [
          "r",
          sp.current_rev
        ] })
      ] }),
      /* @__PURE__ */ jsx10("div", { className: "ss-muted", style: { minHeight: 36 }, children: sp.description || t2("pageNoDesc") }),
      /* @__PURE__ */ jsxs9("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: "auto" }, children: [
        /* @__PURE__ */ jsx10("span", { className: "ss-pill", children: t2("pageCardSessions", { n: sp.session_count ?? 0 }) }),
        /* @__PURE__ */ jsx10("span", { className: "ss-pill", children: t2("pageCardMaterials", { n: sp.material_count ?? 0 }) }),
        /* @__PURE__ */ jsx10("span", { className: "ss-pill", children: t2("pageCardSkills", { n: sp.skill_count ?? 0 }) }),
        (sp.pending_turns_total ?? 0) > 0 && /* @__PURE__ */ jsx10("span", { className: "ss-pill ss-pill--warn", children: t2("pageCardPending", { n: sp.pending_turns_total ?? 0 }) }),
        sp.status === "archived" && /* @__PURE__ */ jsx10("span", { className: "ss-pill", children: t2("pageArchivedBadge") })
      ] })
    ] }, sp.space_id)) }) }),
    modalMode === "create" && /* @__PURE__ */ jsx10(
      SpaceFormModal,
      {
        onClose: () => {
          setModalMode("none");
          $pendingCreateAttachSessionId.set(null);
        },
        onSaved: (space) => {
          setModalMode("none");
          const pendingSid = $pendingCreateAttachSessionId.get();
          $pendingCreateAttachSessionId.set(null);
          $selectedSpaceId.set(space.space_id);
          if (pendingSid) {
            void attachSession(space.space_id, pendingSid).then(() => invalidateStudySpace(space.space_id)).then(() => {
              host11.notify({ kind: "success", message: t2("menuAddedToSpace", { name: space.name }) });
            }).catch((err) => host11.notifyError(err, t2("unboundJoinFail")));
          } else {
            host11.notify({ kind: "success", message: t2("modalCreated", { name: space.name }) });
          }
        }
      }
    )
  ] });
}

// src/components/SpaceRightPane.tsx
import { Codicon as Codicon10, GlyphSpinner as GlyphSpinner6, host as host12, useMutation as useMutation8, useQuery as useQuery8, useValue as useValue9 } from "@hermes/plugin-sdk";
import { useState as useState9 } from "react";
import { Fragment as Fragment2, jsx as jsx11, jsxs as jsxs10 } from "react/jsx-runtime";
function SpaceRightPane() {
  const t2 = useT();
  const scope = useStudyScope();
  const focusedSessionId = useValue9(host12.state.focusedStoredSessionId);
  const mainChatBusy = useValue9(host12.state.busy);
  const manualSpaceId = useValue9($selectedSpaceId);
  const [attachTargetId, setAttachTargetId] = useState9("");
  const spacesQuery = useQuery8({
    queryKey: studyKeys.spaces(scope, false),
    queryFn: () => listSpaces(false),
    staleTime: 1e4
  });
  const mapQuery = useQuery8({
    queryKey: studyKeys.sessionMap(scope),
    queryFn: getSessionSpaceMap,
    refetchInterval: 3e4,
    staleTime: 5e3
  });
  const spaces = spacesQuery.data?.spaces ?? [];
  const boundEntry = focusedSessionId ? mapQuery.data?.map?.[focusedSessionId] ?? null : null;
  const activeSpaceId = boundEntry?.space_id ?? manualSpaceId ?? null;
  const detailQuery = useQuery8({
    queryKey: studyKeys.detail(scope, activeSpaceId ?? ""),
    queryFn: () => getSpaceDetail(activeSpaceId),
    enabled: Boolean(activeSpaceId),
    refetchInterval: 1e4
  });
  const attachMut = useMutation8({
    mutationFn: (targetSpaceId) => attachSession(targetSpaceId, focusedSessionId),
    onSuccess: async (_, targetSpaceId) => {
      $selectedSpaceId.set(targetSpaceId);
      await invalidateStudySpace(targetSpaceId);
      host12.notify({ kind: "success", message: t2("unboundJoined") });
    },
    onError: (err) => host12.notifyError(err, t2("unboundJoinFail"))
  });
  if (!activeSpaceId) {
    return /* @__PURE__ */ jsxs10("div", { className: "ss-root ss-page", style: { padding: "4px 14px 16px", gap: 12 }, children: [
      /* @__PURE__ */ jsx11(
        CompanionAvatar,
        {
          action: mainChatBusy ? "working" : "idle",
          onOpenFullPage: () => host12.navigate("/study-spaces")
        }
      ),
      /* @__PURE__ */ jsxs10("div", { className: "ss-box", style: { display: "flex", flexDirection: "column", gap: 10 }, children: [
        /* @__PURE__ */ jsx11("div", { style: { fontWeight: 600 }, children: focusedSessionId ? t2("unboundTitleChat") : t2("unboundTitleIdle") }),
        /* @__PURE__ */ jsx11("div", { className: "ss-muted", children: t2("unboundDesc") }),
        spaces.length > 0 ? /* @__PURE__ */ jsxs10(Fragment2, { children: [
          /* @__PURE__ */ jsx11(
            "select",
            {
              className: "ss-input-native",
              value: attachTargetId || spaces[0]?.space_id || "",
              onChange: (e) => setAttachTargetId(e.target.value),
              children: spaces.map((sp) => /* @__PURE__ */ jsxs10("option", { value: sp.space_id, children: [
                sp.name,
                " (",
                t2("pageCardMaterials", { n: sp.material_count ?? 0 }),
                " \xB7 r",
                sp.current_rev,
                ")"
              ] }, sp.space_id))
            }
          ),
          /* @__PURE__ */ jsxs10("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
            focusedSessionId && /* @__PURE__ */ jsxs10(
              "button",
              {
                className: "ss-btn ss-btn--md ss-btn--primary",
                disabled: attachMut.isPending,
                onClick: () => attachMut.mutate(attachTargetId || spaces[0].space_id),
                type: "button",
                children: [
                  /* @__PURE__ */ jsx11(Codicon10, { name: "pin", size: "0.8rem" }),
                  attachMut.isPending ? t2("unboundJoining") : t2("unboundJoinBtn")
                ]
              }
            ),
            /* @__PURE__ */ jsx11(
              "button",
              {
                className: "ss-btn ss-btn--md ss-btn--pill",
                onClick: () => $selectedSpaceId.set(attachTargetId || spaces[0].space_id),
                type: "button",
                children: t2("unboundOpenBtn")
              }
            )
          ] })
        ] }) : /* @__PURE__ */ jsx11("div", { children: /* @__PURE__ */ jsxs10("button", { className: "ss-btn ss-btn--md ss-btn--primary", onClick: () => host12.navigate("/study-spaces"), type: "button", children: [
          /* @__PURE__ */ jsx11(Codicon10, { name: "add", size: "0.82rem" }),
          t2("unboundCreateFirst")
        ] }) })
      ] })
    ] });
  }
  if (detailQuery.isLoading && !detailQuery.data) {
    return /* @__PURE__ */ jsxs10("div", { className: "ss-root ss-page", style: { alignItems: "center", justifyContent: "center", gap: 8 }, children: [
      /* @__PURE__ */ jsx11(GlyphSpinner6, {}),
      /* @__PURE__ */ jsx11("span", { className: "ss-muted", children: t2("loadingSpace") })
    ] });
  }
  const spaceName = detailQuery.data?.space.name ?? boundEntry?.space_name ?? t2("companionTitle");
  const hasActiveDigestJob = (detailQuery.data?.digest_jobs ?? []).some(
    (j) => j.status === "RUNNING" || j.status === "QUEUED"
  );
  return /* @__PURE__ */ jsx11("div", { className: "ss-root ss-page", children: /* @__PURE__ */ jsx11(
    SpaceBotTab,
    {
      mode: "companion",
      spaceId: activeSpaceId,
      spaceName,
      externalWorking: Boolean(boundEntry && mainChatBusy),
      externalOrganizing: hasActiveDigestJob,
      onOpenFullPage: () => {
        $selectedSpaceId.set(activeSpaceId);
        host12.navigate("/study-spaces");
      }
    }
  ) });
}

// src/styles.ts
var STYLE_ELEMENT_ID = "hermes-study-spaces-plugin-styles";
var PLUGIN_CSS = `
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
`;
function injectPluginStyles() {
  if (typeof document === "undefined") return () => {
  };
  let el = document.getElementById(STYLE_ELEMENT_ID);
  if (!el) {
    el = document.createElement("style");
    el.id = STYLE_ELEMENT_ID;
    document.head.appendChild(el);
  }
  el.textContent = PLUGIN_CSS;
  return () => {
    const existing = document.getElementById(STYLE_ELEMENT_ID);
    if (existing) existing.remove();
  };
}

// src/plugin.tsx
import { jsx as jsx12, jsxs as jsxs11 } from "react/jsx-runtime";
var POPOVER_ID = "hermes-study-spaces-selection-popover";
function isEditableOrPopover(node) {
  let el = node instanceof HTMLElement ? node : node?.parentElement ?? null;
  while (el) {
    const tag = el.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable) return true;
    if (el.id === POPOVER_ID) return true;
    el = el.parentElement;
  }
  return false;
}
function classifySelectionNode(node) {
  let el = node instanceof HTMLElement ? node : node?.parentElement ?? null;
  let quoteMatch = null;
  let inPluginChrome = false;
  while (el) {
    const tag = el.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || el.isContentEditable || el.id === POPOVER_ID || el.dataset?.ssNoQuote === "true") {
      return null;
    }
    if (!quoteMatch) {
      const qCtx = el.dataset?.ssQuoteContext;
      if (qCtx === "bot" || qCtx === "doc") {
        const rawMode = el.dataset?.ssBotMode;
        quoteMatch = {
          context: qCtx,
          sourceLabel: el.dataset?.ssQuoteSource || t("selectSourceLabel"),
          botMode: rawMode === "full" || rawMode === "companion" ? rawMode : void 0
        };
      }
    }
    if (el.classList?.contains("ss-root") || el.classList?.contains("ss-modal-backdrop") || el.classList?.contains("ss-reader-backdrop")) {
      inPluginChrome = true;
    }
    el = el.parentElement;
  }
  if (quoteMatch) return quoteMatch;
  if (inPluginChrome) return null;
  return { context: "main", sourceLabel: t("selectSourceLabel") };
}
function mountSelectionPopover() {
  if (typeof document === "undefined") return () => {
  };
  const clearSelection = () => {
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
    }
    $liveSelection.set(null);
  };
  let el = null;
  let primaryBtn = null;
  let secondaryBtn = null;
  const removeEl = () => {
    if (el) {
      el.remove();
      el = null;
      primaryBtn = null;
      secondaryBtn = null;
    }
  };
  const renderPopover = (sel) => {
    if (!sel) {
      removeEl();
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.id = POPOVER_ID;
      el.className = "ss-sel-popover";
      el.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      primaryBtn = document.createElement("button");
      primaryBtn.type = "button";
      primaryBtn.className = "ss-sel-popover-btn";
      primaryBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const cur = $liveSelection.get();
        if (!cur) return;
        const sid = host13.state.focusedStoredSessionId.get() ?? host13.state.activeSessionId.get();
        if (cur.context === "bot") {
          addBotQuote({
            text: cur.text,
            source_session_id: sid,
            source_label: cur.sourceLabel
          });
          clearSelection();
          requestBotFocus(cur.botMode);
          return;
        }
        if (cur.context === "doc") {
          addBotQuote({
            text: cur.text,
            source_session_id: sid,
            source_label: cur.sourceLabel
          });
          clearSelection();
          host13.notify({ kind: "info", message: t("selectBotQuoteToast") });
          return;
        }
        addMainQuote(
          {
            text: cur.text,
            source_session_id: sid,
            source_label: cur.sourceLabel
          },
          sid
        );
        clearSelection();
        host13.composer.focus(sid);
      });
      const sep = document.createElement("span");
      sep.className = "ss-sel-popover-sep";
      sep.setAttribute("aria-hidden", "true");
      secondaryBtn = document.createElement("button");
      secondaryBtn.type = "button";
      secondaryBtn.className = "ss-sel-popover-btn";
      secondaryBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const cur = $liveSelection.get();
        if (!cur) return;
        const sid = host13.state.focusedStoredSessionId.get() ?? host13.state.activeSessionId.get();
        if (cur.context === "bot") {
          addMainQuote(
            {
              text: cur.text,
              source_session_id: sid,
              source_label: cur.sourceLabel
            },
            cur.botMode === "companion" ? sid : null
          );
          clearSelection();
          if (cur.botMode === "companion") {
            host13.composer.focus(sid);
          } else {
            host13.notify({ kind: "info", message: t("selectMainQuoteToast") });
          }
          return;
        }
        if (cur.context === "doc") {
          addMainQuote(
            {
              text: cur.text,
              source_session_id: sid,
              source_label: cur.sourceLabel
            },
            null
          );
          clearSelection();
          host13.notify({ kind: "info", message: t("selectMainQuoteToast") });
          return;
        }
        addBotQuote({
          text: cur.text,
          source_session_id: sid,
          source_label: cur.sourceLabel
        });
        clearSelection();
        openCompanionPane({ tab: "bot" });
        requestBotFocus("companion");
      });
      el.append(primaryBtn, sep, secondaryBtn);
      document.body.appendChild(el);
    }
    if (sel.context === "bot") {
      if (primaryBtn) primaryBtn.textContent = t("selectQuoteBot");
      if (secondaryBtn) secondaryBtn.textContent = t("selectAddMainChat");
    } else if (sel.context === "doc") {
      if (primaryBtn) primaryBtn.textContent = t("selectAskBot");
      if (secondaryBtn) secondaryBtn.textContent = t("selectAddMainChat");
    } else {
      if (primaryBtn) primaryBtn.textContent = t("selectAddToChat");
      if (secondaryBtn) secondaryBtn.textContent = t("selectAskSidebar");
    }
    const halfW = (el.offsetWidth || 236) / 2;
    const popoverH = el.offsetHeight || 38;
    const centerX = sel.rect.left + sel.rect.width / 2;
    const clampedX = Math.max(halfW + 10, Math.min(window.innerWidth - halfW - 10, centerX));
    const placeAbove = sel.rect.top >= popoverH + 14;
    const topY = placeAbove ? Math.max(8, sel.rect.top - popoverH - 8) : Math.min(window.innerHeight - popoverH - 8, sel.rect.bottom + 8);
    el.style.left = `${Math.round(clampedX)}px`;
    el.style.top = `${Math.round(topY)}px`;
  };
  const unsub = $liveSelection.subscribe(renderPopover);
  return () => {
    unsub();
    removeEl();
  };
}
function StatusbarTrigger() {
  const tr = useT();
  const scope = useStudyScope();
  const focusedSid = useValue10(host13.state.focusedStoredSessionId);
  const mapQuery = useQuery9({
    queryKey: studyKeys.sessionMap(scope),
    queryFn: getSessionSpaceMap,
    refetchInterval: 45e3,
    staleTime: 1e4
  });
  const bound = focusedSid ? mapQuery.data?.map?.[focusedSid] ?? null : null;
  return /* @__PURE__ */ jsx12(Tip, { label: bound ? tr("statusBarTipBound", { name: bound.space_name }) : tr("statusBarTipDefault"), children: /* @__PURE__ */ jsxs11(
    "button",
    {
      className: cn(
        "inline-flex h-full items-center gap-1 rounded-none px-1.5 text-[0.6875rem] transition-colors",
        "text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground"
      ),
      onClick: () => openCompanionPane({ spaceId: bound?.space_id }),
      type: "button",
      children: [
        /* @__PURE__ */ jsx12(Codicon11, { name: "beaker", size: "0.72rem" }),
        /* @__PURE__ */ jsx12("span", { children: bound ? bound.space_name.slice(0, 14) : tr("statusBarLabel") })
      ]
    }
  ) });
}
function ComposerTopStack() {
  return /* @__PURE__ */ jsxs11("div", { className: "ss-root ss-composer-top-row", children: [
    /* @__PURE__ */ jsx12(SpaceContextBanner, {}),
    /* @__PURE__ */ jsx12(SelectionQuoteBar, {})
  ] });
}
var plugin = {
  id: "study-spaces",
  name: "Study Spaces",
  description: "Multi-session Study Spaces with shared PDF/material close-reading, CAS-versioned Wiki & Diff/rollback, Obsidian-style Knowledge Graph, auto-digest, select-to-quote, Dynamic Island badge, and animated pixel companion.",
  version: "0.2.0",
  defaultEnabled: true,
  register(ctx) {
    ctx.onDispose(bindI18n(ctx.i18n));
    ctx.onDispose(bindStorage(ctx.storage));
    ctx.onDispose(injectPluginStyles());
    ctx.onDispose(bindApi(ctx.rest));
    let closePaneHandle = null;
    const openCompanion = () => {
      if (closePaneHandle) {
        host13.revealPane(COMPANION_PANE_ID);
        return;
      }
      if (typeof host13.openWorkspace !== "function") {
        host13.navigate("/study-spaces");
        return;
      }
      $companionOpen.set(true);
      closePaneHandle = host13.openWorkspace(COMPANION_PANE_ID, {
        title: t("companionTitle"),
        minWidth: "23rem",
        surface: "tool-panel",
        tabLead: () => /* @__PURE__ */ jsx12(Codicon11, { name: "beaker", size: "0.8125rem" }),
        render: () => /* @__PURE__ */ jsx12(SpaceRightPane, {}),
        onClose: () => {
          closePaneHandle = null;
          $companionOpen.set(false);
        }
      });
    };
    const closeCompanion = () => {
      if (closePaneHandle) {
        const fn = closePaneHandle;
        closePaneHandle = null;
        $companionOpen.set(false);
        fn();
      }
    };
    ctx.onDispose(registerCompanionControls(openCompanion, closeCompanion));
    ctx.onDispose(closeCompanion);
    ctx.onDispose(mountSelectionPopover());
    const dismissSelection = () => {
      if ($liveSelection.get() !== null) $liveSelection.set(null);
    };
    const syncSelection = () => {
      if (typeof window === "undefined") return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        dismissSelection();
        return;
      }
      const anchorTarget = classifySelectionNode(sel.anchorNode);
      const focusTarget = classifySelectionNode(sel.focusNode);
      if (!anchorTarget || !focusTarget || anchorTarget.context !== focusTarget.context) {
        dismissSelection();
        return;
      }
      const text = sel.toString().trim();
      if (text.length < 2) {
        dismissSelection();
        return;
      }
      const range = sel.getRangeAt(0);
      let rect = range.getBoundingClientRect();
      if (!rect || rect.width === 0 && rect.height === 0) {
        const rects = range.getClientRects();
        if (rects.length > 0) rect = rects[0];
      }
      if (!rect || rect.width === 0 && rect.height === 0) {
        dismissSelection();
        return;
      }
      $liveSelection.set({
        text: text.slice(0, 3e3),
        sourceLabel: anchorTarget.sourceLabel,
        context: anchorTarget.context,
        botMode: anchorTarget.botMode ?? focusTarget.botMode,
        rect: {
          left: rect.left,
          top: rect.top,
          bottom: rect.bottom,
          width: rect.width
        }
      });
    };
    ctx.addEventListener(
      document,
      "mouseup",
      (ev) => {
        const target = ev.target;
        if (target && isEditableOrPopover(target)) return;
        ctx.setTimeout(syncSelection, 10);
      },
      true
    );
    ctx.addEventListener(document, "mousedown", (ev) => {
      const target = ev.target;
      if (target && target.closest?.(`#${POPOVER_ID}`)) return;
      dismissSelection();
    });
    ctx.addEventListener(document, "keyup", (ev) => {
      if (ev.key === "Escape") {
        dismissSelection();
        return;
      }
      ctx.setTimeout(syncSelection, 10);
    });
    ctx.addEventListener(document, "selectionchange", () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) dismissSelection();
    });
    ctx.addEventListener(window, "scroll", dismissSelection, true);
    ctx.addEventListener(window, "resize", dismissSelection);
    const quoteMiddleware = {
      handler(draft) {
        const all = $pendingMainQuotes.get();
        if (all.length === 0) {
          return draft;
        }
        const activeSid = host13.state.focusedStoredSessionId.get() ?? host13.state.activeSessionId.get();
        const matching = all.filter((q) => !q.targetSessionKey || !activeSid || q.targetSessionKey === activeSid);
        if (matching.length === 0) {
          return draft;
        }
        clearMainQuotes(activeSid);
        const quoteBlock = matching.map(formatQuoteMarkdown).filter(Boolean).join("\n\n");
        const nextText = draft.text.trim() ? `${quoteBlock}

${draft.text}` : quoteBlock;
        return { ...draft, text: nextText };
      }
    };
    ctx.registerMany([
      {
        id: "page",
        area: ROUTES_AREA,
        title: "Study Spaces",
        data: { path: "/study-spaces" },
        render: () => /* @__PURE__ */ jsx12(SpacePage, {})
      },
      {
        id: "composer-top",
        area: COMPOSER_AREAS.top,
        order: 30,
        render: () => /* @__PURE__ */ jsx12(ComposerTopStack, {})
      },
      {
        id: "quote-middleware",
        area: COMPOSER_AREAS.middleware,
        order: 20,
        data: quoteMiddleware
      },
      {
        id: "session-badge",
        area: SESSION_ROW_AREAS.trailing,
        order: 40,
        data: {
          render: ({ sessionId }) => /* @__PURE__ */ jsx12(SessionSpaceBadge, { sessionId })
        }
      },
      {
        id: "statusbar-btn",
        area: STATUSBAR_AREAS.right,
        order: 75,
        render: () => /* @__PURE__ */ jsx12(StatusbarTrigger, {})
      }
    ]);
    const registerLabels = () => ctx.registerMany([
      {
        id: "nav",
        area: SIDEBAR_NAV_AREA,
        order: 45,
        data: {
          codicon: "beaker",
          label: t("nav"),
          path: "/study-spaces"
        }
      },
      {
        id: "palette-open",
        area: PALETTE_AREA,
        data: {
          id: "study-spaces.open",
          action: "study-spaces.open",
          label: t("openPage"),
          keywords: ["study", "space", "wiki", "pdf", "learning", "\u5B66\u4E60\u7A7A\u95F4"],
          run: () => host13.navigate("/study-spaces")
        }
      },
      {
        id: "palette-companion",
        area: PALETTE_AREA,
        data: {
          id: "study-spaces.companion",
          action: "study-spaces.companion",
          label: t("openCompanion"),
          keywords: ["study", "space", "pane", "bot", "companion", "\u5B66\u4E60\u7A7A\u95F4", "\u4FA7\u680F"],
          run: () => openCompanionPane()
        }
      },
      {
        id: "keybind-companion",
        area: KEYBINDS_AREA,
        data: {
          id: "study-spaces.companion",
          category: "view",
          defaults: ["mod+alt+s"],
          label: t("openCompanion"),
          run: () => openCompanionPane()
        }
      }
    ]);
    let disposeLabels = registerLabels();
    ctx.onDispose(() => disposeLabels());
    ctx.onDispose(
      ctx.i18n.onLocaleChange(() => {
        disposeLabels();
        disposeLabels = registerLabels();
      })
    );
  }
};
var plugin_default = plugin;
export {
  plugin_default as default
};
