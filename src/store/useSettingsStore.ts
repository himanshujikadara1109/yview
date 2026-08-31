import { create } from 'zustand'
import type { AppSettings } from '../types/ipc'

interface SettingsState {
  appSettings: AppSettings
  setAppSettings: (settings: AppSettings) => void
  updateAppSettings: (partial: Partial<AppSettings>) => void
}

const defaultAppSettings: AppSettings = {
  maxBrowsers: 100,
  defaultUrl: 'https://www.youtube.com',
  viewportWidth: 1280,
  viewportHeight: 720,
  profilePersistence: 'persistent',
  concurrencyLimit: 10,
  retryEnabled: true,
  maxRetries: 3,
  retryDelayMs: 500,
  maskSensitiveFields: true,
  viewportCulling: true
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  appSettings: defaultAppSettings,
  setAppSettings: (settings) => set({ appSettings: settings }),
  updateAppSettings: (partial) => {
    const updated = { ...get().appSettings, ...partial }
    set({ appSettings: updated })
    if (window.electronAPI) {
      window.electronAPI.updateAppSettings(partial)
    }
  }
}))
