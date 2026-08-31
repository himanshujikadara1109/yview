import { BrowserWindow } from 'electron'
import { AppSettings, BrowserInstanceInfo, ProxyConfig, UserProfile, ViewportBoundsPayload } from '../types/ipc.js'
import { BrowserInstance } from './BrowserInstance.js'
import { getLocationForIndex } from './locations.js'
import { getProfileForIndex } from './profiles.js'
import { AccountStore } from '../database/accountStore.js'

export function parseProxyString(rawLine: string): ProxyConfig | null {
  let line = rawLine.trim()
  if (!line) return null

  let type: 'http' | 'https' | 'socks4' | 'socks5' = 'http'

  if (line.startsWith('socks5://')) {
    type = 'socks5'
    line = line.substring(9)
  } else if (line.startsWith('socks4://')) {
    type = 'socks4'
    line = line.substring(9)
  } else if (line.startsWith('https://')) {
    type = 'https'
    line = line.substring(8)
  } else if (line.startsWith('http://')) {
    type = 'http'
    line = line.substring(7)
  }

  const parts = line.split(':')
  if (parts.length >= 2) {
    const host = parts[0].trim()
    const port = parseInt(parts[1].trim(), 10)
    const username = parts[2] ? parts[2].trim() : undefined
    const password = parts[3] ? parts[3].trim() : undefined

    if (host && !isNaN(port)) {
      return {
        enabled: true,
        type,
        host,
        port,
        username,
        password
      }
    }
  }

  return null
}

export class BrowserManager {
  private mainWindow: BrowserWindow | null = null
  private instances: Map<string, BrowserInstance> = new Map()
  private masterId: string | null = null
  private expandedId: string | null = null
  private defaultUrl: string = 'https://www.youtube.com'
  private profilePersistence: 'persistent' | 'temporary' = 'persistent'
  private maskSensitiveFields: boolean = true
  private accountStore: AccountStore = new AccountStore()
  private onStateChangedCallback?: (browsers: BrowserInstanceInfo[]) => void
  private onMasterEventCallback?: (masterId: string, eventData: any) => void

  constructor(
    mainWindow: BrowserWindow,
    appSettings: AppSettings,
    onStateChanged?: (browsers: BrowserInstanceInfo[]) => void,
    onMasterEvent?: (masterId: string, eventData: any) => void
  ) {
    this.mainWindow = mainWindow
    this.defaultUrl = appSettings.defaultUrl || 'https://www.youtube.com'
    this.profilePersistence = appSettings.profilePersistence || 'persistent'
    this.maskSensitiveFields = appSettings.maskSensitiveFields ?? true
    this.onStateChangedCallback = onStateChanged
    this.onMasterEventCallback = onMasterEvent
  }

  public updateAppSettings(settings: Partial<AppSettings>): void {
    if (settings.defaultUrl) this.defaultUrl = settings.defaultUrl
    if (settings.profilePersistence) this.profilePersistence = settings.profilePersistence
    if (typeof settings.maskSensitiveFields === 'boolean') {
      this.maskSensitiveFields = settings.maskSensitiveFields
    }
  }

  public createBrowsers(count: number): BrowserInstanceInfo[] {
    const safeCount = Math.max(1, Math.min(100, count))
    
    // Close existing browsers
    this.closeAll()

    for (let i = 0; i < safeCount; i++) {
      const id = `browser-${i + 1}`
      const partition = this.profilePersistence === 'persistent' ? `persist:browser-${i + 1}` : `browser-${i + 1}`
      const location = getLocationForIndex(i)
      const userProfile = this.accountStore.getAccountForBrowser(id, i)
      
      const instance = new BrowserInstance(
        id,
        i,
        partition,
        this.defaultUrl,
        location,
        undefined,
        userProfile,
        () => this.notifyStateChanged(),
        (eventData) => {
          if (this.masterId === id && this.onMasterEventCallback) {
            this.onMasterEventCallback(id, eventData)
          }
        }
      )

      if (instance.view && this.mainWindow) {
        this.mainWindow.contentView.addChildView(instance.view)
      }

      this.instances.set(id, instance)
    }

    // Default first browser to master if none selected
    if (this.instances.size > 0 && !this.masterId) {
      const firstKey = this.instances.keys().next().value
      if (firstKey) {
        this.setMaster(firstKey)
      }
    }

    this.notifyStateChanged()
    return this.getAllBrowsersInfo()
  }

