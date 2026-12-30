import { useEffect, useState, type ReactElement } from 'react'
import { Download, RefreshCw, X } from 'lucide-react'
import type { UpdateStatusPayload } from '../../../preload/index.d'

export default function UpdateBanner(): ReactElement | null {
  const [status, setStatus] = useState<UpdateStatusPayload>({ state: 'idle' })
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const updater = window.api.updater
    if (!updater) return

    updater.getStatus().then(setStatus).catch(() => {})
    const unsub = updater.onStatusChange((next) => {
      setStatus(next)
      if (next.state === 'available' || next.state === 'downloading' || next.state === 'downloaded') {
        setDismissed(false)
      }
    })
    return () => unsub()
  }, [])

  if (
    dismissed ||
    status.state === 'idle' ||
    status.state === 'checking' ||
    status.state === 'not-available'
  ) {
    return null
  }

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 text-xs text-foreground shadow-lg backdrop-blur-md"
      role="status"
    >
      <div className="min-w-0 flex-1">
        {status.state === 'available' && (
          <p className="font-medium">Update v{status.version} available. Downloading...</p>
        )}
        {status.state === 'downloading' && (
          <div>
            <p className="font-medium">
              Downloading update{status.version ? ` v${status.version}` : ''} ({status.percent ?? 0}
              %)
            </p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-150"
                style={{ width: `${status.percent ?? 0}%` }}
              />
            </div>
          </div>
        )}
        {status.state === 'downloaded' && (
          <div className="flex items-center gap-3">
            <span className="font-medium">Update v{status.version} ready to install.</span>
            <button
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover"
              onClick={() => window.api.updater?.install()}
              type="button"
            >
              <RefreshCw size={12} />
              Install &amp; Restart
            </button>
          </div>
        )}
        {status.state === 'error' && (
          <div className="flex items-center gap-2">
            <Download className="shrink-0 text-destructive" size={14} />
            <span className="truncate text-destructive">{status.error || 'Update check failed.'}</span>
          </div>
        )}
      </div>

      <button
        aria-label="Dismiss update notification"
        className="cursor-pointer rounded-md p-0.5 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
        onClick={() => setDismissed(true)}
        type="button"
      >
        <X size={14} />
      </button>
    </div>
  )
}
