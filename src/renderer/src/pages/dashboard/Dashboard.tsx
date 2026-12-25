import { useEffect, useState, type ReactElement } from 'react'
import {
  CheckCircle2,
  CreditCard,
  FileText,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Printer,
  QrCode,
  Settings,
  Trash2,
  Users
} from 'lucide-react'
import type { IncomingDocumentRecord, WhatsAppStatusPayload } from '../../../../preload/index.d'
import printDeskLogo from '../../assets/printdesk-logo.png'
import PrintPreviewModal from '../../components/PrintPreviewModal'
import SubscriptionGate from '../../components/SubscriptionGate'
import {
  clearAuthSession,
  getAuthSession,
  getSubscriptionStatus,
  type SubscriptionStatus
} from '../../services/authApi'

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
  const [activeNav, setActiveNav] = useState<NavSection>('incoming')
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null)
  const [subLoading, setSubLoading] = useState(true)
  const [waStatus, setWaStatus] = useState<WhatsAppStatusPayload>({ state: 'disconnected' })
  const [documents, setDocuments] = useState<IncomingDocumentRecord[]>([])
  const [previewDoc, setPreviewDoc] = useState<IncomingDocumentRecord | null>(null)

  const session = getAuthSession()
  const shopName = session?.shop?.shop_name ?? 'Your Printing Shop'
  const ownerName = session?.shop?.owner_name ?? session?.user.name ?? 'Shop Owner'

  useEffect(() => {
    if (!session?.access_token) {
      setSubLoading(false)
      return
    }
    getSubscriptionStatus(session.access_token)
      .then((status) => setSubscription(status))
      .catch(() => setSubscription(null))
      .finally(() => setSubLoading(false))
  }, [session?.access_token])

  useEffect(() => {
    window.api.whatsapp.getStatus().then(setWaStatus).catch(() => {})
    window.api.documents.list().then(setDocuments).catch(() => {})

    const unsubStatus = window.api.whatsapp.onStatusChange((next) => {
      setWaStatus(next)
    })
    const unsubDoc = window.api.whatsapp.onNewDocument((doc) => {
      setDocuments((prev) => [doc, ...prev])
    })

    return () => {
      unsubStatus()
      unsubDoc()
    }
  }, [])

  function handleLogout(): void {
    clearAuthSession()
    onLogout()
  }

  function handlePrinted(documentId: number): void {
    setDocuments((prev) =>
      prev.map((d) => (d.id === documentId ? { ...d, status: 'printed' } : d))
    )
  }

  async function handleDeleteDocument(documentId: number): Promise<void> {
    await window.api.documents.delete(documentId)
    setDocuments((prev) => prev.filter((d) => d.id !== documentId))
  }

  const pendingDocs = documents.filter((d) => d.status === 'pending')
  const printedDocs = documents.filter((d) => d.status === 'printed')
  const isSubscribed = Boolean(subscription?.active)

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
            <p className="truncate text-sm font-semibold">{shopName}</p>
            <p className="truncate text-[11px] text-[#a3a3a3]">{ownerName}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeNav === item.id
            return (
              <button
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition ${
                  isActive
                    ? 'bg-white text-[#1c1c1c]'
                    : 'text-[#d4d4d4] hover:bg-[#2a2a2a] hover:text-white'
                }`}
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                type="button"
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="border-t border-[#2e2e2e] p-3">
          <button
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-[#d4d4d4] transition hover:bg-[#2a2a2a] hover:text-white"
            onClick={handleLogout}
            type="button"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-[#e5e5e5] bg-white px-6 py-4">
          <div>
            <h1 className="text-lg font-semibold text-[#1c1c1c]">
              {NAV_ITEMS.find((i) => i.id === activeNav)?.label}
            </h1>
            <p className="text-xs text-[#666666]">
              {isSubscribed
                ? `Active Plan • ${subscription?.days_remaining ?? 0} days remaining`
                : 'Subscription inactive — Recharge ₹400/month to unlock'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-[#e5e5e5] bg-[#fafafa] px-3 py-1.5 text-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    waStatus.state === 'ready'
                      ? 'bg-emerald-500'
                      : waStatus.state === 'qr' || waStatus.state === 'connecting'
                        ? 'bg-amber-500'
                        : 'bg-neutral-400'
                  }`}
                />
                <span className="font-medium text-[#333333]">
                  WhatsApp:{' '}
                  {waStatus.state === 'ready'
                    ? 'Connected'
                    : waStatus.state === 'qr'
                      ? 'Scan QR'
                      : waStatus.state === 'connecting'
                        ? 'Connecting...'
                        : 'Disconnected'}
                </span>
              </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {subLoading ? (
            <div className="flex h-64 items-center justify-center text-sm text-[#666666]">
              Checking subscription status...
            </div>
          ) : (
            <>
              {activeNav === 'overview' && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#e5e5e5] bg-white p-5">
                    <p className="text-xs text-[#666666]">Pending Documents</p>
                    <p className="mt-2 text-2xl font-bold">{pendingDocs.length}</p>
                  </div>
                  <div className="rounded-xl border border-[#e5e5e5] bg-white p-5">
                    <p className="text-xs text-[#666666]">Printed Today</p>
                    <p className="mt-2 text-2xl font-bold">{printedDocs.length}</p>
                  </div>
                  <div className="rounded-xl border border-[#e5e5e5] bg-white p-5">
                    <p className="text-xs text-[#666666]">WhatsApp Status</p>
                    <p className="mt-2 text-lg font-semibold capitalize">{waStatus.state}</p>
                  </div>
                </div>
              )}

              {activeNav === 'incoming' && (
                <div className="space-y-6">
                  {/* WhatsApp Connection Card */}
                  <div className="rounded-xl border border-[#e5e5e5] bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1c1c1c] text-white">
                          <MessageSquare size={18} />
                        </div>
                        <div>
                          <h2 className="text-sm font-semibold">WhatsApp Auto-Capture</h2>
                          <p className="text-xs text-[#666666]">
                            Keep WhatsApp connected so customer PDFs &amp; images appear here
                            automatically.
                          </p>
                        </div>
                      </div>

                      {waStatus.state === 'ready' ? (
                        <button
                          className="rounded-lg border border-[#dddddd] px-3.5 py-2 text-xs font-medium text-[#333333] hover:bg-[#f7f7f7]"
                          onClick={() => window.api.whatsapp.disconnect()}
                          type="button"
                        >
                          Disconnect
                        </button>
                      ) : (
                        <button
                          className="flex items-center gap-2 rounded-lg bg-[#1c1c1c] px-4 py-2 text-xs font-medium text-white hover:bg-[#333333]"
                          disabled={waStatus.state === 'connecting'}
                          onClick={() => window.api.whatsapp.connect()}
                          type="button"
                        >
                          <QrCode size={15} />
                          {waStatus.state === 'connecting' ? 'Starting...' : 'Connect WhatsApp'}
                        </button>
                      )}
                    </div>

                    {waStatus.state === 'qr' && waStatus.qrDataUrl && (
                      <div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-[#d4d4d4] bg-[#fafafa] p-6">
                        <img
                          alt="WhatsApp QR Code"
                          className="h-48 w-48 rounded-lg bg-white p-2 shadow-xs"
                          src={waStatus.qrDataUrl}
                        />
                        <p className="mt-3 text-xs font-medium text-[#333333]">
                          Scan this QR code with WhatsApp on your phone (Linked Devices)
                        </p>
                      </div>
                    )}

                    {waStatus.state === 'error' && waStatus.error && (
                      <p className="mt-3 text-xs text-red-600">{waStatus.error}</p>
                    )}
                  </div>

                  {/* Incoming Documents Table */}
                  <div className="rounded-xl border border-[#e5e5e5] bg-white">
                    <div className="border-b border-[#e5e5e5] px-5 py-3.5">
                      <h3 className="text-sm font-semibold">Incoming Documents ({documents.length})</h3>
                    </div>

                    {documents.length === 0 ? (
                      <div className="p-10 text-center text-xs text-[#666666]">
                        No documents received yet. Connect WhatsApp and ask a customer to send a
                        PDF or image.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#eeeeee]">
                        {documents.map((doc) => (
                          <div
                            className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#fafafa]"
                            key={doc.id}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <FileText className="shrink-0 text-[#555555]" size={18} />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-[#1c1c1c]">
                                  {doc.filename}
                                </p>
                                <p className="truncate text-xs text-[#666666]">
                                  {doc.customer_name} • {doc.customer_mobile || 'No number'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                  doc.status === 'printed'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {doc.status === 'printed' ? (
                                  <span className="flex items-center gap-1">
                                    <CheckCircle2 size={12} /> Printed
                                  </span>
                                ) : (
                                  'Pending'
                                )}
                              </span>

                              <button
                                className="flex items-center gap-1.5 rounded-lg bg-[#1c1c1c] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#333333]"
                                onClick={() => setPreviewDoc(doc)}
                                type="button"
                              >
                                <Printer size={13} />
                                Preview &amp; Print
                              </button>

                              <button
                                aria-label="Delete document"
                                className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                                onClick={() => handleDeleteDocument(doc.id)}
                                type="button"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeNav === 'customers' && (
                <div className="rounded-xl border border-[#e5e5e5] bg-white p-6 text-xs text-[#666666]">
                  Customers are automatically saved from incoming WhatsApp messages.
                </div>
              )}

              {activeNav === 'queue' && (
                <div className="rounded-xl border border-[#e5e5e5] bg-white p-6 text-xs text-[#666666]">
                  {pendingDocs.length} document(s) pending in queue. Open Incoming Documents to
                  preview and print.
                </div>
              )}

              {activeNav === 'history' && (
                <div className="rounded-xl border border-[#e5e5e5] bg-white p-6">
                  <h2 className="text-sm font-semibold">Print History ({printedDocs.length})</h2>
                  {printedDocs.length === 0 ? (
                    <p className="mt-3 text-xs text-[#666666]">No print history recorded yet.</p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-xs">
                      {printedDocs.map((d) => (
                        <li className="flex justify-between border-b border-[#f0f0f0] pb-2" key={d.id}>
                          <span>
                            {d.filename} — {d.customer_name}
                          </span>
                          <span className="text-[#666666]">{d.created_at}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {activeNav === 'subscription' && (
                <SubscriptionGate
                  isFullGate={false}
                  onSubscribed={(next) => setSubscription(next)}
                  subscription={subscription}
                />
              )}

              {activeNav === 'settings' && (
                <div className="max-w-2xl rounded-lg border border-[#e5e5e5] bg-white p-6">
                  <h2 className="text-base font-semibold text-[#1c1c1c]">Shop &amp; App Settings</h2>
                  <div className="mt-4 space-y-3 text-xs text-[#555555]">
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
            </>
          )}
        </main>
      </div>

      {previewDoc && (
        <PrintPreviewModal
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
          onPrinted={handlePrinted}
        />
      )}
    </div>
  )
}

export default Dashboard
