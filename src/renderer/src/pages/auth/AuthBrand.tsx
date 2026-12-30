import type { ReactElement } from 'react'
import printDeskLogo from '../../assets/printdesk-logo.png'

function AuthBrand(): ReactElement {
  return (
    <aside
      aria-label="About PrintDesk"
      className="flex items-center justify-between bg-shell px-6 py-5 text-shell-foreground md:min-h-0 md:flex-col md:items-start md:justify-center md:px-14 md:py-16"
    >
      <div className="flex items-center gap-3.5">
        <img
          alt="PrintDesk logo"
          className="h-12 w-12 rounded-xl border border-white/20 bg-white object-contain md:h-14 md:w-14"
          src={printDeskLogo}
        />
        <span className="text-[22px] font-bold tracking-[-0.5px] text-white">
          Print<span className="text-secondary">Desk</span>
        </span>
      </div>

      <div className="hidden max-w-[410px] md:mt-20 md:block">
        <p className="mb-4 text-[10px] font-semibold tracking-[1.4px] text-secondary">
          PRINT SHOP MANAGEMENT
        </p>
        <h2 className="text-[38px] font-bold leading-[1.14] tracking-[-1.2px] text-shell-foreground">
          Your Printing Business, Simplified.
        </h2>
        <p className="mt-5 max-w-[370px] text-sm leading-[1.75] text-shell-muted">
          Manage customer documents, print orders and daily shop operations from one place.
        </p>
      </div>
    </aside>
  )
}

export default AuthBrand
