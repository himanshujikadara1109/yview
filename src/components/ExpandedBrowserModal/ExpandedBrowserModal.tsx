import React, { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Globe,
  Star,
  Minimize2,
  X,
  MapPin,
  User
} from 'lucide-react'
import { useBrowserStore } from '../../store/useBrowserStore'

export const ExpandedBrowserModal: React.FC = () => {
  const { expandedBrowserId, setExpandedBrowserId, browsers } = useBrowserStore()
  const browser = browsers.find((b) => b.id === expandedBrowserId)
  const [urlInput, setUrlInput] = useState(browser ? browser.url : '')

  React.useEffect(() => {
    if (browser) {
      setUrlInput(browser.url)
    }
  }, [browser?.url])

  if (!expandedBrowserId || !browser) return null

  const handleCloseExpanded = () => {
    setExpandedBrowserId(null)
    if (window.electronAPI) {
      window.electronAPI.expandBrowser(null)
    }
  }

  const handleNavigate = (e: React.FormEvent) => {
    e.preventDefault()
    if (urlInput && window.electronAPI) {
      window.electronAPI.navigateBrowser(browser.id, urlInput)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center p-6 select-none">
      <div className="w-full max-w-6xl h-full flex flex-col bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Expanded Navigation Bar */}
        <div className="bg-slate-950 px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.electronAPI && window.electronAPI.goBackBrowser(browser.id)}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => window.electronAPI && window.electronAPI.goForwardBrowser(browser.id)}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700"
              title="Forward"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => window.electronAPI && window.electronAPI.reloadBrowser(browser.id)}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700"
              title="Reload"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            <button
              onClick={() => window.electronAPI && window.electronAPI.setMasterBrowser(browser.isMaster ? null : browser.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-all ${
                browser.isMaster
                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-black'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{browser.isMaster ? 'MASTER BROWSER' : 'SET AS MASTER'}</span>
            </button>

            {browser.location && (
              <div className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>{browser.location.city} ({browser.location.area})</span>
              </div>
            )}

            {browser.userProfile && (
              <div className="px-2.5 py-1 bg-blue-500/10 border border-blue-500/30 rounded-lg text-blue-300 text-xs font-mono flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-blue-400" />
                <span className="font-bold">{browser.userProfile.fullName}</span>
                <span className="text-slate-400">| ID: {browser.userProfile.email}</span>
                <span className="text-emerald-400 font-bold">| Pass: {browser.userProfile.password}</span>
              </div>
            )}
          </div>

          {/* URL Bar */}
          <form onSubmit={handleNavigate} className="flex-1 max-w-2xl flex items-center gap-2">
            <div className="relative flex-1">
              <Globe className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl pl-9 pr-3 py-1.5 text-xs font-mono text-slate-200 outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30"
            >
              GO
            </button>
          </form>

          {/* Back to Grid button */}
          <button
            onClick={handleCloseExpanded}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold"
          >
            <Minimize2 className="w-4 h-4 text-blue-400" />
            <span>Back to Grid</span>
          </button>
        </div>

        {/* Placeholder viewport slot for Main process WebContentsView bounds overlay */}
        <div className="flex-1 w-full bg-slate-950/40 relative flex items-center justify-center">
          <div className="text-slate-500 text-xs font-mono">
            [Expanded Embedded WebContentsView Active — {browser.id}]
          </div>
        </div>
      </div>
    </div>
  )
}
