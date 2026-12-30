import { useState, type FormEvent, type ReactElement } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { getAuthSession, registerShop, updateStoredShop } from '../../services/authApi'
import './auth.css'

interface ShopRegistrationProps {
  onShopRegistered: () => void
}

function ShopRegistration({ onShopRegistered }: ShopRegistrationProps): ReactElement {
  const session = getAuthSession()

  const [shopName, setShopName] = useState('')
  const [ownerName, setOwnerName] = useState(session?.user.name ?? '')
  const [email, setEmail] = useState(session?.user.email ?? '')
  const [mobile, setMobile] = useState(session?.user.mobile_no ?? '')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [pincode, setPincode] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setSubmitError('')

    if (!shopName.trim() || !ownerName.trim() || !mobile.trim()) {
      setSubmitError('Shop name, owner name, and mobile number are required.')
      return
    }

    if (!/^\+[1-9]\d{1,14}$/.test(mobile.trim())) {
      setSubmitError('Mobile number must be in international format, e.g. +919876543210.')
      return
    }

    const token = session?.access_token
    if (!token) {
      setSubmitError('Session expired. Please login again.')
      return
    }

    setIsSubmitting(true)
    try {
      const shop = await registerShop(
        {
          shop_name: shopName.trim(),
          owner_name: ownerName.trim(),
          email: email.trim() || undefined,
          mobile: mobile.trim(),
          address: address.trim() || undefined,
          city: city.trim() || undefined,
          state: state.trim() || undefined,
          pincode: pincode.trim() || undefined
        },
        token
      )
      updateStoredShop(shop)
      onShopRegistered()
    } catch (error) {
      setIsSubmitting(false)
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to register shop. Please try again.'
      )
    }
  }

  return (
    <main className="auth-screen flex min-h-screen w-full flex-col bg-white text-foreground">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-background px-6">
        <span className="text-xs font-semibold text-foreground">PrintDesk</span>
        <span className="text-xs font-medium text-muted-foreground">Step 2 of 2 · Shop Registration</span>
      </header>

      <div className="flex flex-1 items-center justify-center px-8 py-10">
        <div className="w-full max-w-[780px]">
        <div className="mb-8">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Register Your Printing Shop
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Add your shop details to activate your 30-day free trial and open your workspace.
          </p>
        </div>

        <form className="space-y-8" noValidate onSubmit={handleSubmit}>
          <section className="grid gap-6 border-t border-border pt-7 md:grid-cols-[220px_1fr]">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Shop Identity</h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Basic business details for your printing shop.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-medium text-foreground" htmlFor="shopName">
                  Shop Name <span className="text-muted-foreground">*</span>
                </label>
                <input
                  className="auth-screen__field h-10 w-full rounded-md border border-border-strong bg-white px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                  id="shopName"
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Sharma Print & Copy"
                  required
                  value={shopName}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-foreground" htmlFor="ownerName">
                  Owner Name <span className="text-muted-foreground">*</span>
                </label>
                <input
                  className="auth-screen__field h-10 w-full rounded-md border border-border-strong bg-white px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                  id="ownerName"
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Owner full name"
                  required
                  value={ownerName}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-foreground" htmlFor="shopEmail">
                  Shop Email
                </label>
                <input
                  className="auth-screen__field h-10 w-full rounded-md border border-border-strong bg-white px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                  id="shopEmail"
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="shop@example.com"
                  type="email"
                  value={email}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-foreground" htmlFor="shopMobile">
                  Shop Mobile <span className="text-muted-foreground">*</span>
                </label>
                <input
                  className="auth-screen__field h-10 w-full rounded-md border border-border-strong bg-white px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                  id="shopMobile"
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+919876543210"
                  required
                  type="tel"
                  value={mobile}
                />
              </div>
            </div>
          </section>

          <section className="grid gap-6 border-t border-border pt-7 md:grid-cols-[220px_1fr]">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Location</h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Optional address details for receipts and shop records.
              </p>
            </div>
            <div className="space-y-6">
              <div>
                <label className="mb-2 block text-xs font-medium text-foreground" htmlFor="address">
                  Shop Address
                </label>
                <input
                  className="auth-screen__field h-10 w-full rounded-md border border-border-strong bg-white px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                  id="address"
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, building, landmark"
                  value={address}
                />
              </div>

              <div className="grid gap-6 sm:grid-cols-3">
                <div>
                  <label className="mb-2 block text-xs font-medium text-foreground" htmlFor="city">
                    City
                  </label>
                  <input
                    className="auth-screen__field h-10 w-full rounded-md border border-border-strong bg-white px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                    id="city"
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    value={city}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-foreground" htmlFor="state">
                    State
                  </label>
                  <input
                    className="auth-screen__field h-10 w-full rounded-md border border-border-strong bg-white px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                    id="state"
                    onChange={(e) => setState(e.target.value)}
                    placeholder="State"
                    value={state}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-foreground" htmlFor="pincode">
                    Pincode
                  </label>
                  <input
                    className="auth-screen__field h-10 w-full rounded-md border border-border-strong bg-white px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                    id="pincode"
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="400001"
                    value={pincode}
                  />
                </div>
              </div>
            </div>
          </section>

          {submitError && (
            <p className="text-xs font-medium text-foreground" role="alert">
              {submitError}
            </p>
          )}

          <div className="flex justify-end border-t border-border pt-6">
            <button
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-primary bg-primary px-5 text-[13px] font-medium text-white transition-colors hover:bg-shell-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1c1c1c] disabled:cursor-wait disabled:opacity-70"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
                  Saving shop...
                </>
              ) : (
                <>
                  Complete Setup &amp; Open Dashboard
                  <ArrowRight aria-hidden="true" size={15} />
                </>
              )}
            </button>
          </div>
        </form>
        </div>
      </div>
    </main>
  )
}

export default ShopRegistration
