import { Button, Codicon } from '@hermes/plugin-sdk'
import { useState } from 'react'
import { useT } from '../i18n'
import type { QuotePayload } from '../types'

interface QuoteItem extends QuotePayload {
  id: string
}

interface Props {
  quotes: QuoteItem[]
  onRemoveOne: (id: string) => void
  onClearAll: () => void
  onInsertInline?: () => void
}

/**
 * Compact rounded pill chip showing queued manual quotes.
 * Only rendered after the user explicitly selects text to quote.
 */
export function QuotePillChip({ quotes, onRemoveOne, onClearAll, onInsertInline }: Props) {
  const t = useT()
  const [open, setOpen] = useState(false)

  if (quotes.length === 0) return null

  const label = quotes.length === 1 ? t('quoteCount', { n: 1 }) : t('quoteCountPlural', { n: quotes.length })

  return (
    <div className="ss-quote-chip-wrap">
      {open && (
        <div className="ss-quote-preview-pop">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span className="ss-subtle" style={{ fontWeight: 600 }}>
              {t('quoteSelectedTitle', { n: quotes.length })}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {onInsertInline && (
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    setOpen(false)
                    onInsertInline()
                  }}
                  type="button"
                >
                  {t('quoteInsertInput')}
                </Button>
              )}
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  setOpen(false)
                  onClearAll()
                }}
                type="button"
              >
                {t('quoteClearAll')}
              </Button>
            </div>
          </div>

          {quotes.map((q, idx) => (
            <div
              key={q.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 6,
                padding: '6px 8px',
                borderRadius: 8,
                background: 'var(--portal-surface-control, var(--ui-bg-secondary))',
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="ss-subtle" style={{ marginBottom: 2 }}>
                  #{idx + 1} · {q.source_label || t('quoteDefaultLabel')}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--ui-text-primary)',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {q.text}
                </div>
              </div>
              <button
                className="ss-quote-chip-close"
                title={t('quoteRemoveOne')}
                onClick={() => {
                  onRemoveOne(q.id)
                  if (quotes.length <= 1) setOpen(false)
                }}
                type="button"
              >
                <Codicon name="close" size="0.72rem" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div
        className="ss-quote-chip"
        role="button"
        tabIndex={0}
        title={t('quotePreviewTip')}
        onClick={() => setOpen(v => !v)}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen(v => !v)
          }
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          style={{ color: 'var(--ui-text-tertiary)', flexShrink: 0 }}
        >
          <path
            d="M3 3.25C3 2.56 3.56 2 4.25 2h7.5C12.44 2 13 2.56 13 3.25v6.5c0 .69-.56 1.25-1.25 1.25H7.2l-2.62 2.18a.5.5 0 0 1-.83-.38V11h-.5A1.25 1.25 0 0 1 2 9.75v-6.5C2 2.56 2.56 2 3.25 2"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M5.25 5.5h5.5M5.25 8h3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        <span>{label}</span>
        <button
          className="ss-quote-chip-close"
          title={t('quoteClearTip')}
          onClick={e => {
            e.stopPropagation()
            setOpen(false)
            onClearAll()
          }}
          type="button"
        >
          <Codicon name="close" size="0.72rem" />
        </button>
      </div>
    </div>
  )
}
