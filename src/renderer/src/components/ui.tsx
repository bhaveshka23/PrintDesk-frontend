import type { ReactElement, ReactNode } from 'react'
import { AlertTriangle, X } from 'lucide-react'

export function StatusBadge({
  label,
  tone = 'neutral'
}: {
  label: string
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'accent'
}): ReactElement {
  const styles: Record<typeof tone, string> = {
    neutral: 'border-border bg-muted text-foreground',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    danger: 'border-red-200 bg-red-50 text-destructive',
    accent: 'border-accent/30 bg-accent/10 text-accent'
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${styles[tone]}`}
    >
      {label}
    </span>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}): ReactElement {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-background px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-primary shadow-xs">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
}): ReactElement | null {
  if (!open) return null

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
    >
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-50 text-destructive">
              <AlertTriangle size={16} />
            </div>
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          </div>
          <button
            aria-label="Close"
            className="cursor-pointer rounded-lg p-1 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
            onClick={onCancel}
            type="button"
          >
            <X size={15} />
          </button>
        </div>

        <p className="mt-3 text-xs leading-5 text-muted-foreground">{message}</p>

        <div className="mt-5 flex justify-end gap-2">
          <button
            className="h-9 cursor-pointer rounded-lg border border-border-strong bg-card px-3.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted"
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
          <button
            className="h-9 cursor-pointer rounded-lg border border-destructive bg-destructive px-3.5 text-xs font-semibold text-on-destructive transition-colors duration-150 hover:bg-red-700"
            onClick={onConfirm}
            type="button"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
