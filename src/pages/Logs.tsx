import React, { useState } from 'react'
import { Terminal, Trash2, Search, CheckCircle, AlertTriangle } from 'lucide-react'
import { useLogStore } from '../store/useLogStore'

export const Logs: React.FC = () => {
  const { logs, clearLogs } = useLogStore()
  const [searchQuery, setSearchQuery] = useState('')

  const filteredLogs = logs.filter(
    (l) =>
      l.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.sourceId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (l.details && l.details.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  return (
    <div className="flex-1 bg-slate-950 p-6 overflow-y-auto space-y-6 select-none">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Terminal className="w-5 h-5 text-blue-400" />
            <span>Command Execution & Action Logs</span>
          </h1>
          <p className="text-xs text-slate-400">Detailed real-time execution log of Master captured actions across Slave browsers.</p>
        </div>

        <button
          onClick={clearLogs}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-semibold"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Logs</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter logs by command type, master ID, or details..."
          className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 outline-none"
        />
      </div>

      {/* Logs Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-950 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              <th className="p-3">Time</th>
              <th className="p-3">Command</th>
              <th className="p-3">Source Master</th>
              <th className="p-3">Target Slaves</th>
              <th className="p-3">Result</th>
              <th className="p-3">Duration</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-xs font-mono">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  No log entries recorded.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-3 text-slate-400 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 bg-blue-600/20 text-blue-300 rounded font-bold uppercase text-[10px]">
                      {log.type}
                    </span>
                  </td>
                  <td className="p-3 text-amber-400 font-semibold">{log.sourceId}</td>
                  <td className="p-3 text-slate-300">{log.targetCount} Slaves</td>
                  <td className="p-3">
                    {log.failedCount === 0 ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{log.successCount}/{log.targetCount} OK</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{log.failedCount} Failed</span>
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-emerald-400 font-bold">{log.durationMs}ms</td>
                  <td className="p-3 text-slate-400 max-w-xs truncate" title={log.details}>
                    {log.details || '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
