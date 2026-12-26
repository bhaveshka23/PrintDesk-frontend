import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      app: {
        getInitializationStatus: () => Promise<InitializationResult>
      }
      auth: {
        setActiveShop: (shopId: number | null) => Promise<void>
      }
      subscription: {
        setCheckoutOpen: (isOpen: boolean) => Promise<void>
      }
      whatsapp: {
        connect: () => Promise<WhatsAppStatusPayload>
        disconnect: () => Promise<void>
        getStatus: () => Promise<WhatsAppStatusPayload>
        onStatusChange: (cb: (status: WhatsAppStatusPayload) => void) => () => void
        onNewDocument: (cb: (doc: IncomingDocumentRecord) => void) => () => void
      }
      documents: {
        list: () => Promise<IncomingDocumentRecord[]>
        import: () => Promise<number>
        assignCustomer: (documentId: number, customerId: number | null) => Promise<void>
        delete: (documentId: number) => Promise<void>
        getDataUrl: (filePath: string, mimeType: string | null) => Promise<string>
        print: (payload: {
          documentId: number
          filePath: string
          mimeType: string | null
          copies: number
          landscape: boolean
          color: boolean
        }) => Promise<{ success: boolean; error?: string }>
      }
      customers: {
        list: () => Promise<CustomerRecord[]>
        add: (name: string, mobile?: string) => Promise<CustomerRecord>
        update: (id: number, name: string, mobile?: string) => Promise<void>
        delete: (id: number) => Promise<void>
      }
      printJobs: {
        list: () => Promise<PrintJobRecord[]>
        updateStatus: (jobId: number, status: string) => Promise<void>
      }
      printers: {
        list: () => Promise<PrinterInfo[]>
      }
      settings: {
        getAll: () => Promise<Record<string, string>>
        set: (key: string, value: string) => Promise<void>
      }
      updater: {
        check: () => Promise<UpdateStatusPayload>
        getStatus: () => Promise<UpdateStatusPayload>
        install: () => Promise<void>
        onStatusChange: (cb: (status: UpdateStatusPayload) => void) => () => void
      }
    }
  }
}

interface InitializationResult {
  success: boolean
  status: {
    success: boolean
    appName: string
    version: string
    firstLaunch: boolean
    storageReady: boolean
    databaseReady: boolean
    configReady: boolean
  } | null
  error: string | null
}

export interface WhatsAppStatusPayload {
  state: 'disconnected' | 'connecting' | 'qr' | 'ready' | 'error'
  qrDataUrl?: string
  error?: string
  progress?: string
}

export interface IncomingDocumentRecord {
  id: number
  customer_id: number | null
  customer_name: string
  customer_mobile: string
  filename: string
  file_path: string
  mime_type: string | null
  source: string
  status: string
  created_at: string
}

export interface CustomerRecord {
  id: number
  name: string
  mobile: string | null
  created_at: string
  document_count: number
}

export interface PrintJobRecord {
  id: number
  document_id: number
  filename: string
  file_path: string
  mime_type: string | null
  customer_name: string
  copies: number
  status: string
  created_at: string
}

export interface PrinterInfo {
  name: string
  displayName: string
  isDefault: boolean
  status: number
}

export interface UpdateStatusPayload {
  state: 'idle' | 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error'
  version?: string
  percent?: number
  error?: string
}
