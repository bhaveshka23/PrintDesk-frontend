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
    neutral: 'border-[#e0e0e0] bg-[#f5f5f5] text-[#444]',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    warning: 'border-amber-200 bg-amber-50 text-amber-700',
    danger: 'border-red-200 bg-red-50 text-red-700',
    accent: 'border-[#f28c28]/30 bg-[#f28c28]/10 text-[#c2650c]'
  }

  return (
    <span
      className={`inline-flex items-center rounded-none border px-2.5 py-0.5 text-[11px] font-medium capitalize ${styles[tone]}`}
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
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#d8d8d8] bg-[#fafafa] px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#e5e5e5] bg-white text-[#555]">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[#1c1c1c]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-5 text-[#666]">{description}</p>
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
    >
      <div className="w-full max-w-sm rounded-lg border border-[#e5e5e5] bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle size={16} />
            </div>
            <h3 className="text-sm font-semibold text-[#1c1c1c]">{title}</h3>
          </div>
          <button
            aria-label="Close"
            className="rounded p-1 text-[#666] hover:bg-[#f3f3f3] hover:text-[#1c1c1c]"
            onClick={onCancel}
            type="button"
          >
            <X size={15} />
          </button>
        </div>

        <p className="mt-3 text-xs leading-5 text-[#555]">{message}</p>

        <div className="mt-5 flex justify-end gap-2">
          <button
            className="h-9 rounded-md border border-[#d4d4d4] bg-white px-3.5 text-xs font-medium text-[#1c1c1c] hover:bg-[#f5f5f5]"
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
          <button
            className="h-9 rounded-md border border-red-600 bg-red-600 px-3.5 text-xs font-medium text-white hover:bg-red-700"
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
