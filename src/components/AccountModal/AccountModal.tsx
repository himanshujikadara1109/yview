import React, { useState } from 'react'
import { X, UserCheck, Key, Check, Users, ShieldAlert } from 'lucide-react'
import type { BrowserInstanceInfo, UserProfile } from '../../types/ipc'

interface AccountModalProps {
  browser: BrowserInstanceInfo | null
  isOpen: boolean
  onClose: () => void
}

export const AccountModal: React.FC<AccountModalProps> = ({ browser, isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>('bulk')
  
  // Single Account Form State
  const [fullName, setFullName] = useState(browser?.userProfile?.fullName ?? '')
  const [email, setEmail] = useState(browser?.userProfile?.email ?? '')
  const [password, setPassword] = useState(browser?.userProfile?.password ?? '')

  // Bulk Import State
  const [bulkText, setBulkText] = useState('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  React.useEffect(() => {
    if (browser?.userProfile) {
      setFullName(browser.userProfile.fullName)
      setEmail(browser.userProfile.email)
      setPassword(browser.userProfile.password)
    }
  }, [browser])

  if (!isOpen) return null

  const handleSaveSingle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!browser || !window.electronAPI) return

    if (!email || !password) {
      setStatusMessage('Please enter both Real Gmail ID and Password.')
      return
    }

    const updatedProfile: UserProfile = {
      fullName: fullName.trim() || email.split('@')[0],
      username: email.split('@')[0],
      email: email.trim(),
      password: password.trim(),
      phone: browser.userProfile?.phone || '+91 98250 12345',
      gender: browser.userProfile?.gender || 'Male'
    }

    await window.electronAPI.updateBrowserUserProfile(browser.id, updatedProfile)
    setStatusMessage(`Real Google Account assigned to ${browser.id}!`)
    setTimeout(() => {
      setStatusMessage(null)
      onClose()
    }, 1200)
  }

  const handleApplyBulk = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!window.electronAPI || !bulkText.trim()) return

    const lines = bulkText.split('\n').map((l) => l.trim()).filter(Boolean)
    const ok = await window.electronAPI.importRealAccounts(lines)
    if (ok) {
      setStatusMessage(`Successfully bound ${lines.length} real Google accounts across browser tabs!`)
      setTimeout(() => {
        setStatusMessage(null)
        onClose()
      }, 1500)
    } else {
      setStatusMessage('Failed to parse lines. Use format: email:password (1 per line)')
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-slate-950 px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-100 font-bold text-sm">
            <UserCheck className="w-4 h-4 text-emerald-400" />
            <span>Real Google Accounts Manager {browser ? `— ${browser.id.toUpperCase()}` : ''}</span>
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
            onClick={() => setActiveTab('bulk')}
            className={`flex-1 py-2.5 text-xs font-bold transition-all border-b-2 ${
              activeTab === 'bulk'
                ? 'border-emerald-500 text-emerald-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Bulk Real Accounts Import
          </button>
          <button
            onClick={() => setActiveTab('single')}
            className={`flex-1 py-2.5 text-xs font-bold transition-all border-b-2 ${
              activeTab === 'single'
                ? 'border-emerald-500 text-emerald-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Single Account ({browser ? browser.id : 'Selected'})
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4">
          {statusMessage && (
            <div className="p-3 bg-emerald-600/10 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center gap-2 font-medium">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {activeTab === 'bulk' ? (
            <form onSubmit={handleApplyBulk} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Paste Real Google / Gmail Accounts (1 per line)
                </label>
                <p className="text-[11px] text-slate-400 mb-2">
                  Format: <code className="text-emerald-400">email:password</code> or <code className="text-emerald-400">email:password:name</code>
                </p>
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  rows={6}
                  placeholder={`myrealchannel1@gmail.com:MySecurePass1\nmyrealchannel2@gmail.com:MySecurePass2\nmyrealchannel3@gmail.com:MySecurePass3`}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs font-mono text-slate-200 outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30 transition-all flex items-center justify-center gap-2"
              >
                <Users className="w-4 h-4" />
                <span>Assign Real Accounts to Browsers</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleSaveSingle} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">Account Name (Optional)</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. My Primary Channel"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">Real Gmail / Google Email ID</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.real.account@gmail.com"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">Account Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30 transition-all"
              >
                Save Real Account Credentials
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
