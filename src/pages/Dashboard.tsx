import React from 'react'
import {
  Globe,
  Zap,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCw,
  Sliders,
  ShieldCheck,
  Server
} from 'lucide-react'
import { useBrowserStore } from '../store/useBrowserStore'
import { useSyncStore } from '../store/useSyncStore'
import { useLogStore } from '../store/useLogStore'

export const Dashboard: React.FC = () => {
  const { browsers, masterBrowserId, setActiveTab } = useBrowserStore()
  const { syncSettings } = useSyncStore()
  const { logs } = useLogStore()

  const total = browsers.length
  const running = browsers.filter((b) => b.status === 'running').length
  const loading = browsers.filter((b) => b.status === 'loading').length
  const errors = browsers.filter((b) => b.status === 'error' || b.status === 'crashed').length
  const master = browsers.find((b) => b.id === masterBrowserId)

  const recentLogs = logs.slice(0, 5)

  return (
    <div className="flex-1 bg-slate-950 p-6 overflow-y-auto space-y-6 select-none">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Control Center Dashboard</h1>
        <p className="text-xs text-slate-400">Real-time status overview of up to 100 embedded WebContentsView browser instances.</p>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Total Active Browsers</span>
            <div className="text-2xl font-black text-slate-100 font-mono mt-1">{total} / 100</div>
          </div>
          <div className="p-3 bg-blue-600/10 border border-blue-500/30 rounded-xl">
            <Globe className="w-6 h-6 text-blue-400" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Master Sync Engine</span>
            <div className="text-sm font-bold text-emerald-400 mt-1 flex items-center gap-1.5">
              <Zap className={`w-4 h-4 ${syncSettings.enabled ? 'animate-pulse text-emerald-400' : 'text-slate-500'}`} />
              <span>{syncSettings.enabled ? 'SYNCHRONIZING' : 'DISABLED'}</span>
            </div>
          </div>
          <div className="p-3 bg-emerald-600/10 border border-emerald-500/30 rounded-xl">
            <Sliders className="w-6 h-6 text-emerald-400" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Running / Healthy</span>
            <div className="text-2xl font-black text-emerald-400 font-mono mt-1">{running}</div>
          </div>
          <div className="p-3 bg-emerald-600/10 border border-emerald-500/30 rounded-xl">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Failed / Crashed</span>
            <div className="text-2xl font-black text-rose-400 font-mono mt-1">{errors}</div>
          </div>
          <div className="p-3 bg-rose-600/10 border border-rose-500/30 rounded-xl">
            <AlertTriangle className="w-6 h-6 text-rose-400" />
          </div>
        </div>
      </div>

      {/* Middle Layout: Master Browser Widget & Quick Actions */}
      <div className="grid grid-cols-3 gap-6">
        {/* Master Status */}
        <div className="col-span-2 bg-slate-900 border border-amber-500/30 rounded-xl p-5 space-y-4 shadow-lg shadow-amber-500/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-amber-400 text-lg font-black">⭐ MASTER BROWSER</span>
              <span className="text-xs px-2 py-0.5 bg-amber-500/10 text-amber-300 border border-amber-500/30 rounded font-mono">
                {master ? master.id : 'NONE SELECTED'}
              </span>
            </div>
            <button
              onClick={() => setActiveTab('browsers')}
              className="text-xs text-blue-400 hover:text-blue-300 font-medium"
            >
              Open Browser Grid →
            </button>
          </div>

          {master ? (
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">Current Page Title:</span>
                <span className="text-slate-200 font-semibold truncate max-w-sm">{master.title}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400 font-medium">URL:</span>
                <span className="text-blue-400 truncate max-w-sm">{master.url}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">Session Partition:</span>
                <span className="text-slate-400 font-mono">{master.partition}</span>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-center text-slate-500 text-xs">
              No Master browser designated. Click "Set Master" on any browser tile to enable action replication.
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => window.electronAPI && window.electronAPI.createBrowsers(20)}
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Launch 20 Browsers</span>
            </button>
            <button
              onClick={() => window.electronAPI && window.electronAPI.createBrowsers(50)}
              className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold border border-slate-700 transition-all flex items-center justify-center gap-2"
            >
              <Server className="w-4 h-4 text-blue-400" />
              <span>Launch 50 Browsers</span>
            </button>
          </div>
        </div>

        {/* Security & Concurrency Specs */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Architecture Specs</span>
          </h3>

          <div className="space-y-2 text-xs text-slate-300">
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">Embedded Engine:</span>
              <span className="font-mono text-emerald-400">WebContentsView</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">Context Isolation:</span>
              <span className="font-mono text-emerald-400">Enabled (True)</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">Node Integration:</span>
              <span className="font-mono text-emerald-400">Disabled (False)</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">Action Resolution:</span>
              <span className="font-mono text-blue-400">7-Fallback DOM Cascade</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-800">
              <span className="text-slate-400">Command Concurrency:</span>
              <span className="font-mono text-blue-400">10 Worker Limit</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Sensitive Field Masking:</span>
              <span className="font-mono text-emerald-400">Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Command Logs Stream */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-200">Recent Master Synchronization Logs</h3>
          <button onClick={() => setActiveTab('logs')} className="text-xs text-blue-400 hover:text-blue-300 font-medium">
            View All Logs →
          </button>
        </div>

        {recentLogs.length === 0 ? (
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-center text-slate-500 text-xs font-mono">
            No actions captured yet. Interact with the Master browser to see real-time command replication logs.
          </div>
        ) : (
          <div className="space-y-2">
            {recentLogs.map((log) => (
              <div key={log.id} className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 bg-blue-600/20 text-blue-300 rounded font-bold uppercase">{log.type}</span>
                  <span className="text-slate-300">{log.details}</span>
                </div>
                <div className="flex items-center gap-4 text-slate-400">
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                  <span className="text-emerald-400 font-bold">{log.durationMs}ms</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
