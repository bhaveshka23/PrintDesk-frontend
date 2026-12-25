import type { ReactElement } from 'react'
import { ArrowRight, LogIn, UserRoundPlus } from 'lucide-react'
import printDeskLogo from '../../assets/printdesk-logo.png'
import './WelcomeScreen.css'

interface WelcomeScreenProps {
  version: string
  onCreateAccount: () => void
  onLogin: () => void
}

function WelcomeScreen({ version, onCreateAccount, onLogin }: WelcomeScreenProps): ReactElement {
  return (
    <main className="brand-screen welcome-screen">
      <div className="brand-screen__foreground welcome-screen__layout">
        <section className="welcome-brand" aria-label="About PrintDesk">
          <div className="welcome-brand__identity">
            <img className="welcome-brand__logo" src={printDeskLogo} alt="PrintDesk logo" />
            <span className="welcome-brand__name">PrintDesk</span>
          </div>

          <div className="welcome-brand__message">
            <p className="welcome-eyebrow">PRINT SHOP MANAGEMENT</p>
            <h1>Your Printing Business, Simplified.</h1>
            <p className="welcome-brand__description">
              Manage customer documents, print orders and daily shop operations from one place.
            </p>
          </div>
        </section>

        <section className="welcome-main">
          <div className="welcome-panel" aria-labelledby="welcome-title">
            <p className="welcome-eyebrow">GET STARTED</p>
            <h2 id="welcome-title">Welcome to PrintDesk</h2>
            <p className="welcome-panel__subtitle">
              Get started by creating an account or signing in.
            </p>

            <div className="welcome-actions">
              <button
                className="welcome-action welcome-action--primary"
                onClick={onCreateAccount}
                type="button"
              >
                <span className="welcome-action__icon">
                  <UserRoundPlus aria-hidden="true" size={20} />
                </span>
                <span className="welcome-action__copy">
                  <strong>Create New Account</strong>
                </span>
                <ArrowRight aria-hidden="true" className="welcome-action__arrow" size={18} />
              </button>

              <button
                className="welcome-action welcome-action--secondary"
                onClick={onLogin}
                type="button"
              >
                <span className="welcome-action__icon">
                  <LogIn aria-hidden="true" size={20} />
                </span>
                <span className="welcome-action__copy">
                  <strong>Login to Existing Account</strong>
                </span>
                <ArrowRight aria-hidden="true" className="welcome-action__arrow" size={18} />
              </button>
            </div>

            <p className="welcome-panel__note">Your shop workspace, ready when you are.</p>
          </div>

          <footer className="welcome-footer">
            <span>Version {version}</span>
          </footer>
        </section>
      </div>
    </main>
  )
}

export default WelcomeScreen
