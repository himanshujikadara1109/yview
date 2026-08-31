import { create } from 'zustand'
import type { SyncSettings } from '../types/ipc'

interface SyncState {
  syncSettings: SyncSettings
  setSyncSettings: (settings: SyncSettings) => void
  updateSyncSettings: (settings: Partial<SyncSettings>) => void
}

const defaultSyncSettings: SyncSettings = {
  enabled: true,
  syncClick: true,
  syncDblClick: true,
  syncInput: true,
  syncKeyboard: true,
  syncScroll: true,
  syncNavigation: true,
  syncBackForward: true,
  syncReload: true,
  targetMode: 'all'
}

export const useSyncStore = create<SyncState>((set, get) => ({
  syncSettings: defaultSyncSettings,
  setSyncSettings: (settings) => set({ syncSettings: settings }),
  updateSyncSettings: (partial) => {
    const updated = { ...get().syncSettings, ...partial }
    set({ syncSettings: updated })
    if (window.electronAPI) {
      window.electronAPI.updateSyncSettings(partial)
    }
  }
}))
