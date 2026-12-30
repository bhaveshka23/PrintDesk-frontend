import {
  useState,
  type FormEvent,
  type HTMLInputTypeAttribute,
  type ReactElement,
  type ReactNode
} from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { registerAccount, saveAuthSession } from '../../services/authApi'
import {
  getPasswordStrength,
  validateRegistration,
  type RegistrationField,
  type RegistrationValues
} from './registrationValidation'
import './auth.css'

interface RegisterProps {
  initialEmail: string
  onBackToWelcome: () => void
  onLogin: () => void
  onMockSubmit: (email: string) => void
}

interface TextFieldProps {
  id: RegistrationField
  label: string
  value: string
  error?: string
  type?: HTMLInputTypeAttribute
  autoComplete: string
  placeholder: string
  endAdornment?: ReactNode
  onChange: (value: string) => void
  onBlur: () => void
}

const initialValues: RegistrationValues = {
  ownerName: '',
  email: '',
  mobile: '',
  password: '',
  confirmPassword: ''
}

function TextField({
  id,
  label,
  value,
  error,
  type = 'text',
  autoComplete,
  placeholder,
  endAdornment,
  onChange,
  onBlur
}: TextFieldProps): ReactElement {
  const errorId = `${id}-error`

  return (
    <div className="mb-4 min-w-0">
      <label className="mb-2 block text-xs font-medium text-foreground" htmlFor={id}>
        {label} <span className="text-muted-foreground">*</span>
      </label>
      <div className="relative">
        <input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          autoComplete={autoComplete}
          className={`auth-screen__field h-11 w-full rounded-md border bg-white px-3.5 text-[13px] text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none ${
            endAdornment ? 'pr-10' : ''
          } ${error ? 'border-primary bg-background' : 'border-border-strong'}`}
          id={id}
          name={id}
          onBlur={onBlur}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required
          type={type}
          value={value}
        />
        {endAdornment && (
          <div className="absolute inset-y-0 right-2 flex items-center">{endAdornment}</div>
        )}
      </div>
    </div>
  )
}

