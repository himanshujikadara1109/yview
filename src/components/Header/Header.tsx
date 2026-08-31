import React, { useState } from 'react'
import {
  Layers,
  Play,
  RotateCw,
  Square,
  CheckSquare,
  SquareDashed,
  Globe,
  Zap,
  Settings as SettingsIcon,
  Activity,
  Maximize2,
  Shield,
  User,
  UserCheck
} from 'lucide-react'
import { useBrowserStore } from '../../store/useBrowserStore'
import { useSyncStore } from '../../store/useSyncStore'
import { ProxyModal } from '../ProxyModal/ProxyModal'
import { AccountModal } from '../AccountModal/AccountModal'

export const Header: React.FC = () => {
  const {
    browsers,
    globalUrlInput,
    setGlobalUrlInput,
    selectAll,
    deselectAll,
    setActiveTab
  } = useBrowserStore()

  const { syncSettings, updateSyncSettings } = useSyncStore()
  const [launchCount, setLaunchCount] = useState<number>(10)
  const [isBulkProxyModalOpen, setIsBulkProxyModalOpen] = useState(false)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false)

  const totalCount = browsers.length
  const runningCount = browsers.filter((b) => b.status === 'running').length
  const loadingCount = browsers.filter((b) => b.status === 'loading').length
  const errorCount = browsers.filter((b) => b.status === 'error' || b.status === 'crashed').length
  const masterBrowser = browsers.find((b) => b.isMaster)

  const handleLaunchAll = () => {
    if (window.electronAPI) {
      window.electronAPI.createBrowsers(launchCount)
    }
  }

  const handleCloseAll = () => {
    if (window.electronAPI) {
      window.electronAPI.closeAllBrowsers()
    }
  }

  const handleReloadAll = () => {
    if (window.electronAPI) {
      window.electronAPI.reloadAllBrowsers()
    }
  }

  const handleRestartFailed = () => {
    if (window.electronAPI) {
      window.electronAPI.restartFailedBrowsers()
    }
  }

  const handleNavigateAll = (e: React.FormEvent) => {
    e.preventDefault()
    if (globalUrlInput && window.electronAPI) {
      window.electronAPI.navigateAllBrowsers(globalUrlInput)
    }
  }

  return (
    <header className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex flex-col gap-2.5 shadow-lg select-none">
      {/* Top Bar: Brand, Master Sync, Quick Metrics */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600/20 p-2 rounded-lg border border-blue-500/30 flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-400" />
            <span className="font-bold text-slate-100 tracking-wide">Multi Browser Controller</span>
          </div>
          <span className="text-xs px-2.5 py-1 bg-slate-800 text-slate-400 rounded-md border border-slate-700 font-mono">
            v1.0.0 (WebContentsView)
          </span>
        </div>

        {/* Master Sync Indicator Toggle */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => updateSyncSettings({ enabled: !syncSettings.enabled })}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg border font-semibold text-xs transition-all ${
              syncSettings.enabled
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-sm shadow-emerald-500/20'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            <Zap className={`w-4 h-4 ${syncSettings.enabled ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
            <span>SYNC {syncSettings.enabled ? 'ACTIVE' : 'OFF'}</span>
          </button>

          {masterBrowser && (
            <div className="flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-300 text-xs font-medium">
              <span className="text-amber-400 font-bold">⭐ MASTER:</span>
              <span>{masterBrowser.id}</span>
            </div>
          )}

          {/* Metrics Pills */}
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-md text-slate-300">
              Total: <strong className="text-blue-400">{totalCount}</strong>/100
            </span>
            <span className="px-2.5 py-1 bg-emerald-950/40 border border-emerald-800/50 rounded-md text-emerald-400">
              Running: <strong>{runningCount}</strong>
            </span>
            <span className="px-2.5 py-1 bg-amber-950/40 border border-amber-800/50 rounded-md text-amber-400">
              Loading: <strong>{loadingCount}</strong>
            </span>
            {errorCount > 0 && (
              <span className="px-2.5 py-1 bg-rose-950/40 border border-rose-800/50 rounded-md text-rose-400 animate-pulse">
                Error/Crash: <strong>{errorCount}</strong>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Bar: Action Controls & Global Navigation Bar */}
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-800/60">
        {/* Launch Presets & Main Actions */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-800 rounded-lg border border-slate-700 p-0.5">
            <span className="text-xs text-slate-400 px-2 font-medium">Launch:</span>
            {[1, 5, 10, 25, 50, 100].map((count) => (
              <button
                key={count}
                onClick={() => {
                  setLaunchCount(count)
                  if (window.electronAPI) window.electronAPI.createBrowsers(count)
                }}
                className={`px-2.5 py-1 text-xs rounded font-medium transition-all ${
                  launchCount === count && totalCount === count
                    ? 'bg-blue-600 text-white font-bold'
                    : 'text-slate-300 hover:bg-slate-700'
                }`}
              >
                {count}
              </button>
            ))}
          </div>

          <button
            onClick={handleCloseAll}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-medium transition-all"
            title="Close All Embedded Browsers"
          >
            <Square className="w-3.5 h-3.5" />
            <span>Close All</span>
          </button>

          <button
            onClick={handleReloadAll}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium transition-all"
            title="Reload All Browsers"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Reload All</span>
          </button>

          {errorCount > 0 && (
            <button
              onClick={handleRestartFailed}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-medium transition-all"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Restart Failed</span>
            </button>
          )}

          <div className="h-4 w-px bg-slate-800 mx-1" />

          <button
            onClick={selectAll}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700"
          >
            <CheckSquare className="w-3.5 h-3.5 text-blue-400" />
            <span>Select All</span>
          </button>
          <button
            onClick={deselectAll}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700"
          >
            <SquareDashed className="w-3.5 h-3.5 text-slate-400" />
            <span>Deselect All</span>
          </button>
          <button
            onClick={() => setIsAccountModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 rounded-lg text-xs font-bold border border-emerald-500/40 shadow-sm shadow-emerald-600/20 transition-all"
            title="Import & Manage Real Google Accounts"
          >
            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Real Accounts</span>
          </button>
          <button
            onClick={() => setIsBulkProxyModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/10 hover:bg-blue-600/20 text-blue-300 rounded-lg text-xs font-bold border border-blue-500/30 transition-all"
            title="Import or Manage Proxy IPs"
          >
            <Shield className="w-3.5 h-3.5 text-blue-400" />
            <span>Proxy IPs</span>
          </button>
        </div>

        {/* Global Navigate Bar */}
        <form onSubmit={handleNavigateAll} className="flex-1 max-w-xl flex items-center gap-2">
          <div className="relative flex-1">
            <Globe className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={globalUrlInput}
              onChange={(e) => setGlobalUrlInput(e.target.value)}
              placeholder="Navigate All Browsers to URL..."
              className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none transition-all font-mono"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-blue-600/20 transition-all flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>NAVIGATE ALL</span>
          </button>
        </form>

        <ProxyModal
          browser={null}
          isOpen={isBulkProxyModalOpen}
          onClose={() => setIsBulkProxyModalOpen(false)}
        />

        <AccountModal
          browser={null}
          isOpen={isAccountModalOpen}
          onClose={() => setIsAccountModalOpen(false)}
        />
      </div>
    </header>
  )
}
