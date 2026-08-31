import React from 'react'
import { Settings as SettingsIcon, Shield, Cpu, Globe, Save } from 'lucide-react'
import { useSettingsStore } from '../store/useSettingsStore'

export const Settings: React.FC = () => {
  const { appSettings, updateAppSettings } = useSettingsStore()

  return (
    <div className="flex-1 bg-slate-950 p-6 overflow-y-auto space-y-6 select-none">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <SettingsIcon className="w-5 h-5 text-blue-400" />
          <span>Application Settings</span>
        </h1>
        <p className="text-xs text-slate-400">Manage performance thresholds, browser defaults, and sensitive field security rules.</p>
      </div>

      {/* Browser Defaults */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <Globe className="w-4 h-4 text-blue-400" />
          <span>Browser Default Preferences</span>
        </h3>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Default Startup URL</label>
            <input
              type="text"
              value={appSettings.defaultUrl}
              onChange={(e) => updateAppSettings({ defaultUrl: e.target.value })}
              className="w-full max-w-lg bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Profile Persistence Strategy</label>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="persistence"
                  checked={appSettings.profilePersistence === 'persistent'}
                  onChange={() => updateAppSettings({ profilePersistence: 'persistent' })}
                  className="accent-blue-600"
                />
                <span>Persistent Profiles (persist:browser-1..100)</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="persistence"
                  checked={appSettings.profilePersistence === 'temporary'}
                  onChange={() => updateAppSettings({ profilePersistence: 'temporary' })}
                  className="accent-blue-600"
                />
                <span>Temporary In-Memory Sessions</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Performance & Concurrency */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-blue-400" />
          <span>Performance & Command Concurrency</span>
        </h3>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Command Concurrency Limit: <strong className="text-blue-400 font-mono">{appSettings.concurrencyLimit} Parallel Workers</strong>
            </label>
            <div className="flex items-center gap-2">
              {[5, 10, 20, 50, 100].map((limit) => (
                <button
                  key={limit}
                  onClick={() => updateAppSettings({ concurrencyLimit: limit })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-all ${
                    appSettings.concurrencyLimit === limit
                      ? 'bg-blue-600 text-white border-blue-500 shadow-md'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {limit} Workers
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <div>
              <div className="text-xs font-bold text-slate-200">Automatic Command Retries</div>
              <div className="text-[11px] text-slate-400">Retry failed slave executions up to {appSettings.maxRetries} times</div>
            </div>
            <input
              type="checkbox"
              checked={appSettings.retryEnabled}
              onChange={(e) => updateAppSettings({ retryEnabled: e.target.checked })}
              className="w-4 h-4 rounded border-slate-700 text-blue-600 focus:ring-0 accent-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Security & Masking */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-400" />
          <span>Security & Sensitive Field Protection</span>
        </h3>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-200">Mask Sensitive Input Fields</div>
            <div className="text-[11px] text-slate-400">Automatically prevent capturing and replicating passwords, credit card numbers, and OTP codes from Master</div>
          </div>
          <input
            type="checkbox"
            checked={appSettings.maskSensitiveFields}
            onChange={(e) => updateAppSettings({ maskSensitiveFields: e.target.checked })}
            className="w-4 h-4 rounded border-slate-700 text-emerald-600 focus:ring-0 accent-emerald-600"
          />
        </div>
      </div>
    </div>
  )
}
