import type { ReactElement } from 'react'
import { ArrowLeft } from 'lucide-react'
import printDeskLogo from '../../assets/printdesk-logo.png'
import './auth.css'

interface ForgotPasswordProps {
  email: string
  onBackToLogin: () => void
  onBackToWelcome: () => void
}

function ForgotPassword({
  email,
  onBackToLogin,
  onBackToWelcome
}: ForgotPasswordProps): ReactElement {
  return (
    <main className="auth-screen relative flex min-h-screen items-center justify-center overflow-y-auto bg-[#1C1B20] px-5 py-8 text-white">
      <div aria-hidden="true" className="auth-screen__waves pointer-events-none absolute inset-0" />

      <section className="relative z-10 w-full max-w-[420px]">
        <button
          className="mb-8 inline-flex items-center gap-2 border-0 bg-transparent p-0 text-xs text-shell-muted transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F28C28]"
          onClick={onBackToLogin}
          type="button"
        >
          <ArrowLeft aria-hidden="true" size={15} />
          Back to Login
        </button>

        <div className="mb-8 flex items-center gap-3">
          <img
            alt=""
            className="h-12 w-12 rounded-lg bg-white object-contain"
            src={printDeskLogo}
          />
          <span className="text-lg font-semibold tracking-tight">PrintDesk</span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-white">Forgot Password</h1>
        <p className="mt-3 text-sm leading-6 text-shell-muted">
          Password recovery is not available in this temporary demo.
        </p>
        {email && (
          <p className="mt-4 text-sm text-white">
            Account email: <span className="font-medium">{email}</span>
          </p>
        )}
        <p className="mt-5 border-l-2 border-[#F28C28] bg-shell-soft px-3 py-2 text-xs leading-5 text-shell-muted">
          No password reset email has been sent.
        </p>
        <button
          className="mt-6 inline-flex h-10 items-center justify-center rounded-md border border-shell-border bg-transparent px-4 text-xs font-medium text-white transition-colors hover:bg-[#303034] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F28C28]"
          onClick={onBackToWelcome}
          type="button"
        >
          Back to Welcome
        </button>
      </section>
    </main>
  )
}

export default ForgotPassword
