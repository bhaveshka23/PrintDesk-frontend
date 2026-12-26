import { useState, type ReactElement } from 'react'
import { CheckCircle2, CreditCard, Lock, ShieldCheck } from 'lucide-react'
import {
  createSubscriptionOrder,
  getAuthSession,
  verifySubscriptionPayment,
  type SubscriptionStatus
} from '../services/authApi'

interface RazorpayOptions {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  prefill?: {
    name?: string
    email?: string
    contact?: string
  }
  theme?: {
    color?: string
  }
  handler: (response: {
    razorpay_order_id: string
    razorpay_payment_id: string
    razorpay_signature: string
  }) => void
  modal?: {
    ondismiss?: () => void
  }
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void }
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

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
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const session = getAuthSession()

  async function handlePayNow(): Promise<void> {
    if (!session?.access_token) {
      setError('Please log in again to continue.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const loaded = await loadRazorpayScript()
      if (!loaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout. Check your internet connection.')
      }

      const order = await createSubscriptionOrder(session.access_token)

      const originalClose = window.close
      window.close = () => {}

      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount_paise,
        currency: order.currency,
        name: 'PrintDesk',
        description: 'Monthly Shop Recharge (30 Days)',
        order_id: order.order_id,
        prefill: {
          name: session.user.name,
          email: session.user.email,
          contact: session.user.mobile_no
        },
        theme: { color: '#1c1c1c' },
        ...( { redirect: false } as Record<string, unknown> ),
        handler: async (response) => {
          try {
            const verified = await verifySubscriptionPayment(
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              },
              session.access_token
            )
            onSubscribed(verified.subscription)
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Payment verification failed.')
          } finally {
            setLoading(false)
            window.setTimeout(() => {
              window.close = originalClose
            }, 1500)
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false)
            window.setTimeout(() => {
              window.close = originalClose
            }, 1500)
          }
        }
      })

      rzp.open()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initiate payment.')
      setLoading(false)
    }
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
              {subscription?.active ? 'Active Monthly Plan' : 'Monthly Recharge Required'}
            </h2>
            <p className="text-xs text-[#666666]">
              {subscription?.active
                ? `${subscription.days_remaining} days remaining`
                : 'Recharge ₹400/month to unlock WhatsApp auto-print & preview'}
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

        <button
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1c1c1c] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#333333] disabled:opacity-60"
          disabled={loading}
          onClick={handlePayNow}
          type="button"
        >
          <CreditCard size={16} />
          {loading
            ? 'Processing...'
            : subscription?.active
              ? 'Extend Plan (+30 Days for ₹400)'
              : 'Pay ₹400 with Razorpay'}
        </button>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#777777]">
          <ShieldCheck size={14} />
          Secured by Razorpay • HMAC-SHA256 verified
        </p>
      </div>
    </div>
  )
}
