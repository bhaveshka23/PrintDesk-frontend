import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactElement
} from 'react'
import { ArrowLeft, ArrowRight, LoaderCircle, MailCheck } from 'lucide-react'
import printDeskLogo from '../../assets/printdesk-logo.png'
import './auth.css'

const CODE_LENGTH = 6
const DEMO_OTP = '123456'

interface VerifyEmailProps {
  email: string
  onChangeEmail: () => void
  onVerified: () => void
}

function maskEmail(email: string): string {
  const atIndex = email.indexOf('@')
  if (atIndex < 1) {
    return email
  }

  const localPart = email.slice(0, atIndex)
  const visiblePart = localPart.slice(0, 1)
  const maskedPart = '*'.repeat(Math.max(3, localPart.length - visiblePart.length))

  return `${visiblePart}${maskedPart}${email.slice(atIndex)}`
}

function VerifyEmail({ email, onChangeEmail, onVerified }: VerifyEmailProps): ReactElement {
  const [digits, setDigits] = useState<string[]>(() => Array(CODE_LENGTH).fill(''))
  const [secondsRemaining, setSecondsRemaining] = useState(60)
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    inputRefs.current[0]?.focus()
  }, [])

  useEffect(() => {
    if (secondsRemaining === 0) {
      return
    }

    const timerId = window.setTimeout(() => {
      setSecondsRemaining((remaining) => Math.max(remaining - 1, 0))
    }, 1000)

    return () => window.clearTimeout(timerId)
  }, [secondsRemaining])

  function updateDigit(index: number, value: string): void {
    const enteredDigits = value.replace(/\D/g, '')
    const nextDigits = [...digits]

    if (!enteredDigits) {
      nextDigits[index] = ''
      setDigits(nextDigits)
      setError('')
      return
    }

    enteredDigits
      .slice(0, CODE_LENGTH - index)
      .split('')
      .forEach((digit, offset) => {
        nextDigits[index + offset] = digit
      })
    setDigits(nextDigits)
    setError('')
    setStatus('')

    const nextIndex = Math.min(index + enteredDigits.length, CODE_LENGTH - 1)
    inputRefs.current[nextIndex]?.focus()
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>, index: number): void {
    const pastedDigits = event.clipboardData.getData('text').replace(/\D/g, '')
    if (!pastedDigits) {
      return
    }

    event.preventDefault()
    const nextDigits = [...digits]
    const startIndex = pastedDigits.length === CODE_LENGTH ? 0 : index
    pastedDigits
      .slice(0, CODE_LENGTH - startIndex)
      .split('')
      .forEach((digit, offset) => {
        nextDigits[startIndex + offset] = digit
      })
    setDigits(nextDigits)
    setError('')
    setStatus('')
    inputRefs.current[Math.min(startIndex + pastedDigits.length, CODE_LENGTH - 1)]?.focus()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number): void {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault()
      inputRefs.current[index - 1]?.focus()
      updateDigit(index - 1, '')
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      event.preventDefault()
      inputRefs.current[index + 1]?.focus()
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (isVerifying) {
      return
    }

    const code = digits.join('')
    if (!/^\d{6}$/.test(code)) {
      setError('Enter all six digits to continue.')
      return
    }

    setError('')
    setStatus('')
    setIsVerifying(true)
    await new Promise<void>((resolve) => window.setTimeout(resolve, 650))

    if (code !== DEMO_OTP) {
      setIsVerifying(false)
      setError('That code is invalid or expired.')
      inputRefs.current[0]?.focus()
      return
    }

    onVerified()
  }

  function resendCode(): void {
    if (secondsRemaining > 0 || isVerifying) {
      return
    }

    setDigits(Array(CODE_LENGTH).fill(''))
    setSecondsRemaining(60)
    setError('')
    setStatus(`Demo code reset to ${DEMO_OTP}. No email was sent.`)
    inputRefs.current[0]?.focus()
  }

  return (
    <main className="auth-screen relative flex min-h-screen flex-col overflow-hidden bg-[#1C1B20] text-white">
      <div aria-hidden="true" className="auth-screen__waves pointer-events-none absolute inset-0" />

      <header className="relative z-10 flex items-center justify-between border-b border-[#3b3b40] px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <img
            alt=""
            className="h-10 w-10 rounded-lg bg-white object-contain"
            src={printDeskLogo}
          />
          <span className="text-base font-semibold tracking-tight">PrintDesk</span>
        </div>
        <button
          className="inline-flex items-center gap-2 border-0 bg-transparent p-0 text-xs text-[#c2c2c6] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F28C28]"
          onClick={onChangeEmail}
          type="button"
        >
          <ArrowLeft aria-hidden="true" size={15} />
          Change Email
        </button>
      </header>

      <section className="relative z-10 flex flex-1 items-center justify-center px-5 py-8">
        <div className="w-full max-w-[500px]">
          <MailCheck
            aria-hidden="true"
            className="mb-5 text-[#F28C28]"
            size={32}
            strokeWidth={1.7}
          />
          <p className="mb-2 text-[10px] font-semibold tracking-[0.15em] text-[#F28C28]">
            EMAIL VERIFICATION
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
            Verify Your Email
          </h1>
          <p className="mt-3 text-sm leading-6 text-shell-muted">
            We&apos;ve sent a verification code to your registered email address. Enter the code
            below to continue.
          </p>
          <p className="mt-3 text-sm font-medium text-white">{maskEmail(email)}</p>

          <form className="mt-7" noValidate onSubmit={handleSubmit}>
            <div className="grid max-w-[390px] grid-cols-6 gap-2 sm:gap-3">
              {digits.map((digit, index) => (
                <input
                  aria-label={`Verification digit ${index + 1}`}
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  className="h-12 w-full rounded-md border border-shell-border bg-[#262629] text-center text-lg font-semibold text-white outline-none transition-colors focus:border-[#F28C28] focus:ring-1 focus:ring-[#F28C28]"
                  inputMode="numeric"
                  key={index}
                  maxLength={1}
                  onChange={(event) => updateDigit(index, event.target.value)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  onPaste={(event) => handlePaste(event, index)}
                  ref={(element) => {
                    inputRefs.current[index] = element
                  }}
                  type="text"
                  value={digit}
                />
              ))}
            </div>

            {error && (
              <p className="mt-3 text-xs text-red-300" role="alert">
                {error}
              </p>
            )}

            <button
              className="mt-5 inline-flex h-11 min-w-[180px] items-center justify-center gap-2 rounded-md border border-[#F28C28] bg-[#F28C28] px-5 text-sm font-semibold text-[#1C1B20] transition-colors hover:border-[#df7614] hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F28C28] disabled:cursor-wait disabled:opacity-70"
              disabled={isVerifying}
              type="submit"
            >
              {isVerifying ? (
                <>
                  <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
                  Verifying...
                </>
              ) : (
                <>
                  Verify Email
                  <ArrowRight aria-hidden="true" size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-shell-muted">
            <span>
              {secondsRemaining > 0
                ? `Resend OTP in ${String(Math.floor(secondsRemaining / 60)).padStart(2, '0')}:${String(secondsRemaining % 60).padStart(2, '0')}`
                : 'Didn’t receive a code?'}
            </span>
            <button
              className="border-0 bg-transparent p-0 font-semibold text-[#F28C28] hover:text-[#ffae63] disabled:cursor-not-allowed disabled:text-[#77777c]"
              disabled={secondsRemaining > 0 || isVerifying}
              onClick={resendCode}
              type="button"
            >
              Resend OTP
            </button>
          </div>

          <p
            className="mt-5 border-l-2 border-[#F28C28] bg-shell-soft px-3 py-2 text-[11px] leading-5 text-shell-muted"
            role="note"
          >
            Temporary demo verification. Use code <strong className="text-white">{DEMO_OTP}</strong>
            ; no email is sent.
          </p>
          {status && (
            <p className="mt-2 text-xs text-[#d0d0d4]" role="status">
              {status}
            </p>
          )}
        </div>
      </section>
    </main>
  )
}

export default VerifyEmail
