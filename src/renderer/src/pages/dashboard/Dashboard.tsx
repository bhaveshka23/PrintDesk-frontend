import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactElement
} from 'react'
import {
  CreditCard,
  Edit2,
  FileText,
  History,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquare,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Upload,
  Users
} from 'lucide-react'
import type {
  CustomerRecord,
  IncomingDocumentRecord,
  PrinterInfo,
  PrintJobRecord,
  WhatsAppStatusPayload
} from '../../../../preload/index.d'
import printDeskLogo from '../../assets/printdesk-logo.png'
import PrintPreviewModal from '../../components/PrintPreviewModal'
import SubscriptionGate from '../../components/SubscriptionGate'
import { ConfirmDialog, EmptyState, StatusBadge } from '../../components/ui'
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

const PAGE_META: Record<NavSection, { title: string; description: string }> = {
  overview: {
    title: 'Dashboard',
    description: 'Overview of today’s incoming documents, print queue, and shop status.'
  },
  incoming: {
    title: 'Incoming Documents',
    description: 'View, preview, assign customers, and print incoming PDFs and images.'
  },
  customers: {
    title: 'Customers',
    description: 'Manage shop customers and their associated documents.'
  },
  queue: {
    title: 'Print Queue',
    description: 'Track pending, printing, completed, failed, and cancelled print jobs.'
  },
  history: {
    title: 'Print History',
    description: 'Search past print jobs and review their outcomes.'
  },
  subscription: {
    title: 'Subscription',
    description: 'Manage your PrintDesk plan, trial status, and renewal.'
  },
  settings: {
    title: 'Settings',
    description: 'Configure WhatsApp intake, printers, default print settings, and shop info.'
  }
}

function isToday(isoOrSqlDate: string): boolean {
  const d = new Date(isoOrSqlDate)
  const now = new Date()
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  )
}

