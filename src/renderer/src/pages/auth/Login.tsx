import { useState, type FormEvent, type ReactElement } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { loginAccount, saveAuthSession } from '../../services/authApi'
import { validateEmailAddress } from './registrationValidation'
import './auth.css'

interface LoginProps {
  initialEmail: string
  onEmailChange: (email: string) => void
  onBackToWelcome: () => void
  onCreateAccount: () => void
  onForgotPassword: (email: string) => void
  onLoginSuccess: () => void
}

function Login({
  initialEmail,
  onEmailChange,
  onBackToWelcome,
  onCreateAccount,
  onForgotPassword,
  onLoginSuccess
}: LoginProps): ReactElement {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState({ email: false, password: false })
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const emailError = touched.email || submitAttempted ? validateEmailAddress(email) : undefined
  const passwordError =
    (touched.password || submitAttempted) && !password ? 'Enter your password.' : undefined

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setSubmitAttempted(true)
    setSubmitError('')

    if (validateEmailAddress(email) || !password || isSubmitting) {
      return
    }

    setIsSubmitting(true)
    try {
      const auth = await loginAccount({ email: email.trim(), password })
      saveAuthSession(auth, rememberMe)
      onLoginSuccess()
    } catch (error) {
      setIsSubmitting(false)
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to connect to the server.'
      )
    }
  }

  return (
    <main className="auth-screen flex min-h-screen w-full flex-col bg-white text-foreground">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-background px-6">
        <button
          className="inline-flex items-center gap-2 border-0 bg-transparent p-0 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1c1c1c]"
          onClick={onBackToWelcome}
          type="button"
        >
          <ArrowLeft aria-hidden="true" size={14} />
          Back to Welcome
        </button>
        <span className="text-xs font-medium text-muted-foreground">PrintDesk · Sign In</span>
      </header>

      <div className="flex flex-1 items-center justify-center px-8 py-10">
        <div className="w-full max-w-[780px]">
          <div className="mb-8">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Welcome Back</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Sign in to continue managing your printing shop.
            </p>
          </div>

          <form className="space-y-8" noValidate onSubmit={handleSubmit}>
            <section className="grid gap-6 border-t border-border pt-7 md:grid-cols-[220px_1fr]">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Account Credentials</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Enter the email address and password for your PrintDesk account.
                </p>
              </div>

              <div className="flex flex-col gap-5">
                <div>
                  <label
                    className="mb-2 block text-xs font-medium text-foreground"
                    htmlFor="login-email"
                  >
                    Email Address <span className="text-muted-foreground">*</span>
                  </label>
                  <input
                    aria-describedby={emailError ? 'login-email-error' : undefined}
                    aria-invalid={Boolean(emailError)}
                    autoComplete="email"
                    className={`auth-screen__field h-11 w-full rounded-md border bg-white px-3.5 text-[13px] text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none ${
                      emailError ? 'border-primary bg-background' : 'border-border-strong'
                    }`}
                    id="login-email"
                    onBlur={() => setTouched((current) => ({ ...current, email: true }))}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      onEmailChange(event.target.value)
                      setSubmitError('')
                    }}
                    placeholder="name@example.com"
                    required
                    type="email"
                    value={email}
                  />
                </div>

                <div>
                  <label
                    className="mb-2 block text-xs font-medium text-foreground"
                    htmlFor="login-password"
                  >
                    Password <span className="text-muted-foreground">*</span>
                  </label>
                  <div className="relative">
                    <input
                      aria-describedby={passwordError ? 'login-password-error' : undefined}
                      aria-invalid={Boolean(passwordError)}
                      autoComplete="current-password"
                      className={`auth-screen__field h-11 w-full rounded-md border bg-white px-3.5 pr-11 text-[13px] text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none ${
                        passwordError ? 'border-primary bg-background' : 'border-border-strong'
                      }`}
                      id="login-password"
                      onBlur={() => setTouched((current) => ({ ...current, password: true }))}
                      onChange={(event) => {
                        setPassword(event.target.value)
                        setSubmitError('')
                      }}
                      placeholder="Enter your password"
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                    />
                    <button
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-2 rounded border-0 bg-transparent p-1 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-[#1c1c1c]"
                      onClick={() => setShowPassword((current) => !current)}
                      type="button"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" size={16} />
                      ) : (
                        <Eye aria-hidden="true" size={16} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                  <label className="inline-flex items-center gap-2 text-[#4b4b4b]">
                    <input
                      checked={rememberMe}
                      className="h-4 w-4 accent-[#1c1c1c]"
                      onChange={(event) => setRememberMe(event.target.checked)}
                      type="checkbox"
                    />
                    Remember Me
                  </label>
                  <button
                    className="border-0 bg-transparent p-0 font-medium text-foreground underline decoration-[#9a9a9a] underline-offset-2 hover:decoration-[#1c1c1c] focus-visible:outline-2 focus-visible:outline-[#1c1c1c]"
                    onClick={() => onForgotPassword(email)}
                    type="button"
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>
            </section>

            {submitError && (
              <p className="text-xs font-medium text-foreground" role="alert">
                {submitError}
              </p>
            )}

            <div className="flex items-center justify-between border-t border-border pt-6">
              <p className="text-xs text-muted-foreground">
                Don&apos;t have an account?{' '}
                <button
                  className="border-0 bg-transparent p-0 font-semibold text-foreground underline decoration-[#9a9a9a] underline-offset-2 hover:decoration-[#1c1c1c] focus-visible:outline-2 focus-visible:outline-[#1c1c1c]"
                  onClick={onCreateAccount}
                  type="button"
                >
                  Create Account
                </button>
              </p>

              <button
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-primary bg-primary px-5 text-[13px] font-medium text-white transition-colors hover:bg-shell-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1c1c1c] disabled:cursor-wait disabled:opacity-70"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
                    Signing in...
                  </>
                ) : (
                  <>
                    Login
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

export default Login
