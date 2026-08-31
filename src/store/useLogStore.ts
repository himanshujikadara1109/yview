import { create } from 'zustand'
import type { LogEntry } from '../types/ipc'

interface LogState {
  logs: LogEntry[]
  addLog: (entry: LogEntry) => void
  clearLogs: () => void
}

export const useLogStore = create<LogState>((set) => ({
  logs: [],
  addLog: (entry) => set((state) => ({ logs: [entry, ...state.logs].slice(0, 500) })),
  clearLogs: () => set({ logs: [] })
}))
