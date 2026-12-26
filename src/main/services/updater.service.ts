import { app, BrowserWindow, net } from 'electron'
import { autoUpdater } from 'electron-updater'

export interface UpdateStatusPayload {
  state: 'idle' | 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error'
  version?: string
  percent?: number
  error?: string
}

let currentStatus: UpdateStatusPayload = { state: 'idle' }
let initialized = false

function broadcastStatus(status: UpdateStatusPayload): void {
  currentStatus = status
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send('updater:status', status)
    }
  }
}

export function initAutoUpdater(): void {
  if (initialized) return
  initialized = true

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('checking-for-update', () => {
    broadcastStatus({ state: 'checking' })
  })

  autoUpdater.on('update-available', (info) => {
    broadcastStatus({ state: 'available', version: info.version })
  })

  autoUpdater.on('update-not-available', (info) => {
    broadcastStatus({ state: 'not-available', version: info.version })
  })

  autoUpdater.on('download-progress', (progress) => {
    broadcastStatus({
      state: 'downloading',
      version: currentStatus.version,
      percent: Math.round(progress.percent)
    })
  })

  autoUpdater.on('update-downloaded', (info) => {
    broadcastStatus({ state: 'downloaded', version: info.version, percent: 100 })
  })

  autoUpdater.on('error', (err) => {
    const message = err?.message || 'Unable to check for updates.'
    broadcastStatus({ state: 'error', error: message })
  })

  if (app.isPackaged) {
    setTimeout(() => {
      void checkForUpdates()
    }, 4000)
  }
}

export async function checkForUpdates(): Promise<UpdateStatusPayload> {
  if (!app.isPackaged) {
    return currentStatus
  }
  if (!net.isOnline()) {
    const offlineStatus: UpdateStatusPayload = {
      state: 'error',
      error: 'You are offline. Connect to the internet to check for updates.'
    }
    broadcastStatus(offlineStatus)
    return offlineStatus
  }
  try {
    await autoUpdater.checkForUpdates()
  } catch (err) {
    broadcastStatus({
      state: 'error',
      error: err instanceof Error ? err.message : 'Failed to check for updates.'
    })
  }
  return currentStatus
}

export function getUpdateStatus(): UpdateStatusPayload {
  return currentStatus
}

export function quitAndInstallUpdate(): void {
  autoUpdater.quitAndInstall(false, true)
}
