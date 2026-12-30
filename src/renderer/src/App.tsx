import { useEffect, useState, type ReactElement } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import ForgotPassword from './pages/auth/ForgotPassword'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ShopRegistration from './pages/auth/ShopRegistration'
import Dashboard from './pages/dashboard/Dashboard'
import SplashScreen from './pages/splash/SplashScreen'
import WelcomeScreen from './pages/welcome/WelcomeScreen'
import UpdateBanner from './components/UpdateBanner'
import { getAuthSession } from './services/authApi'

interface InitializationResult {
  success: boolean
  status: {
    appName: string
    version: string
    firstLaunch: boolean
    storageReady: boolean
    databaseReady: boolean
    configReady: boolean
  } | null
  error: string | null
}

type AppScreen = 'welcome' | 'register' | 'shopRegister' | 'login' | 'forgotPassword' | 'dashboard'

function getInitialScreen(): AppScreen {
  const session = getAuthSession()
  if (!session) return 'welcome'
  return session.shop ? 'dashboard' : 'shopRegister'
}

function App(): ReactElement {
  const [loading, setLoading] = useState(true)
  const [result, setResult] = useState<InitializationResult | null>(null)
  const [screen, setScreen] = useState<AppScreen>(getInitialScreen)
  const [registrationEmail, setRegistrationEmail] = useState('')
  const [loginEmail, setLoginEmail] = useState('')
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  function showToast(message: string): void {
    setToastMessage(message)
  }

  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => setToastMessage(null), 3500)
    return () => window.clearTimeout(timer)
  }, [toastMessage])

  useEffect(() => {
    async function initialize(): Promise<void> {
      try {
        const response = await window.api.app.getInitializationStatus()
        setResult(response)
      } catch {
        setResult({
          success: false,
          status: null,
          error: 'Unable to initialize PrintDesk.'
        })
      } finally {
        setLoading(false)
      }
    }

    initialize()
  }, [])

  if (loading) {
    return <SplashScreen />
  }

  if (!result?.success) {
    return (
      <main className="brand-screen app-message-screen">
        <section className="brand-screen__foreground app-message-screen__content">
          <h1>Initialization Failed</h1>
          <p className="app-message-screen__description">
            {result?.error ?? 'Unable to initialize PrintDesk.'}
          </p>
          <button
            className="app-message-screen__retry"
            onClick={() => window.location.reload()}
            type="button"
          >
            Retry
          </button>
        </section>
      </main>
    )
  }

  const renderScreen = (): ReactElement => {
    switch (screen) {
    case 'welcome':
      return (
        <WelcomeScreen
          onCreateAccount={() => setScreen('register')}
          onLogin={() => setScreen('login')}
          version={result.status?.version ?? '1.0.0'}
        />
      )
    case 'register':
      return (
        <Register
          initialEmail={registrationEmail}
          onBackToWelcome={() => setScreen('welcome')}
          onLogin={() => setScreen('login')}
          onMockSubmit={(email) => {
            setRegistrationEmail(email)
            showToast('Account created! Please register your shop.')
            setScreen('shopRegister')
          }}
        />
      )
    case 'shopRegister':
      return (
        <ShopRegistration
          onShopRegistered={() => {
            showToast('Shop registered! Welcome to PrintDesk.')
            setScreen('dashboard')
          }}
        />
      )
    case 'login':
      return (
        <Login
          initialEmail={loginEmail}
          onBackToWelcome={() => setScreen('welcome')}
          onCreateAccount={() => setScreen('register')}
          onEmailChange={setLoginEmail}
          onForgotPassword={(email) => {
            setLoginEmail(email)
            setScreen('forgotPassword')
          }}
          onLoginSuccess={() => {
            const session = getAuthSession()
            showToast('Login successful. Welcome back!')
            setScreen(session?.shop ? 'dashboard' : 'shopRegister')
          }}
        />
      )
    case 'forgotPassword':
      return (
        <ForgotPassword
          email={loginEmail}
          onBackToLogin={() => setScreen('login')}
          onBackToWelcome={() => setScreen('welcome')}
        />
      )
    case 'dashboard':
      return <Dashboard onLogout={() => setScreen('welcome')} />
    default: {
      const unhandledScreen: never = screen
      return unhandledScreen
    }
    }
  }

  return (
    <>
      {renderScreen()}
      <UpdateBanner />
      {toastMessage && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-lg border border-border bg-white px-4 py-3 text-xs font-medium text-foreground shadow-lg"
          role="status"
        >
          <CheckCircle2 aria-hidden="true" className="shrink-0 text-foreground" size={16} />
          <span>{toastMessage}</span>
          <button
            aria-label="Dismiss notification"
            className="ml-1 rounded p-0.5 text-muted-foreground hover:text-foreground"
            onClick={() => setToastMessage(null)}
            type="button"
          >
            <X aria-hidden="true" size={14} />
          </button>
        </div>
      )}
    </>
  )
}

export default App
