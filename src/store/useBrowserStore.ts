import { create } from 'zustand'
import type { BrowserInstanceInfo } from '../types/ipc'

interface BrowserState {
  browsers: BrowserInstanceInfo[]
  gridColumns: number
  masterBrowserId: string | null
  selectedBrowserIds: string[]
  expandedBrowserId: string | null
  activeTab: 'dashboard' | 'browsers' | 'groups' | 'sessions' | 'logs' | 'settings'
  globalUrlInput: string

  setBrowsers: (browsers: BrowserInstanceInfo[]) => void
  setGridColumns: (cols: number) => void
  setMasterBrowserId: (id: string | null) => void
  setSelectedBrowserIds: (ids: string[]) => void
  setExpandedBrowserId: (id: string | null) => void
  setActiveTab: (tab: 'dashboard' | 'browsers' | 'groups' | 'sessions' | 'logs' | 'settings') => void
  setGlobalUrlInput: (url: string) => void

  toggleBrowserSelection: (id: string) => void
  selectAll: () => void
  deselectAll: () => void
}

export const useBrowserStore = create<BrowserState>((set, get) => ({
  browsers: [],
  gridColumns: 6,
  masterBrowserId: null,
  selectedBrowserIds: [],
  expandedBrowserId: null,
  activeTab: 'browsers',
  globalUrlInput: 'https://www.youtube.com',

  setBrowsers: (browsers) => {
    const master = browsers.find((b) => b.isMaster)
    const selected = browsers.filter((b) => b.isSelected).map((b) => b.id)
    set({
      browsers,
      masterBrowserId: master ? master.id : null,
      selectedBrowserIds: selected
    })
  },
  setGridColumns: (cols) => set({ gridColumns: cols }),
  setMasterBrowserId: (id) => set({ masterBrowserId: id }),
  setSelectedBrowserIds: (ids) => set({ selectedBrowserIds: ids }),
  setExpandedBrowserId: (id) => set({ expandedBrowserId: id }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setGlobalUrlInput: (url) => set({ globalUrlInput: url }),

  toggleBrowserSelection: (id) => {
    const { selectedBrowserIds } = get()
    const newSelected = selectedBrowserIds.includes(id)
      ? selectedBrowserIds.filter((item) => item !== id)
      : [...selectedBrowserIds, id]
    set({ selectedBrowserIds: newSelected })
    if (window.electronAPI) {
      window.electronAPI.setSelectedBrowsers(newSelected)
    }
  },

  selectAll: () => {
    const allIds = get().browsers.map((b) => b.id)
    set({ selectedBrowserIds: allIds })
    if (window.electronAPI) {
      window.electronAPI.setSelectedBrowsers(allIds)
    }
  },

  deselectAll: () => {
    set({ selectedBrowserIds: [] })
    if (window.electronAPI) {
      window.electronAPI.setSelectedBrowsers([])
    }
  }
}))
