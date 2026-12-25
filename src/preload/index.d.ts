import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      app: {
        getInitializationStatus: () => Promise<InitializationResult>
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
