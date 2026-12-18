import { Codicon, GlyphSpinner, host, MessageTextContent, Switch, useMutation, useQuery, useValue } from '@hermes/plugin-sdk'
import { useEffect, useState } from 'react'
import {
  getRevisionDiff,
  getWiki,
  invalidateStudySpace,
  promoteSkill,
  readWikiFile,
  restoreRevision,
  revertRevision,
  saveWikiFile,
  studyKeys,
  toggleSkill,
  useStudyScope,
} from '../api'
import { useT } from '../i18n'
import { $focusedRevisionNo, $focusedWikiPath, $wikiSubTab } from '../state'
import type { StudyRevision } from '../types'

interface Props {
  spaceId: string
  revisions: StudyRevision[]
}

function formatShortTime(iso: string): string {
  if (!iso) return ''
  return iso.length >= 16 ? `${iso.slice(5, 10)} ${iso.slice(11, 16)}` : iso
}

function UnifiedDiffView({ diff }: { diff: string }) {
  const lines = (diff || '').split('\n')
  return (
    <div className="ss-diff ss-selectable" data-selectable-text="true">
      {lines.map((line, i) => {
        let cls = 'ss-diff-line'
        if (line.startsWith('+') && !line.startsWith('+++')) cls += ' ss-diff-line--add'
        else if (line.startsWith('-') && !line.startsWith('---')) cls += ' ss-diff-line--del'
        else if (line.startsWith('@@')) cls += ' ss-diff-line--hunk'
        return (
          <div key={i} className={cls}>
            {line || ' '}
          </div>
        )
      })}
    </div>
  )
}

interface RevisionAccordionItemProps {
  spaceId: string
  rev: StudyRevision
  expanded: boolean
  onToggle: () => void
  onRevert: (revNo: number) => void
  onRestore: (revNo: number) => void
  mutating: boolean
}

