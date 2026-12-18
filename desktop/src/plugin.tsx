import {
  cn,
  Codicon,
  COMPOSER_AREAS,
  type ComposerMiddleware,
  type HermesPlugin,
  host,
  type KeybindContribution,
  KEYBINDS_AREA,
  PALETTE_AREA,
  type PaletteContribution,
  type RouteContribution,
  ROUTES_AREA,
  SESSION_ROW_AREAS,
  type SessionRowSlotContribution,
  SIDEBAR_NAV_AREA,
  type SidebarNavContribution,
  STATUSBAR_AREAS,
  Tip,
  useQuery,
  useValue,
} from '@hermes/plugin-sdk'
import { bindApi, getSessionSpaceMap, studyKeys, useStudyScope } from './api'
import { SelectionQuoteBar } from './components/SelectionQuoteBar'
import { SessionSpaceBadge } from './components/SessionSpaceBadge'
import { SpaceContextBanner } from './components/SpaceContextBanner'
import { SpacePage } from './components/SpacePage'
import { SpaceRightPane } from './components/SpaceRightPane'
import { bindI18n, t, useT } from './i18n'
import {
  $companionOpen,
  $liveSelection,
  $pendingMainQuotes,
  addBotQuote,
  addMainQuote,
  bindStorage,
  clearMainQuotes,
  COMPANION_PANE_ID,
  formatQuoteMarkdown,
  type LiveSelectionContext,
  type LiveSelectionState,
  openCompanionPane,
  registerCompanionControls,
  requestBotFocus,
} from './state'
import { injectPluginStyles } from './styles'

const POPOVER_ID = 'hermes-study-spaces-selection-popover'

interface SelectionTarget {
  context: LiveSelectionContext
  sourceLabel: string
  botMode?: 'full' | 'companion'
}

function isEditableOrPopover(node: Node | null): boolean {
  let el: HTMLElement | null = node instanceof HTMLElement ? node : node?.parentElement ?? null
  while (el) {
    const tag = el.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return true
    if (el.id === POPOVER_ID) return true
    el = el.parentElement
  }
  return false
}

function classifySelectionNode(node: Node | null): SelectionTarget | null {
  let el: HTMLElement | null = node instanceof HTMLElement ? node : node?.parentElement ?? null
  let quoteMatch: SelectionTarget | null = null
  let inPluginChrome = false

  while (el) {
    const tag = el.tagName
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      tag === 'BUTTON' ||
      el.isContentEditable ||
      el.id === POPOVER_ID ||
      el.dataset?.ssNoQuote === 'true'
    ) {
      return null
    }
    if (!quoteMatch) {
      const qCtx = el.dataset?.ssQuoteContext
      if (qCtx === 'bot' || qCtx === 'doc') {
        const rawMode = el.dataset?.ssBotMode
        quoteMatch = {
          context: qCtx,
          sourceLabel: el.dataset?.ssQuoteSource || t('selectSourceLabel'),
          botMode: rawMode === 'full' || rawMode === 'companion' ? rawMode : undefined,
        }
      }
    }
    if (
      el.classList?.contains('ss-root') ||
      el.classList?.contains('ss-modal-backdrop') ||
      el.classList?.contains('ss-reader-backdrop')
    ) {
      inPluginChrome = true
    }
    el = el.parentElement
  }

  if (quoteMatch) return quoteMatch
  if (inPluginChrome) return null
  return { context: 'main', sourceLabel: t('selectSourceLabel') }
}

