declare module '@hermes/plugin-sdk' {
  import type * as React from 'react'

  export interface ReadableAtom<T> {
    get(): T
    subscribe(listener: (value: T) => void): () => void
    listen(listener: (value: T) => void): () => void
  }

  export interface WritableAtom<T> extends ReadableAtom<T> {
    set(value: T): void
  }

  export function atom<T>(initial: T): WritableAtom<T>
  export function computed<T>(stores: ReadableAtom<unknown> | ReadableAtom<unknown>[], cb: (...values: never[]) => T): ReadableAtom<T>
  export function useValue<T>(store: ReadableAtom<T>): T

  export function cn(...inputs: Array<string | false | null | undefined>): string

  export const ROUTES_AREA: 'routes'
  export const SIDEBAR_NAV_AREA: 'sidebar.nav'
  export const PANES_AREA: 'panes'
  export const PALETTE_AREA: string
  export const KEYBINDS_AREA: string
  export const STATUSBAR_AREAS: { readonly left: 'statusBar.left'; readonly right: 'statusBar.right' }
  export const TITLEBAR_AREAS: { readonly center: 'titleBar.center'; readonly left: 'titleBar.left'; readonly right: 'titleBar.right' }
  export const COMPOSER_AREAS: {
    readonly top: 'composer.top'
    readonly bottom: 'composer.bottom'
    readonly underside: 'composer.underside'
    readonly leading: 'composer.leading'
    readonly actions: 'composer.actions'
    readonly middleware: 'composer.middleware'
    readonly attachments: 'composer.attachments'
    readonly microActions: 'composer.microActions'
    readonly atCompletions: 'composer.atCompletions'
    readonly modelPill: 'composer.modelPill'
    readonly contextMenu: 'composer.contextMenu'
  }
  export const SESSION_ROW_AREAS: {
    readonly leading: 'sessionRow.leading'
    readonly trailing: 'sessionRow.trailing'
  }

  export interface RouteContribution {
    path: string
  }

  export interface SidebarNavContribution {
    codicon?: string
    label: string
    path: string
  }

  export interface PaletteContribution {
    id: string
    action?: string
    label: string
    keywords?: string[]
    run: () => void
  }

  export interface KeybindContribution {
    id: string
    category?: string
    defaults?: string[]
    label: string
    run: () => void
  }

  export interface SessionRowSlotProps {
    sessionId: string
  }

  export interface SessionRowSlotContribution {
    render: (props: SessionRowSlotProps) => React.ReactNode
  }

  export interface ComposerDraft {
    text: string
    attachments?: unknown[]
  }

  export interface ComposerMiddleware {
    handler: (draft: ComposerDraft) => ComposerDraft | null | Promise<ComposerDraft | null>
  }

  export interface ComposerSessionInfo {
    sessionId: null | string
    storedSessionId: null | string
  }

  export function useComposerSession(): ComposerSessionInfo

  export interface PluginContribution {
    id: string
    area: string
    title?: string
    order?: number
    when?: () => boolean
    enabled?: boolean
    render?: () => React.ReactNode
    data?: unknown
  }

  export interface PluginRestOptions {
    method?: string
    body?: unknown
    upload?: { filename: string; contentType?: string; bytes: ArrayBuffer }
    timeoutMs?: number
  }

  export interface PluginStorage {
    get<T>(key: string, fallback: T): T
    set(key: string, value: unknown): void
    remove(key: string): void
  }

  export interface PluginI18n {
    register(locales: Record<string, Record<string, string>>): void
    t(key: string, params?: Record<string, string | number>): string
    locale?: string
    onLocaleChange(listener: () => void): () => void
  }

  export interface PluginContext {
    id: string
    storage: PluginStorage
    i18n: PluginI18n
    register(contribution: PluginContribution): () => void
    registerMany(contributions: PluginContribution[]): () => void
    onDispose(fn: () => void): void
    setTimeout(fn: () => void, ms: number): () => void
    setInterval(fn: () => void, ms: number): () => void
    addEventListener(
      target: EventTarget,
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: AddEventListenerOptions | boolean
    ): () => void
    rest<T>(path: string, opts?: PluginRestOptions): Promise<T>
    socket(path: string, onMessage: (data: unknown) => void): () => void
  }

  export interface HermesPlugin {
    id: string
    name: string
    description?: string
    version?: string
    defaultEnabled?: boolean
    register(ctx: PluginContext): void | (() => void)
  }

  export interface PluginWorkspaceOptions {
    title?: string
    minWidth?: string
    surface?: 'tool-panel' | 'workspace'
    tabLead?: () => React.ReactNode
    render: () => React.ReactNode
    onClose?: () => void
    uncloseable?: boolean
  }

