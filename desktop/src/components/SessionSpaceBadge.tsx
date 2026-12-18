import {
  Codicon,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  host,
  useMutation,
  useQuery,
} from '@hermes/plugin-sdk'
import { useState } from 'react'
import {
  attachSession,
  detachSession,
  getSessionSpaceMap,
  invalidateStudySpace,
  listSpaces,
  studyKeys,
  useStudyScope,
} from '../api'
import { useT } from '../i18n'
import { $pendingCreateAttachSessionId, $selectedSpaceId } from '../state'

export function SessionSpaceBadge({ sessionId }: { sessionId: string }) {
  const t = useT()
  const scope = useStudyScope()
  const [menuOpen, setMenuOpen] = useState(false)

  const mapQuery = useQuery({
    queryKey: studyKeys.sessionMap(scope),
    queryFn: getSessionSpaceMap,
    refetchInterval: 45_000,
    staleTime: 10_000,
  })

  // Lazy-load the space list only when a row's Study Space menu is actually opened.
  const spacesQuery = useQuery({
    queryKey: studyKeys.spaces(scope, false),
    queryFn: () => listSpaces(false),
    enabled: menuOpen,
    staleTime: 15_000,
  })

  const attachMut = useMutation({
    mutationFn: ({ spaceId }: { spaceId: string; spaceName: string }) => attachSession(spaceId, sessionId),
    onSuccess: async (_res, vars) => {
      await invalidateStudySpace(vars.spaceId)
      host.notify({ kind: 'success', message: t('menuAddedToSpace', { name: vars.spaceName }) })
    },
    onError: err => host.notifyError(err, t('unboundJoinFail')),
  })

  const detachMut = useMutation({
    mutationFn: ({ spaceId }: { spaceId: string; spaceName: string }) => detachSession(spaceId, sessionId),
    onSuccess: async (_res, vars) => {
      await invalidateStudySpace(vars.spaceId)
      host.notify({ kind: 'info', message: t('menuRemovedFromSpace', { name: vars.spaceName }) })
    },
    onError: err => host.notifyError(err, t('botUndoFail')),
  })

  const entry = mapQuery.data?.map?.[sessionId] ?? null
  const spaces = spacesQuery.data?.spaces ?? []
  const busy = attachMut.isPending || detachMut.isPending

  const stopRowClick = (e: React.SyntheticEvent) => {
    e.stopPropagation()
  }

  return (
    <span
      className="ss-session-slot"
      onClick={stopRowClick}
      onPointerDown={stopRowClick}
      onMouseDown={stopRowClick}
    >
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          {entry ? (
            <button
              className="ss-session-badge"
              type="button"
              title={`${t('badgeTitle', { name: entry.space_name })} · ${t('menuAddToSpace')}`}
              aria-label={`${t('badgeTitle', { name: entry.space_name })} · ${t('menuAddToSpace')}`}
            >
              <Codicon name="beaker" size="0.65rem" />
              <span className="ss-session-badge-name">{entry.space_name}</span>
            </button>
          ) : (
            <button
              className="ss-session-add-btn"
              type="button"
              title={t('menuAddToSpace')}
              aria-label={t('menuAddToSpace')}
            >
              <Codicon name="beaker" size="0.72rem" />
            </button>
          )}
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          side="right"
          sideOffset={6}
          className="ss-session-dropdown"
          onClick={stopRowClick}
          onPointerDown={stopRowClick}
        >
          <div className="ss-session-dropdown-header">{t('menuAddToSpace')}</div>

          {spacesQuery.isLoading && spaces.length === 0 ? (
            <div className="ss-session-dropdown-empty">{t('wikiLoading')}</div>
          ) : spaces.length === 0 ? (
            <div className="ss-session-dropdown-empty">{t('menuNoSpaces')}</div>
          ) : (
            spaces.map(sp => {
              const isCurrent = entry?.space_id === sp.space_id
              return (
                <DropdownMenuItem
                  key={sp.space_id}
                  disabled={busy}
                  onSelect={() => {
                    if (isCurrent) {
                      $selectedSpaceId.set(sp.space_id)
                      host.navigate('/study-spaces')
                      return
                    }
                    attachMut.mutate({ spaceId: sp.space_id, spaceName: sp.name })
                  }}
                >
                  <Codicon name="beaker" size="0.78rem" />
                  <span className="ss-session-dropdown-label">{sp.name}</span>
                  {isCurrent && (
                    <span className="ss-session-dropdown-check">
                      <Codicon name="check" size="0.76rem" />
                    </span>
                  )}
                </DropdownMenuItem>
              )
            })
          )}

          {entry && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => {
                  $selectedSpaceId.set(entry.space_id)
                  host.navigate('/study-spaces')
                }}
              >
                <Codicon name="link-external" size="0.78rem" />
                <span className="ss-session-dropdown-label">{t('menuOpenSpace', { name: entry.space_name })}</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                disabled={busy}
                onSelect={() => detachMut.mutate({ spaceId: entry.space_id, spaceName: entry.space_name })}
              >
                <Codicon name="close" size="0.78rem" />
                <span className="ss-session-dropdown-label">{t('menuRemoveFromSpace')}</span>
              </DropdownMenuItem>
            </>
          )}

          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => {
              $pendingCreateAttachSessionId.set(sessionId)
              $selectedSpaceId.set(null)
              host.navigate('/study-spaces')
            }}
          >
            <Codicon name="add" size="0.78rem" />
            <span className="ss-session-dropdown-label">{t('menuNewSpace')}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  )
}