function mountSelectionPopover(): () => void {
  if (typeof document === 'undefined') return () => {}

  const clearSelection = () => {
    try {
      window.getSelection()?.removeAllRanges()
    } catch {
      // ignore
    }
    $liveSelection.set(null)
  }

  let el: HTMLDivElement | null = null
  let primaryBtn: HTMLButtonElement | null = null
  let secondaryBtn: HTMLButtonElement | null = null

  const removeEl = () => {
    if (el) {
      el.remove()
      el = null
      primaryBtn = null
      secondaryBtn = null
    }
  }

  const renderPopover = (sel: LiveSelectionState | null) => {
    if (!sel) {
      removeEl()
      return
    }
    if (!el) {
      el = document.createElement('div')
      el.id = POPOVER_ID
      el.className = 'ss-sel-popover'
      el.addEventListener('mousedown', e => {
        e.preventDefault()
        e.stopPropagation()
      })

      primaryBtn = document.createElement('button')
      primaryBtn.type = 'button'
      primaryBtn.className = 'ss-sel-popover-btn'
      primaryBtn.addEventListener('click', e => {
        e.preventDefault()
        e.stopPropagation()
        const cur = $liveSelection.get()
        if (!cur) return
        const sid = host.state.focusedStoredSessionId.get() ?? host.state.activeSessionId.get()
        if (cur.context === 'bot') {
          addBotQuote({
            text: cur.text,
            source_session_id: sid,
            source_label: cur.sourceLabel,
          })
          clearSelection()
          requestBotFocus(cur.botMode)
          return
        }
        if (cur.context === 'doc') {
          addBotQuote({
            text: cur.text,
            source_session_id: sid,
            source_label: cur.sourceLabel,
          })
          clearSelection()
          host.notify({ kind: 'info', message: t('selectBotQuoteToast') })
          return
        }
        addMainQuote(
          {
            text: cur.text,
            source_session_id: sid,
            source_label: cur.sourceLabel,
          },
          sid
        )
        clearSelection()
        host.composer.focus(sid)
      })

      const sep = document.createElement('span')
      sep.className = 'ss-sel-popover-sep'
      sep.setAttribute('aria-hidden', 'true')

      secondaryBtn = document.createElement('button')
      secondaryBtn.type = 'button'
      secondaryBtn.className = 'ss-sel-popover-btn'
      secondaryBtn.addEventListener('click', e => {
        e.preventDefault()
        e.stopPropagation()
        const cur = $liveSelection.get()
        if (!cur) return
        const sid = host.state.focusedStoredSessionId.get() ?? host.state.activeSessionId.get()
        if (cur.context === 'bot') {
          addMainQuote(
            {
              text: cur.text,
              source_session_id: sid,
              source_label: cur.sourceLabel,
            },
            cur.botMode === 'companion' ? sid : null
          )
          clearSelection()
          if (cur.botMode === 'companion') {
            host.composer.focus(sid)
          } else {
            host.notify({ kind: 'info', message: t('selectMainQuoteToast') })
          }
          return
        }
        if (cur.context === 'doc') {
          addMainQuote(
            {
              text: cur.text,
              source_session_id: sid,
              source_label: cur.sourceLabel,
            },
            null
          )
          clearSelection()
          host.notify({ kind: 'info', message: t('selectMainQuoteToast') })
          return
        }
        addBotQuote({
          text: cur.text,
          source_session_id: sid,
          source_label: cur.sourceLabel,
        })
        clearSelection()
        openCompanionPane({ tab: 'bot' })
        requestBotFocus('companion')
      })

      el.append(primaryBtn, sep, secondaryBtn)
      document.body.appendChild(el)
    }

    if (sel.context === 'bot') {
      if (primaryBtn) primaryBtn.textContent = t('selectQuoteBot')
      if (secondaryBtn) secondaryBtn.textContent = t('selectAddMainChat')
    } else if (sel.context === 'doc') {
      if (primaryBtn) primaryBtn.textContent = t('selectAskBot')
      if (secondaryBtn) secondaryBtn.textContent = t('selectAddMainChat')
    } else {
      if (primaryBtn) primaryBtn.textContent = t('selectAddToChat')
      if (secondaryBtn) secondaryBtn.textContent = t('selectAskSidebar')
    }

    const halfW = (el.offsetWidth || 236) / 2
    const popoverH = el.offsetHeight || 38
    const centerX = sel.rect.left + sel.rect.width / 2
    const clampedX = Math.max(halfW + 10, Math.min(window.innerWidth - halfW - 10, centerX))
    const placeAbove = sel.rect.top >= popoverH + 14
    const topY = placeAbove
      ? Math.max(8, sel.rect.top - popoverH - 8)
      : Math.min(window.innerHeight - popoverH - 8, sel.rect.bottom + 8)

    el.style.left = `${Math.round(clampedX)}px`
    el.style.top = `${Math.round(topY)}px`
  }

  const unsub = $liveSelection.subscribe(renderPopover)
  return () => {
    unsub()
    removeEl()
  }
}

