export interface StudySpace {
  space_id: string
  slug: string
  name: string
  description: string
  icon: string
  bot_persona: string
  auto_digest_enabled: boolean
  auto_evolve_skills: boolean
  idle_digest_delay_sec: number
  min_digest_turns: number
  current_rev: number
  status: 'active' | 'archived'
  created_at: string
  updated_at: string
  material_count?: number
  session_count?: number
  skill_count?: number
  pending_turns_total?: number
  active_digest_status?: 'idle' | 'queued' | 'running' | 'failed'
}

export interface StudySpaceSessionLink {
  space_id: string
  hermes_session_id: string
  title_override: string | null
  pinned: boolean
  last_digested_msg_count: number
  pending_user_turns: number
  last_activity_at: string
  last_digested_at: string | null
  digest_summary: string
  topic_tags: string[]
  created_at: string
  hermes_title?: string
  hermes_model?: string
  hermes_source?: string
  hermes_message_count?: number
}

export interface SessionSpaceMapEntry {
  space_id: string
  space_name: string
  space_icon: string
  pending_user_turns: number
  title_override: string | null
}

export interface AvailableHermesSession {
  id: string
  title: string | null
  model: string | null
  source: string | null
  message_count: number
  started_at: string | null
  last_activity_at: string | null
  bound_space?: SessionSpaceMapEntry | null
}

export interface MaterialOutlineItem {
  level: number
  title: string
  page: number
}

export interface StudyMaterial {
  material_id: string
  space_id: string
  original_name: string
  stored_rel_path: string
  kind: 'pdf' | 'image' | 'markdown' | 'code' | 'text' | 'other'
  mime: string
  size_bytes: number
  sha256: string
  page_count: number | null
  width_px: number | null
  height_px: number | null
  extract_status: string
  extract_error: string | null
  summary: string
  outline: MaterialOutlineItem[]
  extracted_rel_dir: string | null
  created_at: string
  updated_at: string
}

export interface MaterialPageResponse {
  material_id: string
  page: number
  page_count: number
  kind: string
  original_name: string
  anchor: string
  text: string
  data_url: string | null
  image_error: string | null
  cached_analysis: string | null
}

export interface PageAnalysisResponse {
  material_id: string
  page: number
  anchor: string
  analysis: string
  cached: boolean
  revision: StudyRevision | null
}

export interface WikiFileEntry {
  path: string
  kind: 'wiki' | 'skill'
  size_bytes: number
  updated_at: number
}

export interface StudySkill {
  space_id: string
  slug: string
  title: string
  description: string
  enabled: boolean
  current_rev: number
  promoted_skill_name: string | null
  promoted_at: string | null
  updated_at: string
}

export interface RevisionChange {
  path: string
  op: 'add' | 'modify' | 'delete'
  before_sha256: string | null
  after_sha256: string | null
  diff_preview: string
}

export interface StudyRevision {
  space_id: string
  rev_no: number
  parent_rev: number
  reverted_from_rev: number | null
  trigger_kind: string
  summary: string
  source_refs: Array<Record<string, unknown>>
  changes: RevisionChange[]
  created_at: string
}

export interface RevisionDiffResponse {
  revision: StudyRevision
  files: Array<{ path: string; op: string; diff: string }>
}

export interface DigestJob {
  job_id: string
  space_id: string
  trigger_kind: string
  status: string
  result_rev: number | null
  error_message: string | null
  created_at: string
  updated_at: string
}

export interface QuotePayload {
  text: string
  source_session_id?: string | null
  source_label?: string | null
  material_id?: string | null
  page?: number | null
}

export interface SpaceBotMessage {
  msg_id: string
  space_id: string
  role: 'user' | 'assistant'
  content: string
  quote: QuotePayload | null
  revision_no: number | null
  created_at: string
}

export interface SpaceDetailResponse {
  space: StudySpace
  sessions: StudySpaceSessionLink[]
  materials: StudyMaterial[]
  skills: StudySkill[]
  wiki_files: WikiFileEntry[]
  revisions: StudyRevision[]
  digest_jobs: DigestJob[]
}

export type RightPaneTab = 'materials' | 'wiki' | 'graph' | 'bot'
export type WikiSubTab = 'files' | 'skills' | 'revisions'

export type GraphNodeKind = 'wiki' | 'skill' | 'material' | 'session' | 'tag' | 'unresolved'
export type GraphEdgeKind = 'wikilink' | 'citation' | 'digest' | 'tag' | 'mention'

export type GraphNodeTarget =
  | { type: 'wiki'; path: string }
  | { type: 'skill'; path: string; slug: string }
  | { type: 'material'; material_id: string; page: number }
  | { type: 'session'; session_id: string }
  | { type: 'tag'; tag: string }
  | { type: 'create_wiki'; slug: string; title: string }

export interface SpaceGraphNode {
  id: string
  kind: GraphNodeKind
  label: string
  subtitle: string
  target: GraphNodeTarget
  degree: number
  meta: Record<string, unknown>
}

export interface SpaceGraphEdge {
  id: string
  source: string
  target: string
  kind: GraphEdgeKind
  weight: number
  label?: string
}

export interface SpaceGraphResponse {
  space_id: string
  space_name: string
  current_rev: number
  generated_at: string
  stats: {
    total_nodes: number
    total_edges: number
    counts_by_kind: Record<string, number>
  }
  nodes: SpaceGraphNode[]
  edges: SpaceGraphEdge[]
}
