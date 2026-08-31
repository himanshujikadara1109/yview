import React from 'react'
import {
  LayoutDashboard,
  Globe,
  Users,
  Bookmark,
  Zap,
  Terminal,
  Settings
} from 'lucide-react'
import { useBrowserStore } from '../../store/useBrowserStore'

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab } = useBrowserStore()

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'browsers', label: 'Browsers', icon: Globe },
    { id: 'groups', label: 'Groups', icon: Users },
    { id: 'sessions', label: 'Sessions', icon: Bookmark },
    { id: 'synchronize', label: 'Synchronize', icon: Zap },
    { id: 'logs', label: 'Logs', icon: Terminal },
    { id: 'settings', label: 'Settings', icon: Settings }
  ] as const

  return (
    <aside className="w-56 bg-slate-900 border-r border-slate-800 flex flex-col justify-between p-3 select-none">
      <div className="space-y-1">
        <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Navigation
        </div>

        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>

      {/* Footer Info */}
      <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1.5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Concurrency Pool</span>
          <span className="font-mono text-blue-400 font-bold">10 Workers</span>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Isolation Mode</span>
          <span className="font-mono text-emerald-400">Session Partition</span>
        </div>
      </div>
    </aside>
  )
}
