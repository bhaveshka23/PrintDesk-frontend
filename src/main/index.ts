import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { initializeLocalApp } from './services/initialization.service'
import {
  connectWhatsApp,
  deleteDocument,
  disconnectWhatsApp,
  getDocumentDataUrl,
  getWhatsAppStatus,
  listIncomingDocuments,
  recordPrintJob
} from './services/whatsapp.service'
import {
  checkForUpdates,
  getUpdateStatus,
  initAutoUpdater,
  quitAndInstallUpdate
} from './services/updater.service'
import {
  addCustomer,
  assignDocumentCustomer,
  deleteCustomer,
  getAllSettings,
  importDocuments,
  listCustomers,
  listPrintJobs,
  setActiveShopId,
  setSetting,
  updateCustomer,
  updatePrintJobStatus
} from './services/workspace.service'

let initializationStatus: ReturnType<typeof initializeLocalApp> | null = null
let initializationError: string | null = null
let initializationStarted = false
let resolveInitialization: () => void
const initializationReady = new Promise<void>((resolve) => {
  resolveInitialization = resolve
})

function initializeApp(): void {
  try {
    initializationStatus = initializeLocalApp()
  } catch (error) {
    console.error('PrintDesk initialization failed:', error)
    initializationError = 'Unable to initialize PrintDesk. Please restart the application.'
  } finally {
    resolveInitialization()
  }
}

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
      devTools: true
    }
  })

   mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents.openDevTools({
        mode: 'detach'
      })
    })

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (
      input.type === 'keyDown' &&
      (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i'))
    ) {
      mainWindow.webContents.toggleDevTools()
      event.preventDefault()
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
    if (!initializationStarted) {
      initializationStarted = true
      setImmediate(initializeApp)
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    const url = details.url || ''
    if (
      url === '' ||
      url === 'about:blank' ||
      url.startsWith('https://api.razorpay.com') ||
      url.startsWith('https://checkout.razorpay.com') ||
      url.includes('razorpay.com')
    ) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 680,
          autoHideMenuBar: true,
          parent: mainWindow,
          modal: false,
          webPreferences: {
            sandbox: true,
            nodeIntegration: false,
            contextIsolation: true
          }
        }
      }
    }

    void shell.openExternal(url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  initAutoUpdater()

  ipcMain.handle('app:get-initialization-status', async () => {
    await initializationReady
    return {
      success: initializationStatus?.success ?? false,
      status: initializationStatus,
      error: initializationError
    }
  })

  ipcMain.handle('auth:set-active-shop', (_event, shopId: number | null) =>
    setActiveShopId(shopId)
  )
  ipcMain.handle('whatsapp:connect', () => connectWhatsApp())
  ipcMain.handle('whatsapp:disconnect', () => disconnectWhatsApp())
  ipcMain.handle('whatsapp:status', () => getWhatsAppStatus())
  ipcMain.handle('documents:list', () => listIncomingDocuments())
  ipcMain.handle('documents:import', (event) =>
    importDocuments(BrowserWindow.fromWebContents(event.sender))
  )
  ipcMain.handle(
    'documents:assign-customer',
    (_event, documentId: number, customerId: number | null) =>
      assignDocumentCustomer(documentId, customerId)
  )
  ipcMain.handle('documents:delete', (_event, documentId: number) => deleteDocument(documentId))
  ipcMain.handle('customers:list', () => listCustomers())
  ipcMain.handle('customers:add', (_event, name: string, mobile?: string) =>
    addCustomer(name, mobile)
  )
  ipcMain.handle('customers:update', (_event, id: number, name: string, mobile?: string) =>
    updateCustomer(id, name, mobile)
  )
  ipcMain.handle('customers:delete', (_event, id: number) => deleteCustomer(id))
  ipcMain.handle('printJobs:list', () => listPrintJobs())
  ipcMain.handle('printJobs:update-status', (_event, jobId: number, status: string) =>
    updatePrintJobStatus(jobId, status)
  )
  ipcMain.handle('printers:list', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return []
    const printers = await win.webContents.getPrintersAsync()
    return printers.map((p) => ({
      name: p.name,
      displayName: p.displayName || p.name,
      isDefault: false,
      status: 0
    }))
  })
  ipcMain.handle('settings:get-all', () => getAllSettings())
  ipcMain.handle('updater:check', () => checkForUpdates())
  ipcMain.handle('updater:get-status', () => getUpdateStatus())
  ipcMain.handle('updater:install', () => quitAndInstallUpdate())
  ipcMain.handle('settings:set', (_event, key: string, value: string) => setSetting(key, value))
  ipcMain.handle(
    'documents:get-data-url',
    (_event, filePath: string, mimeType: string | null) => getDocumentDataUrl(filePath, mimeType)
  )
  ipcMain.handle(
    'documents:print',
    async (
      _event,
      payload: {
        documentId: number
        filePath: string
        mimeType: string | null
        copies: number
        landscape: boolean
        color: boolean
      }
    ) => {
      const dataUrl = getDocumentDataUrl(payload.filePath, payload.mimeType)
      const printWin = new BrowserWindow({
        show: false,
        webPreferences: { sandbox: true }
      })
      await printWin.loadURL(dataUrl)
      return new Promise<{ success: boolean; error?: string }>((resolve) => {
        printWin.webContents.print(
          {
            silent: false,
            printBackground: true,
            copies: Math.max(1, payload.copies || 1),
            landscape: Boolean(payload.landscape),
            color: Boolean(payload.color)
          },
          (success, failureReason) => {
            if (!printWin.isDestroyed()) {
              printWin.close()
            }
            if (success) {
              recordPrintJob(payload.documentId, payload.copies || 1)
              resolve({ success: true })
            } else {
              resolve({ success: false, error: failureReason || 'Print cancelled.' })
            }
          }
        )
      })
    }
  )

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.