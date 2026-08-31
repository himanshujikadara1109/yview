import React, { useState } from 'react'
import { Users, Plus, Folder, Check } from 'lucide-react'
import { useBrowserStore } from '../store/useBrowserStore'
import type { BrowserGroup } from '../types/ipc'

export const Groups: React.FC = () => {
  const { browsers } = useBrowserStore()
  const [groups, setGroups] = useState<BrowserGroup[]>([
    { id: 'group-a', name: 'Group A (E-Commerce)', color: '#3b82f6', browserIds: ['browser-1', 'browser-2', 'browser-3', 'browser-4'] },
    { id: 'group-b', name: 'Group B (Social Media)', color: '#10b981', browserIds: ['browser-5', 'browser-6', 'browser-7'] }
  ])
  const [newGroupName, setNewGroupName] = useState('')

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newGroupName.trim()) return
    const newGroup: BrowserGroup = {
      id: `group-${Date.now()}`,
      name: newGroupName.trim(),
      color: '#ec4899',
      browserIds: []
    }
    setGroups([...groups, newGroup])
    setNewGroupName('')
  }

  const toggleBrowserInGroup = (groupId: string, browserId: string) => {
    setGroups(
      groups.map((g) => {
        if (g.id === groupId) {
          const has = g.browserIds.includes(browserId)
          return {
            ...g,
            browserIds: has ? g.browserIds.filter((id) => id !== browserId) : [...g.browserIds, browserId]
          }
        }
        return g
      })
    )
  }

  return (
    <div className="flex-1 bg-slate-950 p-6 overflow-y-auto space-y-6 select-none">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-400" />
          <span>Browser Groups</span>
        </h1>
        <p className="text-xs text-slate-400">Organize browsers into named groups for targeted synchronization.</p>
      </div>

      {/* Create Group Form */}
      <form onSubmit={handleCreateGroup} className="flex items-center gap-3 bg-slate-900 p-4 border border-slate-800 rounded-xl">
        <input
          type="text"
          value={newGroupName}
          onChange={(e) => setNewGroupName(e.target.value)}
          placeholder="Enter new Group name (e.g. Group C - Test Accounts)..."
          className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-md shadow-blue-600/20 flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Create Group</span>
        </button>
      </form>

      {/* Group List */}
      <div className="grid grid-cols-2 gap-6">
        {groups.map((group) => (
          <div key={group.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Folder className="w-4 h-4 text-blue-400" />
                <span className="font-bold text-slate-200 text-sm">{group.name}</span>
              </div>
              <span className="text-xs px-2 py-0.5 bg-slate-800 text-slate-400 rounded font-mono">
                {group.browserIds.length} Browsers
              </span>
            </div>

            {/* Browsers Checklist */}
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 max-h-48 overflow-y-auto space-y-1.5">
              {browsers.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-2">No active browsers available.</div>
              ) : (
                browsers.map((b) => {
                  const isIn = group.browserIds.includes(b.id)
                  return (
                    <button
                      key={b.id}
                      onClick={() => toggleBrowserInGroup(group.id, b.id)}
                      className={`w-full flex items-center justify-between p-2 rounded text-xs transition-colors ${
                        isIn ? 'bg-blue-600/15 text-blue-300 font-semibold' : 'text-slate-400 hover:bg-slate-900'
                      }`}
                    >
                      <span className="font-mono">{b.id} — {b.title || 'Untitled'}</span>
                      {isIn && <Check className="w-4 h-4 text-blue-400" />}
                    </button>
                  )
                })
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
