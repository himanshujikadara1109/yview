import React from 'react'
import { Zap, MousePointer, Type, Keyboard, MoveVertical, Globe, RefreshCw, CheckCircle2 } from 'lucide-react'
import { useSyncStore } from '../store/useSyncStore'
import type { SyncTargetMode } from '../types/ipc'

export const SyncPanel: React.FC = () => {
  const { syncSettings, updateSyncSettings } = useSyncStore()

  const syncOptions = [
    { key: 'syncClick', label: 'Click Events', icon: MousePointer, description: 'Replicate element clicks' },
    { key: 'syncDblClick', label: 'Double Click Events', icon: MousePointer, description: 'Replicate double clicks' },
    { key: 'syncInput', label: 'Input & Form Events', icon: Type, description: 'Replicate text typing and input changes' },
    { key: 'syncKeyboard', label: 'Keyboard Key Press', icon: Keyboard, description: 'Replicate enter and non-modifier key presses' },
    { key: 'syncScroll', label: 'Window Scroll', icon: MoveVertical, description: 'Replicate scroll offsets' },
    { key: 'syncNavigation', label: 'URL Navigation', icon: Globe, description: 'Replicate master address changes' },
    { key: 'syncBackForward', label: 'Back / Forward', icon: RefreshCw, description: 'Replicate history navigation' },
    { key: 'syncReload', label: 'Reload Page', icon: RefreshCw, description: 'Replicate page reloads' }
  ] as const

  return (
    <div className="flex-1 bg-slate-950 p-6 overflow-y-auto space-y-6 select-none">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Zap className="w-5 h-5 text-emerald-400" />
          <span>Synchronization Control Panel</span>
        </h1>
        <p className="text-xs text-slate-400">Configure real-time event capture filters and target replication rules from Master to Slaves.</p>
      </div>

      {/* Main Master Switch */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-200">Global Master-to-Slave Action Replication</h3>
          <p className="text-xs text-slate-400">When enabled, interactions in the Master browser are captured and executed across Slaves.</p>
        </div>

        <button
          onClick={() => updateSyncSettings({ enabled: !syncSettings.enabled })}
          className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 ${
            syncSettings.enabled
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
          }`}
        >
          <Zap className="w-4 h-4 fill-current" />
          <span>MASTER SYNC: {syncSettings.enabled ? 'ENABLED' : 'DISABLED'}</span>
        </button>
      </div>

      {/* Target Mode Selection */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-200">Synchronization Targets</h3>
        <div className="grid grid-cols-3 gap-4">
          {[
            { id: 'all', label: 'All Browsers', desc: 'Replicate action to every active browser instance (except Master)' },
            { id: 'selected', label: 'Selected Browsers', desc: 'Replicate only to browsers with checked selection boxes' },
            { id: 'group', label: 'Browser Group', desc: 'Replicate exclusively to browsers in target group' }
          ].map((mode) => {
            const isSelected = syncSettings.targetMode === mode.id
            return (
              <button
                key={mode.id}
                onClick={() => updateSyncSettings({ targetMode: mode.id as SyncTargetMode })}
                className={`p-4 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-blue-600/15 border-blue-500/50 text-blue-300 font-semibold'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-200">{mode.label}</span>
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                </div>
                <p className="text-[11px] text-slate-400">{mode.desc}</p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Event Filters Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-200">Supported Event Replication Filters</h3>
        <div className="grid grid-cols-2 gap-4">
          {syncOptions.map((opt) => {
            const Icon = opt.icon
            const isEnabled = Boolean(syncSettings[opt.key])

            return (
              <div
                key={opt.key}
                onClick={() => updateSyncSettings({ [opt.key]: !isEnabled })}
                className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                  isEnabled
                    ? 'bg-slate-950 border-emerald-500/40 text-slate-100'
                    : 'bg-slate-950/60 border-slate-800/80 text-slate-500 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isEnabled ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-200">{opt.label}</div>
                    <div className="text-[11px] text-slate-400">{opt.description}</div>
                  </div>
                </div>

                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={() => {}}
                  className="w-4 h-4 rounded border-slate-700 text-emerald-600 focus:ring-0 accent-emerald-600"
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
