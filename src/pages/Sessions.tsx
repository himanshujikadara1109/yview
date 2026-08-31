import React, { useState, useEffect } from 'react'
import { Bookmark, Save, Play, Trash2, FolderPlus } from 'lucide-react'
import type { BrowserSession } from '../types/ipc'

export const Sessions: React.FC = () => {
  const [sessions, setSessions] = useState<BrowserSession[]>([])
  const [sessionNameInput, setSessionNameInput] = useState('')

  const fetchSessions = async () => {
    if (window.electronAPI) {
      const data = await window.electronAPI.getSessions()
      setSessions(data)
    }
  }

  useEffect(() => {
    fetchSessions()
  }, [])

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sessionNameInput.trim() || !window.electronAPI) return
    await window.electronAPI.saveSession(sessionNameInput.trim())
    setSessionNameInput('')
    fetchSessions()
  }

  const handleLoadSession = async (id: string) => {
    if (window.electronAPI) {
      await window.electronAPI.loadSession(id)
    }
  }

  const handleDeleteSession = async (id: string) => {
    if (window.electronAPI) {
      await window.electronAPI.deleteSession(id)
      fetchSessions()
    }
  }

  return (
    <div className="flex-1 bg-slate-950 p-6 overflow-y-auto space-y-6 select-none">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-blue-400" />
          <span>Session Presets & Storage</span>
        </h1>
        <p className="text-xs text-slate-400">Save and reload full 100-browser configurations, URLs, master selection, and sync presets.</p>
      </div>

      {/* Save Session Form */}
      <form onSubmit={handleSaveSession} className="flex items-center gap-3 bg-slate-900 p-4 border border-slate-800 rounded-xl">
        <input
          type="text"
          value={sessionNameInput}
          onChange={(e) => setSessionNameInput(e.target.value)}
          placeholder="Session Preset Name (e.g. 100 Browsers E-Commerce Test)..."
          className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold shadow-md shadow-blue-600/20 flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          <span>Save Current Session</span>
        </button>
      </form>

      {/* Saved Sessions Cards */}
      <div className="space-y-3">
        {sessions.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs">
            No saved sessions found. Save your current browser configuration to restore it anytime.
          </div>
        ) : (
          sessions.map((s) => (
            <div key={s.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-200">{s.name}</h3>
                <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
                  <span>Browsers: <strong className="text-blue-400">{s.browserCount}</strong></span>
                  <span>Created: {new Date(s.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleLoadSession(s.id)}
                  className="px-3.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-xs font-bold flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Load Preset</span>
                </button>
                <button
                  onClick={() => handleDeleteSession(s.id)}
                  className="p-2 text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg"
                  title="Delete Session"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
