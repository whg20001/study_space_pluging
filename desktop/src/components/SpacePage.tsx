import { Codicon, GlyphSpinner, host, Switch, useMutation, useQuery, useValue } from '@hermes/plugin-sdk'
import { useEffect, useState } from 'react'
import {
  attachSession,
  createSpace,
  deleteSpace,
  detachSession,
  getAvailableSessions,
  getSpaceDetail,
  invalidateStudySpace,
  listSpaces,
  studyKeys,
  triggerDigest,
  updateSpace,
  updateSpaceSession,
  useStudyScope,
} from '../api'
import { useT } from '../i18n'
import { $pendingCreateAttachSessionId, $rightPaneTab, $selectedSpaceId, setSpaceDigesting } from '../state'
import type { StudySpace } from '../types'
import { SpaceBotTab } from './SpaceBotTab'
import { SpaceGraphTab } from './SpaceGraphTab'
import { SpaceMaterialsTab } from './SpaceMaterialsTab'
import { SpaceWikiTab } from './SpaceWikiTab'

interface SpaceModalProps {
  initial?: StudySpace | null
  onClose: () => void
  onSaved: (space: StudySpace) => void
}

function SpaceFormModal({ initial, onClose, onSaved }: SpaceModalProps) {
  const t = useT()
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [botPersona, setBotPersona] = useState(initial?.bot_persona ?? '')
  const [autoDigest, setAutoDigest] = useState(initial?.auto_digest_enabled ?? true)
  const [autoSkills, setAutoSkills] = useState(initial?.auto_evolve_skills ?? true)
  const [delaySec, setDelaySec] = useState(String(initial?.idle_digest_delay_sec ?? 120))
  const [minTurns, setMinTurns] = useState(String(initial?.min_digest_turns ?? 2))

  const saveMut = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        bot_persona: botPersona.trim(),
        auto_digest_enabled: autoDigest,
        auto_evolve_skills: autoSkills,
        idle_digest_delay_sec: Math.max(5, Math.min(3600, Number(delaySec) || 120)),
        min_digest_turns: Math.max(1, Math.min(20, Number(minTurns) || 2)),
      }
      if (initial) {
        const res = await updateSpace(initial.space_id, payload)
        return res.space
      }
      const res = await createSpace(payload)
      return res.space
    },
    onSuccess: async space => {
      await invalidateStudySpace(space.space_id)
      onSaved(space)
    },
    onError: err => host.notifyError(err, t('wikiSaveFail')),
  })

  return (
    <div className="ss-modal-backdrop" onClick={onClose}>
      <div className="ss-modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="ss-title">
            <Codicon name="beaker" size="1rem" />
            {initial ? t('modalEditTitle') : t('modalCreateTitle')}
          </div>
          <button className="ss-btn ss-btn--icon" onClick={onClose} title={t('close')} type="button">
            <Codicon name="close" size="0.85rem" />
          </button>
        </div>

        <div className="ss-field">
          <label className="ss-label">{t('modalName')}</label>
          <input
            className="ss-input-native"
            placeholder={t('modalNamePlaceholder')}
            value={name}
            onChange={e => setName(e.target.value)}
            autoFocus
          />
        </div>

        <div className="ss-field">
          <label className="ss-label">{t('modalDesc')}</label>
          <textarea
            className="ss-input-native"
            rows={2}
            placeholder={t('modalDescPlaceholder')}
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label className="ss-label">{t('modalPersona')}</label>
          <textarea
            className="ss-input-native"
            rows={2}
            placeholder={t('modalPersonaPlaceholder')}
            value={botPersona}
            onChange={e => setBotPersona(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 500 }}>{t('modalAutoDigest')}</div>
            <div className="ss-subtle">{t('modalAutoDigestHint')}</div>
          </div>
          <Switch checked={autoDigest} onCheckedChange={setAutoDigest} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 500 }}>{t('modalAutoSkills')}</div>
            <div className="ss-subtle">{t('modalAutoSkillsHint')}</div>
          </div>
          <Switch checked={autoSkills} onCheckedChange={setAutoSkills} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div className="ss-field">
            <label className="ss-label">{t('modalDelay')}</label>
            <input
              className="ss-input-native"
              type="number"
              min={5}
              max={3600}
              value={delaySec}
              onChange={e => setDelaySec(e.target.value)}
            />
          </div>
          <div className="ss-field">
            <label className="ss-label">{t('modalMinTurns')}</label>
            <input
              className="ss-input-native"
              type="number"
              min={1}
              max={20}
              value={minTurns}
              onChange={e => setMinTurns(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button className="ss-btn ss-btn--md" onClick={onClose} type="button">
            {t('wikiCancel')}
          </button>
          <button
            className="ss-btn ss-btn--md ss-btn--primary"
            disabled={!name.trim() || saveMut.isPending}
            onClick={() => saveMut.mutate()}
            type="button"
          >
            {saveMut.isPending ? t('wikiSaving') : initial ? t('modalSave') : t('modalCreate')}
          </button>
        </div>
      </div>
    </div>
  )
}

