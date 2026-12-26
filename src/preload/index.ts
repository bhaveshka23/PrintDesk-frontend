import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  app: {
    getInitializationStatus: () => ipcRenderer.invoke('app:get-initialization-status')
  },
  auth: {
    setActiveShop: (shopId: number | null) => ipcRenderer.invoke('auth:set-active-shop', shopId)
  },
  subscription: {
    setCheckoutOpen: (isOpen: boolean) =>
      ipcRenderer.invoke('subscription:set-checkout-open', isOpen)
  },
  whatsapp: {
    connect: () => ipcRenderer.invoke('whatsapp:connect'),
    disconnect: () => ipcRenderer.invoke('whatsapp:disconnect'),
    getStatus: () => ipcRenderer.invoke('whatsapp:status'),
    onStatusChange: (cb: (status: unknown) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: unknown): void => cb(status)
      ipcRenderer.on('whatsapp:status', listener)
      return () => ipcRenderer.removeListener('whatsapp:status', listener)
    },
    onNewDocument: (cb: (doc: unknown) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, doc: unknown): void => cb(doc)
      ipcRenderer.on('whatsapp:new-document', listener)
      return () => ipcRenderer.removeListener('whatsapp:new-document', listener)
    }
  },
  documents: {
    list: () => ipcRenderer.invoke('documents:list'),
    import: () => ipcRenderer.invoke('documents:import'),
    assignCustomer: (documentId: number, customerId: number | null) =>
      ipcRenderer.invoke('documents:assign-customer', documentId, customerId),
    delete: (documentId: number) => ipcRenderer.invoke('documents:delete', documentId),
    getDataUrl: (filePath: string, mimeType: string | null) =>
      ipcRenderer.invoke('documents:get-data-url', filePath, mimeType),
    print: (payload: {
      documentId: number
      filePath: string
      mimeType: string | null
      copies: number
      landscape: boolean
      color: boolean
    }) => ipcRenderer.invoke('documents:print', payload)
  },
  customers: {
    list: () => ipcRenderer.invoke('customers:list'),
    add: (name: string, mobile?: string) => ipcRenderer.invoke('customers:add', name, mobile),
    update: (id: number, name: string, mobile?: string) =>
      ipcRenderer.invoke('customers:update', id, name, mobile),
    delete: (id: number) => ipcRenderer.invoke('customers:delete', id)
  },
  printJobs: {
    list: () => ipcRenderer.invoke('printJobs:list'),
    updateStatus: (jobId: number, status: string) =>
      ipcRenderer.invoke('printJobs:update-status', jobId, status)
  },
  printers: {
    list: () => ipcRenderer.invoke('printers:list')
  },
  settings: {
    getAll: () => ipcRenderer.invoke('settings:get-all'),
    set: (key: string, value: string) => ipcRenderer.invoke('settings:set', key, value)
  },
  updater: {
    check: () => ipcRenderer.invoke('updater:check'),
    getStatus: () => ipcRenderer.invoke('updater:get-status'),
    install: () => ipcRenderer.invoke('updater:install'),
    onStatusChange: (cb: (status: unknown) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, status: unknown): void => cb(status)
      ipcRenderer.on('updater:status', handler)
      return () => ipcRenderer.removeListener('updater:status', handler)
    }
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
