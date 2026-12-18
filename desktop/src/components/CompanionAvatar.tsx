import { Codicon, host, useValue } from '@hermes/plugin-sdk'
import { useEffect, useRef, useState } from 'react'
import { COMPANION_SPRITES, type CompanionAction } from '../assets/companionSprite'
import { useT } from '../i18n'
import { $customSkins, isSafeCompanionSkinDataUrl, resetCustomSkins, setCustomSkin } from '../state'

interface Props {
  action: CompanionAction
  spaceName?: string
  onOpenFullPage?: () => void
  onClearHistory?: () => void
  showClear?: boolean
}

const ACTION_ORDER: CompanionAction[] = ['idle', 'working', 'organizing']
const MAX_SKIN_BYTES = 512 * 1024
const ALLOWED_SKIN_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

/**
 * Frameless retro video-game pixel sprite companion with 3 animated action modules:
 * - idle: listening to music / blinking when not chatting
 * - working: typing at desk when @Bot or main chat is generating a response
 * - organizing: sorting books when Digest or material indexing runs in background
 *
 * Ships with original MIT-licensed pixel art by default and supports custom user-uploaded
 * sprite images persisted locally in ctx.storage.
 */
export function CompanionAvatar({
  action,
  spaceName,
  onOpenFullPage,
  onClearHistory,
  showClear = false,
}: Props) {
  const t = useT()
  const customSkins = useValue($customSkins)
  const [frameIdx, setFrameIdx] = useState<0 | 1>(0)
  const [previewAction, setPreviewAction] = useState<CompanionAction | null>(null)
  const [skinModalOpen, setSkinModalOpen] = useState(false)

  const idleRef = useRef<HTMLInputElement | null>(null)
  const workRef = useRef<HTMLInputElement | null>(null)
  const orgRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (action !== 'idle') {
      setPreviewAction(null)
    }
  }, [action])

  useEffect(() => {
    if (!previewAction) return
    const timer = window.setTimeout(() => setPreviewAction(null), 4000)
    return () => window.clearTimeout(timer)
  }, [previewAction])

  const effectiveAction = previewAction ?? action

  useEffect(() => {
    setFrameIdx(0)
    let cancelled = false
    let timer = 0

    const schedule = (current: 0 | 1) => {
      const delay =
        effectiveAction === 'idle'
          ? current === 0
            ? 1250
            : 520
          : effectiveAction === 'working'
            ? 380
            : 540
      timer = window.setTimeout(() => {
        if (cancelled) return
        const next: 0 | 1 = current === 0 ? 1 : 0
        setFrameIdx(next)
        schedule(next)
      }, delay)
    }

    schedule(0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [effectiveAction])

  const customForAction = customSkins[effectiveAction] || customSkins.idle || null
  const src = customForAction || COMPANION_SPRITES[effectiveAction][frameIdx]

  const cyclePreview = () => {
    const cur = previewAction ?? action
    const next = ACTION_ORDER[(ACTION_ORDER.indexOf(cur) + 1) % ACTION_ORDER.length]
    setPreviewAction(next === action ? null : next)
  }

  const actionLabel =
    effectiveAction === 'idle'
      ? t('companionIdle')
      : effectiveAction === 'working'
        ? t('companionWorking')
        : t('companionOrganizing')

  const tip = `${actionLabel}${spaceName ? ` · ${spaceName}` : ''} ${t('companionPreviewHint')}`

  const handleUploadSkin = async (target: CompanionAction, file: File | undefined) => {
    if (!file) return
    if (file.type && !ALLOWED_SKIN_MIMES.has(file.type.toLowerCase())) {
      host.notify({ kind: 'warning', message: t('companionSkinInvalidType') })
      return
    }
    if (file.size > MAX_SKIN_BYTES) {
      host.notify({ kind: 'warning', message: t('companionSkinTooLarge') })
      return
    }
    try {
      const dataUrl = await readFileAsDataUrl(file)
      if (!isSafeCompanionSkinDataUrl(dataUrl) || !setCustomSkin(target, dataUrl)) {
        host.notify({ kind: 'warning', message: t('companionSkinInvalidType') })
        return
      }
      host.notify({ kind: 'success', message: t('companionSkinSaved') })
    } catch (err) {
      host.notifyError(err, 'Failed to load image')
    }
  }

  const skinSlots: Array<{ key: CompanionAction; label: string; ref: React.RefObject<HTMLInputElement | null> }> = [
    { key: 'idle', label: t('companionSkinIdle'), ref: idleRef },
    { key: 'working', label: t('companionSkinWorking'), ref: workRef },
    { key: 'organizing', label: t('companionSkinOrganizing'), ref: orgRef },
  ]

  return (
    <div className="ss-companion-stage">
      <div className="ss-companion-tools">
        <button className="ss-btn ss-btn--icon-sm" title={t('companionSkinTip')} onClick={() => setSkinModalOpen(true)} type="button">
          <Codicon name="symbol-color" size="0.8rem" />
        </button>
        {showClear && onClearHistory && (
          <button className="ss-btn ss-btn--icon-sm ss-btn--icon-danger" title={t('companionClearTip')} onClick={onClearHistory} type="button">
            <Codicon name="clear-all" size="0.8rem" />
          </button>
        )}
        {onOpenFullPage && (
          <button
            className="ss-btn ss-btn--icon-sm"
            title={t('companionFullPageTip')}
            onClick={onOpenFullPage}
            type="button"
          >
            <Codicon name="screen-full" size="0.8rem" />
          </button>
        )}
      </div>

      <img
        className={`ss-companion-sprite ss-companion-sprite--${effectiveAction}`}
        src={src}
        width={128}
        height={128}
        alt={actionLabel}
        title={tip}
        draggable={false}
        onClick={cyclePreview}
      />

      {skinModalOpen && (
        <div className="ss-modal-backdrop" onClick={() => setSkinModalOpen(false)}>
          <div className="ss-modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="ss-title">
                <Codicon name="symbol-color" size="0.95rem" />
                {t('companionSkinTitle')}
              </div>
              <button className="ss-btn ss-btn--icon" onClick={() => setSkinModalOpen(false)} title={t('close')} type="button">
                <Codicon name="close" size="0.85rem" />
              </button>
            </div>

            <div className="ss-muted">{t('companionSkinDesc')}</div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {skinSlots.map(slot => {
                const current = customSkins[slot.key]
                return (
                  <div
                    key={slot.key}
                    className="ss-box"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 10px' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img
                        src={current || COMPANION_SPRITES[slot.key][0]}
                        width={40}
                        height={40}
                        alt={slot.label}
                        style={{ imageRendering: 'pixelated', objectFit: 'contain' }}
                      />
                      <span style={{ fontWeight: 500 }}>{slot.label}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        ref={slot.ref}
                        type="file"
                        accept="image/png,image/webp,image/gif,image/jpeg"
                        style={{ display: 'none' }}
                        onChange={e => {
                          void handleUploadSkin(slot.key, e.target.files?.[0])
                          e.target.value = ''
                        }}
                      />
                      <button className="ss-btn ss-btn--sm ss-btn--pill" onClick={() => slot.ref.current?.click()} type="button">
                        {t('companionSkinUpload')}
                      </button>
                      {current && (
                        <button className="ss-btn ss-btn--sm" onClick={() => setCustomSkin(slot.key, null)} type="button">
                          {t('companionSkinClear')}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
              <button
                className="ss-btn ss-btn--md ss-btn--subtle"
                onClick={() => {
                  resetCustomSkins()
                  host.notify({ kind: 'info', message: t('companionSkinResetDone') })
                }}
                type="button"
              >
                {t('companionSkinResetAll')}
              </button>
              <button className="ss-btn ss-btn--md ss-btn--primary" onClick={() => setSkinModalOpen(false)} type="button">
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
