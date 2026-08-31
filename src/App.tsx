import React, { useEffect } from 'react'
import { Header } from './components/Header/Header'
import { Sidebar } from './components/Sidebar/Sidebar'
import { ExpandedBrowserModal } from './components/ExpandedBrowserModal/ExpandedBrowserModal'
import { Dashboard } from './pages/Dashboard'
import { Browsers } from './pages/Browsers'
import { Groups } from './pages/Groups'
import { Sessions } from './pages/Sessions'
import { SyncPanel } from './pages/SyncPanel'
import { Logs } from './pages/Logs'
import { Settings } from './pages/Settings'
import { useBrowserStore } from './store/useBrowserStore'
import { useSyncStore } from './store/useSyncStore'
import { useLogStore } from './store/useLogStore'
import { useSettingsStore } from './store/useSettingsStore'

export function App() {
  const { activeTab, setBrowsers } = useBrowserStore()
  const { setSyncSettings } = useSyncStore()
  const { addLog } = useLogStore()
  const { setAppSettings } = useSettingsStore()

  useEffect(() => {
    if (!window.electronAPI) return

    // Load initial settings
    window.electronAPI.getSyncSettings().then(setSyncSettings).catch(() => {})
    window.electronAPI.getAppSettings().then(setAppSettings).catch(() => {})

    // Subscribe to Main process IPC events
    const unsubState = window.electronAPI.onBrowserStateChange((browsers) => {
      setBrowsers(browsers)
    })

    const unsubLog = window.electronAPI.onLogEntry((entry) => {
      addLog(entry)
    })

    return () => {
      unsubState()
      unsubLog()
    }
  }, [setBrowsers, setSyncSettings, addLog, setAppSettings])

  useEffect(() => {
    if (activeTab !== 'browsers' && window.electronAPI) {
      window.electronAPI.updateBrowserBounds([])
    }
  }, [activeTab])

  const renderActivePage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />
      case 'browsers':
        return <Browsers />
      case 'groups':
        return <Groups />
      case 'sessions':
        return <Sessions />
      case 'synchronize':
        return <SyncPanel />
      case 'logs':
        return <Logs />
      case 'settings':
        return <Settings />
      default:
        return <Browsers />
    }
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden font-sans">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 flex flex-col overflow-hidden bg-slate-950">
          {renderActivePage()}
        </main>
      </div>
      <ExpandedBrowserModal />
    </div>
  )
}

export default App