  public setMaster(id: string | null): boolean {
    if (id && !this.instances.has(id)) return false

    // Clear old master
    if (this.masterId && this.instances.has(this.masterId)) {
      this.instances.get(this.masterId)!.setMaster(false, this.maskSensitiveFields)
    }

    this.masterId = id

    if (id && this.instances.has(id)) {
      this.instances.get(id)!.setMaster(true, this.maskSensitiveFields)
    }

    this.notifyStateChanged()
    return true
  }

  public setSelected(ids: string[]): boolean {
    const selectedSet = new Set(ids)
    for (const [id, instance] of this.instances.entries()) {
      instance.isSelected = selectedSet.has(id)
    }
    this.notifyStateChanged()
    return true
  }

  public expandBrowser(id: string | null): boolean {
    this.expandedId = id
    if (id && this.instances.has(id) && this.mainWindow) {
      const bounds = this.mainWindow.getContentBounds()
      // Expand modal viewport space
      const modalBounds = {
        x: Math.floor(bounds.width * 0.1),
        y: Math.floor(bounds.height * 0.15),
        width: Math.floor(bounds.width * 0.8),
        height: Math.floor(bounds.height * 0.75)
      }
      
      // Hide all other views
      for (const [bId, instance] of this.instances.entries()) {
        if (bId === id) {
          instance.setBounds(modalBounds)
        } else {
          instance.setBounds({ x: -9999, y: -9999, width: 10, height: 10 })
        }
      }
    }
    this.notifyStateChanged()
    return true
  }

  public updateBounds(boundsList: ViewportBoundsPayload[]): void {
    if (this.expandedId) return // Ignore grid bounds when expanded modal is open

    const boundsMap = new Map(boundsList.map((item) => [item.browserId, item]))

    for (const [id, instance] of this.instances.entries()) {
      const item = boundsMap.get(id)
      if (item && item.visible) {
        instance.setBounds(item.bounds)
      } else {
        instance.setBounds({ x: -9999, y: -9999, width: 10, height: 10 })
      }
    }
  }

  public async setBrowserProxy(id: string, proxy: ProxyConfig | null): Promise<boolean> {
    const instance = this.instances.get(id)
    if (instance) {
      return instance.setProxy(proxy)
    }
    return false
  }

  public async setBulkProxies(proxyLines: string[]): Promise<boolean> {
    const instances = Array.from(this.instances.values())
    let count = 0
    for (let i = 0; i < instances.length && i < proxyLines.length; i++) {
      const line = proxyLines[i].trim()
      if (!line) continue
      const parsed = parseProxyString(line)
      if (parsed) {
        await instances[i].setProxy(parsed)
        count++
      }
    }
    return count > 0
  }

  public async autoFillUserCredentials(id: string): Promise<boolean> {
    const instance = this.instances.get(id)
    if (instance) {
      return instance.autoFillUserCredentials()
    }
    return false
  }

  public async autoFillAllBrowsers(): Promise<boolean> {
    const promises: Promise<boolean>[] = []
    for (const instance of this.instances.values()) {
      promises.push(instance.autoFillUserCredentials())
    }
    await Promise.all(promises)
    return true
  }

  public async autoLoginYouTube(id: string): Promise<boolean> {
    const instance = this.instances.get(id)
    if (instance) {
      return instance.autoLoginYouTube()
    }
    return false
  }

  public async autoLoginAllYouTube(): Promise<boolean> {
    const promises: Promise<boolean>[] = []
    for (const instance of this.instances.values()) {
      promises.push(instance.autoLoginYouTube())
    }
    await Promise.all(promises)
    return true
  }

  public updateBrowserUserProfile(id: string, profile: UserProfile): boolean {
    const instance = this.instances.get(id)
    if (instance) {
      instance.setUserProfile(profile)
      this.accountStore.saveAccount(id, instance.index, profile)
      return true
    }
    return false
  }