export function SpacePage() {
  const t = useT()
  const scope = useStudyScope()
  const selectedSpaceId = useValue($selectedSpaceId)
  const activeTab = useValue($rightPaneTab)
  const pendingCreateAttachSid = useValue($pendingCreateAttachSessionId)

  const [search, setSearch] = useState('')
  const [includeArchived, setIncludeArchived] = useState(false)
  const [modalMode, setModalMode] = useState<'none' | 'create' | 'edit'>('none')
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [showAttachPicker, setShowAttachPicker] = useState(false)

  useEffect(() => {
    if (pendingCreateAttachSid) {
      setModalMode('create')
    }
  }, [pendingCreateAttachSid])

  const spacesQuery = useQuery({
    queryKey: studyKeys.spaces(scope, includeArchived),
    queryFn: () => listSpaces(includeArchived),
    refetchInterval: 30_000,
  })

  const detailQuery = useQuery({
    queryKey: studyKeys.detail(scope, selectedSpaceId ?? ''),
    queryFn: () => getSpaceDetail(selectedSpaceId!),
    enabled: Boolean(selectedSpaceId),
    refetchInterval: 25_000,
  })

  const availSessionsQuery = useQuery({
    queryKey: studyKeys.availableSessions(scope),
    queryFn: () => getAvailableSessions(50),
    enabled: showAttachPicker && Boolean(selectedSpaceId),
  })

  const attachMut = useMutation({
    mutationFn: (sid: string) => attachSession(selectedSpaceId!, sid),
    onSuccess: async () => {
      await invalidateStudySpace(selectedSpaceId)
      setShowAttachPicker(false)
      host.notify({ kind: 'success', message: t('pageSessionAttached') })
    },
    onError: err => host.notifyError(err, t('unboundJoinFail')),
  })

  const detachMut = useMutation({
    mutationFn: (sid: string) => detachSession(selectedSpaceId!, sid),
    onSuccess: async () => {
      await invalidateStudySpace(selectedSpaceId)
      host.notify({ kind: 'info', message: t('pageSessionDetached') })
    },
    onError: err => host.notifyError(err, t('botUndoFail')),
  })

  const pinMut = useMutation({
    mutationFn: ({ sid, pinned }: { sid: string; pinned: boolean }) =>
      updateSpaceSession(selectedSpaceId!, sid, { pinned }),
    onSuccess: () => invalidateStudySpace(selectedSpaceId),
    onError: err => host.notifyError(err, t('wikiSaveFail')),
  })

  const digestMut = useMutation({
    mutationFn: async () => {
      const spId = selectedSpaceId!
      setSpaceDigesting(spId, true)
      try {
        return await triggerDigest(spId, { immediate: true })
      } finally {
        setSpaceDigesting(spId, false)
      }
    },
    onSuccess: async res => {
      await invalidateStudySpace(selectedSpaceId)
      host.notify({ kind: 'success', message: res.summary || t('botDigestDone') })
    },
    onError: err => host.notifyError(err, t('islandDigestFail')),
  })

  const archiveMut = useMutation({
    mutationFn: (space: StudySpace) =>
      updateSpace(space.space_id, { status: space.status === 'active' ? 'archived' : 'active' }),
    onSuccess: async res => {
      await invalidateStudySpace(res.space.space_id)
      host.notify({ kind: 'info', message: res.space.status === 'archived' ? t('pageArchive') : t('pageRestore') })
    },
    onError: err => host.notifyError(err, t('wikiSaveFail')),
  })

  const deleteMut = useMutation({
    mutationFn: (spaceId: string) => deleteSpace(spaceId),
    onSuccess: async () => {
      $selectedSpaceId.set(null)
      await invalidateStudySpace()
      host.notify({ kind: 'info', message: t('pageDeleted') })
    },
    onError: err => host.notifyError(err, t('matDeleteFail')),
  })

  const spaces = (spacesQuery.data?.spaces ?? []).filter(sp => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return sp.name.toLowerCase().includes(q) || sp.description.toLowerCase().includes(q)
  })

  if (selectedSpaceId) {
    const detail = detailQuery.data
    const space = detail?.space

    return (
      <div className="ss-root ss-page h-full">
        <div className="ss-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <button className="ss-btn" onClick={() => $selectedSpaceId.set(null)} type="button">
              <Codicon name="arrow-left" size="0.85rem" />
              {t('pageBack')}
            </button>
            <div className="ss-title" style={{ minWidth: 0 }}>
              <Codicon name="beaker" size="1rem" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {space?.name ?? t('wikiLoading')}
              </span>
              {space && <span className="ss-pill ss-pill--accent">r{space.current_rev}</span>}
              {space?.status === 'archived' && <span className="ss-pill ss-pill--warn">{t('pageArchivedBadge')}</span>}
            </div>
          </div>

          {space && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <button
                className="ss-btn ss-btn--pill"
                disabled={digestMut.isPending}
                onClick={() => digestMut.mutate()}
                type="button"
              >
                <span className={digestMut.isPending ? 'ss-spin' : undefined} style={{ display: 'inline-flex' }}>
                  <Codicon name="sync" size="0.78rem" />
                </span>
                {digestMut.isPending ? t('botDigesting') : t('islandDigest')}
              </button>
              <button className="ss-btn" onClick={() => setModalMode('edit')} type="button">
                <Codicon name="settings-gear" size="0.82rem" />
                {t('pageSettings')}
              </button>
              <button className="ss-btn" onClick={() => archiveMut.mutate(space)} type="button">
                {space.status === 'active' ? t('pageArchive') : t('pageRestore')}
              </button>
              <button
                className="ss-btn ss-btn--danger"
                onClick={() => {
                  if (window.confirm(t('pageDeleteConfirm', { name: space.name }))) {
                    deleteMut.mutate(space.space_id)
                  }
                }}
                type="button"
              >
                <Codicon name="trash" size="0.76rem" />
                {t('pageDelete')}
              </button>
            </div>
          )}
        </div>

        {detailQuery.isLoading || !detail || !space ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 24 }}>
            <GlyphSpinner />
            <span className="ss-muted">{t('loadingSpace')}</span>
          </div>
        ) : (
          <div className="ss-split">
            <div className="ss-sidebar">
              <div
                style={{
                  padding: '10px 12px',
                  borderBottom: '1px solid var(--portal-stroke-divider, var(--ui-stroke-tertiary))',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {space.description && <div className="ss-muted">{space.description}</div>}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, fontSize: 12, minWidth: 0 }}>
                    {t('pageSessionsCount', { n: detail.sessions.length })}
                  </span>
                  <button
                    className={`ss-btn ss-btn--sm${showAttachPicker ? ' ss-btn--active' : ' ss-btn--pill'}`}
                    onClick={() => setShowAttachPicker(v => !v)}
                    type="button"
                  >
                    <Codicon name="add" size="0.72rem" />
                    {t('pageAttachSession')}
                  </button>
                </div>

                {showAttachPicker && (
                  <div className="ss-box" style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
                    <div className="ss-subtle">{t('pagePickSession')}</div>
                    {availSessionsQuery.isLoading ? (
                      <div className="ss-subtle">{t('wikiLoading')}</div>
                    ) : (availSessionsQuery.data?.sessions ?? []).length === 0 ? (
                      <div className="ss-subtle">{t('pageNoAvailSessions')}</div>
                    ) : (
                      (availSessionsQuery.data?.sessions ?? []).map(s => {
                        const alreadyHere = s.bound_space?.space_id === space.space_id
                        return (
                          <div
                            key={s.id}
                            className="ss-row"
                            style={{ padding: '5px 7px' }}
                            onClick={() => {
                              if (!alreadyHere) attachMut.mutate(s.id)
                            }}
                          >
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {s.title || s.id}
                              </div>
                              <div className="ss-subtle">
                                {s.source || 'local'} · {s.message_count}
                                {s.bound_space ? ` · ${t('pageAlreadyIn', { name: s.bound_space.space_name })}` : ''}
                              </div>
                            </div>
                            {alreadyHere ? (
                              <span className="ss-pill ss-pill--ok">{t('pageBoundBadge')}</span>
                            ) : (
                              <Codicon name="add" size="0.75rem" />
                            )}
                          </div>
                        )
                      })
                    )}
                  </div>
                )}
              </div>

              <div className="ss-scroll" style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {detail.sessions.length === 0 ? (
                  <div className="ss-subtle" style={{ padding: 12, textAlign: 'center' }}>
                    {t('pageSessionsEmpty')}
                  </div>
                ) : (
                  detail.sessions.map(sess => (
                    <div
                      key={sess.hermes_session_id}
                      className="ss-box"
                      style={{ padding: '8px 10px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}
                      onClick={() => void host.openSession(sess.hermes_session_id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <span
                          style={{
                            fontWeight: 500,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            flex: 1,
                          }}
                        >
                          {sess.pinned ? '📌 ' : ''}
                          {sess.title_override || sess.hermes_title || sess.hermes_session_id}
                        </span>
                        <div style={{ display: 'flex', gap: 2, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                          <button
                            className={`ss-btn ss-btn--icon-sm${sess.pinned ? ' ss-btn--active' : ''}`}
                            title={sess.pinned ? t('pageSessionUnpin') : t('pageSessionPin')}
                            onClick={() => pinMut.mutate({ sid: sess.hermes_session_id, pinned: !sess.pinned })}
                            type="button"
                          >
                            <Codicon name="pin" size="0.75rem" />
                          </button>
                          <button
                            className="ss-btn ss-btn--icon-sm ss-btn--icon-danger"
                            title={t('pageSessionDetach')}
                            onClick={() => detachMut.mutate(sess.hermes_session_id)}
                            type="button"
                          >
                            <Codicon name="close" size="0.75rem" />
                          </button>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                        {sess.pending_user_turns > 0 && (
                          <span className="ss-pill ss-pill--warn">
                            {t('pageCardPending', { n: sess.pending_user_turns })}
                          </span>
                        )}
                        {sess.hermes_source && <span className="ss-pill">{sess.hermes_source}</span>}
                        {sess.topic_tags.slice(0, 3).map(tag => (
                          <span key={tag} className="ss-pill">
                            #{tag}
                          </span>
                        ))}
                      </div>
                      {sess.digest_summary && <div className="ss-subtle">{sess.digest_summary}</div>}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="ss-main">
              <div className="ss-tabbar" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    className={`ss-tab${activeTab === 'materials' ? ' ss-tab--active' : ''}`}
                    onClick={() => $rightPaneTab.set('materials')}
                    type="button"
                  >
                    <Codicon name="file-pdf" size="0.85rem" />
                    {t('pageTabMaterials', { n: detail.materials.length })}
                  </button>
                  <button
                    className={`ss-tab${activeTab === 'wiki' ? ' ss-tab--active' : ''}`}
                    onClick={() => $rightPaneTab.set('wiki')}
                    type="button"
                  >
                    <Codicon name="book" size="0.85rem" />
                    {t('pageTabWiki')}
                  </button>
                  <button
                    className={`ss-tab${activeTab === 'graph' ? ' ss-tab--active' : ''}`}
                    onClick={() => $rightPaneTab.set('graph')}
                    type="button"
                  >
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M5.2 4.6 10.6 3.5M4.6 5.6 6.2 11M10.9 4.7 7.6 11.1M7.9 11.9 12.1 10.7"
                        stroke="currentColor"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        opacity="0.72"
                      />
                      <circle cx="4" cy="4.7" r="1.7" fill="currentColor" />
                      <circle cx="11.6" cy="3.5" r="1.5" fill="currentColor" />
                      <circle cx="6.7" cy="12" r="1.9" fill="currentColor" />
                      <circle cx="12.9" cy="10.4" r="1.35" fill="currentColor" />
                    </svg>
                    {t('pageTabGraph')}
                  </button>
                  <button
                    className={`ss-tab${activeTab === 'bot' ? ' ss-tab--active' : ''}`}
                    onClick={() => $rightPaneTab.set('bot')}
                    type="button"
                  >
                    <Codicon name="comment-discussion" size="0.85rem" />
                    {t('pageTabBot')}
                  </button>
                </div>

                {activeTab === 'materials' && (
                  <button
                    className="ss-tab ss-tab--active ss-tab--action"
                    onClick={() => setUploadModalOpen(true)}
                    type="button"
                  >
                    <Codicon name="cloud-upload" size="0.85rem" />
                    {t('matUploadBtn')}
                  </button>
                )}
              </div>
              <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                {activeTab === 'materials' ? (
                  <SpaceMaterialsTab
                    spaceId={space.space_id}
                    materials={detail.materials}
                    uploadModalOpen={uploadModalOpen}
                    onCloseUploadModal={() => setUploadModalOpen(false)}
                  />
                ) : activeTab === 'wiki' ? (
                  <SpaceWikiTab spaceId={space.space_id} revisions={detail.revisions} />
                ) : activeTab === 'graph' ? (
                  <SpaceGraphTab spaceId={space.space_id} spaceName={space.name} />
                ) : (
                  <SpaceBotTab spaceId={space.space_id} spaceName={space.name} />
                )}
              </div>
            </div>
          </div>
        )}

        {modalMode === 'edit' && space && (
          <SpaceFormModal
            initial={space}
            onClose={() => setModalMode('none')}
            onSaved={() => {
              setModalMode('none')
              host.notify({ kind: 'success', message: t('modalSaved') })
            }}
          />
        )}
      </div>
    )
  }

  return (
    <div className="ss-root ss-page h-full">
      <div className="ss-header">
        <div className="ss-title">
          <Codicon name="beaker" size="1.05rem" />
          <span>{t('pageTitle')}</span>
          <span className="ss-pill">{spaces.length}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            className="ss-input-native"
            style={{ width: 220 }}
            placeholder={t('pageSearchPlaceholder')}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={e => setIncludeArchived(e.target.checked)}
            />
            {t('pageShowArchived')}
          </label>
          <button className="ss-btn ss-btn--md ss-btn--primary" onClick={() => setModalMode('create')} type="button">
            <Codicon name="add" size="0.82rem" />
            {t('pageNewSpace')}
          </button>
        </div>
      </div>

      <div className="ss-scroll">
        {spacesQuery.isLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 24 }}>
            <GlyphSpinner />
            <span className="ss-muted">{t('loadingSpace')}</span>
          </div>
        ) : spaces.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <Codicon name="beaker" size="2rem" />
            <div style={{ fontSize: 15, fontWeight: 600 }}>{t('pageEmptyTitle')}</div>
            <div className="ss-muted" style={{ maxWidth: 420 }}>
              {t('pageEmptyDesc')}
            </div>
            <button className="ss-btn ss-btn--md ss-btn--primary" onClick={() => setModalMode('create')} type="button">
              <Codicon name="add" size="0.82rem" />
              {t('pageCreateFirst')}
            </button>
          </div>
        ) : (
          <div className="ss-grid">
            {spaces.map(sp => (
              <div key={sp.space_id} className="ss-card" onClick={() => $selectedSpaceId.set(sp.space_id)}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                    <Codicon name="beaker" size="1rem" />
                    <span style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {sp.name}
                    </span>
                  </div>
                  <span className="ss-pill ss-pill--accent">r{sp.current_rev}</span>
                </div>
                <div className="ss-muted" style={{ minHeight: 36 }}>
                  {sp.description || t('pageNoDesc')}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
                  <span className="ss-pill">{t('pageCardSessions', { n: sp.session_count ?? 0 })}</span>
                  <span className="ss-pill">{t('pageCardMaterials', { n: sp.material_count ?? 0 })}</span>
                  <span className="ss-pill">{t('pageCardSkills', { n: sp.skill_count ?? 0 })}</span>
                  {(sp.pending_turns_total ?? 0) > 0 && (
                    <span className="ss-pill ss-pill--warn">{t('pageCardPending', { n: sp.pending_turns_total ?? 0 })}</span>
                  )}
                  {sp.status === 'archived' && <span className="ss-pill">{t('pageArchivedBadge')}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalMode === 'create' && (
        <SpaceFormModal
          onClose={() => {
            setModalMode('none')
            $pendingCreateAttachSessionId.set(null)
          }}
          onSaved={space => {
            setModalMode('none')
            const pendingSid = $pendingCreateAttachSessionId.get()
            $pendingCreateAttachSessionId.set(null)
            $selectedSpaceId.set(space.space_id)
            if (pendingSid) {
              void attachSession(space.space_id, pendingSid)
                .then(() => invalidateStudySpace(space.space_id))
                .then(() => {
                  host.notify({ kind: 'success', message: t('menuAddedToSpace', { name: space.name }) })
                })
                .catch(err => host.notifyError(err, t('unboundJoinFail')))
            } else {
              host.notify({ kind: 'success', message: t('modalCreated', { name: space.name }) })
            }
          }}
        />
      )}
    </div>
  )
}
