import { useEffect, useState, type ReactElement } from 'react'
import { CheckCircle2, ExternalLink, Lock, RefreshCw, ShieldCheck } from 'lucide-react'
import { getAuthSession, getSubscriptionStatus, type SubscriptionStatus } from '../services/authApi'

export const WEBSITE_SUBSCRIPTION_URL =
  import.meta.env.VITE_WEBSITE_URL
    ? `${import.meta.env.VITE_WEBSITE_URL}/?page=subscription`
    : 'http://localhost:5174/?page=subscription'

interface SubscriptionGateProps {
  subscription: SubscriptionStatus | null
  onSubscribed: (status: SubscriptionStatus) => void
  isFullGate?: boolean
}

export default function SubscriptionGate({
  subscription,
  onSubscribed,
  isFullGate = true
}: SubscriptionGateProps): ReactElement {
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const session = getAuthSession()

  async function refreshStatus(): Promise<void> {
    if (!session?.access_token) return
    setRefreshing(true)
    setError(null)
    try {
      const latest = await getSubscriptionStatus(session.access_token)
      onSubscribed(latest)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh subscription status.')
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    const handleFocus = (): void => {
      void refreshStatus()
    }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token])

  function handleOpenWebsite(): void {
    window.open(WEBSITE_SUBSCRIPTION_URL, '_blank', 'noopener,noreferrer')
  }

  return (
    <div
      className={
        isFullGate
          ? 'flex min-h-[70vh] items-center justify-center p-6'
          : 'rounded-2xl border border-[#e5e5e5] bg-white p-6 shadow-xs'
      }
    >
      <div className="w-full max-w-md rounded-2xl border border-[#e5e5e5] bg-white p-7 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1c1c1c] text-white">
            {subscription?.active ? <CheckCircle2 size={22} /> : <Lock size={22} />}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#1c1c1c]">
              {subscription?.active ? 'Active Monthly Plan' : 'Monthly Subscription'}
            </h2>
            <p className="text-xs text-[#666666]">
              {subscription?.active
                ? `${subscription.days_remaining} days remaining`
                : 'Log in on the PrintDesk website to purchase or renew your ₹400/month plan.'}
            </p>
          </div>
        </div>

        <div className="mb-5 rounded-xl bg-[#f7f7f7] p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium text-[#444444]">PrintDesk Pro (30 Days)</span>
            <span className="text-2xl font-bold text-[#1c1c1c]">₹400</span>
          </div>
          <ul className="mt-3 space-y-1.5 text-xs text-[#555555]">
            <li>• Automatic WhatsApp document capture</li>
            <li>• Built-in Print Preview &amp; page/copy editing</li>
            <li>• Direct 1-click printing &amp; customer tracking</li>
          </ul>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-2.5">
          <button
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1c1c1c] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#333333]"
            onClick={handleOpenWebsite}
            type="button"
          >
            <ExternalLink size={16} />
            {subscription?.active ? 'Manage Subscription on Website' : 'Buy / Renew on Website'}
          </button>

          <button
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#d4d4d4] bg-white px-4 py-2.5 text-xs font-medium text-[#1c1c1c] transition hover:bg-[#f5f5f5] disabled:opacity-60"
            disabled={refreshing}
            onClick={refreshStatus}
            type="button"
          >
            <RefreshCw className={refreshing ? 'animate-spin' : ''} size={14} />
            {refreshing ? 'Checking status...' : 'Refresh Subscription Status'}
          </button>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#777777]">
          <ShieldCheck size={14} />
          Payments are securely processed on the PrintDesk website via Razorpay.
        </p>
      </div>
    </div>
  )
}
