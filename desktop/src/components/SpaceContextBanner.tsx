import { Codicon, host, useComposerSession, useMutation, useQuery } from '@hermes/plugin-sdk'
import { getSessionSpaceMap, invalidateStudySpace, studyKeys, triggerDigest, useStudyScope } from '../api'
import { useT } from '../i18n'
import { openCompanionPane, setSpaceDigesting } from '../state'

/**
 * Dynamic Island bound-space indicator inside the main chat composer:
 * - At rest: a minimal circular beaker icon (with a subtle indicator dot when turns await digest).
 * - On hover/focus: smoothly expands horizontally to reveal Space Panel and Digest actions.
 */
export function SpaceContextBanner() {
  const t = useT()
  const scope = useStudyScope()
  const composerSession = useComposerSession()
  const sid = composerSession.storedSessionId ?? composerSession.sessionId

  const mapQuery = useQuery({
    queryKey: studyKeys.sessionMap(scope),
    queryFn: getSessionSpaceMap,
    refetchInterval: 30_000,
    staleTime: 5_000,
    enabled: Boolean(sid),
  })

  const bound = sid ? mapQuery.data?.map?.[sid] ?? null : null

  const digestMut = useMutation({
    mutationFn: async () => {
      const spId = bound!.space_id
      setSpaceDigesting(spId, true)
      try {
        return await triggerDigest(spId, { session_ids: sid ? [sid] : undefined, immediate: true })
      } finally {
        setSpaceDigesting(spId, false)
      }
    },
    onSuccess: async res => {
      await invalidateStudySpace(bound?.space_id)
      host.notify({ kind: 'success', message: res.summary || t('islandDigestDone') })
    },
    onError: err => host.notifyError(err, t('islandDigestFail')),
  })

  if (!bound) return null

  const pending = bound.pending_user_turns
  const tip = pending > 0 ? t('islandPendingTip', { name: bound.space_name, n: pending }) : bound.space_name

  return (
    <div
      className={`ss-root ss-island${digestMut.isPending ? ' ss-island--busy' : ''}`}
      title={tip}
    >
      <button
        className="ss-island-orb"
        aria-label={t('badgeTitle', { name: bound.space_name })}
        onClick={() => openCompanionPane({ spaceId: bound.space_id })}
        type="button"
      >
        <span className={digestMut.isPending ? 'ss-spin' : undefined}>
          <Codicon name={digestMut.isPending ? 'sync' : 'beaker'} size="0.82rem" />
        </span>
        {pending > 0 && !digestMut.isPending && <span className="ss-island-dot" />}
      </button>

      <div className="ss-island-actions">
        <span className="ss-island-sep" aria-hidden="true" />
        <button
          className="ss-island-btn"
          onClick={() => openCompanionPane({ spaceId: bound.space_id })}
          type="button"
        >
          {t('islandSpacePanel')}
        </button>
        <span className="ss-island-sep" aria-hidden="true" />
        <button
          className="ss-island-btn"
          disabled={digestMut.isPending}
          onClick={() => digestMut.mutate()}
          type="button"
        >
          <span>{digestMut.isPending ? t('islandDigesting') : t('islandDigest')}</span>
          {pending > 0 && !digestMut.isPending && <span className="ss-island-count">{pending}</span>}
        </button>
      </div>
    </div>
  )
}
