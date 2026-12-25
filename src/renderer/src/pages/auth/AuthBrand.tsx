import type { ReactElement } from 'react'
import printDeskLogo from '../../assets/printdesk-logo.png'

function AuthBrand(): ReactElement {
  return (
    <aside
      aria-label="About PrintDesk"
      className="flex items-center justify-between bg-[#1c1c1c] px-6 py-5 md:min-h-0 md:flex-col md:items-start md:justify-center md:px-14 md:py-16"
    >
      <div className="flex items-center gap-3.5">
        <img
          alt="PrintDesk logo"
          className="h-12 w-12 rounded-xl border border-white bg-white object-contain md:h-14 md:w-14"
          src={printDeskLogo}
        />
        <span className="text-[22px] font-semibold tracking-[-0.5px] text-white">PrintDesk</span>
      </div>

      <div className="hidden max-w-[410px] md:mt-20 md:block">
        <p className="mb-4 text-[10px] font-semibold tracking-[1.4px] text-[#a7a7a7]">
          PRINT SHOP MANAGEMENT
        </p>
        <h2 className="text-[38px] font-semibold leading-[1.14] tracking-[-1.2px] text-[#f5f5f5]">
          Your Printing Business, Simplified.
        </h2>
        <p className="mt-5 max-w-[370px] text-sm leading-[1.75] text-[#b8b8b8]">
          Manage customer documents, print orders and daily shop operations from one place.
        </p>
      </div>
    </aside>
  )
}

export default AuthBrand
