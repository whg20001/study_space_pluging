import { Button, Codicon, GlyphSpinner, host, MessageTextContent, useMutation, useQuery, useValue } from '@hermes/plugin-sdk'
import { useEffect, useRef, useState } from 'react'
import {
  analyzeMaterialPage,
  deleteMaterial,
  getMaterialPage,
  invalidateStudySpace,
  studyKeys,
  uploadMaterial,
  useStudyScope,
} from '../api'
import { useT } from '../i18n'
import { $focusedMaterialTarget, $rightPaneTab, addBotQuote, addMainQuote, setSpaceUploading } from '../state'
import type { StudyMaterial } from '../types'

interface Props {
  spaceId: string
  materials: StudyMaterial[]
  uploadModalOpen?: boolean
  onCloseUploadModal?: () => void
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function kindIcon(kind: StudyMaterial['kind']): string {
  switch (kind) {
    case 'pdf':
      return 'file-pdf'
    case 'image':
      return 'file-media'
    case 'code':
      return 'file-code'
    case 'markdown':
      return 'markdown'
    default:
      return 'file-text'
  }
}

interface UploadModalProps {
  uploading: boolean
  onClose: () => void
  onUpload: (files: File[]) => Promise<void>
}

function UploadMaterialModal({ uploading, onClose, onUpload }: UploadModalProps) {
  const t = useT()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [queuedFiles, setQueuedFiles] = useState<File[]>([])

  const appendFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return
    const incoming = Array.from(list)
    setQueuedFiles(prev => {
      const seen = new Set(prev.map(f => `${f.name}:${f.size}:${f.lastModified}`))
      const next = [...prev]
      for (const f of incoming) {
        const key = `${f.name}:${f.size}:${f.lastModified}`
        if (!seen.has(key)) {
          seen.add(key)
          next.push(f)
        }
      }
      return next
    })
  }

  const removeAt = (idx: number) => {
    setQueuedFiles(prev => prev.filter((_, i) => i !== idx))
  }

  const handleConfirm = () => {
    if (queuedFiles.length === 0 || uploading) return
    void onUpload(queuedFiles).then(() => {
      setQueuedFiles([])
      onClose()
    })
  }

