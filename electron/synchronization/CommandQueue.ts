import { BrowserCommand, CommandResult, TargetExecutionResult } from '../types/ipc.js'

export interface TaskItem {
  browserId: string
  command: BrowserCommand
  executor: (browserId: string, command: BrowserCommand) => Promise<{ success: boolean; error?: string }>
}

export class CommandQueue {
  private concurrency: number = 10
  private maxRetries: number = 3
  private retryDelayMs: number = 500
  private isProcessing: boolean = false
  private queue: TaskItem[] = []

  constructor(concurrency: number = 10, maxRetries: number = 3, retryDelayMs: number = 500) {
    this.concurrency = concurrency
    this.maxRetries = maxRetries
    this.retryDelayMs = retryDelayMs
  }

  public setConcurrency(limit: number): void {
    this.concurrency = Math.max(1, Math.min(100, limit))
  }

  public setRetryConfig(maxRetries: number, retryDelayMs: number): void {
    this.maxRetries = Math.max(0, maxRetries)
    this.retryDelayMs = Math.max(100, retryDelayMs)
  }

  public async executeCommandAcrossBrowsers(
    command: BrowserCommand,
    targetBrowserIds: string[],
    executor: (browserId: string, command: BrowserCommand) => Promise<{ success: boolean; error?: string }>
  ): Promise<CommandResult> {
    const startTime = Date.now()
    const targetResults: TargetExecutionResult[] = []

    if (targetBrowserIds.length === 0) {
      return {
        commandId: command.id,
        type: command.type,
        masterId: command.masterId,
        timestamp: startTime,
        totalTargets: 0,
        successCount: 0,
        failedCount: 0,
        skippedCount: 0,
        targetResults: []
      }
    }

    // Process tasks in worker batches matching concurrency
    let index = 0
    while (index < targetBrowserIds.length) {
      const batch = targetBrowserIds.slice(index, index + this.concurrency)
      index += this.concurrency

      const batchPromises = batch.map(async (browserId) => {
        const itemStartTime = Date.now()
        let attempt = 0
        let lastError: string | undefined
        let success = false

        while (attempt <= this.maxRetries && !success) {
          if (attempt > 0) {
            await new Promise((resolve) => setTimeout(resolve, this.retryDelayMs))
          }
          attempt++
          try {
            const res = await executor(browserId, command)
            if (res.success) {
              success = true
            } else {
              lastError = res.error || 'Execution failed'
            }
          } catch (err: any) {
            lastError = err.message || String(err)
          }
        }

        const durationMs = Date.now() - itemStartTime
        return {
          browserId,
          status: success ? ('success' as const) : ('failed' as const),
          error: success ? undefined : lastError,
          durationMs
        }
      })

      const batchResults = await Promise.all(batchPromises)
      targetResults.push(...batchResults)
    }

    const successCount = targetResults.filter((r) => r.status === 'success').length
    const failedCount = targetResults.filter((r) => r.status === 'failed').length
    const skippedCount = targetResults.filter((r) => r.status === 'skipped').length

    return {
      commandId: command.id,
      type: command.type,
      masterId: command.masterId,
      timestamp: startTime,
      totalTargets: targetBrowserIds.length,
      successCount,
      failedCount,
      skippedCount,
      targetResults
    }
  }
}
