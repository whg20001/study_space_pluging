import { atom, host, type PluginStorage } from '@hermes/plugin-sdk'
import type { CompanionAction } from './assets/companionSprite'
import type { QuotePayload, RightPaneTab, WikiSubTab } from './types'

export const COMPANION_PANE_ID = 'study-spaces:companion'

export type LiveSelectionContext = 'main' | 'bot' | 'doc'

export interface LiveSelectionState {
  text: string
  sourceLabel: string
  context: LiveSelectionContext
  botMode?: 'full' | 'companion'
  rect: {
    left: number
    top: number
    bottom: number
    width: number
  }
}

export interface PendingMainQuoteItem extends QuotePayload {
  id: string
  targetSessionKey?: string | null
}

export interface PendingBotQuoteItem extends QuotePayload {
  id: string
}

/** Explicitly selected space in /study-spaces page or companion override. */
export const $selectedSpaceId = atom<string | null>(null)

/** Active tab inside the full /study-spaces detail view. */
export const $rightPaneTab = atom<RightPaneTab>('materials')

/** Active sub-tab inside Wiki panel. */
export const $wikiSubTab = atom<WikiSubTab>('files')

/** Focused revision number to inspect Diff directly (e.g. from Bot receipt). */
export const $focusedRevisionNo = atom<number | null>(null)

/** Focused wiki/skill file path to open directly (e.g. from Knowledge Graph). */
export const $focusedWikiPath = atom<string | null>(null)

/** Focused material & page to jump directly into viewer. */
export const $focusedMaterialTarget = atom<{ materialId: string; page: number } | null>(null)

/** Optional sessionId waiting to be attached right after creating a new space from the chat menu. */
export const $pendingCreateAttachSessionId = atom<string | null>(null)

/** Live text currently highlighted by the user inside chat messages. */
export const $liveSelection = atom<LiveSelectionState | null>(null)

/** Manually added quotes waiting for the next main-chat message via composer middleware. */
export const $pendingMainQuotes = atom<PendingMainQuoteItem[]>([])

/** Manually added quotes waiting inside the Space @Bot input box. */
export const $pendingBotQuotes = atom<PendingBotQuoteItem[]>([])

/** Tracks whether our right companion tool-panel workspace is currently open. */
export const $companionOpen = atom<boolean>(false)

/** Signal to focus the active Space @Bot composer textarea after quoting. */
export const $botFocusRequest = atom<{ tick: number; mode?: 'full' | 'companion' }>({ tick: 0 })

export function requestBotFocus(mode?: 'full' | 'companion'): void {
  const prev = $botFocusRequest.get()
  $botFocusRequest.set({ tick: prev.tick + 1, mode })
}

/** Live background-activity flags per space so the pixel companion animates in real time. */
export const $digestingSpaces = atom<Record<string, boolean>>({})
export const $uploadingSpaces = atom<Record<string, boolean>>({})

export function setSpaceDigesting(spaceId: string, active: boolean): void {
  const prev = $digestingSpaces.get()
  if (Boolean(prev[spaceId]) === active) return
  const next = { ...prev }
  if (active) next[spaceId] = true
  else delete next[spaceId]
  $digestingSpaces.set(next)
}

export function setSpaceUploading(spaceId: string, active: boolean): void {
  const prev = $uploadingSpaces.get()
  if (Boolean(prev[spaceId]) === active) return
  const next = { ...prev }
  if (active) next[spaceId] = true
  else delete next[spaceId]
  $uploadingSpaces.set(next)
}

let quoteSeq = 0
function nextQuoteId(): string {
  quoteSeq += 1
  return `q_${Date.now()}_${quoteSeq}`
}

export function addMainQuote(quote: QuotePayload, targetSessionKey?: string | null): void {
  const clean = quote.text.trim()
  if (!clean) return
  $pendingMainQuotes.set([
    ...$pendingMainQuotes.get(),
    { ...quote, text: clean, id: nextQuoteId(), targetSessionKey },
  ])
}

export function removeMainQuote(id: string): void {
  $pendingMainQuotes.set($pendingMainQuotes.get().filter(q => q.id !== id))
}

export function clearMainQuotes(targetSessionKey?: string | null): void {
  if (!targetSessionKey) {
    $pendingMainQuotes.set([])
    return
  }
  $pendingMainQuotes.set(
    $pendingMainQuotes.get().filter(q => q.targetSessionKey && q.targetSessionKey !== targetSessionKey)
  )
}

export function addBotQuote(quote: QuotePayload): void {
  const clean = quote.text.trim()
  if (!clean) return
  $pendingBotQuotes.set([...$pendingBotQuotes.get(), { ...quote, text: clean, id: nextQuoteId() }])
}