  export const host: {
    state: {
      activeSessionId: ReadableAtom<null | string>
      focusedSessionId: ReadableAtom<null | string>
      focusedStoredSessionId: ReadableAtom<null | string>
      profile: ReadableAtom<string>
      connectionId: ReadableAtom<null | string>
      gateway: ReadableAtom<string>
      busy: ReadableAtom<boolean>
    }
    notify: (input: { kind: 'info' | 'success' | 'warning' | 'error'; message: string; duration?: number }) => void
    notifyError: (error: unknown, fallback?: string) => void
    navigate: (path: string) => void
    openSession: (storedSessionId: string, options?: Record<string, unknown>) => Promise<void>
    openWorkspace: (paneId: string, options: PluginWorkspaceOptions) => () => void
    revealPane: (paneId: string) => void
    undismissPane?: (paneId: string) => void
    paneVisibility?: (paneId: string) => ReadableAtom<boolean>
    onEvent: (eventType: string, listener: (ev: unknown) => void) => () => void
    composer: {
      getDraft: (sessionId?: null | string) => Promise<null | string>
      setDraft: (sessionId: null | string, text: string) => Promise<boolean>
      insertText: (sessionId: null | string, text: string, opts?: { mode?: 'block' | 'inline' | 'prefix' }) => Promise<boolean>
      submit: (sessionId: null | string, text: string) => boolean
      focus: (sessionId?: null | string) => void
    }
  }

  export interface UseQueryOptions<T> {
    queryKey: readonly unknown[]
    queryFn: () => Promise<T>
    enabled?: boolean
    refetchInterval?: number | false
    staleTime?: number
  }

  export interface UseQueryResult<T> {
    data: T | undefined
    isLoading: boolean
    isFetching: boolean
    error: unknown
    refetch: () => Promise<unknown>
  }

  export function useQuery<T>(options: UseQueryOptions<T>): UseQueryResult<T>

  export interface UseMutationOptions<TData, TVars> {
    mutationFn: (vars: TVars) => Promise<TData>
    onSuccess?: (data: TData, vars: TVars) => void
    onError?: (error: unknown, vars: TVars) => void
  }

  export interface UseMutationResult<TData, TVars> {
    mutate: (vars: TVars) => void
    mutateAsync: (vars: TVars) => Promise<TData>
    isPending: boolean
    error: unknown
  }

  export function useMutation<TData, TVars = void>(
    options: UseMutationOptions<TData, TVars>
  ): UseMutationResult<TData, TVars>

  export const queryClient: {
    invalidateQueries: (filters?: { queryKey?: readonly unknown[] }) => Promise<void>
  }

  export function useQueryClient(): typeof queryClient

  export const Codicon: React.ComponentType<{ name: string; size?: string; className?: string }>
  export const Button: React.ComponentType<
    React.ButtonHTMLAttributes<HTMLButtonElement> & {
      variant?: 'default' | 'destructive' | 'destructiveOutline' | 'outline' | 'secondary' | 'chip' | 'ghost' | 'link'
      size?: 'default' | 'sm' | 'xs' | 'icon' | 'lg'
    }
  >
  export const Badge: React.ComponentType<React.HTMLAttributes<HTMLSpanElement> & { variant?: string }>
  export const Input: React.ComponentType<React.InputHTMLAttributes<HTMLInputElement>>
  export const Textarea: React.ComponentType<React.TextareaHTMLAttributes<HTMLTextAreaElement>>
  export const Switch: React.ComponentType<{ checked?: boolean; onCheckedChange?: (checked: boolean) => void; disabled?: boolean }>
  export const Tip: React.ComponentType<{ label: string; children: React.ReactNode }>
  export const DropdownMenu: React.ComponentType<{
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    modal?: boolean
    children?: React.ReactNode
  }>
  export const DropdownMenuTrigger: React.ComponentType<
    React.ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean; children?: React.ReactNode }
  >
  export const DropdownMenuContent: React.ComponentType<
    React.HTMLAttributes<HTMLDivElement> & {
      align?: 'start' | 'center' | 'end'
      side?: 'top' | 'right' | 'bottom' | 'left'
      sideOffset?: number
      avoidCollisions?: boolean
    }
  >
  export const DropdownMenuItem: React.ComponentType<
    React.HTMLAttributes<HTMLDivElement> & {
      disabled?: boolean
      variant?: 'default' | 'destructive'
      onSelect?: (event: Event) => void
    }
  >
  export const DropdownMenuSeparator: React.ComponentType<React.HTMLAttributes<HTMLDivElement>>
  export const MessageTextContent: React.ComponentType<{ text: string; media?: boolean; previewOnly?: boolean }>
  export const GlyphSpinner: React.ComponentType<{ className?: string; size?: string }>
}