function RevisionAccordionItem({
  spaceId,
  rev,
  expanded,
  onToggle,
  onRevert,
  onRestore,
  mutating,
}: RevisionAccordionItemProps) {
  const t = useT()
  const scope = useStudyScope()

  const diffQuery = useQuery({
    queryKey: studyKeys.revisionDiff(scope, spaceId, rev.rev_no),
    queryFn: () => getRevisionDiff(spaceId, rev.rev_no),
    enabled: expanded,
  })

  const changedPaths = rev.changes.map(c => c.path.replace(/^wiki\//, ''))
  const trigKey = `trig_${rev.trigger_kind}`
  const trigLabel = t(trigKey) === trigKey ? rev.trigger_kind : t(trigKey)

  return (
    <div className={`ss-rev-card${expanded ? ' ss-rev-card--open' : ''}`}>
      <div className="ss-rev-summary" onClick={onToggle}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <span className="ss-pill ss-pill--accent">r{rev.rev_no}</span>
            <span className="ss-pill">{trigLabel}</span>
            <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {rev.summary || 'Update'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="ss-subtle">{formatShortTime(rev.created_at)}</span>
            <span className="ss-subtle">
              {rev.changes.length > 0
                ? t('revFilesSummary', {
                    n: rev.changes.length,
                    list: changedPaths.slice(0, 3).join(', ') + (changedPaths.length > 3 ? '…' : ''),
                  })
                : t('revNoTextDiff')}
            </span>
          </div>
        </div>

        <button
          className="ss-btn ss-btn--sm"
          onClick={e => {
            e.stopPropagation()
            onToggle()
          }}
          type="button"
        >
          <Codicon name={expanded ? 'chevron-up' : 'chevron-down'} size="0.78rem" />
          {expanded ? t('revCollapse') : t('revExpand')}
        </button>
      </div>

      {expanded && (
        <div className="ss-rev-body">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <span className="ss-subtle">
              {t('revMeta', { rev: rev.rev_no, parent: rev.parent_rev })}
              {rev.reverted_from_rev ? t('revMetaRollback', { from: rev.reverted_from_rev }) : ''}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="ss-btn ss-btn--sm ss-btn--danger"
                disabled={mutating}
                onClick={() => {
                  if (window.confirm(t('revRevertConfirm', { rev: rev.rev_no }))) {
                    onRevert(rev.rev_no)
                  }
                }}
                type="button"
              >
                <Codicon name="discard" size="0.72rem" />
                {t('revRevert')}
              </button>
              <button
                className="ss-btn ss-btn--sm ss-btn--pill"
                disabled={mutating}
                onClick={() => {
                  if (window.confirm(t('revRestoreConfirm', { rev: rev.rev_no }))) {
                    onRestore(rev.rev_no)
                  }
                }}
                type="button"
              >
                <Codicon name="history" size="0.72rem" />
                {t('revRestore')}
              </button>
            </div>
          </div>

          {diffQuery.isLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0' }}>
              <GlyphSpinner />
              <span className="ss-muted">{t('revDiffLoading')}</span>
            </div>
          ) : diffQuery.data?.files.length ? (
            diffQuery.data.files.map(f => (
              <div key={f.path} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="ss-pill">{f.op}</span>
                  <span className="ss-subtle" style={{ fontFamily: 'var(--dt-font-mono, monospace)' }}>
                    {f.path}
                  </span>
                </div>
                <UnifiedDiffView diff={f.diff} />
              </div>
            ))
          ) : (
            <div className="ss-muted">{t('revDiffEmpty')}</div>
          )}
        </div>
      )}
    </div>
  )
}

export function SpaceWikiTab({ spaceId, revisions }: Props) {
  const t = useT()
  const scope = useStudyScope()
  const subTab = useValue($wikiSubTab)
  const focusedRev = useValue($focusedRevisionNo)
  const focusedWikiPath = useValue($focusedWikiPath)

  const [activePath, setActivePath] = useState('wiki/INDEX.md')
  const [editing, setEditing] = useState(false)
  const [draftContent, setDraftContent] = useState('')
  const [editSummary, setEditSummary] = useState('')
  const [newPageSlug, setNewPageSlug] = useState('')
  const [creatingPage, setCreatingPage] = useState(false)
  const [expandedRevs, setExpandedRevs] = useState<Record<number, boolean>>({})

  useEffect(() => {
    if (focusedWikiPath) {
      setActivePath(focusedWikiPath)
      setEditing(false)
      $wikiSubTab.set('files')
      $focusedWikiPath.set(null)
    }
  }, [focusedWikiPath])

  useEffect(() => {
    if (focusedRev !== null) {
      $wikiSubTab.set('revisions')
      setExpandedRevs(prev => ({ ...prev, [focusedRev]: true }))
      $focusedRevisionNo.set(null)
    }
  }, [focusedRev])

  const toggleRevExpanded = (revNo: number) => {
    setExpandedRevs(prev => ({ ...prev, [revNo]: !prev[revNo] }))
  }

  const wikiQuery = useQuery({
    queryKey: studyKeys.wiki(scope, spaceId),
    queryFn: () => getWiki(spaceId),
  })

  const fileQuery = useQuery({
    queryKey: studyKeys.wikiFile(scope, spaceId, activePath),
    queryFn: () => readWikiFile(spaceId, activePath),
    enabled: subTab === 'files' && Boolean(activePath),
  })

  const saveMut = useMutation({
    mutationFn: () => saveWikiFile(spaceId, { path: activePath, content: draftContent, summary: editSummary.trim() || undefined }),
    onSuccess: async res => {
      setEditing(false)
      setEditSummary('')
      await invalidateStudySpace(spaceId)
      host.notify({ kind: 'success', message: t('wikiSaved', { path: res.path, rev: res.revision.rev_no }) })
    },
    onError: err => host.notifyError(err, t('wikiSaveFail')),
  })

  const createPageMut = useMutation({
    mutationFn: (rawSlug: string) => {
      const cleaned = rawSlug
        .trim()
        .replace(/^wiki\//, '')
        .replace(/\.md$/i, '')
        .replace(/[^a-zA-Z0-9_\-/]/g, '-')
      const path = `wiki/${cleaned || 'note'}.md`
      return saveWikiFile(spaceId, {
        path,
        content: `# ${rawSlug.trim() || 'Note'}\n\n`,
        summary: `Create ${path}`,
      })
    },
    onSuccess: async res => {
      setCreatingPage(false)
      setNewPageSlug('')
      setActivePath(res.path)
      setDraftContent(`# ${res.path}\n\n`)
      setEditing(true)
      await invalidateStudySpace(spaceId)
    },
    onError: err => host.notifyError(err, t('wikiCreateFail')),
  })

  const toggleSkillMut = useMutation({
    mutationFn: ({ slug, enabled }: { slug: string; enabled: boolean }) => toggleSkill(spaceId, slug, enabled),
    onSuccess: async () => {
      await invalidateStudySpace(spaceId)
    },
    onError: err => host.notifyError(err, t('skillsToggleFail')),
  })

  const promoteSkillMut = useMutation({
    mutationFn: (slug: string) => promoteSkill(spaceId, slug),
    onSuccess: async res => {
      await invalidateStudySpace(spaceId)
      host.notify({ kind: 'success', message: t('skillsPromoteDone', { name: res.promoted_skill_name }) })
    },
    onError: err => host.notifyError(err, t('skillsPromoteFail')),
  })

  const revertMut = useMutation({
    mutationFn: (revNo: number) => revertRevision(spaceId, revNo),
    onSuccess: async res => {
      await invalidateStudySpace(spaceId)
      host.notify({ kind: 'success', message: t('revRevertDone', { rev: res.revision.rev_no }) })
    },
    onError: err => host.notifyError(err, t('botUndoFail')),
  })

  const restoreMut = useMutation({
    mutationFn: (revNo: number) => restoreRevision(spaceId, revNo),
    onSuccess: async res => {
      await invalidateStudySpace(spaceId)
      host.notify({ kind: 'success', message: t('revRestoreDone', { rev: res.revision.rev_no }) })
    },
    onError: err => host.notifyError(err, t('botUndoFail')),
  })

  const files = wikiQuery.data?.files ?? []
  const skills = wikiQuery.data?.skills ?? []

  return (
    <div className="ss-root" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div className="ss-tabbar">
        <button
          className={`ss-tab${subTab === 'files' ? ' ss-tab--active' : ''}`}
          onClick={() => $wikiSubTab.set('files')}
          type="button"
        >
          <Codicon name="book" size="0.8rem" />
          {t('wikiTabFiles', { n: files.length })}
        </button>
        <button
          className={`ss-tab${subTab === 'skills' ? ' ss-tab--active' : ''}`}
          onClick={() => $wikiSubTab.set('skills')}
          type="button"
        >
          <Codicon name="sparkle" size="0.8rem" />
          {t('wikiTabSkills', { n: skills.length })}
        </button>
        <button
          className={`ss-tab${subTab === 'revisions' ? ' ss-tab--active' : ''}`}
          onClick={() => $wikiSubTab.set('revisions')}
          type="button"
        >
          <Codicon name="history" size="0.8rem" />
          {t('wikiTabRevs', { n: revisions.length })}
        </button>
      </div>

      {subTab === 'files' && (
        <div className="ss-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {files.map(f => (
              <button
                key={f.path}
                className={`ss-tab${activePath === f.path ? ' ss-tab--active' : ''}`}
                style={{ padding: '4px 9px', fontSize: 11.5 }}
                onClick={() => {
                  setActivePath(f.path)
                  setEditing(false)
                }}
                type="button"
              >
                <Codicon name={f.kind === 'skill' ? 'sparkle' : 'markdown'} size="0.75rem" />
                {f.path.replace(/^wiki\//, '')}
              </button>
            ))}
            <button className="ss-btn ss-btn--sm" onClick={() => setCreatingPage(v => !v)} type="button">
              <Codicon name="add" size="0.72rem" />
              {t('wikiNewPage')}
            </button>
          </div>

          {creatingPage && (
            <div className="ss-box" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input
                className="ss-input-native"
                placeholder={t('wikiNewPagePlaceholder')}
                value={newPageSlug}
                onChange={e => setNewPageSlug(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && newPageSlug.trim()) createPageMut.mutate(newPageSlug)
                }}
              />
              <button
                className="ss-btn ss-btn--primary"
                disabled={!newPageSlug.trim() || createPageMut.isPending}
                onClick={() => createPageMut.mutate(newPageSlug)}
                type="button"
              >
                {t('wikiCreate')}
              </button>
            </div>
          )}

          <div className="ss-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span className="ss-subtle" style={{ fontFamily: 'var(--dt-font-mono, monospace)' }}>
                {activePath}
              </span>
              {!editing ? (
                <button
                  className="ss-btn ss-btn--sm ss-btn--pill"
                  disabled={!fileQuery.data}
                  onClick={() => {
                    setDraftContent(fileQuery.data?.content ?? '')
                    setEditing(true)
                  }}
                  type="button"
                >
                  <Codicon name="edit" size="0.72rem" />
                  {t('wikiEdit')}
                </button>
              ) : (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="ss-btn ss-btn--sm" onClick={() => setEditing(false)} type="button">
                    {t('wikiCancel')}
                  </button>
                  <button className="ss-btn ss-btn--sm ss-btn--primary" disabled={saveMut.isPending} onClick={() => saveMut.mutate()} type="button">
                    {saveMut.isPending ? t('wikiSaving') : t('wikiSave')}
                  </button>
                </div>
              )}
            </div>

            {fileQuery.isLoading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12 }}>
                <GlyphSpinner />
                <span className="ss-muted">{t('wikiLoading')}</span>
              </div>
            ) : editing ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input
                  className="ss-input-native"
                  placeholder={t('wikiSummaryPlaceholder')}
                  value={editSummary}
                  onChange={e => setEditSummary(e.target.value)}
                />
                <textarea
                  className="ss-textarea-code"
                  value={draftContent}
                  onChange={e => setDraftContent(e.target.value)}
                />
              </div>
            ) : fileQuery.data ? (
              <div
                className="ss-selectable ss-prose-scale"
                data-selectable-text="true"
                data-ss-quote-context="doc"
                data-ss-quote-source={activePath}
              >
                <MessageTextContent text={fileQuery.data.content} />
              </div>
            ) : (
              <div className="ss-muted">{t('wikiNotFound', { path: activePath })}</div>
            )}
          </div>
        </div>
      )}

      {subTab === 'skills' && (
        <div className="ss-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {skills.length === 0 ? (
            <div className="ss-box ss-muted" style={{ textAlign: 'center', padding: 20 }}>
              {t('skillsEmpty')}
            </div>
          ) : (
            skills.map(sk => (
              <div key={sk.slug} className="ss-box" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{sk.title || sk.slug}</div>
                    <div className="ss-subtle">skills/{sk.slug}/SKILL.md · r{sk.current_rev}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Switch
                      checked={sk.enabled}
                      onCheckedChange={checked => toggleSkillMut.mutate({ slug: sk.slug, enabled: checked })}
                    />
                  </div>
                </div>
                {sk.description && <div className="ss-muted">{sk.description}</div>}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 2 }}>
                  <button
                    className="ss-btn ss-btn--sm"
                    onClick={() => {
                      setActivePath(`skills/${sk.slug}/SKILL.md`)
                      setEditing(false)
                      $wikiSubTab.set('files')
                    }}
                    type="button"
                  >
                    {t('skillsView')}
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {sk.promoted_skill_name && (
                      <span className="ss-pill ss-pill--ok">{t('skillsPromoted', { name: sk.promoted_skill_name })}</span>
                    )}
                    <button
                      className="ss-btn ss-btn--sm ss-btn--pill"
                      disabled={promoteSkillMut.isPending}
                      onClick={() => promoteSkillMut.mutate(sk.slug)}
                      type="button"
                    >
                      <Codicon name="rocket" size="0.72rem" />
                      {sk.promoted_skill_name ? t('skillsRepromote') : t('skillsPromote')}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'revisions' && (
        <div className="ss-scroll" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {revisions.length === 0 ? (
            <div className="ss-box ss-muted">{t('revEmpty')}</div>
          ) : (
            revisions.map(rev => (
              <RevisionAccordionItem
                key={rev.rev_no}
                spaceId={spaceId}
                rev={rev}
                expanded={Boolean(expandedRevs[rev.rev_no])}
                onToggle={() => toggleRevExpanded(rev.rev_no)}
                onRevert={revNo => revertMut.mutate(revNo)}
                onRestore={revNo => restoreMut.mutate(revNo)}
                mutating={revertMut.isPending || restoreMut.isPending}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}