  return (
    <div
      className="ss-modal-backdrop"
      onClick={() => {
        if (!uploading) onClose()
      }}
    >
      <div className="ss-upload-modal" onClick={e => e.stopPropagation()}>
        <div className="ss-upload-modal-head">
          <div className="ss-upload-modal-title">{t('matModalTitle')}</div>
          <Button
            size="xs"
            variant="ghost"
            disabled={uploading}
            onClick={onClose}
            type="button"
          >
            <Codicon name="close" size="0.95rem" />
          </Button>
        </div>

        <div className="ss-upload-modal-section">{t('matModalSection')}</div>

        <div
          className={`ss-upload-dropcard${dragOver ? ' ss-upload-dropcard--over' : ''}`}
          onDragOver={e => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => {
            e.preventDefault()
            setDragOver(false)
            appendFiles(e.dataTransfer.files)
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            style={{ display: 'none' }}
            onChange={e => {
              appendFiles(e.target.files)
              e.target.value = ''
            }}
          />
          <div className="ss-muted" style={{ fontSize: 13 }}>
            {t('matModalDropHint')}
          </div>
          <button
            className="ss-upload-add-pill"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            type="button"
          >
            <Codicon name="new-folder" size="0.88rem" />
            <span>{t('matModalAddBtn')}</span>
          </button>
        </div>

        {queuedFiles.length > 0 && (
          <div className="ss-upload-queue">
            {queuedFiles.map((f, idx) => (
              <div key={`${f.name}-${f.size}-${idx}`} className="ss-upload-queue-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, flex: 1 }}>
                  <Codicon name="file" size="0.82rem" />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                  <span className="ss-subtle" style={{ flexShrink: 0 }}>
                    {formatBytes(f.size)}
                  </span>
                </div>
                <button
                  className="ss-quote-chip-close"
                  disabled={uploading}
                  title={t('close')}
                  onClick={() => removeAt(idx)}
                  type="button"
                >
                  <Codicon name="close" size="0.72rem" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="ss-upload-modal-foot">
          <button
            className="ss-upload-cancel-btn"
            disabled={uploading}
            onClick={onClose}
            type="button"
          >
            {t('wikiCancel')}
          </button>
          <button
            className="ss-upload-cta-btn"
            disabled={queuedFiles.length === 0 || uploading}
            onClick={handleConfirm}
            type="button"
          >
            {uploading
              ? t('matModalUploading')
              : queuedFiles.length > 0
                ? t('matModalConfirmCount', { n: queuedFiles.length })
                : t('matModalConfirm')}
          </button>
        </div>
      </div>
    </div>
  )
}

export function SpaceMaterialsTab({
  spaceId,
  materials,
  uploadModalOpen = false,
  onCloseUploadModal,
}: Props) {
  const t = useT()
  const scope = useStudyScope()
  const focusedTarget = useValue($focusedMaterialTarget)

  const [selectedId, setSelectedId] = useState<string | null>(materials[0]?.material_id ?? null)
  const [page, setPage] = useState(1)
  const [viewMode, setViewMode] = useState<'preview' | 'text'>('preview')
  const [saveAnalysisToWiki, setSaveAnalysisToWiki] = useState(false)
  const [customPrompt, setCustomPrompt] = useState('')
  const [analysisText, setAnalysisText] = useState<string | null>(null)
  const [batchUploading, setBatchUploading] = useState(false)

  useEffect(() => {
    if (focusedTarget && materials.some(m => m.material_id === focusedTarget.materialId)) {
      setSelectedId(focusedTarget.materialId)
      setPage(focusedTarget.page)
      $focusedMaterialTarget.set(null)
    }
  }, [focusedTarget, materials])

  useEffect(() => {
    if (selectedId && !materials.some(m => m.material_id === selectedId)) {
      setSelectedId(materials[0]?.material_id ?? null)
      setPage(1)
    } else if (!selectedId && materials.length > 0) {
      setSelectedId(materials[0].material_id)
      setPage(1)
    }
  }, [materials, selectedId])

  const activeMat = materials.find(m => m.material_id === selectedId) ?? null

  const pageQuery = useQuery({
    queryKey: studyKeys.materialPage(scope, spaceId, activeMat?.material_id ?? '', page),
    queryFn: () => getMaterialPage(spaceId, activeMat!.material_id, page),
    enabled: Boolean(activeMat),
  })

  useEffect(() => {
    setAnalysisText(pageQuery.data?.cached_analysis ?? null)
  }, [pageQuery.data?.cached_analysis, activeMat?.material_id, page])

  const uploadMut = useMutation({
    mutationFn: async (file: File) => {
      setSpaceUploading(spaceId, true)
      try {
        return await uploadMaterial(spaceId, file)
      } finally {
        setSpaceUploading(spaceId, false)
      }
    },
    onSuccess: async res => {
      await invalidateStudySpace(spaceId)
      setSelectedId(res.material.material_id)
      setPage(1)
      host.notify({ kind: 'success', message: t('matUploaded', { name: res.material.original_name }) })
    },
    onError: err => host.notifyError(err, t('matUploadFail')),
  })

  const handleBatchUpload = async (files: File[]) => {
    setBatchUploading(true)
    try {
      for (const f of files) {
        await uploadMut.mutateAsync(f)
      }
    } finally {
      setBatchUploading(false)
    }
  }

  const deleteMut = useMutation({
    mutationFn: (matId: string) => deleteMaterial(spaceId, matId),
    onSuccess: async () => {
      await invalidateStudySpace(spaceId)
      host.notify({ kind: 'info', message: t('matDeleted') })
    },
    onError: err => host.notifyError(err, t('matDeleteFail')),
  })

  const analyzeMut = useMutation({
    mutationFn: (opts: { force?: boolean }) =>
      analyzeMaterialPage(spaceId, activeMat!.material_id, page, {
        force: opts.force,
        prompt: customPrompt.trim() || undefined,
        save_to_wiki: saveAnalysisToWiki,
      }),
    onSuccess: async res => {
      setAnalysisText(res.analysis)
      if (res.revision) {
        await invalidateStudySpace(spaceId)
        host.notify({ kind: 'success', message: t('matAiDoneWiki', { rev: res.revision.rev_no }) })
      } else {
        host.notify({ kind: 'success', message: res.cached ? t('matAiCached') : t('matAiDone') })
      }
    },
    onError: err => host.notifyError(err, t('matAiFail')),
  })

  const quotePageTo = (target: 'main' | 'bot') => {
    if (!activeMat || !pageQuery.data) return
    const snippet = (pageQuery.data.text || activeMat.summary || activeMat.original_name).trim().slice(0, 1200)
    const payload = {
      text: `${pageQuery.data.anchor}\n${snippet}`,
      source_label: `${activeMat.original_name} p.${page}`,
      material_id: activeMat.material_id,
      page,
    }
    if (target === 'main') {
      const sid = host.state.focusedStoredSessionId.get() ?? host.state.activeSessionId.get()
      addMainQuote(payload, sid)
      host.composer.focus(sid)
      host.notify({ kind: 'info', message: t('matQuoteAdded', { anchor: pageQuery.data.anchor }) })
    } else {
      addBotQuote(payload)
      $rightPaneTab.set('bot')
    }
  }

  const maxPages = Math.max(1, activeMat?.page_count ?? 1)

  return (
    <div className="ss-root" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, gap: 10, padding: 14 }}>
      {materials.length === 0 ? (
        <div className="ss-box ss-muted" style={{ textAlign: 'center', padding: 28 }}>
          {t('matEmpty')}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 160, overflowY: 'auto', flexShrink: 0 }}>
          {materials.map(m => {
            const active = m.material_id === activeMat?.material_id
            return (
              <div
                key={m.material_id}
                className={`ss-row${active ? ' ss-row--active' : ''}`}
                onClick={() => {
                  setSelectedId(m.material_id)
                  setPage(1)
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, flex: 1 }}>
                  <Codicon name={kindIcon(m.kind)} size="0.9rem" />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: active ? 600 : 400 }}>
                    {m.original_name}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <span className="ss-pill">
                    {m.page_count ? t('matPages', { n: m.page_count }) : m.kind} · {formatBytes(m.size_bytes)}
                  </span>
                  <Button
                    size="xs"
                    variant="ghost"
                    title={t('pageDelete')}
                    onClick={e => {
                      e.stopPropagation()
                      if (window.confirm(t('matDeleteConfirm', { name: m.original_name }))) {
                        deleteMut.mutate(m.material_id)
                      }
                    }}
                    type="button"
                  >
                    <Codicon name="trash" size="0.8rem" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {activeMat && (
        <div className="ss-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="ss-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Button size="xs" variant="outline" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} type="button">
                  <Codicon name="chevron-left" size="0.8rem" />
                </Button>
                <span className="ss-pill">{t('matPageCounter', { page, max: maxPages })}</span>
                <Button
                  size="xs"
                  variant="outline"
                  disabled={page >= maxPages}
                  onClick={() => setPage(p => Math.min(maxPages, p + 1))}
                  type="button"
                >
                  <Codicon name="chevron-right" size="0.8rem" />
                </Button>
                {activeMat.kind === 'pdf' && (
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => setViewMode(m => (m === 'preview' ? 'text' : 'preview'))}
                    type="button"
                  >
                    {viewMode === 'preview' ? t('matShowText') : t('matShowRender')}
                  </Button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Button size="xs" variant="secondary" onClick={() => quotePageTo('main')} type="button">
                  <Codicon name="quote" size="0.75rem" />
                  {t('matQuoteMain')}
                </Button>
                <Button size="xs" variant="secondary" onClick={() => quotePageTo('bot')} type="button">
                  <Codicon name="comment-discussion" size="0.75rem" />
                  {t('matQuoteBot')}
                </Button>
              </div>
            </div>

            {activeMat.outline && activeMat.outline.length > 0 && (
              <details>
                <summary className="ss-subtle" style={{ cursor: 'pointer' }}>
                  {t('matOutlineTitle', { n: activeMat.outline.length })}
                </summary>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                  {activeMat.outline.slice(0, 24).map((item, idx) => (
                    <button
                      key={`${item.title}-${idx}`}
                      className="ss-tab"
                      style={{ padding: '2px 7px', fontSize: 11 }}
                      onClick={() => setPage(Math.max(1, Math.min(maxPages, item.page || 1)))}
                      type="button"
                    >
                      p.{item.page} {item.title.slice(0, 28)}
                    </button>
                  ))}
                </div>
              </details>
            )}
          </div>

          {pageQuery.isLoading ? (
            <div className="ss-box" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <GlyphSpinner />
              <span className="ss-muted">{t('matLoadingPage', { page })}</span>
            </div>
          ) : pageQuery.error ? (
            <div className="ss-box ss-muted">{t('matPageError', { err: String(pageQuery.error) })}</div>
          ) : pageQuery.data ? (
            <div className="ss-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pageQuery.data.data_url && (viewMode === 'preview' || activeMat.kind === 'image') ? (
                <img className="ss-page-img" src={pageQuery.data.data_url} alt={`${activeMat.original_name} p.${page}`} />
              ) : pageQuery.data.text ? (
                activeMat.kind === 'markdown' ? (
                  <MessageTextContent text={pageQuery.data.text} />
                ) : (
                  <pre className="ss-pre" style={{ maxHeight: 360, overflowY: 'auto' }}>
                    {pageQuery.data.text}
                  </pre>
                )
              ) : (
                <div className="ss-muted">{pageQuery.data.image_error || t('matNoPreview')}</div>
              )}
            </div>
          ) : null}

          <div className="ss-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Codicon name="sparkle" size="0.85rem" />
                {t('matAiTitle')}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={saveAnalysisToWiki}
                    onChange={e => setSaveAnalysisToWiki(e.target.checked)}
                  />
                  {t('matAiSaveWiki')}
                </label>
                <Button
                  size="xs"
                  variant="default"
                  disabled={analyzeMut.isPending}
                  onClick={() => analyzeMut.mutate({ force: Boolean(analysisText && customPrompt.trim()) })}
                  type="button"
                >
                  {analyzeMut.isPending ? t('matAiRunning') : analysisText ? t('matAiRerun') : t('matAiRun')}
                </Button>
              </div>
            </div>
            <input
              className="ss-input-native"
              placeholder={t('matAiPromptPlaceholder')}
              value={customPrompt}
              onChange={e => setCustomPrompt(e.target.value)}
            />
            {analysisText && (
              <div style={{ paddingTop: 4, borderTop: '1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary))' }}>
                <MessageTextContent text={analysisText} />
              </div>
            )}
          </div>
        </div>
      )}

      {uploadModalOpen && onCloseUploadModal && (
        <UploadMaterialModal
          uploading={batchUploading || uploadMut.isPending}
          onClose={onCloseUploadModal}
          onUpload={handleBatchUpload}
        />
      )}
    </div>
  )
}