function Register({
  initialEmail,
  onBackToWelcome,
  onLogin,
  onMockSubmit
}: RegisterProps): ReactElement {
  const [values, setValues] = useState<RegistrationValues>(() => ({
    ...initialValues,
    email: initialEmail
  }))
  const [touched, setTouched] = useState<Partial<Record<RegistrationField, boolean>>>({})
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const errors = validateRegistration(values)
  const passwordStrength = getPasswordStrength(values.password)

  function updateField(field: RegistrationField, value: string): void {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function fieldError(field: RegistrationField): string | undefined {
    return touched[field] || submitAttempted ? errors[field] : undefined
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setSubmitAttempted(true)
    setTouched({
      ownerName: true,
      email: true,
      mobile: true,
      password: true,
      confirmPassword: true
    })

    if (Object.keys(errors).length > 0 || isSubmitting) {
      return
    }

    setIsSubmitting(true)
    setSubmitError('')
    const rawMobile = values.mobile.trim()
    const formattedMobile = rawMobile.startsWith('+') ? rawMobile : `+91${rawMobile}`
    try {
      const auth = await registerAccount({
        name: values.ownerName.trim(),
        email: values.email.trim(),
        mobile: formattedMobile,
        password: values.password
      })
      saveAuthSession(auth, true)
      onMockSubmit(values.email.trim())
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
        <span className="text-xs font-medium text-muted-foreground">Step 1 of 2 · User Registration</span>
      </header>

      <div className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-[780px]">
        <div className="mb-12">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Create Your Account
          </h1>
          <p className="mt-4 text-xs text-muted-foreground">
            Set up your personal PrintDesk credentials before registering your shop.
          </p>
        </div>

        <form className="space-y-8" noValidate onSubmit={handleSubmit}>
          <section className="grid gap-6 border-t border-border pt-7 md:grid-cols-[220px_1fr]">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Personal Details</h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Used to sign in and identify you as the shop owner.
              </p>
            </div>
            <div className="space-y-8 ">
              <TextField
                autoComplete="name"
                error={fieldError('ownerName')}
                id="ownerName"
                label="Full Name"
                onBlur={() => setTouched((current) => ({ ...current, ownerName: true }))}
                onChange={(value) => updateField('ownerName', value)}
                placeholder="Your full name"
                value={values.ownerName}
              />

              <TextField
                autoComplete="email"
                error={fieldError('email')}
                id="email"
                label="Email Address"
                onBlur={() => setTouched((current) => ({ ...current, email: true }))}
                onChange={(value) => updateField('email', value)}
                placeholder="name@example.com"
                type="email"
                value={values.email}
              />

              <TextField
                autoComplete="tel"
                error={fieldError('mobile')}
                id="mobile"
                label="Mobile Number"
                onBlur={() => setTouched((current) => ({ ...current, mobile: true }))}
                onChange={(value) => updateField('mobile', value)}
                placeholder="+919876543210"
                type="tel"
                value={values.mobile}
              />
            </div>
          </section>

          <section className="grid gap-6 border-t border-border pt-7 md:grid-cols-[220px_1fr]">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Security</h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Use at least 8 characters with a mix of letters and numbers.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <TextField
                  autoComplete="new-password"
                  endAdornment={
                    <button
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="rounded border-0 bg-transparent p-1 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-[#1c1c1c]"
                      onClick={() => setShowPassword((current) => !current)}
                      type="button"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" size={16} />
                      ) : (
                        <Eye aria-hidden="true" size={16} />
                      )}
                    </button>
                  }
                  error={fieldError('password')}
                  id="password"
                  label="Password"
                  onBlur={() => setTouched((current) => ({ ...current, password: true }))}
                  onChange={(value) => updateField('password', value)}
                  placeholder="At least 8 characters"
                  type={showPassword ? 'text' : 'password'}
                  value={values.password}
                />
                <div className="mt-2 flex items-center gap-2">
                  <div
                    aria-label={`Password strength: ${passwordStrength.label}`}
                    aria-valuemax={5}
                    aria-valuemin={0}
                    aria-valuenow={passwordStrength.score}
                    className="flex flex-1 gap-1"
                    role="meter"
                  >
                    {Array.from({ length: 5 }, (_, index) => (
                      <span
                        className={`h-1 flex-1 rounded-full ${
                          index < passwordStrength.score ? 'bg-primary' : 'bg-[#e5e5e5]'
                        }`}
                        key={index}
                      />
                    ))}
                  </div>
                  <span className="min-w-[48px] text-right text-[10px] text-muted-foreground">
                    {passwordStrength.label}
                  </span>
                </div>
              </div>

              <TextField
                autoComplete="new-password"
                endAdornment={
                  <button
                    aria-label={
                      showConfirmation ? 'Hide confirmation password' : 'Show confirmation password'
                    }
                    className="rounded border-0 bg-transparent p-1 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-[#1c1c1c]"
                    onClick={() => setShowConfirmation((current) => !current)}
                    type="button"
                  >
                    {showConfirmation ? (
                      <EyeOff aria-hidden="true" size={16} />
                    ) : (
                      <Eye aria-hidden="true" size={16} />
                    )}
                  </button>
                }
                error={fieldError('confirmPassword')}
                id="confirmPassword"
                label="Confirm Password"
                onBlur={() => setTouched((current) => ({ ...current, confirmPassword: true }))}
                onChange={(value) => updateField('confirmPassword', value)}
                placeholder="Re-enter your password"
                type={showConfirmation ? 'text' : 'password'}
                value={values.confirmPassword}
              />
            </div>
          </section>

          {submitError && (
            <p className="text-xs font-medium text-foreground" role="alert">
              {submitError}
            </p>
          )}

          <div className="flex items-center justify-between border-t border-border pt-6">
            <p className="text-xs text-muted-foreground">
              Already have an account?{' '}
              <button
                className="border-0 bg-transparent p-0 font-semibold text-foreground underline decoration-[#9a9a9a] underline-offset-2 hover:decoration-[#1c1c1c] focus-visible:outline-2 focus-visible:outline-[#1c1c1c]"
                onClick={onLogin}
                type="button"
              >
                Login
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
                  Creating account...
                </>
              ) : (
                <>
                  Continue to Shop Setup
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

export default Register
