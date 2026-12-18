import { Codicon, GlyphSpinner, host, useMutation, useQuery, useValue } from '@hermes/plugin-sdk'
import { useState } from 'react'
import {
  attachSession,
  getSessionSpaceMap,
  getSpaceDetail,
  invalidateStudySpace,
  listSpaces,
  studyKeys,
  useStudyScope,
} from '../api'
import { useT } from '../i18n'
import { $selectedSpaceId } from '../state'
import { CompanionAvatar } from './CompanionAvatar'
import { SpaceBotTab } from './SpaceBotTab'

/**
 * Right companion side panel (Portal tool-panel):
 * Streamlined companion chat experience with animated pixel sprite and manual quote pill.
 */
export function SpaceRightPane() {
  const t = useT()
  const scope = useStudyScope()
  const focusedSessionId = useValue(host.state.focusedStoredSessionId)
  const mainChatBusy = useValue(host.state.busy)
  const manualSpaceId = useValue($selectedSpaceId)
  const [attachTargetId, setAttachTargetId] = useState('')

  const spacesQuery = useQuery({
    queryKey: studyKeys.spaces(scope, false),
    queryFn: () => listSpaces(false),
    staleTime: 10_000,
  })

  const mapQuery = useQuery({
    queryKey: studyKeys.sessionMap(scope),
    queryFn: getSessionSpaceMap,
    refetchInterval: 30_000,
    staleTime: 5_000,
  })

  const spaces = spacesQuery.data?.spaces ?? []
  const boundEntry = focusedSessionId ? mapQuery.data?.map?.[focusedSessionId] ?? null : null
  const activeSpaceId = boundEntry?.space_id ?? manualSpaceId ?? null

  const detailQuery = useQuery({
    queryKey: studyKeys.detail(scope, activeSpaceId ?? ''),
    queryFn: () => getSpaceDetail(activeSpaceId!),
    enabled: Boolean(activeSpaceId),
    refetchInterval: 10_000,
  })

  const attachMut = useMutation({
    mutationFn: (targetSpaceId: string) => attachSession(targetSpaceId, focusedSessionId!),
    onSuccess: async (_, targetSpaceId) => {
      $selectedSpaceId.set(targetSpaceId)
      await invalidateStudySpace(targetSpaceId)
      host.notify({ kind: 'success', message: t('unboundJoined') })
    },
    onError: err => host.notifyError(err, t('unboundJoinFail')),
  })

  if (!activeSpaceId) {
    return (
      <div className="ss-root ss-page" style={{ padding: '4px 14px 16px', gap: 12 }}>
        <CompanionAvatar
          action={mainChatBusy ? 'working' : 'idle'}
          onOpenFullPage={() => host.navigate('/study-spaces')}
        />

        <div className="ss-box" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontWeight: 600 }}>
            {focusedSessionId ? t('unboundTitleChat') : t('unboundTitleIdle')}
          </div>
          <div className="ss-muted">{t('unboundDesc')}</div>

          {spaces.length > 0 ? (
            <>
              <select
                className="ss-input-native"
                value={attachTargetId || spaces[0]?.space_id || ''}
                onChange={e => setAttachTargetId(e.target.value)}
              >
                {spaces.map(sp => (
                  <option key={sp.space_id} value={sp.space_id}>
                    {sp.name} ({t('pageCardMaterials', { n: sp.material_count ?? 0 })} · r{sp.current_rev})
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {focusedSessionId && (
                  <button
                    className="ss-btn ss-btn--md ss-btn--primary"
                    disabled={attachMut.isPending}
                    onClick={() => attachMut.mutate(attachTargetId || spaces[0].space_id)}
                    type="button"
                  >
                    <Codicon name="pin" size="0.8rem" />
                    {attachMut.isPending ? t('unboundJoining') : t('unboundJoinBtn')}
                  </button>
                )}
                <button
                  className="ss-btn ss-btn--md ss-btn--pill"
                  onClick={() => $selectedSpaceId.set(attachTargetId || spaces[0].space_id)}
                  type="button"
                >
                  {t('unboundOpenBtn')}
                </button>
              </div>
            </>
          ) : (
            <div>
              <button className="ss-btn ss-btn--md ss-btn--primary" onClick={() => host.navigate('/study-spaces')} type="button">
                <Codicon name="add" size="0.82rem" />
                {t('unboundCreateFirst')}
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  if (detailQuery.isLoading && !detailQuery.data) {
    return (
      <div className="ss-root ss-page" style={{ alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <GlyphSpinner />
        <span className="ss-muted">{t('loadingSpace')}</span>
      </div>
    )
  }

  const spaceName = detailQuery.data?.space.name ?? boundEntry?.space_name ?? t('companionTitle')
  const hasActiveDigestJob = (detailQuery.data?.digest_jobs ?? []).some(
    j => j.status === 'RUNNING' || j.status === 'QUEUED'
  )

  return (
    <div className="ss-root ss-page">
      <SpaceBotTab
        mode="companion"
        spaceId={activeSpaceId}
        spaceName={spaceName}
        externalWorking={Boolean(boundEntry && mainChatBusy)}
        externalOrganizing={hasActiveDigestJob}
        onOpenFullPage={() => {
          $selectedSpaceId.set(activeSpaceId)
          host.navigate('/study-spaces')
        }}
      />
    </div>
  )
}