function formatDateTime(value: string): string {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString([], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function Dashboard({ onLogout }: DashboardProps): ReactElement {
  const [activeNav, setActiveNav] = useState<NavSection>('overview')
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null)
  const [subLoading, setSubLoading] = useState(true)
  const [waStatus, setWaStatus] = useState<WhatsAppStatusPayload>({ state: 'disconnected' })
  const waStatusRevision = useRef(0)

  const [documents, setDocuments] = useState<IncomingDocumentRecord[]>([])
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [printJobs, setPrintJobs] = useState<PrintJobRecord[]>([])
  const [printers, setPrinters] = useState<PrinterInfo[]>([])
  const [appSettings, setAppSettings] = useState<Record<string, string>>({})
  const [loadingData, setLoadingData] = useState(true)
  const [actionError, setActionError] = useState<string | null>(null)

  const [previewDoc, setPreviewDoc] = useState<IncomingDocumentRecord | null>(null)
  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState<IncomingDocumentRecord | null>(null)
  const [confirmDeleteCustomer, setConfirmDeleteCustomer] = useState<CustomerRecord | null>(null)

  // Filters
  const [docSearch, setDocSearch] = useState('')
  const [docStatusFilter, setDocStatusFilter] = useState<'all' | 'pending' | 'printed'>('all')
  const [customerSearch, setCustomerSearch] = useState('')
  const [queueFilter, setQueueFilter] = useState<string>('all')
  const [historySearch, setHistorySearch] = useState('')
  const [historyDateFilter, setHistoryDateFilter] = useState<'all' | 'today' | '7days'>('all')

  // Customer form
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [customerMobile, setCustomerMobile] = useState('')
  const [showCustomerForm, setShowCustomerForm] = useState(false)

  const session = getAuthSession()
  const shopName = session?.shop?.shop_name ?? 'Your Printing Shop'
  const ownerName = session?.shop?.owner_name ?? session?.user.name ?? 'Shop Owner'
  const userEmail = session?.user.email ?? ''
  const isExpired = Boolean(!subLoading && (!subscription || !subscription.active))

  const refreshAllData = useCallback(async () => {
    setLoadingData(true)
    setActionError(null)
    const results = await Promise.allSettled([
      window.api.documents?.list?.() ?? Promise.resolve([]),
      window.api.customers?.list?.() ?? Promise.resolve([]),
      window.api.printJobs?.list?.() ?? Promise.resolve([]),
      window.api.printers?.list?.() ?? Promise.resolve([]),
      window.api.settings?.getAll?.() ?? Promise.resolve({})
    ])
    if (results[0].status === 'fulfilled') setDocuments(results[0].value)
    if (results[1].status === 'fulfilled') setCustomers(results[1].value)
    if (results[2].status === 'fulfilled') setPrintJobs(results[2].value)
    if (results[3].status === 'fulfilled') setPrinters(results[3].value)
    if (results[4].status === 'fulfilled') setAppSettings(results[4].value)
    setLoadingData(false)
  }, [])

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
    window.api.auth?.setActiveShop?.(session?.shop?.id ?? null).then(() => {
      const requestedRevision = waStatusRevision.current
      window.api.whatsapp
        .getStatus()
        .then((status) => {
          if (requestedRevision === waStatusRevision.current) setWaStatus(status)
        })
        .catch(() => {})
      refreshAllData()
    })

    const unsubStatus = window.api.whatsapp.onStatusChange((next) => {
      waStatusRevision.current += 1
      setWaStatus(next)
    })
    const unsubDoc = window.api.whatsapp.onNewDocument((doc) => {
      setDocuments((prev) => [doc, ...prev])
    })

    return () => {
      unsubStatus()
      unsubDoc()
    }
  }, [refreshAllData])

  function handleLogout(): void {
    window.api.auth?.setActiveShop?.(null).catch(() => {})
    clearAuthSession()
    onLogout()
  }

  async function handleImportDocuments(): Promise<void> {
    if (isExpired) {
      setActiveNav('subscription')
      return
    }
    setActionError(null)
    try {
      const count = await window.api.documents.import()
      if (count > 0) {
        await refreshAllData()
        setActiveNav('incoming')
      }
    } catch {
      setActionError('Failed to import documents.')
    }
  }

  async function handleAssignCustomer(docId: number, customerIdRaw: string): Promise<void> {
    const customerId = customerIdRaw ? Number(customerIdRaw) : null
    try {
      await window.api.documents.assignCustomer(docId, customerId)
      await refreshAllData()
    } catch {
      setActionError('Failed to assign customer.')
    }
  }

  async function handleDeleteDocument(): Promise<void> {
    if (!confirmDeleteDoc) return
    try {
      await window.api.documents.delete(confirmDeleteDoc.id)
      setConfirmDeleteDoc(null)
      await refreshAllData()
    } catch {
      setActionError('Failed to delete document.')
    }
  }

  async function handleSaveCustomer(event: FormEvent): Promise<void> {
    event.preventDefault()
    if (!customerName.trim()) return
    try {
      if (editingCustomer) {
        await window.api.customers.update(editingCustomer.id, customerName, customerMobile)
      } else {
        await window.api.customers.add(customerName, customerMobile)
      }
      setCustomerName('')
      setCustomerMobile('')
      setEditingCustomer(null)
      setShowCustomerForm(false)
      await refreshAllData()
    } catch {
      setActionError('Failed to save customer.')
    }
  }

  async function handleDeleteCustomer(): Promise<void> {
    if (!confirmDeleteCustomer) return
    try {
      await window.api.customers.delete(confirmDeleteCustomer.id)
      setConfirmDeleteCustomer(null)
      await refreshAllData()
    } catch {
      setActionError('Failed to delete customer.')
    }
  }

  async function handleUpdateJobStatus(jobId: number, status: string): Promise<void> {
    try {
      await window.api.printJobs.updateStatus(jobId, status)
      await refreshAllData()
    } catch {
      setActionError('Failed to update print job.')
    }
  }

  async function handleSaveSetting(key: string, value: string): Promise<void> {
    try {
      await window.api.settings.set(key, value)
      setAppSettings((prev) => ({ ...prev, [key]: value }))
    } catch {
      setActionError('Failed to save setting.')
    }
  }

  // Derived metrics
  const docsToday = useMemo(
    () => documents.filter((d) => isToday(d.created_at)).length,
    [documents]
  )
  const waitingToPrint = useMemo(
    () => documents.filter((d) => d.status === 'pending').length,
    [documents]
  )
  const completedToday = useMemo(
    () => printJobs.filter((j) => j.status === 'completed' && isToday(j.created_at)).length,
    [printJobs]
  )

  const filteredDocuments = useMemo(() => {
    const q = docSearch.trim().toLowerCase()
    return documents.filter((d) => {
      if (docStatusFilter !== 'all' && d.status !== docStatusFilter) return false
      if (!q) return true
      return (
        d.filename.toLowerCase().includes(q) ||
        d.customer_name.toLowerCase().includes(q) ||
        d.customer_mobile.toLowerCase().includes(q)
      )
    })
  }, [documents, docSearch, docStatusFilter])

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || (c.mobile ?? '').toLowerCase().includes(q)
    )
  }, [customers, customerSearch])

  const filteredQueue = useMemo(() => {
    if (queueFilter === 'all') return printJobs
    return printJobs.filter((j) => j.status === queueFilter)
  }, [printJobs, queueFilter])

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase()
    const now = Date.now()
    return printJobs.filter((j) => {
      if (historyDateFilter === 'today' && !isToday(j.created_at)) return false
      if (historyDateFilter === '7days') {
        const diff = now - new Date(j.created_at).getTime()
        if (diff > 7 * 24 * 60 * 60 * 1000) return false
      }
      if (!q) return true
      return (
        j.filename.toLowerCase().includes(q) ||
        j.customer_name.toLowerCase().includes(q) ||
        j.status.toLowerCase().includes(q)
      )
    })
  }, [printJobs, historySearch, historyDateFilter])

  const mainNav: { id: NavSection; label: string; icon: typeof LayoutDashboard; protected?: boolean }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'incoming', label: 'Incoming Documents', icon: Inbox, protected: true },
    { id: 'customers', label: 'Customers', icon: Users, protected: true },
    { id: 'queue', label: 'Print Queue', icon: Printer, protected: true },
    { id: 'history', label: 'Print History', icon: History, protected: true }
  ]

  const accountNav: { id: NavSection; label: string; icon: typeof CreditCard }[] = [
    { id: 'subscription', label: 'Subscription', icon: CreditCard },
    { id: 'settings', label: 'Settings', icon: Settings }
  ]

  return (
    <div className="flex h-screen w-full overflow-hidden bg-muted text-foreground">
      {/* Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col bg-shell text-shell-foreground">
        <div className="flex items-center gap-3 border-b border-shell-border px-5 py-4">
          <img
            alt="PrintDesk"
            className="h-9 w-9 rounded-lg bg-white object-contain"
            src={printDeskLogo}
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight">PrintDesk</p>
            <p className="truncate text-[11px] text-shell-muted">{shopName}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          <div>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[1.2px] text-muted-foreground">
              Main
            </p>
            <div className="space-y-1">
              {mainNav.map((item) => {
                const Icon = item.icon
                const isActive = activeNav === item.id
                const locked = Boolean(item.protected && isExpired)
                return (
                  <button
                    className={`flex w-full items-center justify-between rounded-md border-0 px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-accent text-on-accent'
                        : locked
                          ? 'bg-transparent text-[#777] hover:bg-[#262626]'
                          : 'bg-transparent text-[#d0d0d0] hover:bg-shell-soft hover:text-white'
                    }`}
                    key={item.id}
                    onClick={() => setActiveNav(locked ? 'subscription' : item.id)}
                    title={locked ? 'Requires active subscription' : item.label}
                    type="button"
                  >
                    <span className="flex items-center gap-3">
                      <Icon aria-hidden="true" size={16} />
                      <span>{item.label}</span>
                    </span>
                    {locked && <Lock aria-hidden="true" size={13} />}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[1.2px] text-muted-foreground">
              Account
            </p>
            <div className="space-y-1">
              {accountNav.map((item) => {
                const Icon = item.icon
                const isActive = activeNav === item.id
                return (
                  <button
                    className={`flex w-full items-center gap-3 rounded-md border-0 px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-accent text-on-accent'
                        : 'bg-transparent text-[#d0d0d0] hover:bg-shell-soft hover:text-white'
                    }`}
                    key={item.id}
                    onClick={() => setActiveNav(item.id)}
                    title={item.label}
                    type="button"
                  >
                    <Icon aria-hidden="true" size={16} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </nav>

        <div className="border-t border-shell-border p-3">
          <div className="mb-2 px-3 py-1.5">
            <p className="truncate text-xs font-medium text-white">{ownerName}</p>
            <p className="truncate text-[11px] text-muted-foreground">{userEmail}</p>
          </div>
          <button
            className="flex w-full items-center gap-3 rounded-md border-0 bg-transparent px-3 py-2 text-left text-[13px] font-medium text-[#d0d0d0] transition-colors hover:bg-shell-soft hover:text-white"
            onClick={handleLogout}
            type="button"
          >
            <LogOut aria-hidden="true" size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-white px-6">
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              {PAGE_META[activeNav].title}
            </h1>
            <p className="text-[11px] text-muted-foreground">{PAGE_META[activeNav].description}</p>
          </div>

          <div className="flex items-center gap-2.5">
            <StatusBadge
              label={`WhatsApp: ${waStatus.state === 'ready' ? 'Connected' : 'Disconnected'}`}
              tone={waStatus.state === 'ready' ? 'success' : 'neutral'}
            />
            {subLoading ? (
              <StatusBadge label="Checking plan..." tone="neutral" />
            ) : subscription?.active ? (
              <StatusBadge
                label={`${subscription.status === 'trial' ? 'Trial' : 'Active'} · ${subscription.days_remaining}d left`}
                tone="accent"
              />
            ) : (
              <button onClick={() => setActiveNav('subscription')} type="button">
                <StatusBadge label="Plan Expired · Renew" tone="danger" />
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {actionError && (
            <div className="mb-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              <span>{actionError}</span>
              <button
                className="font-medium underline"
                onClick={() => setActionError(null)}
                type="button"
              >
                Dismiss
              </button>
            </div>
          )}

          {isExpired && activeNav !== 'subscription' && activeNav !== 'settings' && activeNav !== 'overview' ? (
            <SubscriptionGate
              subscription={subscription}
              onSubscribed={(next) => {
                setSubscription(next)
                setActiveNav('overview')
              }}
            />
          ) : (
            <>
              {/* 1. DASHBOARD OVERVIEW */}
              {activeNav === 'overview' && (
                <div className="flex flex-col gap-6">
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: 'Documents Received Today', value: docsToday },
                      { label: 'Waiting for Printing', value: waitingToPrint },
                      { label: 'Print Jobs Completed Today', value: completedToday },
                      { label: 'Total Customers', value: customers.length }
                    ].map((stat) => (
                      <div
                        className="rounded-lg border border-border bg-white p-4"
                        key={stat.label}
                      >
                        <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                        <p className="mt-2 text-2xl font-semibold text-foreground">
                          {loadingData ? '—' : stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Actions */}
                  <section className="rounded-lg border border-border bg-white p-4">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Quick Actions
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      <button
                        className="inline-flex items-center gap-2 rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-accent-hover"
                        onClick={handleImportDocuments}
                        type="button"
                      >
                        <Upload size={14} />
                        Import Document
                      </button>
                      <button
                        className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-white px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
                        onClick={() => {
                          setActiveNav('customers')
                          setShowCustomerForm(true)
                        }}
                        type="button"
                      >
                        <Plus size={14} />
                        Add Customer
                      </button>
                      <button
                        className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-white px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
                        onClick={() => setActiveNav('queue')}
                        type="button"
                      >
                        <Printer size={14} />
                        Open Print Queue
                      </button>
                      <button
                        className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-white px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
                        onClick={() => setActiveNav('history')}
                        type="button"
                      >
                        <History size={14} />
                        View Print History
                      </button>
                    </div>
                  </section>

                  <div className="grid gap-6 lg:grid-cols-2">
                    {/* Recent Incoming Documents */}
                    <section className="rounded-lg border border-border bg-white p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-foreground">
                          Recent Incoming Documents
                        </h2>
                        <button
                          className="text-xs font-medium text-foreground underline"
                          onClick={() => setActiveNav('incoming')}
                          type="button"
                        >
                          View All
                        </button>
                      </div>
                      {documents.length === 0 ? (
                        <p className="py-6 text-center text-xs text-muted-foreground">
                          No incoming documents yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#f0f0f0]">
                          {documents.slice(0, 5).map((doc) => (
                            <div
                              className="flex items-center justify-between py-2.5 text-xs"
                              key={doc.id}
                            >
                              <div className="min-w-0 pr-3">
                                <p className="truncate font-medium text-foreground">{doc.filename}</p>
                                <p className="text-[11px] text-muted-foreground">
                                  {doc.customer_name} · {formatDateTime(doc.created_at)}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <StatusBadge
                                  label={doc.status}
                                  tone={doc.status === 'printed' ? 'success' : 'warning'}
                                />
                                <button
                                  className="rounded border border-border-strong px-2 py-1 text-[11px] font-medium hover:bg-muted"
                                  onClick={() => setPreviewDoc(doc)}
                                  type="button"
                                >
                                  Preview
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* Connection & Subscription Status */}
                    <div className="flex flex-col gap-6">
                      <section className="rounded-lg border border-border bg-white p-5">
                        <h2 className="text-sm font-semibold text-foreground">Connection Status</h2>
                        <div className="mt-3 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">WhatsApp Intake</span>
                            <StatusBadge
                              label={waStatus.state === 'ready' ? 'Connected' : 'Disconnected'}
                              tone={waStatus.state === 'ready' ? 'success' : 'neutral'}
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Available Printers</span>
                            <span className="font-medium text-foreground">
                              {printers.length} detected
                            </span>
                          </div>
                        </div>
                      </section>

                      <section className="rounded-lg border border-border bg-white p-5">
                        <div className="flex items-center justify-between">
                          <h2 className="text-sm font-semibold text-foreground">
                            Subscription Overview
                          </h2>
                          <button
                            className="text-xs font-medium text-foreground underline"
                            onClick={() => setActiveNav('subscription')}
                            type="button"
                          >
                            Manage Subscription
                          </button>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {subscription?.active
                            ? `${subscription.status === 'trial' ? '30-Day Free Trial' : 'Monthly Plan'} · ${subscription.days_remaining} days remaining`
                            : 'Your trial or subscription has expired. Renew to continue printing.'}
                        </p>
                      </section>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. INCOMING DOCUMENTS */}
              {activeNav === 'incoming' && (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-1 items-center gap-2">
                      <div className="relative max-w-xs flex-1">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                          size={14}
                        />
                        <input
                          className="h-9 w-full rounded-md border border-border-strong bg-white pl-9 pr-3 text-xs focus:border-primary focus:outline-none"
                          onChange={(e) => setDocSearch(e.target.value)}
                          placeholder="Search filename or customer..."
                          value={docSearch}
                        />
                      </div>
                      <select
                        className="h-9 rounded-md border border-border-strong bg-white px-3 text-xs"
                        onChange={(e) =>
                          setDocStatusFilter(e.target.value as 'all' | 'pending' | 'printed')
                        }
                        value={docStatusFilter}
                      >
                        <option value="all">All Status</option>
                        <option value="pending">Pending</option>
                        <option value="printed">Printed</option>
                      </select>
                    </div>

                    <button
                      className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-3.5 text-xs font-semibold text-foreground hover:bg-accent-hover"
                      onClick={handleImportDocuments}
                      type="button"
                    >
                      <Upload size={14} />
                      Import Document
                    </button>
                  </div>

                  {filteredDocuments.length === 0 ? (
                    <EmptyState
                      action={
                        <button
                          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-medium text-white"
                          onClick={handleImportDocuments}
                          type="button"
                        >
                          <Upload size={14} />
                          Import Document
                        </button>
                      }
                      description="Import a PDF or image from your computer, or connect WhatsApp in Settings to receive customer files automatically."
                      icon={<FileText size={20} />}
                      title="No incoming documents"
                    />
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-border bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-border bg-background text-muted-foreground">
                          <tr>
                            <th className="px-4 py-3 font-medium">File Name</th>
                            <th className="px-4 py-3 font-medium">Customer</th>
                            <th className="px-4 py-3 font-medium">Source</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                            <th className="px-4 py-3 font-medium">Received</th>
                            <th className="px-4 py-3 text-right font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f0f0]">
                          {filteredDocuments.map((doc) => (
                            <tr key={doc.id} className="hover:bg-background">
                              <td className="px-4 py-3 font-medium text-foreground">
                                {doc.filename}
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  className="rounded border border-border-strong bg-white px-2 py-1 text-[11px]"
                                  onChange={(e) => handleAssignCustomer(doc.id, e.target.value)}
                                  value={doc.customer_id ?? ''}
                                >
                                  <option value="">{doc.customer_name || 'Unassigned'}</option>
                                  {customers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.name}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-3 capitalize text-muted-foreground">{doc.source}</td>
                              <td className="px-4 py-3">
                                <StatusBadge
                                  label={doc.status}
                                  tone={doc.status === 'printed' ? 'success' : 'warning'}
                                />
                              </td>
                              <td className="px-4 py-3 text-muted-foreground">
                                {formatDateTime(doc.created_at)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    className="rounded bg-primary px-2.5 py-1 text-[11px] font-medium text-white hover:bg-primary-hover"
                                    onClick={() => setPreviewDoc(doc)}
                                    type="button"
                                  >
                                    Preview &amp; Print
                                  </button>
                                  <button
                                    aria-label="Delete document"
                                    className="rounded border border-border-strong p-1 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                                    onClick={() => setConfirmDeleteDoc(doc)}
                                    type="button"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* 3. CUSTOMERS */}
              {activeNav === 'customers' && (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative max-w-xs flex-1">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        size={14}
                      />
                      <input
                        className="h-9 w-full rounded-md border border-border-strong bg-white pl-9 pr-3 text-xs focus:border-primary focus:outline-none"
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        placeholder="Search customers..."
                        value={customerSearch}
                      />
                    </div>
                    <button
                      className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-xs font-medium text-white hover:bg-primary-hover"
                      onClick={() => {
                        setEditingCustomer(null)
                        setCustomerName('')
                        setCustomerMobile('')
                        setShowCustomerForm(true)
                      }}
                      type="button"
                    >
                      <Plus size={14} />
                      Add Customer
                    </button>
                  </div>

                  {showCustomerForm && (
                    <form
                      className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-white p-4"
                      onSubmit={handleSaveCustomer}
                    >
                      <div className="min-w-[200px] flex-1">
                        <label className="mb-1 block text-xs font-medium">Customer Name *</label>
                        <input
                          className="h-9 w-full rounded-md border border-border-strong px-3 text-xs"
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Full name"
                          required
                          value={customerName}
                        />
                      </div>
                      <div className="min-w-[180px] flex-1">
                        <label className="mb-1 block text-xs font-medium">Mobile Number</label>
                        <input
                          className="h-9 w-full rounded-md border border-border-strong px-3 text-xs"
                          onChange={(e) => setCustomerMobile(e.target.value)}
                          placeholder="+919876543210"
                          value={customerMobile}
                        />
                      </div>
                      <button
                        className="h-9 rounded-md bg-accent px-4 text-xs font-semibold text-foreground"
                        type="submit"
                      >
                        {editingCustomer ? 'Update' : 'Save Customer'}
                      </button>
                      <button
                        className="h-9 rounded-md border border-border-strong px-3 text-xs"
                        onClick={() => setShowCustomerForm(false)}
                        type="button"
                      >
                        Cancel
                      </button>
                    </form>
                  )}

                  {filteredCustomers.length === 0 ? (
                    <EmptyState
                      description="Add customers to group their documents and speed up counter printing."
                      icon={<Users size={20} />}
                      title="No customers found"
                    />
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-border bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-border bg-background text-muted-foreground">
                          <tr>
                            <th className="px-4 py-3 font-medium">Name</th>
                            <th className="px-4 py-3 font-medium">Mobile</th>
                            <th className="px-4 py-3 font-medium">Documents</th>
                            <th className="px-4 py-3 text-right font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f0f0]">
                          {filteredCustomers.map((c) => (
                            <tr key={c.id} className="hover:bg-background">
                              <td className="px-4 py-3 font-medium">{c.name}</td>
                              <td className="px-4 py-3 text-muted-foreground">{c.mobile || '—'}</td>
                              <td className="px-4 py-3">{c.document_count}</td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex gap-2">
                                  <button
                                    aria-label="Edit customer"
                                    className="rounded border border-border-strong p-1 text-muted-foreground hover:bg-muted"
                                    onClick={() => {
                                      setEditingCustomer(c)
                                      setCustomerName(c.name)
                                      setCustomerMobile(c.mobile ?? '')
                                      setShowCustomerForm(true)
                                    }}
                                    type="button"
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  <button
                                    aria-label="Delete customer"
                                    className="rounded border border-border-strong p-1 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                                    onClick={() => setConfirmDeleteCustomer(c)}
                                    type="button"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* 4. PRINT QUEUE */}
              {activeNav === 'queue' && (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap gap-2">
                    {['all', 'pending', 'printing', 'completed', 'failed', 'cancelled'].map((s) => (
                      <button
                        className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                          queueFilter === s
                            ? 'bg-primary text-on-primary'
                            : 'border border-border-strong bg-white text-muted-foreground'
                        }`}
                        key={s}
                        onClick={() => setQueueFilter(s)}
                        type="button"
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  {filteredQueue.length === 0 ? (
                    <EmptyState
                      description="Print jobs submitted from Incoming Documents will appear here."
                      icon={<Printer size={20} />}
                      title="Print queue is empty"
                    />
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-border bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-border bg-background text-muted-foreground">
                          <tr>
                            <th className="px-4 py-3 font-medium">Document</th>
                            <th className="px-4 py-3 font-medium">Customer</th>
                            <th className="px-4 py-3 font-medium">Copies</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                            <th className="px-4 py-3 text-right font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f0f0]">
                          {filteredQueue.map((job) => (
                            <tr key={job.id}>
                              <td className="px-4 py-3 font-medium">{job.filename}</td>
                              <td className="px-4 py-3 text-muted-foreground">{job.customer_name}</td>
                              <td className="px-4 py-3">{job.copies}</td>
                              <td className="px-4 py-3">
                                <StatusBadge
                                  label={job.status}
                                  tone={
                                    job.status === 'completed'
                                      ? 'success'
                                      : job.status === 'failed'
                                        ? 'danger'
                                        : 'warning'
                                  }
                                />
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex gap-2">
                                  {job.status === 'failed' && (
                                    <button
                                      className="inline-flex items-center gap-1 rounded border border-border-strong px-2 py-1 text-[11px]"
                                      onClick={() => handleUpdateJobStatus(job.id, 'pending')}
                                      type="button"
                                    >
                                      <RefreshCw size={12} />
                                      Retry
                                    </button>
                                  )}
                                  {job.status === 'pending' && (
                                    <button
                                      className="rounded border border-border-strong px-2 py-1 text-[11px] text-red-600"
                                      onClick={() => handleUpdateJobStatus(job.id, 'cancelled')}
                                      type="button"
                                    >
                                      Cancel
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* 5. PRINT HISTORY */}
              {activeNav === 'history' && (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap gap-3">
                    <div className="relative max-w-xs flex-1">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        size={14}
                      />
                      <input
                        className="h-9 w-full rounded-md border border-border-strong bg-white pl-9 pr-3 text-xs focus:border-primary focus:outline-none"
                        onChange={(e) => setHistorySearch(e.target.value)}
                        placeholder="Search history..."
                        value={historySearch}
                      />
                    </div>
                    <select
                      className="h-9 rounded-md border border-border-strong bg-white px-3 text-xs"
                      onChange={(e) =>
                        setHistoryDateFilter(e.target.value as 'all' | 'today' | '7days')
                      }
                      value={historyDateFilter}
                    >
                      <option value="all">All Dates</option>
                      <option value="today">Today</option>
                      <option value="7days">Last 7 Days</option>
                    </select>
                  </div>

                  {filteredHistory.length === 0 ? (
                    <EmptyState
                      description="Completed and past print jobs will be recorded here."
                      icon={<History size={20} />}
                      title="No print history"
                    />
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-border bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-border bg-background text-muted-foreground">
                          <tr>
                            <th className="px-4 py-3 font-medium">Document</th>
                            <th className="px-4 py-3 font-medium">Customer</th>
                            <th className="px-4 py-3 font-medium">Copies</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                            <th className="px-4 py-3 font-medium">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f0f0]">
                          {filteredHistory.map((job) => (
                            <tr key={job.id}>
                              <td className="px-4 py-3 font-medium">{job.filename}</td>
                              <td className="px-4 py-3 text-muted-foreground">{job.customer_name}</td>
                              <td className="px-4 py-3">{job.copies}</td>
                              <td className="px-4 py-3">
                                <StatusBadge
                                  label={job.status}
                                  tone={job.status === 'completed' ? 'success' : 'neutral'}
                                />
                              </td>
                              <td className="px-4 py-3 text-muted-foreground">
                                {formatDateTime(job.created_at)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* 6. SUBSCRIPTION */}
              {activeNav === 'subscription' && (
                <SubscriptionGate
                  isFullGate={false}
                  subscription={subscription}
                  onSubscribed={(next) => {
                setSubscription(next)
                setActiveNav('overview')
              }}
                />
              )}

              {/* 7. SETTINGS */}
              {activeNav === 'settings' && (
                <div className="grid gap-6 lg:grid-cols-2">
                  {/* WhatsApp Connection */}
                  <section className="rounded-lg border border-border bg-white p-5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-foreground">WhatsApp Intake</h2>
                      <StatusBadge
                        label={waStatus.state === 'ready' ? 'Connected' : waStatus.state}
                        tone={waStatus.state === 'ready' ? 'success' : 'neutral'}
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Connect WhatsApp to receive customer PDFs and images directly into PrintDesk.
                    </p>
                    <div className="mt-4">
                      {waStatus.state === 'ready' ? (
                        <button
                          className="rounded-md border border-border-strong px-3.5 py-2 text-xs font-medium hover:bg-muted"
                          onClick={() =>
                            window.api.whatsapp
                              .disconnect()
                              .then(() => setWaStatus({ state: 'disconnected' }))
                              .catch(() => setActionError('Unable to disconnect WhatsApp.'))
                          }
                          type="button"
                        >
                          Disconnect WhatsApp
                        </button>
                      ) : (
                        <button
                          className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-xs font-medium text-white disabled:opacity-60"
                          disabled={waStatus.state === 'connecting'}
                          onClick={() => {
                            setWaStatus({ state: 'connecting', progress: 'Starting WhatsApp...' })
                            window.api.whatsapp.connect().catch((error: unknown) => {
                              setWaStatus({
                                state: 'error',
                                error:
                                  error instanceof Error
                                    ? error.message
                                    : 'Unable to start WhatsApp connection.'
                              })
                            })
                          }}
                          type="button"
                        >
                          <MessageSquare size={14} />
                          {waStatus.state === 'connecting'
                            ? 'Connecting to WhatsApp...'
                            : 'Connect WhatsApp'}
                        </button>
                      )}
                    </div>
                    {waStatus.state === 'connecting' && (
                      <p aria-live="polite" className="mt-3 text-xs text-muted-foreground">
                        {waStatus.progress ?? 'Starting WhatsApp Web...'}
                      </p>
                    )}
                    {waStatus.state === 'connecting' && waStatus.progress && (
                      <p className="mt-3 text-xs text-muted-foreground">{waStatus.progress}</p>
                    )}
                    {waStatus.state === 'error' && waStatus.error && (
                      <p className="mt-3 text-xs text-red-600">{waStatus.error}</p>
                    )}
                    {waStatus.state === 'qr' && waStatus.qrDataUrl && (
                      <div className="mt-4 inline-block rounded-lg border border-border p-3">
                        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium">
                          <QrCode size={13} /> Scan with WhatsApp
                        </p>
                        <img alt="WhatsApp QR" className="h-44 w-44" src={waStatus.qrDataUrl} />
                      </div>
                    )}
                  </section>

                  {/* Printers & Defaults */}
                  <section className="rounded-lg border border-border bg-white p-5">
                    <h2 className="text-sm font-semibold text-foreground">
                      Printers &amp; Default Settings
                    </h2>
                    <div className="mt-5 flex flex-col gap-5 text-xs">
                      <div>
                        <label className="mb-1.5 block font-medium text-foreground">
                          Default Printer
                        </label>
                        <select
                          className="h-9 w-full rounded-md border border-border-strong bg-white px-3 text-xs"
                          onChange={(e) => handleSaveSetting('default_printer', e.target.value)}
                          value={appSettings.default_printer ?? ''}
                        >
                          <option value="">System Default</option>
                          {printers.map((p) => (
                            <option key={p.name} value={p.name}>
                              {p.displayName} {p.isDefault ? '(Default)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1.5 block font-medium text-foreground">
                          Default Color Mode
                        </label>
                        <select
                          className="h-9 w-full rounded-md border border-border-strong bg-white px-3 text-xs"
                          onChange={(e) => handleSaveSetting('default_color', e.target.value)}
                          value={appSettings.default_color ?? 'color'}
                        >
                          <option value="color">Color</option>
                          <option value="grayscale">Black &amp; White (Grayscale)</option>
                        </select>
                      </div>
                    </div>
                  </section>

                  {/* Shop Info */}
                  <section className="rounded-lg border border-border bg-white p-5 lg:col-span-2">
                    <h2 className="text-sm font-semibold text-foreground">Shop Information</h2>
                    <div className="mt-4 grid gap-4 text-xs text-muted-foreground sm:grid-cols-3">
                      <p>
                        <strong className="text-foreground">Shop:</strong> {shopName}
                      </p>
                      <p>
                        <strong className="text-foreground">Owner:</strong> {ownerName}
                      </p>
                      <p>
                        <strong className="text-foreground">Local Storage:</strong> PrintDesk/data/
                      </p>
                    </div>
                  </section>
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
          onPrinted={() => {
            setPreviewDoc(null)
            refreshAllData()
          }}
        />
      )}

      <ConfirmDialog
        confirmLabel="Delete"
        message={`Delete "${confirmDeleteDoc?.filename ?? ''}" from Incoming Documents?`}
        onCancel={() => setConfirmDeleteDoc(null)}
        onConfirm={handleDeleteDocument}
        open={Boolean(confirmDeleteDoc)}
        title="Delete Document"
      />

      <ConfirmDialog
        confirmLabel="Delete"
        message={`Delete customer "${confirmDeleteCustomer?.name ?? ''}"? Their documents will remain unassigned.`}
        onCancel={() => setConfirmDeleteCustomer(null)}
        onConfirm={handleDeleteCustomer}
        open={Boolean(confirmDeleteCustomer)}
        title="Delete Customer"
      />
    </div>
  )
}

export default Dashboard
