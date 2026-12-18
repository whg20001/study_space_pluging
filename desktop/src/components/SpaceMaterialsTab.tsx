import { Codicon, GlyphSpinner, host, MessageTextContent, useMutation, useQuery, useValue } from '@hermes/plugin-sdk'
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

function extractExt(name: string, kind: StudyMaterial['kind']): string {
  const dot = name.lastIndexOf('.')
  if (dot > 0 && dot < name.length - 1) {
    const ext = name.slice(dot + 1).toUpperCase()
    if (ext.length <= 6) return ext
  }
  switch (kind) {
    case 'pdf':
      return 'PDF'
    case 'image':
      return 'IMG'
    case 'markdown':
      return 'MD'
    case 'code':
      return 'CODE'
    case 'text':
      return 'TXT'
    default:
      return 'FILE'
  }
}

function displayBookTitle(material: StudyMaterial): string {
  const name = material.original_name
  if (material.kind === 'pdf' || material.kind === 'markdown' || material.kind === 'text') {
    const stripped = name.replace(/\.(pdf|md|markdown|txt)$/i, '')
    if (stripped.trim()) return stripped
  }
  return name
}

const MAX_MATERIAL_UPLOAD_BYTES = 50 * 1024 * 1024

interface UploadModalProps {
  uploading: boolean
  onClose: () => void
  onUpload: (files: File[]) => Promise<File[]>
}

function UploadMaterialModal({ uploading, onClose, onUpload }: UploadModalProps) {
  const t = useT()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [queuedFiles, setQueuedFiles] = useState<File[]>([])

  const appendFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return
    const incoming: File[] = []
    for (const f of Array.from(list)) {
      if (f.size > MAX_MATERIAL_UPLOAD_BYTES) {
        host.notify({ kind: 'warning', message: t('matFileTooLarge', { name: f.name }) })
        continue
      }
      incoming.push(f)
    }
    if (incoming.length === 0) return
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
    void onUpload(queuedFiles).then(failed => {
      if (failed.length === 0) {
        setQueuedFiles([])
        onClose()
      } else {
        setQueuedFiles(failed)
      }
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
          <button
            className="ss-btn ss-btn--icon"
            disabled={uploading}
            title={t('close')}
            onClick={onClose}
            type="button"
          >
            <Codicon name="close" size="0.9rem" />
          </button>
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

interface BookCardProps {
  spaceId: string
  scope: string
  material: StudyMaterial
  onOpen: (material: StudyMaterial) => void
  onDelete: (material: StudyMaterial) => void
}

function MaterialBookCard({ spaceId, scope, material, onOpen, onDelete }: BookCardProps) {
  const t = useT()
  const hasVisualCover = material.kind === 'pdf' || material.kind === 'image'

  const coverQuery = useQuery({
    queryKey: studyKeys.materialPage(scope, spaceId, material.material_id, 1),
    queryFn: () => getMaterialPage(spaceId, material.material_id, 1),
    enabled: hasVisualCover,
    staleTime: 5 * 60_000,
  })

  const coverUrl = coverQuery.data?.data_url ?? null
  const ext = extractExt(material.original_name, material.kind)
  const title = displayBookTitle(material)
  const badgeText = material.kind === 'pdf' && material.page_count ? t('matPages', { n: material.page_count }) : ext
  const metaText =
    material.kind === 'pdf' && material.page_count
      ? `${ext} · ${t('matPages', { n: material.page_count })} · ${formatBytes(material.size_bytes)}`
      : `${ext} · ${formatBytes(material.size_bytes)}`

  return (
    <div
      className="ss-book-card"
      role="button"
      tabIndex={0}
      title={`${material.original_name} — ${t('matOpenHint')}`}
      onClick={() => onOpen(material)}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen(material)
        }
      }}
    >
      <div className="ss-book-cover">
        {coverUrl ? (
          <img
            className={`ss-book-cover-img${material.kind === 'pdf' ? ' ss-book-cover-img--pdf' : ''}`}
            src={coverUrl}
            alt={material.original_name}
            loading="lazy"
          />
        ) : (
          <div className={`ss-book-cover-doc ss-book-cover-doc--${material.kind}`}>
            <div className="ss-book-cover-doc-top">
              <span className="ss-book-cover-ext">{ext}</span>
              <Codicon name={kindIcon(material.kind)} size="0.9rem" />
            </div>

            {hasVisualCover && coverQuery.isLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: 6 }}>
                <GlyphSpinner />
              </div>
            ) : (
              <div className="ss-book-cover-name">{title}</div>
            )}

            <div className="ss-book-cover-excerpt">
              {material.summary || formatBytes(material.size_bytes)}
            </div>
          </div>
        )}

        <button
          className="ss-book-del-btn"
          title={t('pageDelete')}
          onClick={e => {
            e.stopPropagation()
            onDelete(material)
          }}
          type="button"
        >
          <Codicon name="trash" size="0.78rem" />
        </button>

        <span className="ss-book-badge">{badgeText}</span>
      </div>

      <div className="ss-book-info">
        <div className="ss-book-title" title={material.original_name}>
          {title}
        </div>
        <div className="ss-book-meta">{metaText}</div>
      </div>
    </div>
  )
}

