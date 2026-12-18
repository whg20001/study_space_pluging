import { Codicon, GlyphSpinner, host, MessageTextContent, useMutation, useQuery, useValue } from '@hermes/plugin-sdk'
import { useEffect, useRef, useState } from 'react'
import {
  clearBotMessages,
  getBotMessages,
  invalidateStudySpace,
  revertRevision,
  sendBotMessage,
  studyKeys,
  triggerDigest,
  useStudyScope,
} from '../api'
import type { CompanionAction } from '../assets/companionSprite'
import { useT } from '../i18n'
import {
  $botFocusRequest,
  $digestingSpaces,
  $focusedRevisionNo,
  $pendingBotQuotes,
  $rightPaneTab,
  $selectedSpaceId,
  $uploadingSpaces,
  $wikiSubTab,
  clearBotQuotes,
  combineQuotesForBot,
  type PendingBotQuoteItem,
  removeBotQuote,
  removeBotQuotesByIds,
  setSpaceDigesting,
} from '../state'
import { CompanionAvatar } from './CompanionAvatar'
import { QuotePillChip } from './QuotePillChip'

interface Props {
  spaceId: string
  spaceName: string
  mode?: 'companion' | 'full'
  externalWorking?: boolean
  externalOrganizing?: boolean
  onOpenFullPage?: () => void
}

