import React, { useEffect, useRef } from 'react'
import { LayoutGrid, Layers, Plus } from 'lucide-react'
import { useBrowserStore } from '../../store/useBrowserStore'
import { BrowserCard } from '../BrowserCard/BrowserCard'

export const BrowserGrid: React.FC = () => {
  const { browsers, gridColumns, setGridColumns } = useBrowserStore()
  const containerRef = useRef<HTMLDivElement>(null)

  // Compute and send WebContentsView bounds to Main process
  useEffect(() => {
    let animFrameId: number

    const updateBounds = () => {
      if (!containerRef.current || !window.electronAPI) return

      const elements = containerRef.current.querySelectorAll('[data-browser-id]')
      const payload: Array<{
        browserId: string
        bounds: { x: number; y: number; width: number; height: number }
        visible: boolean
      }> = []

      const containerRect = containerRef.current.getBoundingClientRect()

      elements.forEach((el) => {
        const browserId = el.getAttribute('data-browser-id')
        if (!browserId) return

        const rect = el.getBoundingClientRect()

        // Clip tile bounds strictly inside container viewport so views never cover Header/Sidebar
        const top = Math.max(rect.top, containerRect.top)
        const bottom = Math.min(rect.bottom, containerRect.bottom)
        const left = Math.max(rect.left, containerRect.left)
        const right = Math.min(rect.right, containerRect.right)

        const width = right - left
        const height = bottom - top

        const isVisible = width > 15 && height > 15

        payload.push({
          browserId,
          bounds: {
            x: Math.round(left),
            y: Math.round(top),
            width: Math.round(width),
            height: Math.round(height)
          },
          visible: isVisible
        })
      })

      if (payload.length > 0) {
        window.electronAPI.updateBrowserBounds(payload)
      }
    }

    const handleScrollOrResize = () => {
      cancelAnimationFrame(animFrameId)
      animFrameId = requestAnimationFrame(updateBounds)
    }

    updateBounds()

    window.addEventListener('resize', handleScrollOrResize)
    const currentContainer = containerRef.current
    if (currentContainer) {
      currentContainer.addEventListener('scroll', handleScrollOrResize)
    }

    const interval = setInterval(updateBounds, 300)

    return () => {
      cancelAnimationFrame(animFrameId)
      clearInterval(interval)
      window.removeEventListener('resize', handleScrollOrResize)
      if (currentContainer) {
        currentContainer.removeEventListener('scroll', handleScrollOrResize)
      }
    }
  }, [browsers, gridColumns])

  const getGridClass = () => {
    switch (gridColumns) {
      case 1:
        return 'grid-cols-1'
      case 2:
        return 'grid-cols-2'
      case 3:
        return 'grid-cols-3'
      case 4:
        return 'grid-cols-4'
      case 5:
        return 'grid-cols-5'
      case 6:
        return 'grid-cols-6'
      case 8:
        return 'grid-cols-8'
      case 10:
        return 'grid-cols-10'
      default:
        return 'grid-cols-6'
    }
  }

  return (
    <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
      {/* Grid Sub-header: Column Selector & Quick Controls */}
      <div className="bg-slate-900/80 px-4 py-2 border-b border-slate-800 flex items-center justify-between select-none">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-300 font-semibold">
            <LayoutGrid className="w-4 h-4 text-blue-400" />
            <span>Grid Layout:</span>
          </div>

          <div className="flex items-center bg-slate-800 rounded-lg border border-slate-700 p-0.5">
            {[1, 2, 3, 4, 5, 6, 8, 10].map((cols) => (
              <button
                key={cols}
                onClick={() => setGridColumns(cols)}
                className={`px-2.5 py-0.5 text-xs font-mono font-semibold rounded transition-all ${
                  gridColumns === cols
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cols}×{cols}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (window.electronAPI) {
                window.electronAPI.createBrowsers(browsers.length + 1)
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 rounded-lg text-xs font-semibold transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Browser</span>
          </button>
        </div>
      </div>

      {/* Grid Scroll Area */}
      <div
        ref={containerRef}
        className="flex-1 p-3 overflow-y-auto"
      >
        {browsers.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-3">
            <Layers className="w-12 h-12 text-slate-700 animate-bounce" />
            <div className="text-center space-y-1">
              <h3 className="text-base font-semibold text-slate-300">No Browsers Running</h3>
              <p className="text-xs text-slate-500">Launch browsers from the top toolbar to start controlling multiple sessions.</p>
            </div>
            <button
              onClick={() => {
                if (window.electronAPI) window.electronAPI.createBrowsers(10)
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg shadow-lg shadow-blue-600/30 transition-all"
            >
              Launch 10 Browsers
            </button>
          </div>
        ) : (
          <div className={`grid ${getGridClass()} gap-3`}>
            {browsers.map((browser) => (
              <BrowserCard key={browser.id} browser={browser} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
