import React, { useState } from 'react'
import {
  RotateCw,
  Star,
  Maximize2,
  X,
  ArrowLeft,
  ArrowRight,
  Globe,
  MapPin,
  Shield,
  User,
  Eye,
  EyeOff,
  Edit3
} from 'lucide-react'
import type { BrowserInstanceInfo } from '../../types/ipc'
import { useBrowserStore } from '../../store/useBrowserStore'
import { ProxyModal } from '../ProxyModal/ProxyModal'
import { AccountModal } from '../AccountModal/AccountModal'

interface BrowserCardProps {
  browser: BrowserInstanceInfo
}

export const BrowserCard: React.FC<BrowserCardProps> = ({ browser }) => {
  const { toggleBrowserSelection, setExpandedBrowserId } = useBrowserStore()
  const [urlInputValue, setUrlInputValue] = useState(browser.url)
  const [isFocused, setIsFocused] = useState(false)
  const [isProxyModalOpen, setIsProxyModalOpen] = useState(false)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  React.useEffect(() => {
    if (!isFocused) {
      setUrlInputValue(browser.url)
    }
  }, [browser.url, isFocused])

  const isMaster = browser.isMaster
  const isSelected = browser.isSelected

  const handleSetMaster = () => {
    if (window.electronAPI) {
      window.electronAPI.setMasterBrowser(isMaster ? null : browser.id)
    }
  }

  const handleReload = () => {
    if (window.electronAPI) {
      window.electronAPI.reloadBrowser(browser.id)
    }
  }

  const handleGoBack = () => {
    if (window.electronAPI) {
      window.electronAPI.goBackBrowser(browser.id)
    }
  }

  const handleGoForward = () => {
    if (window.electronAPI) {
      window.electronAPI.goForwardBrowser(browser.id)
    }
  }

  const handleClose = () => {
    if (window.electronAPI) {
      window.electronAPI.closeBrowser(browser.id)
    }
  }

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (urlInputValue && window.electronAPI) {
      window.electronAPI.navigateBrowser(browser.id, urlInputValue)
    }
  }

  const getStatusBadge = () => {
    switch (browser.status) {
      case 'running':
        return <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">🟢 Running</span>
      case 'loading':
        return <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/30 animate-pulse">🟡 Loading</span>
      case 'error':
      case 'crashed':
        return <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/30">🔴 {browser.status.toUpperCase()}</span>
      default:
        return <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 border border-slate-700">⚫ {browser.status}</span>
    }
  }

  return (
    <div
      className={`flex flex-col bg-slate-900 rounded-xl border overflow-hidden transition-all duration-200 ${isMaster
        ? 'border-amber-500 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/40'
        : isSelected
          ? 'border-blue-500/60'
          : 'border-slate-800 hover:border-slate-700'
        }`}
      style={{ minHeight: '180px' }}
    >
      {/* Tile Header Toolbar */}
      <div className="bg-slate-950 px-2.5 py-1.5 border-b border-slate-800/80 flex items-center justify-between gap-1 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => toggleBrowserSelection(browser.id)}
            className="w-3.5 h-3.5 rounded border-slate-700 text-blue-600 focus:ring-0 cursor-pointer accent-blue-600"
          />

          {/* Master Toggle Badge */}
          <button
            onClick={handleSetMaster}
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-all ${isMaster
              ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700'
              }`}
            title={isMaster ? 'Master Browser Active' : 'Set as Master Browser'}
          >
            <Star className={`w-3 h-3 ${isMaster ? 'fill-current text-slate-950' : 'text-slate-400'}`} />
            <span>{isMaster ? 'MASTER' : 'SET MASTER'}</span>
          </button>

          <span className="font-mono text-xs font-semibold text-slate-200 truncate">
            {browser.id.toUpperCase()}
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleGoBack}
            disabled={!browser.canGoBack}
            className="p-1 text-slate-400 hover:text-slate-200 disabled:opacity-30 rounded hover:bg-slate-800 transition-colors"
            title="Back"
          >
            <ArrowLeft className="w-3 h-3" />
          </button>
          <button
            onClick={handleGoForward}
            disabled={!browser.canGoForward}
            className="p-1 text-slate-400 hover:text-slate-200 disabled:opacity-30 rounded hover:bg-slate-800 transition-colors"
            title="Forward"
          >
            <ArrowRight className="w-3 h-3" />
          </button>
          <button
            onClick={handleReload}
            className="p-1 text-slate-400 hover:text-slate-200 rounded hover:bg-slate-800 transition-colors"
            title="Reload"
          >
            <RotateCw className="w-3 h-3" />
          </button>
          <button
            onClick={() => {
              setExpandedBrowserId(browser.id)
              if (window.electronAPI) window.electronAPI.expandBrowser(browser.id)
            }}
            className="p-1 text-blue-400 hover:text-blue-300 rounded hover:bg-slate-800 transition-colors"
            title="Expand Full Browser"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
          <button
            onClick={handleClose}
            className="p-1 text-rose-400 hover:text-rose-300 rounded hover:bg-slate-800 transition-colors"
            title="Close Browser"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* URL / Location Bar */}
      <form onSubmit={handleUrlSubmit} className="bg-slate-950/60 px-2 py-1 border-b border-slate-800 flex items-center gap-1.5">
        <Globe className="w-3 h-3 text-slate-500 shrink-0" />
        <input
          type="text"
          value={urlInputValue}
          onChange={(e) => setUrlInputValue(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500/60 rounded px-1.5 py-0.5 text-[11px] font-mono text-slate-300 placeholder-slate-600 outline-none truncate"
        />
      </form>

      {/* Geolocation & Proxy Profile Indicator */}
      <div className="bg-slate-950/90 px-2 py-0.5 border-b border-slate-800/80 flex items-center justify-between text-[10px] select-none">
        {browser.location ? (
          <div className="flex items-center gap-1 font-bold truncate text-emerald-400">
            <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="truncate">{browser.location.city} — {browser.location.area}</span>
          </div>
        ) : (
          <span className="text-slate-500 font-mono">Location: Direct</span>
        )}

        <button
          onClick={() => setIsProxyModalOpen(true)}
          className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono border transition-all ${browser.proxy && browser.proxy.enabled
            ? 'bg-blue-600/20 text-blue-300 border-blue-500/40 font-bold'
            : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border-slate-700'
            }`}
          title={browser.proxy && browser.proxy.enabled ? `Proxy: ${browser.proxy.type}://${browser.proxy.host}:${browser.proxy.port}` : 'Configure Proxy IP'}
        >
          <Shield className="w-2.5 h-2.5" />
          <span>
            {browser.proxy && browser.proxy.enabled
              ? `${browser.proxy.host}:${browser.proxy.port}`
              : 'Proxy'}
          </span>
        </button>
      </div>

      {/* Synthetic User Profile & Credentials Bar */}
      {browser.userProfile && (
        <div className="bg-slate-950/95 px-2 py-1 border-b border-slate-800 flex flex-col gap-0.5 text-[10px] select-none">
          <div className="flex items-center justify-between font-mono text-[9.5px]">
            <div className="flex items-center gap-1 text-slate-200 truncate font-semibold">
              <User className="w-3 h-3 text-blue-400 shrink-0" />
              <span className="truncate">{browser.userProfile.fullName}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setIsAccountModalOpen(true)}
                className="p-0.5 text-slate-400 hover:text-emerald-400 rounded transition-colors"
                title="Edit Real Google Account Credentials"
              >
                <Edit3 className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>

          {/* ID & Password Display */}
          <div className="flex items-center justify-between font-mono text-[9px] text-slate-400 bg-slate-900/80 px-1.5 py-0.5 rounded border border-slate-800/80">
            <span className="truncate text-blue-300" title={`ID: ${browser.userProfile.email}`}>
              ID: {browser.userProfile.email}
            </span>
            <div className="flex items-center gap-1 shrink-0 ml-1">
              <span className="text-emerald-400 font-bold">
                Pass: {showPassword ? browser.userProfile.password : '••••••••'}
              </span>
              <button
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-200 ml-0.5"
                title={showPassword ? 'Hide Password' : 'Show Password'}
              >
                {showPassword ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      <ProxyModal
        browser={browser}
        isOpen={isProxyModalOpen}
        onClose={() => setIsProxyModalOpen(false)}
      />

      <AccountModal
        browser={browser}
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
      />

      {/* Embedded View Placeholder Slot — Bounds Calculator Target */}
      <div
        data-browser-id={browser.id}
        className="flex-1 w-full relative bg-slate-950/40 min-h-[120px] flex items-center justify-center"
      >
        {browser.status === 'crashed' || browser.status === 'error' ? (
          <div className="flex flex-col items-center gap-2 p-3 text-center">
            <span className="text-xs font-semibold text-rose-400">Browser Crashed / Load Error</span>
            <button
              onClick={handleReload}
              className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded border border-rose-500/40 text-xs"
            >
              Restart Instance
            </button>
          </div>
        ) : browser.status === 'creating' || browser.status === 'loading' ? (
          <div className="flex flex-col items-center gap-2">
            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-slate-400 font-mono">Loading WebContentsView...</span>
          </div>
        ) : null}
      </div>

      {/* Footer Title & Status Info */}
      <div className="bg-slate-950 px-2.5 py-1 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
        <span className="truncate max-w-[180px] font-medium" title={browser.title}>
          {browser.title || 'Untitled Page'}
        </span>
        {getStatusBadge()}
      </div>
    </div>
  )
}