export function SpaceBotTab({
  spaceId,
  spaceName,
  mode = 'full',
  externalWorking = false,
  externalOrganizing = false,
  onOpenFullPage,
}: Props) {
  const t = useT()
  const scope = useStudyScope()
  const pendingQuotes = useValue($pendingBotQuotes)
  const botFocusReq = useValue($botFocusRequest)
  const digestingMap = useValue($digestingSpaces)
  const uploadingMap = useValue($uploadingSpaces)
  const [input, setInput] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const copyTimerRef = useRef<number | null>(null)
  const isCompanion = mode === 'companion'

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
        copyTimerRef.current = null
      }
    }
  }, [])

  const handleCopy = (msgId: string, text: string) => {
    if (!navigator.clipboard?.writeText) return
    void navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedId(msgId)
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current)
        }
        copyTimerRef.current = window.setTimeout(() => {
          copyTimerRef.current = null
          setCopiedId(prev => (prev === msgId ? null : prev))
        }, 1500)
      })
      .catch(() => {
        // ignore clipboard permission denial
      })
  }

  useEffect(() => {
    if (botFocusReq.tick > 0 && (!botFocusReq.mode || botFocusReq.mode === mode)) {
      textareaRef.current?.focus()
    }
  }, [botFocusReq, mode])

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(128, Math.max(28, el.scrollHeight))}px`
  }, [input])

  const msgsQuery = useQuery({
    queryKey: studyKeys.botMessages(scope, spaceId),
    queryFn: () => getBotMessages(spaceId),
  })

  const messages = msgsQuery.data?.messages ?? []

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length])

  const sendMut = useMutation({
    mutationFn: (vars: { text: string; quotes: PendingBotQuoteItem[]; clearInput: boolean }) =>
      sendBotMessage(spaceId, {
        message: vars.text,
        quote: combineQuotesForBot(vars.quotes),
      }),
    onSuccess: async (res, vars) => {
      if (vars.clearInput) {
        setInput(cur => (cur.trim() === vars.text ? '' : cur))
      }
      removeBotQuotesByIds(vars.quotes.map(q => q.id))
      await invalidateStudySpace(spaceId)
      if (res.revision) {
        host.notify({ kind: 'success', message: t('botRevUpdated', { rev: res.revision.rev_no }) })
      }
    },
    onError: err => host.notifyError(err, t('botReplyFail')),
  })

  const digestMut = useMutation({
    mutationFn: async () => {
      setSpaceDigesting(spaceId, true)
      try {
        return await triggerDigest(spaceId, { immediate: true })
      } finally {
        setSpaceDigesting(spaceId, false)
      }
    },
    onSuccess: async res => {
      await invalidateStudySpace(spaceId)
      host.notify({ kind: 'success', message: res.summary || t('botDigestDone') })
    },
    onError: err => host.notifyError(err, t('islandDigestFail')),
  })

  const clearMut = useMutation({
    mutationFn: () => clearBotMessages(spaceId),
    onSuccess: async () => {
      await invalidateStudySpace(spaceId)
      host.notify({ kind: 'info', message: t('botCleared') })
    },
    onError: err => host.notifyError(err, t('botClearFail')),
  })

  const undoRevMut = useMutation({
    mutationFn: (revNo: number) => revertRevision(spaceId, revNo),
    onSuccess: async res => {
      await invalidateStudySpace(spaceId)
      host.notify({ kind: 'info', message: t('botUndoDone', { rev: res.revision.rev_no }) })
    },
    onError: err => host.notifyError(err, t('botUndoFail')),
  })

  const handleSubmit = () => {
    const clean = input.trim()
    if (!clean || sendMut.isPending) return
    sendMut.mutate({ text: clean, quotes: [...pendingQuotes], clearInput: true })
  }

  const handleClear = () => {
    if (window.confirm(t('botClearConfirm'))) {
      clearMut.mutate()
    }
  }

  const handleInspectRevision = (revNo: number) => {
    $selectedSpaceId.set(spaceId)
    $focusedRevisionNo.set(revNo)
    $wikiSubTab.set('revisions')
    $rightPaneTab.set('wiki')
    if (isCompanion) {
      host.navigate('/study-spaces')
    }
  }

  const quickPrompts = [
    { label: t('botQuickGaps'), text: t('botQuickGapsPrompt') },
    { label: t('botQuickOutline'), text: t('botQuickOutlinePrompt') },
    { label: t('botQuickSkill'), text: t('botQuickSkillPrompt') },
  ]

  const companionAction: CompanionAction =
    externalOrganizing || digestMut.isPending || Boolean(digestingMap[spaceId]) || Boolean(uploadingMap[spaceId])
      ? 'organizing'
      : sendMut.isPending || externalWorking
        ? 'working'
        : 'idle'

  return (
    <div className="ss-root" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, background: 'transparent' }}>
      {isCompanion ? (
        <CompanionAvatar
          action={companionAction}
          spaceName={spaceName}
          onOpenFullPage={onOpenFullPage}
          onClearHistory={handleClear}
          showClear={messages.length > 0}
        />
      ) : (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            padding: '8px 14px',
            borderBottom: '1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary))',
            flexWrap: 'wrap',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            <button
              className="ss-btn ss-btn--pill"
              disabled={digestMut.isPending}
              onClick={() => digestMut.mutate()}
              type="button"
            >
              <span className={digestMut.isPending ? 'ss-spin' : undefined} style={{ display: 'inline-flex' }}>
                <Codicon name="sync" size="0.76rem" />
              </span>
              {digestMut.isPending ? t('botDigesting') : t('botDigestAll')}
            </button>
            {quickPrompts.map(qp => (
              <button
                key={qp.label}
                className="ss-btn"
                disabled={sendMut.isPending}
                onClick={() => sendMut.mutate({ text: qp.text, quotes: [...pendingQuotes], clearInput: false })}
                type="button"
              >
                {qp.label}
              </button>
            ))}
          </div>
          {messages.length > 0 && (
            <button
              className="ss-btn ss-btn--icon ss-btn--icon-danger"
              title={t('companionClearTip')}
              disabled={clearMut.isPending}
              onClick={handleClear}
              type="button"
            >
              <Codicon name="clear-all" size="0.82rem" />
            </button>
          )}
        </div>
      )}

      <div className="ss-scroll ss-bot-transcript">
        <div className={`ss-bot-column${isCompanion ? ' ss-bot-column--companion' : ''}`}>
          {msgsQuery.isLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 }}>
              <GlyphSpinner />
              <span className="ss-muted">{t('wikiLoading')}</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="ss-bot-empty">
              {isCompanion ? t('botEmptySidebar', { name: spaceName }) : t('botEmptyFull', { name: spaceName })}
            </div>
          ) : (
            messages.map(m => {
              const roleLabel =
                m.role === 'user' ? t('botRoleUser') : isCompanion ? t('botRoleCompanion') : `@Bot · ${spaceName}`
              const timeLabel = m.created_at.slice(11, 16)
              const isUser = m.role === 'user'

              if (isUser) {
                return (
                  <div
                    key={m.msg_id}
                    className="ss-bot-turn ss-bot-turn--user"
                    data-ss-quote-context="bot"
                    data-ss-quote-source={roleLabel}
                    data-ss-bot-mode={mode}
                  >
                    <span className="ss-bot-turn-time" data-ss-no-quote="true">
                      {timeLabel}
                    </span>
                    <div className="ss-bot-user-bubble ss-selectable" data-selectable-text="true" dir="auto">
                      {m.quote && m.quote.text && (
                        <div className="ss-quote-block">
                          <div className="ss-subtle" style={{ marginBottom: 2 }}>
                            {t('botQuotedFrom', { label: m.quote.source_label || t('quoteDefaultLabel') })}
                          </div>
                          <div style={{ whiteSpace: 'pre-wrap' }}>{m.quote.text.slice(0, 260)}</div>
                        </div>
                      )}
                      <MessageTextContent text={m.content} />
                    </div>
                  </div>
                )
              }

              const hasRevision = Boolean(m.revision_no)
              const isCopied = copiedId === m.msg_id
              return (
                <div
                  key={m.msg_id}
                  className="ss-bot-turn ss-bot-turn--assistant"
                  data-ss-quote-context="bot"
                  data-ss-quote-source={roleLabel}
                  data-ss-bot-mode={mode}
                >
                  <div className="ss-bot-assistant-body ss-selectable" data-selectable-text="true" dir="auto">
                    <MessageTextContent text={m.content} />
                  </div>
                  <div
                    className={`ss-bot-msg-foot${hasRevision ? ' ss-bot-receipt' : ' ss-bot-msg-foot--hover'}`}
                    data-ss-no-quote="true"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {hasRevision && (
                        <span className="ss-pill ss-pill--ok">
                          <Codicon name="git-commit" size="0.72rem" />
                          {t('botRevCommitted', { rev: m.revision_no! })}
                        </span>
                      )}
                      <button
                        className="ss-btn ss-btn--icon-sm"
                        title={isCopied ? t('botCopied') : t('botCopy')}
                        aria-label={isCopied ? t('botCopied') : t('botCopy')}
                        onClick={() => handleCopy(m.msg_id, m.content)}
                        type="button"
                      >
                        {isCopied ? (
                          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                            <path
                              d="M3.5 8.5 6.5 11.5 12.5 4.5"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : (
                          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                            <rect
                              x="5.5"
                              y="5.5"
                              width="7.5"
                              height="8.5"
                              rx="1.5"
                              stroke="currentColor"
                              strokeWidth="1.25"
                            />
                            <path
                              d="M10.5 5.5V3.5A1.5 1.5 0 0 0 9 2H4.5A1.5 1.5 0 0 0 3 3.5V10A1.5 1.5 0 0 0 4.5 11.5H5.5"
                              stroke="currentColor"
                              strokeWidth="1.25"
                              strokeLinecap="round"
                            />
                          </svg>
                        )}
                      </button>
                      <span className="ss-bot-turn-time">{timeLabel}</span>
                    </div>

                    {hasRevision && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          className="ss-btn ss-btn--sm"
                          onClick={() => handleInspectRevision(m.revision_no!)}
                          type="button"
                        >
                          <Codicon name="history" size="0.72rem" />
                          {t('botViewDiff')}
                        </button>
                        <button
                          className="ss-btn ss-btn--sm ss-btn--danger"
                          disabled={undoRevMut.isPending}
                          onClick={() => undoRevMut.mutate(m.revision_no!)}
                          type="button"
                        >
                          <Codicon name="discard" size="0.72rem" />
                          {t('botUndo')}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
          {sendMut.isPending && (
            <div className="ss-bot-thinking">
              <GlyphSpinner />
              <span>{isCompanion ? t('botThinkingSidebar') : t('botThinkingFull')}</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className={`ss-bot-composer-wrap${isCompanion ? ' ss-bot-composer-wrap--companion' : ''}`}>
        <div className="ss-bot-composer-inner">
          <QuotePillChip
            quotes={pendingQuotes}
            onRemoveOne={removeBotQuote}
            onClearAll={clearBotQuotes}
          />
          <div className="ss-bot-composer-card">
            <textarea
              ref={textareaRef}
              className="ss-bot-textarea"
              rows={1}
              title={t('botSendTip')}
              placeholder={isCompanion ? t('botPlaceholderSidebar') : t('botPlaceholderFull')}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
            />
            <button
              className="ss-bot-send-btn"
              aria-label={t('botSendTip')}
              title={t('botSendTip')}
              disabled={!input.trim() || sendMut.isPending}
              onClick={handleSubmit}
              type="button"
            >
              {sendMut.isPending ? (
                <span className="ss-spin">
                  <Codicon name="sync" size="0.82rem" />
                </span>
              ) : (
                <Codicon name="arrow-up" size="0.92rem" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