interface ReaderModalProps {
  spaceId: string
  scope: string
  material: StudyMaterial
  initialPage: number
  onClose: () => void
  onDelete: (material: StudyMaterial) => void
}

function MaterialReaderModal({ spaceId, scope, material, initialPage, onClose, onDelete }: ReaderModalProps) {
  const t = useT()
  const maxPages = Math.max(1, material.page_count ?? 1)
  const [page, setPage] = useState(Math.max(1, Math.min(maxPages, initialPage)))
  const [viewMode, setViewMode] = useState<'preview' | 'text'>('preview')
  const [showOutline, setShowOutline] = useState(false)
  const [showAiPanel, setShowAiPanel] = useState(false)
  const [saveAnalysisToWiki, setSaveAnalysisToWiki] = useState(false)
  const [customPrompt, setCustomPrompt] = useState('')
  const [analysisText, setAnalysisText] = useState<string | null>(null)

  useEffect(() => {
    setPage(Math.max(1, Math.min(maxPages, initialPage)))
    setViewMode('preview')
    setShowOutline(false)
  }, [material.material_id, initialPage, maxPages])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      const tag = (document.activeElement?.tagName || '').toUpperCase()
      if (tag === 'INPUT' || tag === 'TEXTAREA' || maxPages <= 1) return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setPage(p => Math.max(1, p - 1))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        setPage(p => Math.min(maxPages, p + 1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [maxPages, onClose])

  const pageQuery = useQuery({
    queryKey: studyKeys.materialPage(scope, spaceId, material.material_id, page),
    queryFn: () => getMaterialPage(spaceId, material.material_id, page),
    staleTime: 5 * 60_000,
  })

  useEffect(() => {
    setAnalysisText(pageQuery.data?.cached_analysis ?? null)
  }, [pageQuery.data?.cached_analysis, material.material_id, page])

  const analyzeMut = useMutation({
    mutationFn: (opts: { force?: boolean }) =>
      analyzeMaterialPage(spaceId, material.material_id, page, {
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
    if (!pageQuery.data) return
    const snippet = (pageQuery.data.text || material.summary || material.original_name).trim().slice(0, 1200)
    const payload = {
      text: `${pageQuery.data.anchor}\n${snippet}`,
      source_label: `${material.original_name} p.${page}`,
      material_id: material.material_id,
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
      onClose()
    }
  }

  const hasOutline = Boolean(material.outline && material.outline.length > 0)

  return (
    <div className="ss-reader-backdrop" onClick={onClose}>
      <div className="ss-reader-modal" onClick={e => e.stopPropagation()}>
        <div className="ss-reader-header">
          <div className="ss-reader-head-left">
            <Codicon name={kindIcon(material.kind)} size="0.95rem" />
            <span className="ss-reader-head-title" title={material.original_name}>
              {material.original_name}
            </span>
            <span className="ss-pill" style={{ flexShrink: 0 }}>
              {material.page_count ? t('matPages', { n: material.page_count }) : material.kind} · {formatBytes(material.size_bytes)}
            </span>
          </div>

          <div className="ss-reader-head-controls">
            {maxPages > 1 && (
              <div className="ss-reader-pager">
                <button
                  className="ss-reader-pager-btn"
                  title={t('matPrevPage')}
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  type="button"
                >
                  <Codicon name="chevron-left" size="0.8rem" />
                </button>
                <span className="ss-reader-pager-label">{t('matPageCounter', { page, max: maxPages })}</span>
                <button
                  className="ss-reader-pager-btn"
                  title={t('matNextPage')}
                  disabled={page >= maxPages}
                  onClick={() => setPage(p => Math.min(maxPages, p + 1))}
                  type="button"
                >
                  <Codicon name="chevron-right" size="0.8rem" />
                </button>
              </div>
            )}

            {material.kind === 'pdf' && (
              <button
                className={`ss-reader-btn${viewMode === 'text' ? ' ss-reader-btn--active' : ''}`}
                onClick={() => setViewMode(m => (m === 'preview' ? 'text' : 'preview'))}
                type="button"
              >
                <Codicon name={viewMode === 'preview' ? 'file-text' : 'file-pdf'} size="0.8rem" />
                {viewMode === 'preview' ? t('matShowText') : t('matShowRender')}
              </button>
            )}

            {hasOutline && (
              <button
                className={`ss-reader-btn${showOutline ? ' ss-reader-btn--active' : ''}`}
                onClick={() => setShowOutline(v => !v)}
                type="button"
              >
                <Codicon name="book" size="0.8rem" />
                <span>
                  {t('matOutlineBtn')} ({material.outline.length})
                </span>
              </button>
            )}

            <span className="ss-reader-sep" aria-hidden="true" />

            <button
              className="ss-reader-btn ss-reader-btn--pill"
              disabled={!pageQuery.data}
              onClick={() => quotePageTo('main')}
              type="button"
            >
              <Codicon name="quote" size="0.78rem" />
              <span>{t('matQuoteMain')}</span>
            </button>
            <button
              className="ss-reader-btn ss-reader-btn--pill"
              disabled={!pageQuery.data}
              onClick={() => quotePageTo('bot')}
              type="button"
            >
              <Codicon name="comment-discussion" size="0.78rem" />
              <span>{t('matQuoteBot')}</span>
            </button>
            <button
              className={`ss-reader-btn${showAiPanel || analysisText ? ' ss-reader-btn--active' : ''}`}
              onClick={() => setShowAiPanel(v => !v)}
              type="button"
            >
              <Codicon name="sparkle" size="0.8rem" />
              <span>{t('matAiToggle')}</span>
            </button>

            <span className="ss-reader-sep" aria-hidden="true" />

            <button
              className="ss-reader-icon-btn ss-reader-icon-btn--danger"
              title={t('pageDelete')}
              onClick={() => onDelete(material)}
              type="button"
            >
              <Codicon name="trash" size="0.82rem" />
            </button>
            <button
              className="ss-reader-icon-btn"
              title={t('matCloseReader')}
              onClick={onClose}
              type="button"
            >
              <Codicon name="close" size="0.92rem" />
            </button>
          </div>
        </div>

        <div className="ss-reader-body">
          {showOutline && hasOutline && (
            <div className="ss-reader-outline">
              <div className="ss-subtle" style={{ padding: '4px 8px 6px', fontWeight: 600 }}>
                {t('matOutlineTitle', { n: material.outline.length })}
              </div>
              {material.outline.map((item, idx) => {
                const targetPage = Math.max(1, Math.min(maxPages, item.page || 1))
                const isCurrent = targetPage === page
                const indent = Math.max(0, Math.min(3, (item.level || 1) - 1)) * 10
                return (
                  <button
                    key={`${item.title}-${idx}`}
                    className={`ss-reader-outline-item${isCurrent ? ' ss-reader-outline-item--active' : ''}`}
                    style={{ paddingLeft: 8 + indent }}
                    onClick={() => setPage(targetPage)}
                    type="button"
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                      {item.title}
                    </span>
                    <span className="ss-subtle" style={{ flexShrink: 0, fontSize: 10.5 }}>
                      p.{targetPage}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          <div className="ss-reader-stage">
            {pageQuery.isLoading ? (
              <div className="ss-box" style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 40 }}>
                <GlyphSpinner />
                <span className="ss-muted">{t('matLoadingPage', { page })}</span>
              </div>
            ) : pageQuery.error ? (
              <div className="ss-box ss-muted" style={{ marginTop: 40 }}>
                {t('matPageError', { err: String(pageQuery.error) })}
              </div>
            ) : pageQuery.data ? (
              pageQuery.data.data_url && (viewMode === 'preview' || material.kind === 'image') ? (
                <img
                  className={material.kind === 'image' ? 'ss-reader-image-full' : 'ss-reader-page-img'}
                  src={pageQuery.data.data_url}
                  alt={`${material.original_name} p.${page}`}
                />
              ) : pageQuery.data.text ? (
                <div
                  className="ss-reader-doc-sheet ss-selectable ss-prose-scale"
                  data-selectable-text="true"
                  data-ss-quote-context="doc"
                  data-ss-quote-source={`${material.original_name} p.${page}`}
                >
                  {material.kind === 'markdown' ? (
                    <MessageTextContent text={pageQuery.data.text} />
                  ) : (
                    <pre className="ss-pre">{pageQuery.data.text}</pre>
                  )}
                </div>
              ) : (
                <div className="ss-box ss-muted" style={{ marginTop: 40 }}>
                  {pageQuery.data.image_error || t('matNoPreview')}
                </div>
              )
            ) : null}
          </div>
        </div>

        {showAiPanel && (
          <div className="ss-reader-ai-panel">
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
                <button
                  className="ss-btn ss-btn--sm ss-btn--primary"
                  disabled={analyzeMut.isPending}
                  onClick={() => analyzeMut.mutate({ force: Boolean(analysisText && customPrompt.trim()) })}
                  type="button"
                >
                  {analyzeMut.isPending ? t('matAiRunning') : analysisText ? t('matAiRerun') : t('matAiRun')}
                </button>
              </div>
            </div>
            <input
              className="ss-input-native"
              placeholder={t('matAiPromptPlaceholder')}
              value={customPrompt}
              onChange={e => setCustomPrompt(e.target.value)}
            />
            {analysisText && (
              <div
                className="ss-selectable ss-prose-scale"
                data-selectable-text="true"
                data-ss-quote-context="doc"
                data-ss-quote-source={`${material.original_name} p.${page} AI`}
                style={{ paddingTop: 6, borderTop: '1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary))' }}
              >
                <MessageTextContent text={analysisText} />
              </div>
            )}
          </div>
        )}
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

  const [openMaterialId, setOpenMaterialId] = useState<string | null>(null)
  const [readerInitialPage, setReaderInitialPage] = useState(1)
  const [batchUploading, setBatchUploading] = useState(false)

  useEffect(() => {
    if (focusedTarget && materials.some(m => m.material_id === focusedTarget.materialId)) {
      setOpenMaterialId(focusedTarget.materialId)
      setReaderInitialPage(focusedTarget.page)
      $focusedMaterialTarget.set(null)
    }
  }, [focusedTarget, materials])

  useEffect(() => {
    if (openMaterialId && !materials.some(m => m.material_id === openMaterialId)) {
      setOpenMaterialId(null)
    }
  }, [materials, openMaterialId])

  const openMat = materials.find(m => m.material_id === openMaterialId) ?? null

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
      host.notify({ kind: 'success', message: t('matUploaded', { name: res.material.original_name }) })
    },
    onError: err => host.notifyError(err, t('matUploadFail')),
  })

  const handleBatchUpload = async (files: File[]): Promise<File[]> => {
    setBatchUploading(true)
    const failed: File[] = []
    try {
      for (const f of files) {
        try {
          await uploadMut.mutateAsync(f)
        } catch {
          failed.push(f)
        }
      }
    } finally {
      setBatchUploading(false)
    }
    return failed
  }

  const deleteMut = useMutation({
    mutationFn: (matId: string) => deleteMaterial(spaceId, matId),
    onSuccess: async (_, deletedId) => {
      if (openMaterialId === deletedId) {
        setOpenMaterialId(null)
      }
      await invalidateStudySpace(spaceId)
      host.notify({ kind: 'info', message: t('matDeleted') })
    },
    onError: err => host.notifyError(err, t('matDeleteFail')),
  })

  const confirmDelete = (material: StudyMaterial) => {
    if (window.confirm(t('matDeleteConfirm', { name: material.original_name }))) {
      deleteMut.mutate(material.material_id)
    }
  }

  return (
    <div className="ss-root" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {materials.length === 0 ? (
        <div style={{ padding: 14 }}>
          <div className="ss-box ss-muted" style={{ textAlign: 'center', padding: 28 }}>
            {t('matEmpty')}
          </div>
        </div>
      ) : (
        <div className="ss-bookshelf-wrap">
          <div className="ss-bookshelf">
            {materials.map(m => (
              <MaterialBookCard
                key={m.material_id}
                spaceId={spaceId}
                scope={scope}
                material={m}
                onOpen={mat => {
                  setReaderInitialPage(1)
                  setOpenMaterialId(mat.material_id)
                }}
                onDelete={confirmDelete}
              />
            ))}
          </div>
        </div>
      )}

      {openMat && (
        <MaterialReaderModal
          spaceId={spaceId}
          scope={scope}
          material={openMat}
          initialPage={readerInitialPage}
          onClose={() => setOpenMaterialId(null)}
          onDelete={confirmDelete}
        />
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
