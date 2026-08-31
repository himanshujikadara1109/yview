export type BrowserStatus =
  | 'creating'
  | 'loading'
  | 'running'
  | 'paused'
  | 'crashed'
  | 'error'
  | 'closed'

export interface ElementTarget {
  id?: string
  selector?: string
  role?: string
  name?: string
  xpath?: string
  x?: number
  y?: number
  tagName?: string
  ariaLabel?: string
  placeholder?: string
  title?: string
  text?: string
  dataAttributes?: Record<string, string>
}

export type CommandType =
  | 'click'
  | 'dblclick'
  | 'input'
  | 'change'
  | 'keydown'
  | 'keyup'
  | 'scroll'
  | 'navigate'
  | 'back'
  | 'forward'
  | 'reload'

export interface BrowserCommand {
  id: string
  type: CommandType
  target?: ElementTarget
  value?: string
  checked?: boolean
  selectedIndex?: number
  key?: string
  deltaX?: number
  deltaY?: number
  url?: string
  timestamp: number
  masterId: string
}

export interface TargetExecutionResult {
  browserId: string
  status: 'success' | 'failed' | 'skipped'
  error?: string
  durationMs: number
}

export interface CommandResult {
  commandId: string
  type: CommandType
  masterId: string
  timestamp: number
  totalTargets: number
  successCount: number
  failedCount: number
  skippedCount: number
  targetResults: TargetExecutionResult[]
}

export interface GeoLocationInfo {
  city: string
  area: string
  state?: string
  latitude: number
  longitude: number
}

export interface ProxyConfig {
  enabled: boolean
  type: 'http' | 'https' | 'socks4' | 'socks5'
  host: string
  port: number
  username?: string
  password?: string
}

export interface UserProfile {
  fullName: string
  username: string
  email: string
  password: string
  phone: string
  gender: 'Male' | 'Female'
  city?: string
}

export interface BrowserInstanceInfo {
  id: string
  index: number
  url: string
  title: string
  status: BrowserStatus
  isMaster: boolean
  isSelected: boolean
  groupId?: string
  partition: string
  bounds?: { x: number; y: number; width: number; height: number }
  canGoBack?: boolean
  canGoForward?: boolean
  location?: GeoLocationInfo
  proxy?: ProxyConfig
  userProfile?: UserProfile
}

export type SyncTargetMode = 'all' | 'selected' | 'group'

export interface SyncSettings {
  enabled: boolean
  syncClick: boolean
  syncDblClick: boolean
  syncInput: boolean
  syncKeyboard: boolean
  syncScroll: boolean
  syncNavigation: boolean
  syncBackForward: boolean
  syncReload: boolean
  targetMode: SyncTargetMode
  targetGroupId?: string
}

export interface AppSettings {
  maxBrowsers: number
  defaultUrl: string
  viewportWidth: number
  viewportHeight: number
  profilePersistence: 'persistent' | 'temporary'
  concurrencyLimit: number
  retryEnabled: boolean
  maxRetries: number
  retryDelayMs: number
  maskSensitiveFields: boolean
  viewportCulling: boolean
}

export interface BrowserGroup {
  id: string
  name: string
  color: string
  browserIds: string[]
}

export interface BrowserSession {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  browserCount: number
  browsers: Array<{
    id: string
    url: string
    isMaster: boolean
    groupId?: string
  }>
  groups: BrowserGroup[]
  syncSettings: SyncSettings
  gridColumns: number
}

export interface ViewportBoundsPayload {
  browserId: string
  bounds: { x: number; y: number; width: number; height: number }
  visible: boolean
}

export interface LogEntry {
  id: string
  timestamp: number
  type: CommandType
  sourceId: string
  targetCount: number
  successCount: number
  failedCount: number
  durationMs: number
  details?: string
}

// IPC API Interface exposed to window.electronAPI
export interface ElectronAPI {
  // Browser Management
  createBrowsers: (count: number) => Promise<BrowserInstanceInfo[]>
  closeBrowser: (id: string) => Promise<boolean>
  closeAllBrowsers: () => Promise<boolean>
  restartBrowser: (id: string) => Promise<boolean>
  restartFailedBrowsers: () => Promise<boolean>
  navigateBrowser: (id: string, url: string) => Promise<boolean>
  navigateAllBrowsers: (url: string) => Promise<boolean>
  reloadBrowser: (id: string) => Promise<boolean>
  reloadAllBrowsers: () => Promise<boolean>
  goBackBrowser: (id: string) => Promise<boolean>
  goForwardBrowser: (id: string) => Promise<boolean>
  setMasterBrowser: (id: string | null) => Promise<boolean>
  setSelectedBrowsers: (ids: string[]) => Promise<boolean>
  updateBrowserBounds: (bounds: ViewportBoundsPayload[]) => Promise<void>
  expandBrowser: (id: string | null) => Promise<boolean>
  setBrowserProxy: (id: string, proxy: ProxyConfig | null) => Promise<boolean>
  setBulkProxies: (proxyLines: string[]) => Promise<boolean>
  fetchFreeProxies: () => Promise<string[]>
  autoFillUserCredentials: (id: string) => Promise<boolean>
  autoFillAllBrowsers: () => Promise<boolean>
  autoLoginYouTube: (id: string) => Promise<boolean>
  autoLoginAllYouTube: () => Promise<boolean>
  updateBrowserUserProfile: (id: string, profile: UserProfile) => Promise<boolean>
  importRealAccounts: (lines: string[]) => Promise<boolean>
  autoCreateGoogleAccount: (id: string) => Promise<boolean>
  autoCreateAllGoogleAccounts: () => Promise<boolean>

  // Sync Settings
  getSyncSettings: () => Promise<SyncSettings>
  updateSyncSettings: (settings: Partial<SyncSettings>) => Promise<SyncSettings>

  // Settings
  getAppSettings: () => Promise<AppSettings>
  updateAppSettings: (settings: Partial<AppSettings>) => Promise<AppSettings>

  // Sessions & Groups
  getSessions: () => Promise<BrowserSession[]>
  saveSession: (sessionName: string) => Promise<BrowserSession>
  loadSession: (sessionId: string) => Promise<boolean>
  deleteSession: (sessionId: string) => Promise<boolean>

  // Event Listeners from Main to Renderer
  onBrowserStateChange: (callback: (browsers: BrowserInstanceInfo[]) => void) => () => void
  onCommandResult: (callback: (result: CommandResult) => void) => () => void
  onLogEntry: (callback: (entry: LogEntry) => void) => () => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
