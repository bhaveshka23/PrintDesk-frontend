import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  app: {
    getInitializationStatus: () => ipcRenderer.invoke('app:get-initialization-status')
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