export function removeBotQuote(id: string): void {
  $pendingBotQuotes.set($pendingBotQuotes.get().filter(q => q.id !== id))
}

export function removeBotQuotesByIds(ids: Iterable<string>): void {
  const drop = new Set(ids)
  if (drop.size === 0) return
  $pendingBotQuotes.set($pendingBotQuotes.get().filter(q => !drop.has(q.id)))
}

export function clearBotQuotes(): void {
  $pendingBotQuotes.set([])
}

let companionOpener: (() => void) | null = null
let companionCloser: (() => void) | null = null

export function registerCompanionControls(opener: () => void, closer: () => void): () => void {
  companionOpener = opener
  companionCloser = closer
  return () => {
    companionOpener = null
    companionCloser = null
  }
}

export function openCompanionPane(opts?: { spaceId?: string | null; tab?: RightPaneTab }): void {
  if (opts?.spaceId !== undefined) {
    $selectedSpaceId.set(opts.spaceId)
  }
  if (opts?.tab) {
    $rightPaneTab.set(opts.tab)
  }
  if ($companionOpen.get()) {
    host.revealPane(COMPANION_PANE_ID)
    return
  }
  if (companionOpener) {
    companionOpener()
  }
}

export function closeCompanionPane(): void {
  if (companionCloser) {
    companionCloser()
  }
}

export type CustomCompanionSkins = Partial<Record<CompanionAction, string>>

const SKINS_STORAGE_KEY = 'companionSkins.v1'
const MAX_SKIN_DATA_URL_LEN = 750_000
const SAFE_SKIN_DATA_URL_RE = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/
const VALID_SKIN_ACTIONS: readonly CompanionAction[] = ['idle', 'working', 'organizing']
let boundStorage: PluginStorage | null = null

export function isSafeCompanionSkinDataUrl(url: unknown): url is string {
  return typeof url === 'string' && url.length <= MAX_SKIN_DATA_URL_LEN && SAFE_SKIN_DATA_URL_RE.test(url)
}

function sanitizeSkinsRecord(raw: unknown): CustomCompanionSkins {
  if (!raw || typeof raw !== 'object') return {}
  const src = raw as Record<string, unknown>
  const clean: CustomCompanionSkins = {}
  for (const action of VALID_SKIN_ACTIONS) {
    const val = src[action]
    if (isSafeCompanionSkinDataUrl(val)) {
      clean[action] = val
    }
  }
  return clean
}

/** Optional user-uploaded custom companion sprite data URLs persisted in plugin storage. */
export const $customSkins = atom<CustomCompanionSkins>({})

export function bindStorage(storage: PluginStorage): () => void {
  boundStorage = storage
  try {
    const saved = storage.get<CustomCompanionSkins>(SKINS_STORAGE_KEY, {})
    $customSkins.set(sanitizeSkinsRecord(saved))
  } catch {
    $customSkins.set({})
  }
  return () => {
    boundStorage = null
  }
}

export function setCustomSkin(action: CompanionAction, dataUrl: string | null): boolean {
  const next: CustomCompanionSkins = { ...$customSkins.get() }
  if (dataUrl) {
    if (!isSafeCompanionSkinDataUrl(dataUrl)) {
      return false
    }
    next[action] = dataUrl
  } else {
    delete next[action]
  }
  $customSkins.set(next)
  try {
    boundStorage?.set(SKINS_STORAGE_KEY, next)
  } catch {
    // ignore quota errors
  }
  return true
}

export function resetCustomSkins(): void {
  $customSkins.set({})
  try {
    boundStorage?.remove(SKINS_STORAGE_KEY)
  } catch {
    // ignore
  }
}

export function formatQuoteMarkdown(quote: QuotePayload): string {
  const clean = quote.text.trim()
  if (!clean) return ''
  const label = quote.source_label ? `> [${quote.source_label}]` : ''
  const lines = clean.split(/\r?\n/).map(line => `> ${line}`)
  return label ? `${label}\n${lines.join('\n')}` : lines.join('\n')
}

export function combineQuotesForBot(quotes: QuotePayload[]): QuotePayload | null {
  if (quotes.length === 0) return null
  if (quotes.length === 1) return quotes[0]
  return {
    text: quotes
      .map((q, idx) => `[引用 ${idx + 1}${q.source_label ? ` · ${q.source_label}` : ''}]\n${q.text}`)
      .join('\n\n'),
    source_session_id: quotes[0].source_session_id,
    source_label: `${quotes.length} 条引用内容`,
  }
}
