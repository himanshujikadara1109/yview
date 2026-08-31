import { contextBridge, ipcRenderer } from 'electron'
import { AppSettings, BrowserInstanceInfo, CommandResult, LogEntry, SyncSettings, ViewportBoundsPayload } from './types/ipc.js'

contextBridge.exposeInMainWorld('electronAPI', {
  // Browser Management
  createBrowsers: (count: number) => ipcRenderer.invoke('mbc-create-browsers', count),
  closeBrowser: (id: string) => ipcRenderer.invoke('mbc-close-browser', id),
  closeAllBrowsers: () => ipcRenderer.invoke('mbc-close-all-browsers'),
  restartBrowser: (id: string) => ipcRenderer.invoke('mbc-restart-browser', id),
  restartFailedBrowsers: () => ipcRenderer.invoke('mbc-restart-failed-browsers'),
  navigateBrowser: (id: string, url: string) => ipcRenderer.invoke('mbc-navigate-browser', { id, url }),
  navigateAllBrowsers: (url: string) => ipcRenderer.invoke('mbc-navigate-all-browsers', url),
  reloadBrowser: (id: string) => ipcRenderer.invoke('mbc-reload-browser', id),
  reloadAllBrowsers: () => ipcRenderer.invoke('mbc-reload-all-browsers'),
  goBackBrowser: (id: string) => ipcRenderer.invoke('mbc-goback-browser', id),
  goForwardBrowser: (id: string) => ipcRenderer.invoke('mbc-goforward-browser', id),
  setMasterBrowser: (id: string | null) => ipcRenderer.invoke('mbc-set-master-browser', id),
  setSelectedBrowsers: (ids: string[]) => ipcRenderer.invoke('mbc-set-selected-browsers', ids),
  updateBrowserBounds: (bounds: ViewportBoundsPayload[]) => ipcRenderer.send('mbc-update-bounds', bounds),
  expandBrowser: (id: string | null) => ipcRenderer.invoke('mbc-expand-browser', id),
  setBrowserProxy: (id: string, proxy: any) => ipcRenderer.invoke('mbc-set-browser-proxy', { id, proxy }),
  setBulkProxies: (proxyLines: string[]) => ipcRenderer.invoke('mbc-set-bulk-proxies', proxyLines),
  fetchFreeProxies: () => ipcRenderer.invoke('mbc-fetch-free-proxies'),
  autoFillUserCredentials: (id: string) => ipcRenderer.invoke('mbc-autofill-user', id),
  autoFillAllBrowsers: () => ipcRenderer.invoke('mbc-autofill-all-users'),
  autoLoginYouTube: (id: string) => ipcRenderer.invoke('mbc-autologin-yt', id),
  autoLoginAllYouTube: () => ipcRenderer.invoke('mbc-autologin-yt-all'),
  updateBrowserUserProfile: (id: string, profile: any) => ipcRenderer.invoke('mbc-update-user-profile', { id, profile }),
  importRealAccounts: (lines: string[]) => ipcRenderer.invoke('mbc-import-real-accounts', lines),
  autoCreateGoogleAccount: (id: string) => ipcRenderer.invoke('mbc-autocreate-google', id),
  autoCreateAllGoogleAccounts: () => ipcRenderer.invoke('mbc-autocreate-google-all'),

  // Sync Settings
  getSyncSettings: () => ipcRenderer.invoke('mbc-get-sync-settings'),
  updateSyncSettings: (settings: Partial<SyncSettings>) => ipcRenderer.invoke('mbc-update-sync-settings', settings),

  // Settings
  getAppSettings: () => ipcRenderer.invoke('mbc-get-app-settings'),
  updateAppSettings: (settings: Partial<AppSettings>) => ipcRenderer.invoke('mbc-update-app-settings', settings),

  // Sessions
  getSessions: () => ipcRenderer.invoke('mbc-get-sessions'),
  saveSession: (sessionName: string) => ipcRenderer.invoke('mbc-save-session', sessionName),
  loadSession: (sessionId: string) => ipcRenderer.invoke('mbc-load-session', sessionId),
  deleteSession: (sessionId: string) => ipcRenderer.invoke('mbc-delete-session', sessionId),

  // Event Listeners Main -> Renderer
  onBrowserStateChange: (callback: (browsers: BrowserInstanceInfo[]) => void) => {
    const subscription = (_: any, data: BrowserInstanceInfo[]) => callback(data)
    ipcRenderer.on('mbc-browser-state-changed', subscription)
    return () => ipcRenderer.removeListener('mbc-browser-state-changed', subscription)
  },
  onCommandResult: (callback: (result: CommandResult) => void) => {
    const subscription = (_: any, data: CommandResult) => callback(data)
    ipcRenderer.on('mbc-command-result', subscription)
    return () => ipcRenderer.removeListener('mbc-command-result', subscription)
  },
  onLogEntry: (callback: (entry: LogEntry) => void) => {
    const subscription = (_: any, data: LogEntry) => callback(data)
    ipcRenderer.on('mbc-log-entry', subscription)
    return () => ipcRenderer.removeListener('mbc-log-entry', subscription)
  }
})
