import { Button, Codicon, GlyphSpinner, host, MessageTextContent, useMutation, useQuery, useValue } from '@hermes/plugin-sdk'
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
  $digestingSpaces,
  $focusedRevisionNo,
  $pendingBotQuotes,
  $rightPaneTab,
  $selectedSpaceId,
  $uploadingSpaces,
  $wikiSubTab,
  clearBotQuotes,
  combineQuotesForBot,
  removeBotQuote,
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
  const digestingMap = useValue($digestingSpaces)
  const uploadingMap = useValue($uploadingSpaces)
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const isCompanion = mode === 'companion'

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
    mutationFn: (text: string) =>
      sendBotMessage(spaceId, {
        message: text,
        quote: combineQuotesForBot(pendingQuotes),
      }),
    onSuccess: async res => {
      setInput('')
      clearBotQuotes()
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
    sendMut.mutate(clean)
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
            <Button
              size="xs"
              variant="secondary"
              disabled={digestMut.isPending}
              onClick={() => digestMut.mutate()}
              type="button"
            >
              <Codicon name="sync" size="0.75rem" />
              {digestMut.isPending ? t('botDigesting') : t('botDigestAll')}
            </Button>
            {quickPrompts.map(qp => (
              <Button
                key={qp.label}
                size="xs"
                variant="ghost"
                disabled={sendMut.isPending}
                onClick={() => sendMut.mutate(qp.text)}
                type="button"
              >
                {qp.label}
              </Button>
            ))}
          </div>
          {messages.length > 0 && (
            <Button
              size="xs"
              variant="ghost"
              title={t('companionClearTip')}
              disabled={clearMut.isPending}
              onClick={handleClear}
              type="button"
            >
              <Codicon name="clear-all" size="0.8rem" />
            </Button>
          )}
        </div>
      )}

      <div className="ss-scroll" style={{ padding: isCompanion ? '6px 14px 12px' : '14px' }}>
        {msgsQuery.isLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16 }}>
            <GlyphSpinner />
            <span className="ss-muted">{t('wikiLoading')}</span>
          </div>
        ) : messages.length === 0 ? (
          isCompanion ? (
            <div className="ss-subtle" style={{ textAlign: 'center', padding: '10px 14px', lineHeight: 1.6 }}>
              {t('botEmptySidebar', { name: spaceName })}
            </div>
          ) : (
            <div className="ss-box ss-muted" style={{ textAlign: 'center', padding: 20 }}>
              {t('botEmptyFull', { name: spaceName })}
            </div>
          )
        ) : (
          messages.map(m => (
            <div key={m.msg_id} className={`ss-bot-msg ss-bot-msg--${m.role}`}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span className="ss-subtle" style={{ fontWeight: 600 }}>
                  {m.role === 'user' ? t('botRoleUser') : isCompanion ? t('botRoleCompanion') : `@Bot · ${spaceName}`}
                </span>
                <span className="ss-subtle">{m.created_at.slice(11, 16)}</span>
              </div>
              {m.quote && m.quote.text && (
                <div className="ss-quote-block">
                  <div className="ss-subtle" style={{ marginBottom: 2 }}>
                    {t('botQuotedFrom', { label: m.quote.source_label || t('quoteDefaultLabel') })}
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{m.quote.text.slice(0, 260)}</div>
                </div>
              )}
              <MessageTextContent text={m.content} />
              {m.role === 'assistant' && m.revision_no && (
                <div
                  style={{
                    marginTop: 8,
                    paddingTop: 6,
                    borderTop: '1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <span className="ss-pill ss-pill--ok">
                    <Codicon name="git-commit" size="0.72rem" />
                    {t('botRevCommitted', { rev: m.revision_no })}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => handleInspectRevision(m.revision_no!)}
                      type="button"
                    >
                      {t('botViewDiff')}
                    </Button>
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={undoRevMut.isPending}
                      onClick={() => undoRevMut.mutate(m.revision_no!)}
                      type="button"
                    >
                      {t('botUndo')}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
        {sendMut.isPending && (
          <div className="ss-bot-msg ss-bot-msg--assistant" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <GlyphSpinner />
            <span className="ss-muted">{isCompanion ? t('botThinkingSidebar') : t('botThinkingFull')}</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="ss-bot-composer-wrap">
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
  )
}
