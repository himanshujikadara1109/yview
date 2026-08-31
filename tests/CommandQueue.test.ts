import { describe, it, expect, vi } from 'vitest'
import { CommandQueue } from '../electron/synchronization/CommandQueue.js'
import { BrowserCommand } from '../src/types/ipc.js'

describe('CommandQueue Execution & Concurrency', () => {
  it('executes commands across target browsers with concurrency limit', async () => {
    const queue = new CommandQueue(2, 0, 100)

    const testCmd: BrowserCommand = {
      id: 'cmd-1',
      type: 'click',
      timestamp: Date.now(),
      masterId: 'browser-1'
    }

    const mockExecutor = vi.fn().mockImplementation(async (browserId) => {
      return { success: true }
    })

    const result = await queue.executeCommandAcrossBrowsers(
      testCmd,
      ['browser-2', 'browser-3', 'browser-4', 'browser-5'],
      mockExecutor
    )

    expect(result.totalTargets).toBe(4)
    expect(result.successCount).toBe(4)
    expect(result.failedCount).toBe(0)
    expect(mockExecutor).toHaveBeenCalledTimes(4)
  })

  it('retries failed slave executions up to maxRetries', async () => {
    const queue = new CommandQueue(5, 2, 50)

    const testCmd: BrowserCommand = {
      id: 'cmd-retry',
      type: 'input',
      value: 'hello',
      timestamp: Date.now(),
      masterId: 'browser-1'
    }

    let attempts = 0
    const mockExecutor = vi.fn().mockImplementation(async () => {
      attempts++
      if (attempts < 3) {
        return { success: false, error: 'Element missing' }
      }
      return { success: true }
    })

    const result = await queue.executeCommandAcrossBrowsers(
      testCmd,
      ['browser-2'],
      mockExecutor
    )

    expect(attempts).toBe(3)
    expect(result.successCount).toBe(1)
    expect(result.failedCount).toBe(0)
  })
})