function StatusbarTrigger() {
  const tr = useT()
  const scope = useStudyScope()
  const focusedSid = useValue(host.state.focusedStoredSessionId)
  const mapQuery = useQuery({
    queryKey: studyKeys.sessionMap(scope),
    queryFn: getSessionSpaceMap,
    refetchInterval: 45_000,
    staleTime: 10_000,
  })
  const bound = focusedSid ? mapQuery.data?.map?.[focusedSid] ?? null : null

  return (
    <Tip label={bound ? tr('statusBarTipBound', { name: bound.space_name }) : tr('statusBarTipDefault')}>
      <button
        className={cn(
          'inline-flex h-full items-center gap-1 rounded-none px-1.5 text-[0.6875rem] transition-colors',
          'text-(--ui-text-tertiary) hover:bg-(--chrome-action-hover) hover:text-foreground'
        )}
        onClick={() => openCompanionPane({ spaceId: bound?.space_id })}
        type="button"
      >
        <Codicon name="beaker" size="0.72rem" />
        <span>{bound ? bound.space_name.slice(0, 14) : tr('statusBarLabel')}</span>
      </button>
    </Tip>
  )
}

function ComposerTopStack() {
  return (
    <div className="ss-root ss-composer-top-row">
      <SpaceContextBanner />
      <SelectionQuoteBar />
    </div>
  )
}

