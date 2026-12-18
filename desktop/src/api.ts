import { host, type PluginContext, queryClient, useValue } from '@hermes/plugin-sdk'
import type {
  AvailableHermesSession,
  MaterialPageResponse,
  PageAnalysisResponse,
  QuotePayload,
  RevisionDiffResponse,
  SessionSpaceMapEntry,
  SpaceBotMessage,
  SpaceDetailResponse,
  SpaceGraphResponse,
  StudyMaterial,
  StudyRevision,
  StudySkill,
  StudySpace,
  StudySpaceSessionLink,
  WikiFileEntry,
} from './types'

type RestFn = PluginContext['rest']

let boundRest: RestFn | null = null

export function bindApi(rest: RestFn): () => void {
  boundRest = rest
  return () => {
    boundRest = null
  }
}

function req<T>(path: string, opts?: Parameters<RestFn>[1]): Promise<T> {
  if (!boundRest) {
    return Promise.reject(new Error('Study Spaces API is not bound'))
  }
  return boundRest<T>(path, opts)
}

export function useStudyScope(): string {
  const conn = useValue(host.state.connectionId) ?? 'local'
  const profile = useValue(host.state.profile) || 'default'
  return `${conn}:${profile}`
}

export const studyKeys = {
  all: ['study-spaces'] as const,
  spaces: (scope: string, includeArchived = false) => ['study-spaces', scope, 'spaces', includeArchived] as const,
  sessionMap: (scope: string) => ['study-spaces', scope, 'session-map'] as const,
  availableSessions: (scope: string) => ['study-spaces', scope, 'available-sessions'] as const,
  detail: (scope: string, spaceId: string) => ['study-spaces', scope, 'detail', spaceId] as const,
  wiki: (scope: string, spaceId: string) => ['study-spaces', scope, 'wiki', spaceId] as const,
  wikiFile: (scope: string, spaceId: string, path: string) => ['study-spaces', scope, 'wiki-file', spaceId, path] as const,
  graph: (scope: string, spaceId: string) => ['study-spaces', scope, 'graph', spaceId] as const,
  revisions: (scope: string, spaceId: string) => ['study-spaces', scope, 'revisions', spaceId] as const,
  revisionDiff: (scope: string, spaceId: string, revNo: number) => ['study-spaces', scope, 'rev-diff', spaceId, revNo] as const,
  materialPage: (scope: string, spaceId: string, materialId: string, page: number) =>
    ['study-spaces', scope, 'material-page', spaceId, materialId, page] as const,
  botMessages: (scope: string, spaceId: string) => ['study-spaces', scope, 'bot-messages', spaceId] as const,
}

export async function invalidateStudySpace(_spaceId?: string | null): Promise<void> {
  await queryClient.invalidateQueries({ queryKey: studyKeys.all })
}

// ── Spaces & Sessions ────────────────────────────────────────────────────

export const listSpaces = (includeArchived = false) =>
  req<{ spaces: StudySpace[] }>(`/spaces?include_archived=${includeArchived ? 'true' : 'false'}`)

export const createSpace = (body: {
  name: string
  description?: string
  icon?: string
  bot_persona?: string
  auto_digest_enabled?: boolean
  auto_evolve_skills?: boolean
  idle_digest_delay_sec?: number
  min_digest_turns?: number
}) => req<{ space: StudySpace; revision: StudyRevision }>('/spaces', { method: 'POST', body })

export const getSpaceDetail = (spaceId: string) => req<SpaceDetailResponse>(`/spaces/${encodeURIComponent(spaceId)}`)

export const updateSpace = (spaceId: string, body: Partial<StudySpace>) =>
  req<{ space: StudySpace }>(`/spaces/${encodeURIComponent(spaceId)}`, { method: 'PATCH', body })

export const deleteSpace = (spaceId: string) =>
  req<{ deleted: boolean; space_id: string }>(`/spaces/${encodeURIComponent(spaceId)}`, { method: 'DELETE' })

export const getSessionSpaceMap = () => req<{ map: Record<string, SessionSpaceMapEntry> }>('/sessions/map')

export const getAvailableSessions = (limit = 40) =>
  req<{ sessions: AvailableHermesSession[] }>(`/sessions/available?limit=${limit}`)

export const attachSession = (spaceId: string, hermesSessionId: string, titleOverride?: string) =>
  req<{ session: StudySpaceSessionLink }>(`/spaces/${encodeURIComponent(spaceId)}/sessions/attach`, {
    method: 'POST',
    body: { hermes_session_id: hermesSessionId, title_override: titleOverride || null },
  })

export const updateSpaceSession = (
  spaceId: string,
  sessionId: string,
  body: { title_override?: string | null; clear_title_override?: boolean; pinned?: boolean }
) =>
  req<{ session: StudySpaceSessionLink }>(
    `/spaces/${encodeURIComponent(spaceId)}/sessions/${encodeURIComponent(sessionId)}`,
    { method: 'PATCH', body }
  )

export const detachSession = (spaceId: string, sessionId: string) =>
  req<{ detached: boolean }>(
    `/spaces/${encodeURIComponent(spaceId)}/sessions/${encodeURIComponent(sessionId)}`,
    { method: 'DELETE' }
  )