  public importRealAccounts(lines: string[]): boolean {
    const count = this.accountStore.saveBulkAccounts(lines, Math.max(100, lines.length))
    const instances = Array.from(this.instances.values())
    for (let i = 0; i < instances.length; i++) {
      const updatedProf = this.accountStore.getAccountForBrowser(instances[i].id, i)
      instances[i].setUserProfile(updatedProf)
    }
    return count > 0
  }

  public async autoCreateGoogleAccount(id: string): Promise<boolean> {
    const instance = this.instances.get(id)
    if (instance) {
      return instance.autoCreateGoogleAccount()
    }
    return false
  }

  public async autoCreateAllGoogleAccounts(): Promise<boolean> {
    const promises: Promise<boolean>[] = []
    for (const instance of this.instances.values()) {
      promises.push(instance.autoCreateGoogleAccount())
    }
    await Promise.all(promises)
    return true
  }

  public async navigateBrowser(id: string, url: string): Promise<boolean> {
    const instance = this.instances.get(id)
    if (instance) {
      return instance.navigate(url)
    }
    return false
  }

  public async navigateAll(url: string): Promise<boolean> {
    const promises: Promise<boolean>[] = []
    for (const instance of this.instances.values()) {
      promises.push(instance.navigate(url))
    }
    await Promise.all(promises)
    return true
  }

  public async reloadBrowser(id: string): Promise<boolean> {
    const instance = this.instances.get(id)
    if (instance) {
      return instance.reload()
    }
    return false
  }

  public async reloadAll(): Promise<boolean> {
    const promises: Promise<boolean>[] = []
    for (const instance of this.instances.values()) {
      promises.push(instance.reload())
    }
    await Promise.all(promises)
    return true
  }

  public async goBackBrowser(id: string): Promise<boolean> {
    const instance = this.instances.get(id)
    if (instance) {
      return instance.goBack()
    }
    return false
  }

  public async goForwardBrowser(id: string): Promise<boolean> {
    const instance = this.instances.get(id)
    if (instance) {
      return instance.goForward()
    }
    return false
  }

  public async restartBrowser(id: string): Promise<boolean> {
    const instance = this.instances.get(id)
    if (instance) {
      return instance.restart()
    }
    return false
  }

  public async restartFailed(): Promise<boolean> {
    const promises: Promise<boolean>[] = []
    for (const instance of this.instances.values()) {
      if (instance.status === 'crashed' || instance.status === 'error') {
        promises.push(instance.restart())
      }
    }
    await Promise.all(promises)
    return true
  }

  public async closeBrowser(id: string): Promise<boolean> {
    const instance = this.instances.get(id)
    if (instance) {
      if (instance.view && this.mainWindow) {
        try {
          this.mainWindow.contentView.removeChildView(instance.view)
        } catch (e) {}
      }
      instance.destroy()
      this.instances.delete(id)

      if (this.masterId === id) {
        this.masterId = null
        if (this.instances.size > 0) {
          const firstKey = this.instances.keys().next().value
          if (firstKey) this.setMaster(firstKey)
        }
      }

      this.notifyStateChanged()
      return true
    }
    return false
  }

  public closeAll(): Promise<boolean> {
    for (const instance of this.instances.values()) {
      if (instance.view && this.mainWindow) {
        try {
          this.mainWindow.contentView.removeChildView(instance.view)
        } catch (e) {}
      }
      instance.destroy()
    }
    this.instances.clear()
    this.masterId = null
    this.expandedId = null
    this.notifyStateChanged()
    return Promise.resolve(true)
  }

  public getBrowser(id: string): BrowserInstance | undefined {
    return this.instances.get(id)
  }

  public getMasterId(): string | null {
    return this.masterId
  }

  public getAllBrowsersInfo(): BrowserInstanceInfo[] {
    return Array.from(this.instances.values()).map((instance) => instance.getInfo())
  }

  private notifyStateChanged(): void {
    if (this.onStateChangedCallback) {
      this.onStateChangedCallback(this.getAllBrowsersInfo())
    }
  }
}
