import { AppSettings, BrowserCommand, CommandResult, LogEntry, SyncSettings } from '../types/ipc.js'
import { BrowserManager } from '../browser/BrowserManager.js'
import { CommandQueue } from './CommandQueue.js'

export class ActionSyncEngine {
  private browserManager: BrowserManager
  private commandQueue: CommandQueue
  private syncSettings: SyncSettings
  private appSettings: AppSettings
  private onCommandResultCallback?: (result: CommandResult) => void
  private onLogEntryCallback?: (entry: LogEntry) => void

  constructor(
    browserManager: BrowserManager,
    syncSettings: SyncSettings,
    appSettings: AppSettings,
    onCommandResult?: (result: CommandResult) => void,
    onLogEntry?: (entry: LogEntry) => void
  ) {
    this.browserManager = browserManager
    this.syncSettings = syncSettings
    this.appSettings = appSettings
    this.onCommandResultCallback = onCommandResult
    this.onLogEntryCallback = onLogEntry
    this.commandQueue = new CommandQueue(
      appSettings.concurrencyLimit,
      appSettings.retryEnabled ? appSettings.maxRetries : 0,
      appSettings.retryDelayMs
    )
  }

  public updateSyncSettings(settings: Partial<SyncSettings>): SyncSettings {
    this.syncSettings = { ...this.syncSettings, ...settings }
    return this.syncSettings
  }

  public getSyncSettings(): SyncSettings {
    return this.syncSettings
  }

  public updateAppSettings(settings: Partial<AppSettings>): AppSettings {
    this.appSettings = { ...this.appSettings, ...settings }
    if (typeof settings.concurrencyLimit === 'number') {
      this.commandQueue.setConcurrency(settings.concurrencyLimit)
    }
    if (typeof settings.retryEnabled === 'boolean' || typeof settings.maxRetries === 'number' || typeof settings.retryDelayMs === 'number') {
      this.commandQueue.setRetryConfig(
        this.appSettings.retryEnabled ? this.appSettings.maxRetries : 0,
        this.appSettings.retryDelayMs
      )
    }
    return this.appSettings
  }

  public async handleMasterEvent(masterId: string, eventPayload: Partial<BrowserCommand>): Promise<CommandResult | null> {
    if (!this.syncSettings.enabled) return null
    if (!eventPayload.type) return null

    // Event type checks
    const type = eventPayload.type
    if (type === 'click' && !this.syncSettings.syncClick) return null
    if (type === 'dblclick' && !this.syncSettings.syncDblClick) return null
    if (type === 'input' && !this.syncSettings.syncInput) return null
    if (type === 'keydown' && !this.syncSettings.syncKeyboard) return null
    if (type === 'scroll' && !this.syncSettings.syncScroll) return null
    if (type === 'navigate' && !this.syncSettings.syncNavigation) return null
    if ((type === 'back' || type === 'forward') && !this.syncSettings.syncBackForward) return null
    if (type === 'reload' && !this.syncSettings.syncReload) return null

    // Determine slave target IDs
    const allBrowsers = this.browserManager.getAllBrowsersInfo()
    let targetIds: string[] = []

    if (this.syncSettings.targetMode === 'all') {
      targetIds = allBrowsers.map((b) => b.id)
    } else if (this.syncSettings.targetMode === 'selected') {
      targetIds = allBrowsers.filter((b) => b.isSelected).map((b) => b.id)
    } else if (this.syncSettings.targetMode === 'group' && this.syncSettings.targetGroupId) {
      targetIds = allBrowsers.filter((b) => b.groupId === this.syncSettings.targetGroupId).map((b) => b.id)
    }

    // Exclude Master browser
    targetIds = targetIds.filter((id) => id !== masterId)

    if (targetIds.length === 0) return null

    const fullCommand: BrowserCommand = {
      id: `cmd-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      type,
      target: eventPayload.target,
      value: eventPayload.value,
      checked: eventPayload.checked,
      selectedIndex: eventPayload.selectedIndex,
      key: eventPayload.key,
      deltaX: eventPayload.deltaX,
      deltaY: eventPayload.deltaY,
      url: eventPayload.url,
      timestamp: Date.now(),
      masterId
    }

    const result = await this.commandQueue.executeCommandAcrossBrowsers(
      fullCommand,
      targetIds,
      async (browserId, cmd) => {
        const instance = this.browserManager.getBrowser(browserId)
        if (!instance) return { success: false, error: 'Instance not found' }
        return instance.executeCommand(cmd)
      }
    )

    // Notify listeners
    if (this.onCommandResultCallback) {
      this.onCommandResultCallback(result)
    }

    const duration = Date.now() - fullCommand.timestamp
    const logEntry: LogEntry = {
      id: result.commandId,
      timestamp: result.timestamp,
      type: result.type,
      sourceId: masterId,
      targetCount: result.totalTargets,
      successCount: result.successCount,
      failedCount: result.failedCount,
      durationMs: duration,
      details: `Replicated ${result.type} to ${result.successCount}/${result.totalTargets} slave browsers`
    }

    if (this.onLogEntryCallback) {
      this.onLogEntryCallback(logEntry)
    }

    return result
  }
}