// ── Materials ────────────────────────────────────────────────────────────

export async function uploadMaterial(spaceId: string, file: File): Promise<{ material: StudyMaterial; revision: StudyRevision }> {
  const bytes = await file.arrayBuffer()
  return req<{ material: StudyMaterial; revision: StudyRevision }>(
    `/spaces/${encodeURIComponent(spaceId)}/materials`,
    {
      method: 'POST',
      upload: {
        filename: file.name,
        contentType: file.type || 'application/octet-stream',
        bytes,
      },
      timeoutMs: 120_000,
    }
  )
}

export const getMaterialPage = (spaceId: string, materialId: string, page: number) =>
  req<MaterialPageResponse>(
    `/spaces/${encodeURIComponent(spaceId)}/materials/${encodeURIComponent(materialId)}/page/${page}`,
    { timeoutMs: 60_000 }
  )

export const analyzeMaterialPage = (
  spaceId: string,
  materialId: string,
  page: number,
  body: { force?: boolean; prompt?: string; save_to_wiki?: boolean } = {}
) =>
  req<PageAnalysisResponse>(
    `/spaces/${encodeURIComponent(spaceId)}/materials/${encodeURIComponent(materialId)}/page/${page}/analyze`,
    { method: 'POST', body, timeoutMs: 150_000 }
  )

export const deleteMaterial = (spaceId: string, materialId: string) =>
  req<{ deleted: boolean }>(
    `/spaces/${encodeURIComponent(spaceId)}/materials/${encodeURIComponent(materialId)}`,
    { method: 'DELETE' }
  )

// ── Wiki, Skills & Revisions ─────────────────────────────────────────────

export const getWiki = (spaceId: string) =>
  req<{ space: StudySpace; files: WikiFileEntry[]; index_content: string; skills: StudySkill[] }>(
    `/spaces/${encodeURIComponent(spaceId)}/wiki`
  )

export const getSpaceGraph = (spaceId: string) =>
  req<SpaceGraphResponse>(`/spaces/${encodeURIComponent(spaceId)}/graph`)

export const readWikiFile = (spaceId: string, path: string) =>
  req<{ path: string; content: string }>(
    `/spaces/${encodeURIComponent(spaceId)}/wiki/file?path=${encodeURIComponent(path)}`
  )

export const saveWikiFile = (spaceId: string, body: { path: string; content: string; summary?: string }) =>
  req<{ path: string; revision: StudyRevision }>(
    `/spaces/${encodeURIComponent(spaceId)}/wiki/file`,
    { method: 'PUT', body }
  )

export const getRevisionDiff = (spaceId: string, revNo: number) =>
  req<RevisionDiffResponse>(`/spaces/${encodeURIComponent(spaceId)}/revisions/${revNo}/diff`)

export const revertRevision = (spaceId: string, revNo: number) =>
  req<{ revision: StudyRevision }>(`/spaces/${encodeURIComponent(spaceId)}/revisions/${revNo}/revert`, { method: 'POST' })

export const restoreRevision = (spaceId: string, revNo: number) =>
  req<{ revision: StudyRevision }>(`/spaces/${encodeURIComponent(spaceId)}/revisions/${revNo}/restore`, { method: 'POST' })

export const toggleSkill = (spaceId: string, slug: string, enabled: boolean) =>
  req<{ skill: StudySkill }>(
    `/spaces/${encodeURIComponent(spaceId)}/skills/${encodeURIComponent(slug)}`,
    { method: 'PATCH', body: { enabled } }
  )

export const promoteSkill = (spaceId: string, slug: string) =>
  req<{ skill: StudySkill; promoted_path: string; promoted_skill_name: string }>(
    `/spaces/${encodeURIComponent(spaceId)}/skills/${encodeURIComponent(slug)}/promote`,
    { method: 'POST' }
  )

// ── Space @Bot & Digest ──────────────────────────────────────────────────

export const getBotMessages = (spaceId: string) =>
  req<{ messages: SpaceBotMessage[] }>(`/spaces/${encodeURIComponent(spaceId)}/bot/messages`)

export const sendBotMessage = (spaceId: string, body: { message: string; quote?: QuotePayload | null }) =>
  req<{ user_message: SpaceBotMessage; assistant_message: SpaceBotMessage; revision: StudyRevision | null }>(
    `/spaces/${encodeURIComponent(spaceId)}/bot/chat`,
    { method: 'POST', body, timeoutMs: 150_000 }
  )

export const clearBotMessages = (spaceId: string) =>
  req<{ cleared: number }>(`/spaces/${encodeURIComponent(spaceId)}/bot/messages`, { method: 'DELETE' })

export const triggerDigest = (
  spaceId: string,
  body: { session_ids?: string[]; material_ids?: string[]; prompt?: string; immediate?: boolean } = {}
) =>
  req<{ job_id: string | null; space_id: string; status: string; summary?: string; revision?: StudyRevision | null }>(
    `/spaces/${encodeURIComponent(spaceId)}/digest`,
    { method: 'POST', body: { immediate: true, ...body }, timeoutMs: 180_000 }
  )
