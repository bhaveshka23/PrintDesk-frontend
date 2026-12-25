import { useState, type ReactElement } from 'react'
import {
  CreditCard,
  FileText,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  Printer,
  Settings,
  Users
} from 'lucide-react'
import printDeskLogo from '../../assets/printdesk-logo.png'
import { clearAuthSession, getAuthSession } from '../../services/authApi'

interface DashboardProps {
  onLogout: () => void
}

type NavSection =
  | 'overview'
  | 'incoming'
  | 'customers'
  | 'queue'
  | 'history'
  | 'subscription'
  | 'settings'

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'incoming', label: 'Incoming Documents', icon: Inbox },
  { id: 'customers', label: 'Customers & Tokens', icon: Users },
  { id: 'queue', label: 'Print Queue', icon: Printer },
  { id: 'history', label: 'Print History', icon: History },
  { id: 'subscription', label: 'Subscription', icon: CreditCard },
  { id: 'settings', label: 'Settings', icon: Settings }
]

function Dashboard({ onLogout }: DashboardProps): ReactElement {
  const [activeNav, setActiveNav] = useState<NavSection>('overview')
  const session = getAuthSession()

  const shopName = session?.shop?.shop_name ?? 'Your Printing Shop'
  const ownerName = session?.shop?.owner_name ?? session?.user.name ?? 'Shop Owner'

  function handleLogout(): void {
    clearAuthSession()
    onLogout()
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f7f7f7] text-[#1c1c1c]">
      {/* Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col bg-[#1c1c1c] text-white">
        <div className="flex items-center gap-3 border-b border-[#2e2e2e] px-5 py-4">
          <img
            alt="PrintDesk"
            className="h-9 w-9 rounded-lg bg-white object-contain"
            src={printDeskLogo}
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight">PrintDesk</p>
            <p className="truncate text-[11px] text-[#a7a7a7]">{shopName}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeNav === item.id
            return (
              <button
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-white text-[#1c1c1c]'
                    : 'text-[#c4c4c4] hover:bg-[#2a2a2a] hover:text-white'
                }`}
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                type="button"
              >
                <Icon aria-hidden="true" size={16} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="border-t border-[#2e2e2e] p-3">
          <button
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-[13px] font-medium text-[#c4c4c4] transition-colors hover:bg-[#2a2a2a] hover:text-white"
            onClick={handleLogout}
            type="button"
          >
            <LogOut aria-hidden="true" size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#e5e5e5] bg-white px-6">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-[#1c1c1c]">
              {NAV_ITEMS.find((item) => item.id === activeNav)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <span className="rounded-full border border-[#1c1c1c] px-3 py-1 text-[11px] font-semibold text-[#1c1c1c]">
              Trial Active · 30 Days Left
            </span>
            <span className="text-xs font-medium text-[#555]">{ownerName}</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {activeNav === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Incoming Documents', value: '0', note: 'Awaiting customer assignment' },
                  { label: 'Active Print Queue', value: '0', note: 'Pending & printing jobs' },
                  { label: 'Completed Today', value: '0', note: 'Confirmed by printer' },
                  { label: 'Subscription Plan', value: '30-Day Trial', note: '₹500/month after trial' }
                ].map((stat) => (
                  <div
                    className="rounded-lg border border-[#e5e5e5] bg-white p-5"
                    key={stat.label}
                  >
                    <p className="text-xs font-medium text-[#666]">{stat.label}</p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-[#1c1c1c]">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-[11px] text-[#888]">{stat.note}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-lg border border-[#e5e5e5] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#1c1c1c]">Document Intake</h2>
                    <button
                      className="text-xs font-medium text-[#1c1c1c] underline underline-offset-2"
                      onClick={() => setActiveNav('incoming')}
                      type="button"
                    >
                      Open Workspace
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#666]">
                    Incoming PDFs and images from WhatsApp or manual import appear here for
                    preview and customer token assignment.
                  </p>
                  <div className="mt-4 flex items-center gap-3 rounded-md border border-dashed border-[#d4d4d4] bg-[#fafafa] p-4 text-xs text-[#666]">
                    <FileText aria-hidden="true" size={18} />
                    <span>No incoming documents yet. Configure an intake source in Settings.</span>
                  </div>
                </section>

                <section className="rounded-lg border border-[#e5e5e5] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#1c1c1c]">Print Queue</h2>
                    <button
                      className="text-xs font-medium text-[#1c1c1c] underline underline-offset-2"
                      onClick={() => setActiveNav('queue')}
                      type="button"
                    >
                      View Queue
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#666]">
                    Track pending, submitted, printing, completed, and failed jobs across your
                    connected local printers.
                  </p>
                  <div className="mt-4 flex items-center gap-3 rounded-md border border-dashed border-[#d4d4d4] bg-[#fafafa] p-4 text-xs text-[#666]">
                    <Printer aria-hidden="true" size={18} />
                    <span>Print queue is empty.</span>
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeNav === 'incoming' && (
            <div className="rounded-lg border border-[#e5e5e5] bg-white p-6">
              <h2 className="text-base font-semibold text-[#1c1c1c]">Incoming Documents</h2>
              <p className="mt-1 text-xs text-[#666]">
                Receive customer PDFs and images, preview them locally, and associate them with a
                customer or queue token.
              </p>
              <div className="mt-6 rounded-md border border-dashed border-[#d4d4d4] bg-[#fafafa] p-10 text-center text-xs text-[#666]">
                No documents in the intake queue.
              </div>
            </div>
          )}

          {activeNav === 'customers' && (
            <div className="rounded-lg border border-[#e5e5e5] bg-white p-6">
              <h2 className="text-base font-semibold text-[#1c1c1c]">Customers &amp; Queue Tokens</h2>
              <p className="mt-1 text-xs text-[#666]">
                Issue short counter tokens (e.g. P-024) and group multiple documents per customer.
              </p>
              <div className="mt-6 rounded-md border border-dashed border-[#d4d4d4] bg-[#fafafa] p-10 text-center text-xs text-[#666]">
                No active customer tokens.
              </div>
            </div>
          )}

          {activeNav === 'queue' && (
            <div className="rounded-lg border border-[#e5e5e5] bg-white p-6">
              <h2 className="text-base font-semibold text-[#1c1c1c]">Print Queue</h2>
              <p className="mt-1 text-xs text-[#666]">
                Manage copies, page range, paper size, colour/grayscale, and printer submission.
              </p>
              <div className="mt-6 rounded-md border border-dashed border-[#d4d4d4] bg-[#fafafa] p-10 text-center text-xs text-[#666]">
                No print jobs in queue.
              </div>
            </div>
          )}

          {activeNav === 'history' && (
            <div className="rounded-lg border border-[#e5e5e5] bg-white p-6">
              <h2 className="text-base font-semibold text-[#1c1c1c]">Print History</h2>
              <p className="mt-1 text-xs text-[#666]">
                Review completed, failed, and cancelled print jobs.
              </p>
              <div className="mt-6 rounded-md border border-dashed border-[#d4d4d4] bg-[#fafafa] p-10 text-center text-xs text-[#666]">
                No print history recorded yet.
              </div>
            </div>
          )}

          {activeNav === 'subscription' && (
            <div className="max-w-2xl rounded-lg border border-[#e5e5e5] bg-white p-6">
              <h2 className="text-base font-semibold text-[#1c1c1c]">Subscription &amp; Billing</h2>
              <p className="mt-1 text-xs text-[#666]">
                30-day free trial, followed by ₹500 per month per shop.
              </p>
              <div className="mt-5 rounded-md border border-[#e5e5e5] bg-[#fafafa] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#1c1c1c]">Current Status: Trial Active</p>
                    <p className="mt-1 text-[11px] text-[#666]">
                      All document preview, intake, and printing features are enabled during your
                      30-day trial.
                    </p>
                  </div>
                  <span className="rounded bg-[#1c1c1c] px-2.5 py-1 text-[11px] font-semibold text-white">
                    ₹500 / mo
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeNav === 'settings' && (
            <div className="max-w-2xl rounded-lg border border-[#e5e5e5] bg-white p-6">
              <h2 className="text-base font-semibold text-[#1c1c1c]">Shop &amp; App Settings</h2>
              <div className="mt-4 space-y-3 text-xs text-[#555]">
                <p>
                  <strong className="text-[#1c1c1c]">Shop Name:</strong> {shopName}
                </p>
                <p>
                  <strong className="text-[#1c1c1c]">Owner:</strong> {ownerName}
                </p>
                <p>
                  <strong className="text-[#1c1c1c]">Account Email:</strong>{' '}
                  {session?.user.email ?? '—'}
                </p>
                <p>
                  <strong className="text-[#1c1c1c]">Local Storage:</strong> PrintDesk/data/
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default Dashboard
