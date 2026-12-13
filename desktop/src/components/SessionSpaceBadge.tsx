import { Codicon, useQuery } from '@hermes/plugin-sdk'
import { getSessionSpaceMap, studyKeys, useStudyScope } from '../api'
import { useT } from '../i18n'

export function SessionSpaceBadge({ sessionId }: { sessionId: string }) {
  const t = useT()
  const scope = useStudyScope()
  const mapQuery = useQuery({
    queryKey: studyKeys.sessionMap(scope),
    queryFn: getSessionSpaceMap,
    refetchInterval: 45_000,
    staleTime: 10_000,
  })

  const entry = mapQuery.data?.map?.[sessionId]
  if (!entry) return null

  return (
    <span className="ss-session-badge" title={t('badgeTitle', { name: entry.space_name })}>
      <Codicon name="beaker" size="0.65rem" />
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{entry.space_name}</span>
    </span>
  )
}
