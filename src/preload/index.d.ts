import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      app: {
        getInitializationStatus: () => Promise<InitializationResult>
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