const plugin: HermesPlugin = {
  id: 'study-spaces',
  name: 'Study Spaces',
  description:
    'Multi-session Study Spaces with shared PDF/material close-reading, CAS-versioned Wiki & Diff/rollback, Obsidian-style Knowledge Graph, auto-digest, select-to-quote, Dynamic Island badge, and animated pixel companion.',
  version: '0.2.0',
  defaultEnabled: true,
  register(ctx) {
    ctx.onDispose(bindI18n(ctx.i18n))
    ctx.onDispose(bindStorage(ctx.storage))
    ctx.onDispose(injectPluginStyles())
    ctx.onDispose(bindApi(ctx.rest))

    let closePaneHandle: (() => void) | null = null
    const openCompanion = () => {
      if (closePaneHandle) {
        host.revealPane(COMPANION_PANE_ID)
        return
      }
      if (typeof host.openWorkspace !== 'function') {
        host.navigate('/study-spaces')
        return
      }
      $companionOpen.set(true)
      closePaneHandle = host.openWorkspace(COMPANION_PANE_ID, {
        title: t('companionTitle'),
        minWidth: '23rem',
        surface: 'tool-panel',
        tabLead: () => <Codicon name="beaker" size="0.8125rem" />,
        render: () => <SpaceRightPane />,
        onClose: () => {
          closePaneHandle = null
          $companionOpen.set(false)
        },
      })
    }
    const closeCompanion = () => {
      if (closePaneHandle) {
        const fn = closePaneHandle
        closePaneHandle = null
        $companionOpen.set(false)
        fn()
      }
    }
    ctx.onDispose(registerCompanionControls(openCompanion, closeCompanion))
    ctx.onDispose(closeCompanion)

    ctx.onDispose(mountSelectionPopover())

    const dismissSelection = () => {
      if ($liveSelection.get() !== null) $liveSelection.set(null)
    }
    const syncSelection = () => {
      if (typeof window === 'undefined') return
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        dismissSelection()
        return
      }
      const anchorTarget = classifySelectionNode(sel.anchorNode)
      const focusTarget = classifySelectionNode(sel.focusNode)
      if (!anchorTarget || !focusTarget || anchorTarget.context !== focusTarget.context) {
        dismissSelection()
        return
      }
      const text = sel.toString().trim()
      if (text.length < 2) {
        dismissSelection()
        return
      }
      const range = sel.getRangeAt(0)
      let rect = range.getBoundingClientRect()
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        const rects = range.getClientRects()
        if (rects.length > 0) rect = rects[0]
      }
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        dismissSelection()
        return
      }
      $liveSelection.set({
        text: text.slice(0, 3000),
        sourceLabel: anchorTarget.sourceLabel,
        context: anchorTarget.context,
        botMode: anchorTarget.botMode ?? focusTarget.botMode,
        rect: {
          left: rect.left,
          top: rect.top,
          bottom: rect.bottom,
          width: rect.width,
        },
      })
    }
    ctx.addEventListener(
      document,
      'mouseup',
      ev => {
        const target = (ev as MouseEvent).target as Node | null
        if (target && isEditableOrPopover(target)) return
        ctx.setTimeout(syncSelection, 10)
      },
      true
    )
    ctx.addEventListener(document, 'mousedown', ev => {
      const target = (ev as MouseEvent).target as HTMLElement | null
      if (target && target.closest?.(`#${POPOVER_ID}`)) return
      dismissSelection()
    })
    ctx.addEventListener(document, 'keyup', ev => {
      if ((ev as KeyboardEvent).key === 'Escape') {
        dismissSelection()
        return
      }
      ctx.setTimeout(syncSelection, 10)
    })
    ctx.addEventListener(document, 'selectionchange', () => {
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed) dismissSelection()
    })
    ctx.addEventListener(window, 'scroll', dismissSelection, true)
    ctx.addEventListener(window, 'resize', dismissSelection)

    const quoteMiddleware: ComposerMiddleware = {
      handler(draft) {
        const all = $pendingMainQuotes.get()
        if (all.length === 0) {
          return draft
        }
        const activeSid = host.state.focusedStoredSessionId.get() ?? host.state.activeSessionId.get()
        const matching = all.filter(q => !q.targetSessionKey || !activeSid || q.targetSessionKey === activeSid)
        if (matching.length === 0) {
          return draft
        }
        clearMainQuotes(activeSid)
        const quoteBlock = matching.map(formatQuoteMarkdown).filter(Boolean).join('\n\n')
        const nextText = draft.text.trim() ? `${quoteBlock}\n\n${draft.text}` : quoteBlock
        return { ...draft, text: nextText }
      },
    }

    ctx.registerMany([
      {
        id: 'page',
        area: ROUTES_AREA,
        title: 'Study Spaces',
        data: { path: '/study-spaces' } satisfies RouteContribution,
        render: () => <SpacePage />,
      },
      {
        id: 'composer-top',
        area: COMPOSER_AREAS.top,
        order: 30,
        render: () => <ComposerTopStack />,
      },
      {
        id: 'quote-middleware',
        area: COMPOSER_AREAS.middleware,
        order: 20,
        data: quoteMiddleware,
      },
      {
        id: 'session-badge',
        area: SESSION_ROW_AREAS.trailing,
        order: 40,
        data: {
          render: ({ sessionId }) => <SessionSpaceBadge sessionId={sessionId} />,
        } satisfies SessionRowSlotContribution,
      },
      {
        id: 'statusbar-btn',
        area: STATUSBAR_AREAS.right,
        order: 75,
        render: () => <StatusbarTrigger />,
      },
    ])

    const registerLabels = () =>
      ctx.registerMany([
        {
          id: 'nav',
          area: SIDEBAR_NAV_AREA,
          order: 45,
          data: {
            codicon: 'beaker',
            label: t('nav'),
            path: '/study-spaces',
          } satisfies SidebarNavContribution,
        },
        {
          id: 'palette-open',
          area: PALETTE_AREA,
          data: {
            id: 'study-spaces.open',
            action: 'study-spaces.open',
            label: t('openPage'),
            keywords: ['study', 'space', 'wiki', 'pdf', 'learning', '学习空间'],
            run: () => host.navigate('/study-spaces'),
          } satisfies PaletteContribution,
        },
        {
          id: 'palette-companion',
          area: PALETTE_AREA,
          data: {
            id: 'study-spaces.companion',
            action: 'study-spaces.companion',
            label: t('openCompanion'),
            keywords: ['study', 'space', 'pane', 'bot', 'companion', '学习空间', '侧栏'],
            run: () => openCompanionPane(),
          } satisfies PaletteContribution,
        },
        {
          id: 'keybind-companion',
          area: KEYBINDS_AREA,
          data: {
            id: 'study-spaces.companion',
            category: 'view',
            defaults: ['mod+alt+s'],
            label: t('openCompanion'),
            run: () => openCompanionPane(),
          } satisfies KeybindContribution,
        },
      ])

    let disposeLabels = registerLabels()
    ctx.onDispose(() => disposeLabels())
    ctx.onDispose(
      ctx.i18n.onLocaleChange(() => {
        disposeLabels()
        disposeLabels = registerLabels()
      })
    )
  },
}

export default plugin
