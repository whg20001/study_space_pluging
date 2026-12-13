import { host, useComposerSession, useValue } from '@hermes/plugin-sdk'
import {
  $pendingMainQuotes,
  clearMainQuotes,
  formatQuoteMarkdown,
  removeMainQuote,
} from '../state'
import { QuotePillChip } from './QuotePillChip'

/**
 * Figure-3 style quote pill chip above the main chat composer.
 * Hidden by default; only appears after the user manually selects text and clicks "添加到对话".
 */
export function SelectionQuoteBar() {
  const composerSession = useComposerSession()
  const sid = composerSession.storedSessionId ?? composerSession.sessionId
  const allQuotes = useValue($pendingMainQuotes)

  const matching = allQuotes.filter(q => !q.targetSessionKey || !sid || q.targetSessionKey === sid)
  if (matching.length === 0) return null

  const insertInline = () => {
    const combined = matching.map(formatQuoteMarkdown).filter(Boolean).join('\n\n')
    if (!combined) return
    void host.composer.insertText(sid, `${combined}\n\n`, { mode: 'prefix' }).then(ok => {
      if (ok) {
        clearMainQuotes(sid)
        host.composer.focus(sid)
      }
    })
  }

  return (
    <div className="ss-root">
      <QuotePillChip
        quotes={matching}
        onRemoveOne={removeMainQuote}
        onClearAll={() => clearMainQuotes(sid)}
        onInsertInline={insertInline}
      />
    </div>
  )
}
