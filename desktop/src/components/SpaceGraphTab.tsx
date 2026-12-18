import { Codicon, GlyphSpinner, host, useMutation, useQuery } from '@hermes/plugin-sdk'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getSpaceGraph, invalidateStudySpace, saveWikiFile, studyKeys, useStudyScope } from '../api'
import { useT } from '../i18n'
import {
  $focusedMaterialTarget,
  $focusedWikiPath,
  $rightPaneTab,
  $wikiSubTab,
  addBotQuote,
  requestBotFocus,
} from '../state'
import type { GraphNodeKind, SpaceGraphEdge, SpaceGraphNode } from '../types'

interface Props {
  spaceId: string
  spaceName: string
}

interface SimNode extends SpaceGraphNode {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  pinned?: boolean
}

interface SimEdge extends SpaceGraphEdge {
  sourceNode: SimNode
  targetNode: SimNode
}

interface ThemePalette {
  wiki: string
  skill: string
  material: string
  session: string
  tag: string
  unresolved: string
  textPrimary: string
  textSecondary: string
  textTertiary: string
  surface: string
  edge: string
  accent: string
  fontBody: string
}

const ALL_KINDS: GraphNodeKind[] = ['wiki', 'material', 'skill', 'session', 'tag', 'unresolved']

function hashString(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

function nodeRadiusFor(node: SpaceGraphNode): number {
  const deg = Math.max(0, node.degree || 0)
  if (node.kind === 'wiki' && node.meta?.is_index) {
    return 11 + Math.min(5, Math.sqrt(deg) * 1.4)
  }
  if (node.kind === 'wiki') return 6.5 + Math.min(6, Math.sqrt(deg) * 1.8)
  if (node.kind === 'skill') return 7 + Math.min(4.5, Math.sqrt(deg) * 1.4)
  if (node.kind === 'material') return 6.8 + Math.min(4.5, Math.sqrt(deg) * 1.4)
  if (node.kind === 'session') return 6 + Math.min(3.5, Math.sqrt(deg) * 1.2)
  if (node.kind === 'tag') return 5 + Math.min(3, Math.sqrt(deg) * 1.1)
  return 5.5
}

function readVar(cs: CSSStyleDeclaration, names: string[], fallback: string): string {
  for (const name of names) {
    const val = cs.getPropertyValue(name).trim()
    if (val) return val
  }
  return fallback
}

function readThemePalette(el: HTMLElement | null): ThemePalette {
  if (!el || typeof window === 'undefined') {
    return {
      wiki: 'currentColor',
      skill: 'currentColor',
      material: 'currentColor',
      session: 'currentColor',
      tag: 'currentColor',
      unresolved: 'currentColor',
      textPrimary: 'currentColor',
      textSecondary: 'currentColor',
      textTertiary: 'currentColor',
      surface: 'transparent',
      edge: 'currentColor',
      accent: 'currentColor',
      fontBody: 'sans-serif',
    }
  }
  const cs = window.getComputedStyle(el)
  const probe = document.createElement('span')
  probe.style.position = 'absolute'
  probe.style.visibility = 'hidden'
  probe.style.pointerEvents = 'none'
  el.appendChild(probe)

  const resolveColor = (cssExpr: string, fallback: string): string => {
    probe.style.color = ''
    probe.style.color = cssExpr
    const computed = window.getComputedStyle(probe).color
    return computed || fallback
  }

  const fallbackInk = cs.color || 'currentColor'
  const primary = resolveColor('var(--ui-text-primary, var(--dt-foreground))', fallbackInk)
  const secondary = resolveColor('var(--ui-text-secondary, var(--ui-text-primary))', primary)
  const tertiary = resolveColor('var(--ui-text-tertiary, var(--ui-text-secondary))', secondary)
  const accent = resolveColor('var(--ui-accent, var(--portal-text-brand, var(--ui-text-primary)))', primary)
  const skill = resolveColor('var(--ui-success, var(--ui-green, var(--portal-status-online, var(--ui-accent))))', accent)
  const material = resolveColor(
    'var(--ui-status-warning, var(--ui-orange, var(--portal-status-pending, var(--ui-accent))))',
    accent
  )
  const tag = resolveColor('var(--ui-purple, var(--ui-accent))', accent)
  const surface = resolveColor(
    'var(--portal-composer-fill, var(--portal-surface-elevated, var(--ui-bg-primary)))',
    cs.backgroundColor || 'transparent'
  )
  probe.remove()

  const fontBody = readVar(cs, ['--portal-font-body', '--dt-font-sans'], cs.fontFamily || 'sans-serif')
  return {
    wiki: accent,
    skill,
    material,
    session: secondary,
    tag,
    unresolved: tertiary,
    textPrimary: primary,
    textSecondary: secondary,
    textTertiary: tertiary,
    surface,
    edge: secondary,
    accent,
    fontBody,
  }
}

function colorForKind(palette: ThemePalette, kind: GraphNodeKind): string {
  switch (kind) {
    case 'wiki':
      return palette.wiki
    case 'skill':
      return palette.skill
    case 'material':
      return palette.material
    case 'session':
      return palette.session
    case 'tag':
      return palette.tag
    case 'unresolved':
      return palette.unresolved
  }
}

function truncateLabel(label: string, maxLen: number): string {
  if (label.length <= maxLen) return label
  return `${label.slice(0, maxLen - 1)}…`
}

export function SpaceGraphTab({ spaceId, spaceName }: Props) {
  const t = useT()
  const scope = useStudyScope()

  const graphQuery = useQuery({
    queryKey: studyKeys.graph(scope, spaceId),
    queryFn: () => getSpaceGraph(spaceId),
    staleTime: 15_000,
  })

  const createWikiMut = useMutation({
    mutationFn: ({ slug, title }: { slug: string; title: string }) => {
      const path = `wiki/${slug}.md`
      return saveWikiFile(spaceId, {
        path,
        content: `# ${title}\n\n`,
        summary: `Create ${path} from Knowledge Graph`,
      })
    },
    onSuccess: async res => {
      await invalidateStudySpace(spaceId)
      $focusedWikiPath.set(res.path)
      $wikiSubTab.set('files')
      $rightPaneTab.set('wiki')
      host.notify({ kind: 'success', message: t('wikiSaved', { path: res.path, rev: res.revision.rev_no }) })
    },
    onError: err => host.notifyError(err, t('wikiCreateFail')),
  })

  // Obsidian-style interactive controls
  const [search, setSearch] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [visibleKinds, setVisibleKinds] = useState<Record<GraphNodeKind, boolean>>({
    wiki: true,
    material: true,
    skill: true,
    session: true,
    tag: true,
    unresolved: true,
  })
  const [showOrphans, setShowOrphans] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [showArrows, setShowArrows] = useState(true)
  const [localDepth, setLocalDepth] = useState<0 | 1 | 2>(0) // 0 = global graph
  const [centerForce, setCenterForce] = useState(0.026)
  const [repelForce, setRepelForce] = useState(260)
  const [linkDistance, setLinkDistance] = useState(112)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [layoutTick, setLayoutTick] = useState(0)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const rawNodes = graphQuery.data?.nodes ?? []
  const rawEdges = graphQuery.data?.edges ?? []

  // Build adjacency map for neighborhood / local-graph queries
  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>()
    for (const n of rawNodes) map.set(n.id, new Set())
    for (const e of rawEdges) {
      map.get(e.source)?.add(e.target)
      map.get(e.target)?.add(e.source)
    }
    return map
  }, [rawNodes, rawEdges])

  // Compute filtered nodes & edges (respecting kind filters, orphans, and Obsidian Local Graph depth)
  const filteredGraph = useMemo(() => {
    let allowedIds: Set<string> | null = null
    if (localDepth > 0 && selectedId && adjacency.has(selectedId)) {
      allowedIds = new Set<string>([selectedId])
      let frontier = new Set<string>([selectedId])
      for (let step = 0; step < localDepth; step += 1) {
        const next = new Set<string>()
        for (const id of frontier) {
          for (const nb of adjacency.get(id) ?? []) {
            if (!allowedIds.has(nb)) {
              allowedIds.add(nb)
              next.add(nb)
            }
          }
        }
        frontier = next
      }
    }

    const candidates = rawNodes.filter(n => {
      if (!visibleKinds[n.kind]) return false
      if (allowedIds && !allowedIds.has(n.id)) return false
      return true
    })
    const candSet = new Set(candidates.map(n => n.id))
    const edges = rawEdges.filter(e => candSet.has(e.source) && candSet.has(e.target))

    if (showOrphans) {
      return { nodes: candidates, edges }
    }
    const connected = new Set<string>()
    for (const e of edges) {
      connected.add(e.source)
      connected.add(e.target)
    }
    const nonOrphans = candidates.filter(n => connected.has(n.id) || n.id === selectedId)
    return { nodes: nonOrphans, edges }
  }, [rawNodes, rawEdges, visibleKinds, showOrphans, localDepth, selectedId, adjacency])

  const searchQuery = search.trim().toLowerCase()
  const searchMatchIds = useMemo(() => {
    if (!searchQuery) return null
    const matched = new Set<string>()
    for (const n of filteredGraph.nodes) {
      if (n.label.toLowerCase().includes(searchQuery) || n.subtitle.toLowerCase().includes(searchQuery)) {
        matched.add(n.id)
      }
    }
    return matched
  }, [filteredGraph.nodes, searchQuery])

  // Mutable simulation & camera state (kept in refs for zero-re-render 60fps canvas animation)
  const simNodesRef = useRef<SimNode[]>([])
  const simEdgesRef = useRef<SimEdge[]>([])
  const nodeByIdRef = useRef<Map<string, SimNode>>(new Map())
  const alphaRef = useRef(1)
  const cameraRef = useRef({ x: 0, y: 0, scale: 1, targetX: null as number | null, targetY: null as number | null })
  const paletteRef = useRef<ThemePalette>(readThemePalette(null))
  const sizeRef = useRef({ width: 800, height: 540, dpr: 1 })
  const wakeRef = useRef<() => void>(() => {})

  const stateMirrorRef = useRef({
    hoveredId: null as string | null,
    selectedId: null as string | null,
    searchMatchIds: null as Set<string> | null,
    showLabels: true,
    showArrows: true,
    centerForce: 0.026,
    repelForce: 260,
    linkDistance: 112,
  })
  stateMirrorRef.current = {
    hoveredId,
    selectedId,
    searchMatchIds,
    showLabels,
    showArrows,
    centerForce,
    repelForce,
    linkDistance,
  }

  // Re-build simulation nodes while preserving existing positions on incremental filter changes
  useEffect(() => {
    const prevPos = new Map<string, { x: number; y: number; vx: number; vy: number }>()
    if (layoutTick === 0) {
      for (const old of simNodesRef.current) {
        prevPos.set(old.id, { x: old.x, y: old.y, vx: old.vx, vy: old.vy })
      }
    }

    const kindRadiusBand: Record<GraphNodeKind, number> = {
      wiki: 85,
      skill: 155,
      material: 165,
      session: 210,
      tag: 235,
      unresolved: 190,
    }

    const simNodes: SimNode[] = filteredGraph.nodes.map((node, idx) => {
      const preserved = prevPos.get(node.id)
      const radius = nodeRadiusFor(node)
      if (preserved) {
        return { ...node, x: preserved.x, y: preserved.y, vx: preserved.vx, vy: preserved.vy, radius }
      }
      if (node.kind === 'wiki' && node.meta?.is_index) {
        return { ...node, x: 0, y: 0, vx: 0, vy: 0, radius }
      }
      const angle = hashString(`${node.id}:${layoutTick}`) * Math.PI * 2 + idx * 0.61803398875
      const band = kindRadiusBand[node.kind] * (0.72 + hashString(`r:${node.id}:${layoutTick}`) * 0.56)
      return {
        ...node,
        x: Math.cos(angle) * band,
        y: Math.sin(angle) * band,
        vx: 0,
        vy: 0,
        radius,
      }
    })

    const map = new Map<string, SimNode>()
    for (const n of simNodes) map.set(n.id, n)

    const simEdges: SimEdge[] = []
    for (const e of filteredGraph.edges) {
      const s = map.get(e.source)
      const d = map.get(e.target)
      if (s && d) {
        simEdges.push({ ...e, sourceNode: s, targetNode: d })
      }
    }

    simNodesRef.current = simNodes
    simEdgesRef.current = simEdges
    nodeByIdRef.current = map
    alphaRef.current = 1
    wakeRef.current()
  }, [filteredGraph, layoutTick])

  // Clear selection if selected node vanished across spaces
  useEffect(() => {
    setSelectedId(null)
    setHoveredId(null)
    setLocalDepth(0)
    cameraRef.current = { x: 0, y: 0, scale: 1, targetX: null, targetY: null }
  }, [spaceId])

  // Reheat physics smoothly when forces change
  useEffect(() => {
    alphaRef.current = Math.max(alphaRef.current, 0.55)
    wakeRef.current()
  }, [centerForce, repelForce, linkDistance])

  // Wake canvas render when visual toggles / highlight change
  useEffect(() => {
    wakeRef.current()
  }, [hoveredId, selectedId, searchMatchIds, showLabels, showArrows])

  const fitView = useCallback(() => {
    const nodes = simNodesRef.current
    const { width, height } = sizeRef.current
    if (!nodes.length || width < 40 || height < 40) {
      cameraRef.current = { x: 0, y: 0, scale: 1, targetX: null, targetY: null }
      wakeRef.current()
      return
    }
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (const n of nodes) {
      if (n.x < minX) minX = n.x
      if (n.x > maxX) maxX = n.x
      if (n.y < minY) minY = n.y
      if (n.y > maxY) maxY = n.y
    }
    const spanX = Math.max(120, maxX - minX + 120)
    const spanY = Math.max(120, maxY - minY + 120)
    const nextScale = Math.max(0.42, Math.min(1.65, Math.min((width - 80) / spanX, (height - 80) / spanY)))
    cameraRef.current = {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      scale: nextScale,
      targetX: null,
      targetY: null,
    }
    wakeRef.current()
  }, [])

  const flyToNode = useCallback((nodeId: string) => {
    const target = nodeByIdRef.current.get(nodeId)
    if (!target) return
    cameraRef.current.targetX = target.x
    cameraRef.current.targetY = target.y
    if (cameraRef.current.scale < 0.95) {
      cameraRef.current.scale = 1.05
    }
    wakeRef.current()
  }, [])

  const openNodeTarget = useCallback(
    (node: SpaceGraphNode) => {
      const tgt = node.target
      if (tgt.type === 'wiki' || tgt.type === 'skill') {
        $focusedWikiPath.set(tgt.path)
        $wikiSubTab.set('files')
        $rightPaneTab.set('wiki')
        return
      }
      if (tgt.type === 'material') {
        $focusedMaterialTarget.set({ materialId: tgt.material_id, page: tgt.page || 1 })
        $rightPaneTab.set('materials')
        return
      }
      if (tgt.type === 'session') {
        void host.openSession(tgt.session_id)
        return
      }
      if (tgt.type === 'create_wiki') {
        createWikiMut.mutate({ slug: tgt.slug, title: tgt.title })
        return
      }
      if (tgt.type === 'tag') {
        setSelectedId(node.id)
        setLocalDepth(1)
        flyToNode(node.id)
      }
    },
    [createWikiMut, flyToNode]
  )

  const askBotAboutNode = useCallback(
    (node: SpaceGraphNode) => {
      const kindLabel = t(`graphKind_${node.kind}`)
      const summary = node.subtitle ? `\n${node.subtitle}` : ''
      addBotQuote({
        text: `[${kindLabel}] ${node.label}${summary}`,
        source_label: `${t('graphTitle')} · ${node.label}`,
      })
      $rightPaneTab.set('bot')
      requestBotFocus('full')
    },
    [t]
  )

  // Observe theme & container size + run 60fps Canvas physics & drawing loop
  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    let themeRafId: number | null = null
    const syncThemeNow = () => {
      paletteRef.current = readThemePalette(container)
      wakeRef.current()
    }
    const scheduleThemeSync = () => {
      if (themeRafId !== null) return
      themeRafId = window.requestAnimationFrame(() => {
        themeRafId = null
        syncThemeNow()
      })
    }
    syncThemeNow()

    const mo = new MutationObserver(scheduleThemeSync)
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-shell', 'data-theme', 'data-color-scheme'],
    })

    const syncSize = () => {
      const rect = container.getBoundingClientRect()
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      const width = Math.max(100, Math.floor(rect.width))
      const height = Math.max(100, Math.floor(rect.height))
      sizeRef.current = { width, height, dpr }
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      wakeRef.current()
    }
    syncSize()
    const ro = new ResizeObserver(syncSize)
    ro.observe(container)

    let rafId: number | null = null
    let destroyed = false

    const stepPhysics = () => {
      const nodes = simNodesRef.current
      const edges = simEdgesRef.current
      const alpha = alphaRef.current
      if (alpha < 0.0025 || nodes.length === 0) return false

      const { centerForce: cForce, repelForce: rForce, linkDistance: lDist } = stateMirrorRef.current
      const nCount = nodes.length

      // 1. Center gravity
      for (let i = 0; i < nCount; i += 1) {
        const n = nodes[i]
        if (n.pinned) continue
        n.vx += -n.x * cForce * alpha
        n.vy += -n.y * cForce * alpha
      }

      // 2. Pairwise repulsion + soft collision separation
      for (let i = 0; i < nCount; i += 1) {
        const a = nodes[i]
        for (let j = i + 1; j < nCount; j += 1) {
          const b = nodes[j]
          let dx = b.x - a.x
          let dy = b.y - a.y
          let distSq = dx * dx + dy * dy
          if (distSq < 0.01) {
            dx = (hashString(`${a.id}${j}`) - 0.5) * 2
            dy = (hashString(`${b.id}${i}`) - 0.5) * 2
            distSq = dx * dx + dy * dy + 1
          }
          const dist = Math.sqrt(distSq)
          const rep = (rForce * alpha) / (distSq + 72)
          const minDist = a.radius + b.radius + 14
          const col = dist < minDist ? ((minDist - dist) / dist) * 0.28 : 0
          const fx = (dx / dist) * (rep * dist + col * dist)
          const fy = (dy / dist) * (rep * dist + col * dist)
          if (!a.pinned) {
            a.vx -= fx
            a.vy -= fy
          }
          if (!b.pinned) {
            b.vx += fx
            b.vy += fy
          }
        }
      }

      // 3. Spring link attraction
      for (let i = 0; i < edges.length; i += 1) {
        const e = edges[i]
        const a = e.sourceNode
        const b = e.targetNode
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.001
        const targetLen =
          e.kind === 'wikilink'
            ? lDist * 0.92
            : e.kind === 'citation'
              ? lDist * 1.02
              : e.kind === 'tag'
                ? lDist * 1.15
                : lDist * 1.08
        const strength = (e.kind === 'wikilink' ? 0.068 : 0.048) * alpha
        const force = (dist - targetLen) * strength
        const fx = (dx / dist) * force
        const fy = (dy / dist) * force
        if (!a.pinned) {
          a.vx += fx
          a.vy += fy
        }
        if (!b.pinned) {
          b.vx -= fx
          b.vy -= fy
        }
      }

      // 4. Integrate with smooth damping
      const damping = 0.84
      const maxSpeed = 24
      for (let i = 0; i < nCount; i += 1) {
        const n = nodes[i]
        if (n.pinned) {
          n.vx = 0
          n.vy = 0
          continue
        }
        n.vx *= damping
        n.vy *= damping
        const spd = Math.hypot(n.vx, n.vy)
        if (spd > maxSpeed) {
          n.vx = (n.vx / spd) * maxSpeed
          n.vy = (n.vy / spd) * maxSpeed
        }
        n.x += n.vx
        n.y += n.vy
      }

      alphaRef.current = alpha * 0.986
      return alphaRef.current >= 0.0025
    }

    const draw = () => {
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const { width, height, dpr } = sizeRef.current
      const pal = paletteRef.current
      const cam = cameraRef.current
      const nodes = simNodesRef.current
      const edges = simEdgesRef.current
      const { hoveredId: hId, selectedId: sId, searchMatchIds: sMatches, showLabels: labelsOn, showArrows: arrowsOn } =
        stateMirrorRef.current

      // Smooth camera fly-to easing
      let cameraMoving = false
      if (cam.targetX !== null && cam.targetY !== null) {
        const dx = cam.targetX - cam.x
        const dy = cam.targetY - cam.y
        if (Math.hypot(dx, dy) < 0.8) {
          cam.x = cam.targetX
          cam.y = cam.targetY
          cam.targetX = null
          cam.targetY = null
        } else {
          cam.x += dx * 0.16
          cam.y += dy * 0.16
          cameraMoving = true
        }
      }

      ctx.save()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      // 1. Subtle crisp Obsidian dot-grid background
      const gridStep = 30 * cam.scale
      if (gridStep >= 14) {
        const offsetX = ((width / 2 - cam.x * cam.scale) % gridStep + gridStep) % gridStep
        const offsetY = ((height / 2 - cam.y * cam.scale) % gridStep + gridStep) % gridStep
        ctx.fillStyle = pal.textTertiary
        ctx.globalAlpha = Math.min(0.2, Math.max(0.08, (gridStep - 14) / 140))
        for (let gx = offsetX; gx < width; gx += gridStep) {
          for (let gy = offsetY; gy < height; gy += gridStep) {
            ctx.beginPath()
            ctx.arc(Math.round(gx), Math.round(gy), 0.85, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }

      // Compute spotlight neighborhood (hovered takes precedence over selected)
      const focusId = hId ?? sId
      const focusNeighbors = new Set<string>()
      if (focusId) {
        focusNeighbors.add(focusId)
        for (const e of edges) {
          if (e.source === focusId) focusNeighbors.add(e.target)
          else if (e.target === focusId) focusNeighbors.add(e.source)
        }
      }

      const toScreenX = (wx: number) => width / 2 + (wx - cam.x) * cam.scale
      const toScreenY = (wy: number) => height / 2 + (wy - cam.y) * cam.scale

      // 2. Draw crisp, high-legibility edges
      for (let i = 0; i < edges.length; i += 1) {
        const e = edges[i]
        const sx = toScreenX(e.sourceNode.x)
        const sy = toScreenY(e.sourceNode.y)
        const tx = toScreenX(e.targetNode.x)
        const ty = toScreenY(e.targetNode.y)

        const isFocusedEdge = Boolean(focusId && (e.source === focusId || e.target === focusId))
        const isSearchDimmed = Boolean(sMatches && !sMatches.has(e.source) && !sMatches.has(e.target))

        ctx.beginPath()
        ctx.moveTo(sx, sy)
        ctx.lineTo(tx, ty)

        if (isFocusedEdge) {
          ctx.strokeStyle = pal.accent
          ctx.lineWidth = Math.min(2.6, (1.5 + Math.log2(e.weight + 1) * 0.4) * Math.min(1.25, cam.scale))
          ctx.globalAlpha = 0.95
        } else if (focusId || isSearchDimmed) {
          ctx.strokeStyle = pal.edge
          ctx.lineWidth = 1
          ctx.globalAlpha = 0.14
        } else {
          ctx.strokeStyle = pal.edge
          ctx.lineWidth = Math.min(1.9, 1.25 + Math.log2(e.weight + 1) * 0.22)
          ctx.globalAlpha = e.kind === 'wikilink' ? 0.52 : e.kind === 'citation' ? 0.46 : 0.34
        }

        if (e.kind === 'digest' || e.kind === 'tag' || e.kind === 'mention') {
          ctx.setLineDash([4, 3.5])
        } else {
          ctx.setLineDash([])
        }
        ctx.stroke()
        ctx.setLineDash([])

        // Optional Obsidian directional chevron arrowhead
        if (arrowsOn && (isFocusedEdge || (!focusId && cam.scale >= 0.65))) {
          const dx = tx - sx
          const dy = ty - sy
          const len = Math.hypot(dx, dy)
          const targetR = e.targetNode.radius * Math.pow(cam.scale, 0.72) + 4
          if (len > targetR + 14) {
            const ux = dx / len
            const uy = dy / len
            const tipX = tx - ux * targetR
            const tipY = ty - uy * targetR
            const arrowSize = isFocusedEdge ? 7 : 5.6
            ctx.beginPath()
            ctx.moveTo(tipX, tipY)
            ctx.lineTo(tipX - ux * arrowSize - uy * (arrowSize * 0.48), tipY - uy * arrowSize + ux * (arrowSize * 0.48))
            ctx.lineTo(tipX - ux * arrowSize + uy * (arrowSize * 0.48), tipY - uy * arrowSize - ux * (arrowSize * 0.48))
            ctx.closePath()
            ctx.fillStyle = isFocusedEdge ? pal.accent : pal.edge
            ctx.globalAlpha = isFocusedEdge ? 0.96 : 0.55
            ctx.fill()
          }
        }
      }

      // 3. Draw crisp, high-contrast nodes with clean surface cutout ring
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i]
        const sx = toScreenX(n.x)
        const sy = toScreenY(n.y)
        const r = Math.max(4, n.radius * Math.pow(cam.scale, 0.72))
        const baseColor = colorForKind(pal, n.kind)

        const isFocused = n.id === focusId
        const isSelected = n.id === sId
        const isNeighbor = Boolean(focusId && focusNeighbors.has(n.id))
        const isSearchHit = Boolean(sMatches && sMatches.has(n.id))
        const isDimmed = Boolean((focusId && !isNeighbor) || (sMatches && !isSearchHit && !isFocused && !isSelected))

        // Radiant Obsidian halo for hovered / selected / search hit / hub
        if ((isFocused || isSelected || isSearchHit || (n.meta?.is_index && !isDimmed)) && !isDimmed) {
          ctx.beginPath()
          ctx.arc(sx, sy, r + (isFocused || isSelected ? 7.5 : 5), 0, Math.PI * 2)
          ctx.fillStyle = baseColor
          ctx.globalAlpha = isFocused || isSelected ? 0.2 : 0.12
          ctx.fill()
        }

        // Clean cutout ring separating edges from node dots
        if (!isDimmed) {
          ctx.beginPath()
          ctx.arc(sx, sy, r + 1.6, 0, Math.PI * 2)
          ctx.fillStyle = pal.surface
          ctx.globalAlpha = 0.96
          ctx.fill()
        }

        ctx.beginPath()
        ctx.arc(sx, sy, r, 0, Math.PI * 2)

        if (n.kind === 'unresolved') {
          ctx.fillStyle = pal.surface
          ctx.globalAlpha = isDimmed ? 0.16 : 1
          ctx.fill()
          ctx.strokeStyle = baseColor
          ctx.lineWidth = 1.6
          ctx.setLineDash([3, 2.5])
          ctx.globalAlpha = isDimmed ? 0.2 : 0.95
          ctx.stroke()
          ctx.setLineDash([])
        } else if (n.kind === 'tag') {
          ctx.fillStyle = pal.surface
          ctx.globalAlpha = isDimmed ? 0.16 : 1
          ctx.fill()
          ctx.strokeStyle = baseColor
          ctx.lineWidth = isFocused || isSelected ? 2.5 : 2
          ctx.globalAlpha = isDimmed ? 0.2 : 1
          ctx.stroke()
        } else {
          ctx.fillStyle = baseColor
          ctx.globalAlpha = isDimmed ? 0.18 : 1
          ctx.fill()

          // Crisp ring for INDEX hub or focused/selected node
          if (n.meta?.is_index || isFocused || isSelected || isSearchHit) {
            ctx.beginPath()
            ctx.arc(sx, sy, r + 2.4, 0, Math.PI * 2)
            ctx.strokeStyle = isFocused || isSelected || isSearchHit ? pal.textPrimary : baseColor
            ctx.lineWidth = isFocused || isSelected ? 1.8 : 1.3
            ctx.globalAlpha = isDimmed ? 0.16 : isFocused || isSelected ? 0.92 : 0.65
            ctx.stroke()
          }
        }
      }

      // 4. Razor-sharp pixel-snapped Obsidian labels with surface cutout halo
      if (labelsOn) {
        const fontSize = Math.round(Math.max(11.5, Math.min(14, 12.5 * Math.pow(cam.scale, 0.25))))
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        ctx.lineJoin = 'round'

        for (let i = 0; i < nodes.length; i += 1) {
          const n = nodes[i]
          const isFocused = n.id === focusId
          const isSelected = n.id === sId
          const isNeighbor = Boolean(focusId && focusNeighbors.has(n.id))
          const isSearchHit = Boolean(sMatches && sMatches.has(n.id))
          const isHub = Boolean(n.meta?.is_index) || n.degree >= 2

          let labelAlpha = 0
          if (isFocused || isSelected || isSearchHit) {
            labelAlpha = 1
          } else if (focusId) {
            labelAlpha = isNeighbor ? 0.96 : 0.14
          } else if (sMatches) {
            labelAlpha = 0.18
          } else if (isHub) {
            labelAlpha = cam.scale >= 0.42 ? 1 : 0.72
          } else {
            labelAlpha = Math.max(0, Math.min(0.94, (cam.scale - 0.46) * 2.1))
          }

          if (labelAlpha < 0.08) continue

          const sx = Math.round(toScreenX(n.x))
          const r = Math.max(4, n.radius * Math.pow(cam.scale, 0.72))
          const sy = Math.round(toScreenY(n.y) + r + 6)
          const text = truncateLabel(n.label, isFocused || isSelected ? 34 : 24)

          ctx.font = `${isFocused || isSelected || n.meta?.is_index ? 600 : 500} ${fontSize}px ${pal.fontBody}`
          // Subtle surface halo keeps CJK & Latin glyphs crystal-clear over edges
          ctx.lineWidth = 3.2
          ctx.strokeStyle = pal.surface
          ctx.globalAlpha = labelAlpha * 0.92
          ctx.strokeText(text, sx, sy)

          ctx.fillStyle = pal.textPrimary
          ctx.globalAlpha = labelAlpha
          ctx.fillText(text, sx, sy)
        }
      }

      ctx.restore()
      return cameraMoving
    }

    const tick = () => {
      if (destroyed) return
      rafId = null
      const simActive = stepPhysics()
      const camActive = draw()
      if (simActive || camActive) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    wakeRef.current = () => {
      if (destroyed || rafId !== null) return
      rafId = window.requestAnimationFrame(tick)
    }
    wakeRef.current()

    return () => {
      destroyed = true
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      if (themeRafId !== null) window.cancelAnimationFrame(themeRafId)
      mo.disconnect()
      ro.disconnect()
    }
  }, [])

  // Pointer interactions: drag node, pan canvas, wheel zoom, hover, click & double-click
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      const sx = clientX - rect.left
      const sy = clientY - rect.top
      const { width, height } = sizeRef.current
      const cam = cameraRef.current
      return {
        sx,
        sy,
        wx: cam.x + (sx - width / 2) / cam.scale,
        wy: cam.y + (sy - height / 2) / cam.scale,
      }
    }

    const hitTest = (wx: number, wy: number): SimNode | null => {
      const nodes = simNodesRef.current
      const cam = cameraRef.current
      const pad = 7 / cam.scale
      for (let i = nodes.length - 1; i >= 0; i -= 1) {
        const n = nodes[i]
        const hitR = n.radius + pad
        const dx = wx - n.x
        const dy = wy - n.y
        if (dx * dx + dy * dy <= hitR * hitR) return n
      }
      return null
    }

    let mode: 'none' | 'pan' | 'drag-node' = 'none'
    let draggedNode: SimNode | null = null
    let downX = 0
    let downY = 0
    let startCamX = 0
    let startCamY = 0
    let movedDist = 0
    let lastClickId: string | null = null
    let lastClickAt = 0

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      const pt = screenToWorld(e.clientX, e.clientY)
      downX = e.clientX
      downY = e.clientY
      movedDist = 0
      cameraRef.current.targetX = null
      cameraRef.current.targetY = null

      const hit = hitTest(pt.wx, pt.wy)
      if (hit) {
        mode = 'drag-node'
        draggedNode = hit
        hit.pinned = true
        alphaRef.current = Math.max(alphaRef.current, 0.4)
        wakeRef.current()
      } else {
        mode = 'pan'
        startCamX = cameraRef.current.x
        startCamY = cameraRef.current.y
        canvas.style.cursor = 'grabbing'
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      const pt = screenToWorld(e.clientX, e.clientY)
      if (mode === 'drag-node' && draggedNode) {
        movedDist = Math.max(movedDist, Math.hypot(e.clientX - downX, e.clientY - downY))
        draggedNode.x = pt.wx
        draggedNode.y = pt.wy
        alphaRef.current = Math.max(alphaRef.current, 0.35)
        wakeRef.current()
        return
      }
      if (mode === 'pan') {
        const dx = e.clientX - downX
        const dy = e.clientY - downY
        movedDist = Math.max(movedDist, Math.hypot(dx, dy))
        cameraRef.current.x = startCamX - dx / cameraRef.current.scale
        cameraRef.current.y = startCamY - dy / cameraRef.current.scale
        wakeRef.current()
        return
      }
      const hit = hitTest(pt.wx, pt.wy)
      const nextHover = hit ? hit.id : null
      canvas.style.cursor = hit ? 'pointer' : 'grab'
      if (nextHover !== stateMirrorRef.current.hoveredId) {
        setHoveredId(nextHover)
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId)
      }
      const wasClick = movedDist < 5
      if (mode === 'drag-node' && draggedNode) {
        const clickedNode = draggedNode
        draggedNode.pinned = false
        draggedNode = null
        if (wasClick) {
          const now = Date.now()
          if (lastClickId === clickedNode.id && now - lastClickAt < 340) {
            lastClickId = null
            openNodeTarget(clickedNode)
          } else {
            lastClickId = clickedNode.id
            lastClickAt = now
            setSelectedId(clickedNode.id)
          }
        }
      } else if (mode === 'pan' && wasClick) {
        setSelectedId(null)
        setLocalDepth(0)
      }
      mode = 'none'
      canvas.style.cursor = stateMirrorRef.current.hoveredId ? 'pointer' : 'grab'
      wakeRef.current()
    }

    const onPointerLeave = () => {
      if (mode === 'none' && stateMirrorRef.current.hoveredId !== null) {
        setHoveredId(null)
      }
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const pt = screenToWorld(e.clientX, e.clientY)
      const cam = cameraRef.current
      cam.targetX = null
      cam.targetY = null
      const factor = Math.exp(-e.deltaY * 0.0014)
      const nextScale = Math.max(0.3, Math.min(3.2, cam.scale * factor))
      const { width, height } = sizeRef.current
      cam.x = pt.wx - (pt.sx - width / 2) / nextScale
      cam.y = pt.wy - (pt.sy - height / 2) / nextScale
      cam.scale = nextScale
      wakeRef.current()
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    canvas.addEventListener('pointerleave', onPointerLeave)
    canvas.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      canvas.removeEventListener('pointerleave', onPointerLeave)
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [openNodeTarget])

  const selectedNode = useMemo(
    () => (selectedId ? rawNodes.find(n => n.id === selectedId) ?? null : null),
    [rawNodes, selectedId]
  )

  const selectedNeighbors = useMemo(() => {
    if (!selectedNode) return []
    const ids = adjacency.get(selectedNode.id)
    if (!ids || ids.size === 0) return []
    const byId = new Map(rawNodes.map(n => [n.id, n]))
    return Array.from(ids)
      .map(id => byId.get(id))
      .filter((n): n is SpaceGraphNode => Boolean(n))
      .sort((a, b) => b.degree - a.degree)
  }, [selectedNode, adjacency, rawNodes])

  const zoomBy = (factor: number) => {
    const cam = cameraRef.current
    cam.scale = Math.max(0.3, Math.min(3.2, cam.scale * factor))
    wakeRef.current()
  }

  const toggleKind = (kind: GraphNodeKind) => {
    setVisibleKinds(prev => ({ ...prev, [kind]: !prev[kind] }))
  }

  const openActionLabel = (node: SpaceGraphNode): string => {
    switch (node.target.type) {
      case 'wiki':
        return t('graphOpenWiki')
      case 'skill':
        return t('graphOpenSkill')
      case 'material':
        return t('graphOpenMaterial')
      case 'session':
        return t('graphOpenSession')
      case 'create_wiki':
        return t('graphCreateNote')
      case 'tag':
        return t('graphFilterLocal')
    }
  }

  return (
    <div className="ss-root ss-graph-shell" ref={containerRef}>
      <canvas className="ss-graph-canvas" ref={canvasRef} />

      {graphQuery.isLoading && rawNodes.length === 0 && (
        <div className="ss-graph-center-state">
          <GlyphSpinner />
          <span className="ss-muted">{t('graphLoading')}</span>
        </div>
      )}

      {!graphQuery.isLoading && rawNodes.length === 0 && (
        <div className="ss-graph-center-state">
          <div className="ss-box ss-muted" style={{ maxWidth: 360, textAlign: 'center', padding: 20 }}>
            {t('graphEmpty', { name: spaceName })}
          </div>
        </div>
      )}

      {/* Top-Left Obsidian Search Bar */}
      <div className="ss-graph-hud-tl">
        <div className="ss-graph-search">
          <Codicon name="search" size="0.8rem" />
          <input
            className="ss-graph-search-input"
            placeholder={t('graphSearchPlaceholder')}
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && searchMatchIds && searchMatchIds.size > 0) {
                const firstId = Array.from(searchMatchIds)[0]
                setSelectedId(firstId)
                flyToNode(firstId)
              } else if (e.key === 'Escape') {
                setSearch('')
              }
            }}
          />
          {search && (
            <button
              className="ss-btn ss-btn--icon-sm"
              title={t('close')}
              onClick={() => setSearch('')}
              type="button"
            >
              <Codicon name="close" size="0.72rem" />
            </button>
          )}
        </div>

        {localDepth > 0 && selectedNode && (
          <button
            className="ss-btn ss-btn--sm ss-btn--active"
            onClick={() => setLocalDepth(0)}
            title={t('graphExitLocal')}
            type="button"
          >
            <span>
              {t('graphLocalBadge', { depth: localDepth, name: truncateLabel(selectedNode.label, 14) })}
            </span>
            <Codicon name="close" size="0.72rem" />
          </button>
        )}
      </div>

      {/* Top-Right Controls & Collapsible Obsidian Graph Settings Drawer */}
      <div className="ss-graph-hud-tr">
        <div className="ss-graph-toolbar">
          <button
            className="ss-btn ss-btn--icon"
            title={t('graphZoomIn')}
            onClick={() => zoomBy(1.22)}
            type="button"
          >
            <Codicon name="add" size="0.8rem" />
          </button>
          <button
            className="ss-btn ss-btn--icon"
            title={t('graphZoomOut')}
            onClick={() => zoomBy(0.82)}
            type="button"
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3.5 8h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <button
            className="ss-btn ss-btn--icon"
            title={t('graphFitView')}
            onClick={fitView}
            type="button"
          >
            <Codicon name="screen-full" size="0.78rem" />
          </button>
          <button
            className="ss-btn ss-btn--icon"
            title={t('graphRelayout')}
            onClick={() => setLayoutTick(v => v + 1)}
            type="button"
          >
            <Codicon name="refresh" size="0.78rem" />
          </button>
          <div className="ss-graph-toolbar-sep" />
          <button
            className={`ss-btn ss-btn--sm${settingsOpen ? ' ss-btn--active' : ''}`}
            onClick={() => setSettingsOpen(v => !v)}
            type="button"
          >
            <Codicon name="settings-gear" size="0.78rem" />
            {t('graphSettings')}
          </button>
        </div>

        {settingsOpen && (
          <div className="ss-graph-drawer">
            <div className="ss-graph-drawer-sec">
              <div className="ss-graph-drawer-title">{t('graphFilters')}</div>
              <div className="ss-graph-chip-grid">
                {ALL_KINDS.map(kind => {
                  const count = graphQuery.data?.stats.counts_by_kind?.[kind] ?? 0
                  const active = visibleKinds[kind]
                  return (
                    <button
                      key={kind}
                      className={`ss-graph-filter-chip${active ? ' ss-graph-filter-chip--on' : ''}`}
                      onClick={() => toggleKind(kind)}
                      type="button"
                    >
                      <span className={`ss-graph-dot ss-graph-dot--${kind}`} />
                      <span>{t(`graphKind_${kind}`)}</span>
                      <span className="ss-graph-chip-count">{count}</span>
                    </button>
                  )
                })}
              </div>
              <label className="ss-graph-toggle-row">
                <span>{t('graphShowOrphans')}</span>
                <input type="checkbox" checked={showOrphans} onChange={e => setShowOrphans(e.target.checked)} />
              </label>
            </div>

            <div className="ss-graph-drawer-sec">
              <div className="ss-graph-drawer-title">{t('graphDisplay')}</div>
              <label className="ss-graph-toggle-row">
                <span>{t('graphShowLabels')}</span>
                <input type="checkbox" checked={showLabels} onChange={e => setShowLabels(e.target.checked)} />
              </label>
              <label className="ss-graph-toggle-row">
                <span>{t('graphShowArrows')}</span>
                <input type="checkbox" checked={showArrows} onChange={e => setShowArrows(e.target.checked)} />
              </label>
            </div>

            <div className="ss-graph-drawer-sec">
              <div className="ss-graph-drawer-title">{t('graphForces')}</div>
              <label className="ss-graph-slider-row">
                <div className="ss-graph-slider-head">
                  <span>{t('graphForceCenter')}</span>
                  <span className="ss-subtle">{Math.round(centerForce * 1000)}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={70}
                  value={Math.round(centerForce * 1000)}
                  onChange={e => setCenterForce(Number(e.target.value) / 1000)}
                />
              </label>
              <label className="ss-graph-slider-row">
                <div className="ss-graph-slider-head">
                  <span>{t('graphForceRepel')}</span>
                  <span className="ss-subtle">{repelForce}</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={600}
                  step={10}
                  value={repelForce}
                  onChange={e => setRepelForce(Number(e.target.value))}
                />
              </label>
              <label className="ss-graph-slider-row">
                <div className="ss-graph-slider-head">
                  <span>{t('graphForceDistance')}</span>
                  <span className="ss-subtle">{linkDistance}</span>
                </div>
                <input
                  type="range"
                  min={55}
                  max={220}
                  step={5}
                  value={linkDistance}
                  onChange={e => setLinkDistance(Number(e.target.value))}
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Left Selected Node Inspector Card */}
      {selectedNode && (
        <div className="ss-graph-inspector">
          <div className="ss-graph-inspector-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <span className={`ss-graph-dot ss-graph-dot--${selectedNode.kind}`} />
              <span className="ss-pill">{t(`graphKind_${selectedNode.kind}`)}</span>
              <span className="ss-subtle">{t('graphLinksCount', { n: selectedNode.degree })}</span>
            </div>
            <button
              className="ss-btn ss-btn--icon-sm"
              title={t('close')}
              onClick={() => {
                setSelectedId(null)
                setLocalDepth(0)
              }}
              type="button"
            >
              <Codicon name="close" size="0.72rem" />
            </button>
          </div>

          <div className="ss-graph-inspector-title">{selectedNode.label}</div>
          {selectedNode.subtitle && <div className="ss-graph-inspector-sub">{selectedNode.subtitle}</div>}

          {selectedNeighbors.length > 0 && (
            <div className="ss-graph-neighbors">
              <div className="ss-subtle" style={{ marginBottom: 4 }}>
                {t('graphConnectedNodes', { n: selectedNeighbors.length })}
              </div>
              <div className="ss-graph-neighbor-list">
                {selectedNeighbors.slice(0, 8).map(nb => (
                  <button
                    key={nb.id}
                    className="ss-graph-neighbor-pill"
                    onClick={() => {
                      setSelectedId(nb.id)
                      flyToNode(nb.id)
                    }}
                    type="button"
                  >
                    <span className={`ss-graph-dot ss-graph-dot--${nb.kind}`} />
                    <span>{truncateLabel(nb.label, 20)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="ss-graph-inspector-actions">
            <button
              className="ss-btn ss-btn--sm ss-btn--primary"
              disabled={createWikiMut.isPending}
              onClick={() => openNodeTarget(selectedNode)}
              type="button"
            >
              <Codicon name="link-external" size="0.72rem" />
              {openActionLabel(selectedNode)}
            </button>
            <button
              className={`ss-btn ss-btn--sm${localDepth > 0 ? ' ss-btn--active' : ' ss-btn--pill'}`}
              onClick={() => setLocalDepth(d => (d === 0 ? 1 : d === 1 ? 2 : 0))}
              type="button"
            >
              {localDepth === 0 ? t('graphLocal1') : localDepth === 1 ? t('graphLocal2') : t('graphLocalAll')}
            </button>
            {selectedNode.kind !== 'tag' && (
              <button
                className="ss-btn ss-btn--sm ss-btn--pill"
                onClick={() => askBotAboutNode(selectedNode)}
                type="button"
              >
                <Codicon name="comment-discussion" size="0.72rem" />
                {t('graphAskBot')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom-Right Compact Legend & Stats Pill */}
      <div className="ss-graph-legend">
        {(['wiki', 'material', 'skill', 'session', 'tag'] as GraphNodeKind[]).map(kind => (
          <span key={kind} className="ss-graph-legend-item">
            <span className={`ss-graph-dot ss-graph-dot--${kind}`} />
            <span>{t(`graphKind_${kind}`)}</span>
          </span>
        ))}
        <span className="ss-graph-legend-sep" />
        <span className="ss-subtle" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {t('graphStats', { nodes: filteredGraph.nodes.length, edges: filteredGraph.edges.length })}
        </span>
      </div>
    </div>
  )
}
