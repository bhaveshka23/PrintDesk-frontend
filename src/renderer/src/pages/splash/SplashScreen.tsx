import type { ReactElement } from 'react'
import printDeskLogo from '../../assets/printdesk-logo.png'
import './SplashScreen.css'

interface SplashScreenProps {
  status?: string
}

function SplashScreen({ status = 'Preparing your workspace...' }: SplashScreenProps): ReactElement {
  return (
    <main className="brand-screen splash-screen">
      <div className="brand-screen__foreground splash-screen__content">
        <img className="splash-screen__logo" src={printDeskLogo} alt="PrintDesk logo" />

        <h1 className="splash-screen__name">PrintDesk</h1>

        <p className="splash-screen__tagline">Your Printing Shop, Managed Simply.</p>

        <div className="splash-screen__loading" aria-live="polite">
          <p className="splash-screen__status">
            <span className="splash-screen__status-dot" aria-hidden="true" />
            {status}
          </p>
          <div className="splash-screen__track" aria-hidden="true">
            <div className="splash-screen__progress" />
          </div>
        </div>
      </div>

      <footer className="brand-screen__foreground splash-screen__footer">
        <span>© 2026 PrintDesk</span>
        <span>Version 1.0.0</span>
      </footer>
    </main>
  )
}

export default SplashScreen
