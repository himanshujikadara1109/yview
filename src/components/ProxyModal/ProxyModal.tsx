import React, { useState } from 'react'
import { X, Shield, Server, Check, AlertCircle } from 'lucide-react'
import type { BrowserInstanceInfo, ProxyConfig } from '../../types/ipc'

interface ProxyModalProps {
  browser: BrowserInstanceInfo | null
  isOpen: boolean
  onClose: () => void
}

export const ProxyModal: React.FC<ProxyModalProps> = ({ browser, isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'single' | 'bulk' | 'free'>('single')
  const [isFetchingFree, setIsFetchingFree] = useState(false)
  
  // Single Proxy Form State
  const [enabled, setEnabled] = useState(browser?.proxy?.enabled ?? true)
  const [type, setType] = useState<'http' | 'https' | 'socks4' | 'socks5'>(browser?.proxy?.type ?? 'http')
  const [host, setHost] = useState(browser?.proxy?.host ?? '')
  const [port, setPort] = useState(browser?.proxy?.port ? String(browser.proxy.port) : '')
  const [username, setUsername] = useState(browser?.proxy?.username ?? '')
  const [password, setPassword] = useState(browser?.proxy?.password ?? '')

  // Bulk Proxy State
  const [bulkText, setBulkText] = useState('')
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const handleFetchFree = async () => {
    if (!window.electronAPI) return
    setIsFetchingFree(true)
    setSuccessMessage('Fetching working free proxies...')
    try {
      const list = await window.electronAPI.fetchFreeProxies()
      if (list && list.length > 0) {
        setBulkText(list.slice(0, 100).join('\n'))
        setSuccessMessage(`Loaded ${Math.min(list.length, 100)} working free proxies! Switch to "Bulk Proxy Importer" to distribute them.`)
        setActiveTab('bulk')
      } else {
        setSuccessMessage('Could not find any online free proxies. Please try again.')
      }
    } catch (e) {
      setSuccessMessage('Error loading free proxies list.')
    } finally {
      setIsFetchingFree(false)
      setTimeout(() => setSuccessMessage(null), 4000)
    }
  }

  React.useEffect(() => {
    if (browser?.proxy) {
      setEnabled(browser.proxy.enabled)
      setType(browser.proxy.type)
      setHost(browser.proxy.host)
      setPort(String(browser.proxy.port))
      setUsername(browser.proxy.username || '')
      setPassword(browser.proxy.password || '')
    } else {
      setHost('')
      setPort('')
      setUsername('')
      setPassword('')
    }
  }, [browser])

  if (!isOpen) return null

  const handleSaveSingle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!browser || !window.electronAPI) return

    const parsedPort = parseInt(port, 10)
    if (!host || isNaN(parsedPort)) {
      setSuccessMessage('Please enter a valid Host and Port.')
      return
    }

    const proxyConfig: ProxyConfig = {
      enabled,
      type,
      host: host.trim(),
      port: parsedPort,
      username: username.trim() || undefined,
      password: password.trim() || undefined
    }

    await window.electronAPI.setBrowserProxy(browser.id, proxyConfig)
    setSuccessMessage(`Proxy successfully assigned to ${browser.id}!`)
    setTimeout(() => {
      setSuccessMessage(null)
      onClose()
    }, 1200)
  }

  const handleClearProxy = async () => {
    if (!browser || !window.electronAPI) return
    await window.electronAPI.setBrowserProxy(browser.id, null)
    setSuccessMessage(`Proxy cleared for ${browser.id}.`)
    setTimeout(() => {
      setSuccessMessage(null)
      onClose()
    }, 1000)
  }

  const handleApplyBulk = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!window.electronAPI || !bulkText.trim()) return

    const lines = bulkText.split('\n').map((l) => l.trim()).filter(Boolean)
    const ok = await window.electronAPI.setBulkProxies(lines)
    if (ok) {
      setSuccessMessage(`Successfully assigned ${lines.length} proxies across browsers!`)
      setTimeout(() => {
        setSuccessMessage(null)
        onClose()
      }, 1500)
    } else {
      setSuccessMessage('Failed to parse proxy lines. Use format: ip:port or socks5://ip:port')
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-slate-950 px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-100 font-bold text-sm">
            <Shield className="w-4 h-4 text-blue-400" />
            <span>Proxy IP Management {browser ? `— ${browser.id.toUpperCase()}` : ''}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-800 bg-slate-950/50">
          <button
            onClick={() => setActiveTab('single')}
            className={`flex-1 py-2.5 text-xs font-bold transition-all border-b-2 ${
              activeTab === 'single'
                ? 'border-blue-500 text-blue-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Single Proxy ({browser ? browser.id : 'Selected'})
          </button>
          <button
            onClick={() => setActiveTab('bulk')}
            className={`flex-1 py-2.5 text-xs font-bold transition-all border-b-2 ${
              activeTab === 'bulk'
                ? 'border-blue-500 text-blue-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Bulk Proxy Importer
          </button>
          <button
            onClick={() => setActiveTab('free')}
            className={`flex-1 py-2.5 text-xs font-bold transition-all border-b-2 ${
              activeTab === 'free'
                ? 'border-blue-500 text-blue-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            ⚡ Get Free Proxies
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4">
          {successMessage && (
            <div className="p-3 bg-blue-600/10 border border-blue-500/40 rounded-xl text-blue-300 text-xs flex items-center gap-2 font-medium">
              <Check className="w-4 h-4 text-blue-400 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {activeTab === 'single' ? (
            <form onSubmit={handleSaveSingle} className="space-y-4">
              <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-xs font-semibold text-slate-300">Enable Proxy for this Browser</span>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-700 text-blue-600 focus:ring-0 accent-blue-600 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">Protocol</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-blue-500"
                  >
                    <option value="http">HTTP</option>
                    <option value="https">HTTPS</option>
                    <option value="socks4">SOCKS4</option>
                    <option value="socks5">SOCKS5</option>
                  </select>
                </div>

                <div className="col-span-2 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">Host / IP Address</label>
                  <input
                    type="text"
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                    placeholder="e.g. 103.21.12.44"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">Port</label>
                  <input
                    type="text"
                    value={port}
                    onChange={(e) => setPort(e.target.value)}
                    placeholder="8080"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">Username (Optional)</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="user"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">Password (Optional)</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="pass"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleClearProxy}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-slate-700 transition-all"
                >
                  Clear Proxy
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30 transition-all"
                >
                  Save & Apply Proxy
                </button>
              </div>
            </form>
          ) : activeTab === 'bulk' ? (
            <form onSubmit={handleApplyBulk} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Paste Proxy List (1 Proxy per line)
                </label>
                <p className="text-[11px] text-slate-400 mb-2">
                  Supported formats: <code className="text-blue-400">ip:port</code> or <code className="text-blue-400">socks5://ip:port</code> or <code className="text-blue-400">ip:port:user:pass</code>
                </p>
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  rows={6}
                  placeholder={`103.21.12.44:8080\nsocks5://114.31.25.88:1080\n180.151.10.12:8000:user:pass`}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs font-mono text-slate-200 outline-none focus:border-blue-500 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30 transition-all flex items-center justify-center gap-2"
              >
                <Server className="w-4 h-4" />
                <span>Distribute Proxies Across Browsers</span>
              </button>
            </form>
          ) : (
            <div className="space-y-4 py-2 text-center flex flex-col items-center">
              <div className="bg-blue-600/10 p-3 rounded-full border border-blue-500/20 text-blue-400 mb-1">
                <Shield className="w-8 h-8 animate-pulse" />
              </div>
              <h3 className="text-sm font-bold text-slate-200">Automatically Retrieve Free Working Proxies</h3>
              <p className="text-xs text-slate-400 max-w-sm">
                This fetches online HTTP/SOCKS proxies from public servers to mask your real IP address and prevent location leaks.
              </p>
              
              <button
                type="button"
                onClick={handleFetchFree}
                disabled={isFetchingFree}
                className="w-full max-w-xs mt-2 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30 transition-all flex items-center justify-center gap-2"
              >
                {isFetchingFree ? (
                  <>
                    <div className="w-4 h-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                    <span>Fetching Proxies...</span>
                  </>
                ) : (
                  <>
                    <span>⚡ Fetch & Populate Free Proxies</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
