import { app, BrowserWindow } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import QRCode from 'qrcode'
import { Client, LocalAuth, type Message } from 'whatsapp-web.js'
import { getDatabase } from '../database/database'
import { getActiveShopId } from './workspace.service'

export type WhatsAppConnectionState = 'disconnected' | 'connecting' | 'qr' | 'ready' | 'error'

export interface WhatsAppStatusPayload {
  state: WhatsAppConnectionState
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

let client: Client | null = null
let currentStatus: WhatsAppStatusPayload = { state: 'disconnected' }

function broadcast(channel: string, payload: unknown): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(channel, payload)
    }
  }
}

function setStatus(next: WhatsAppStatusPayload): void {
  currentStatus = next
  broadcast('whatsapp:status', next)
}

export function getWhatsAppStatus(): WhatsAppStatusPayload {
  return currentStatus
}

function getIncomingDocsDir(): string {
  const dir = path.join(app.getPath('userData'), 'incoming_docs')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function sanitizeFilename(name: string): string {
  return name.replace(/[<>:"/\\|?*]+/g, '_').slice(0, 120)
}

async function handleIncomingMessage(msg: Message): Promise<void> {
  const from = msg.from || ''
  if (
    msg.isStatus ||
    from === 'status@broadcast' ||
    from.endsWith('@newsletter') ||
    from.endsWith('@broadcast')
  ) {
    return
  }
  if (!msg.hasMedia) return

  try {
    const media = await msg.downloadMedia()
    if (!media || !media.data) return

    const contact = await msg.getContact()
    const rawMobile = (contact.number || msg.from.split('@')[0] || 'unknown').replace(/\D/g, '')
    const customerName = contact.pushname || contact.name || rawMobile || 'WhatsApp Customer'

    const ext = media.mimetype?.split('/')[1]?.split(';')[0] || 'bin'
    const baseName = media.filename
      ? sanitizeFilename(media.filename)
      : `doc_${Date.now()}.${ext}`
    const targetPath = path.join(getIncomingDocsDir(), `${Date.now()}_${baseName}`)

    fs.writeFileSync(targetPath, Buffer.from(media.data, 'base64'))

    const db = getDatabase()
    const shopId = getActiveShopId()
    let customer = db
      .prepare('SELECT id FROM customers WHERE mobile = ? AND shop_id IS ? LIMIT 1')
      .get(rawMobile, shopId) as { id: number } | undefined

    if (!customer) {
      const insertCustomer = db
        .prepare('INSERT INTO customers (shop_id, name, mobile) VALUES (?, ?, ?)')
        .run(shopId, customerName, rawMobile)
      customer = { id: Number(insertCustomer.lastInsertRowid) }
    }

    const insertDoc = db
      .prepare(
        `INSERT INTO documents (shop_id, customer_id, filename, file_path, mime_type, source, status)
         VALUES (?, ?, ?, ?, ?, 'whatsapp', 'pending')`
      )
      .run(shopId, customer.id, baseName, targetPath, media.mimetype || null)

    const docId = Number(insertDoc.lastInsertRowid)
    const record = db
      .prepare(
        `SELECT d.id, d.customer_id, COALESCE(c.name, 'Unknown') AS customer_name,
                COALESCE(c.mobile, '') AS customer_mobile, d.filename, d.file_path,
                d.mime_type, d.source, d.status, d.created_at
         FROM documents d
         LEFT JOIN customers c ON c.id = d.customer_id
         WHERE d.id = ?`
      )
      .get(docId) as IncomingDocumentRecord | undefined

    if (record) {
      broadcast('whatsapp:new-document', record)
    }
  } catch (err) {
    console.error('Failed to process incoming WhatsApp media:', err)
  }
}

function findSystemBrowserPath(): string | undefined {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ]
  return candidates.find((p) => p && fs.existsSync(p))
}

export async function connectWhatsApp(): Promise<WhatsAppStatusPayload> {
  if (client && currentStatus.state !== 'error' && currentStatus.state !== 'disconnected') {
    return currentStatus
  }

  setStatus({ state: 'connecting', progress: 'Starting WhatsApp...' })

  const authPath = path.join(app.getPath('userData'), '.wwebjs_auth')
  const executablePath = findSystemBrowserPath()
  const activeClient = new Client({
    authStrategy: new LocalAuth({ dataPath: authPath }),
    authTimeoutMs: 60000,
    puppeteer: {
      headless: true,
      ...(executablePath ? { executablePath } : {}),
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    }
  })
  client = activeClient
  let qrGeneration = 0
  let startupTimeout: ReturnType<typeof setTimeout> | null = null
  const failConnection = (error: string): void => {
    if (client !== activeClient) return
    if (startupTimeout) clearTimeout(startupTimeout)
    client = null
    setStatus({ state: 'error', error })
    void activeClient.destroy().catch((cleanupError: unknown) => {
      console.error('Failed to clean up WhatsApp client after connection failure:', cleanupError)
    })
  }

  startupTimeout = setTimeout(() => {
    failConnection('WhatsApp Web is taking too long to load. Check your internet connection and retry.')
  }, 120_000)

  activeClient.on('loading_screen', (percent: string, message: string) => {
    if (client !== activeClient) return
    setStatus({
      state: 'connecting',
      progress: `Loading WhatsApp Web: ${percent}%${message ? ` · ${message}` : ''}`
    })
  })

  activeClient.on('qr', async (qr: string) => {
    if (startupTimeout) clearTimeout(startupTimeout)
    const currentQrGeneration = ++qrGeneration
    try {
      const qrDataUrl = await QRCode.toDataURL(qr)
      if (client !== activeClient || currentQrGeneration !== qrGeneration) return
      setStatus({ state: 'qr', qrDataUrl })
    } catch (err) {
      if (client !== activeClient || currentQrGeneration !== qrGeneration) return
      failConnection(err instanceof Error ? err.message : 'Failed to generate QR code.')
    }
  })

  activeClient.on('ready', () => {
    if (client !== activeClient) return
    if (startupTimeout) clearTimeout(startupTimeout)
    setStatus({ state: 'ready' })
  })

  activeClient.on('auth_failure', (msg: string) => {
    failConnection(`WhatsApp auth failed: ${msg}`)
  })

  activeClient.on('disconnected', () => {
    if (client !== activeClient) return
    if (startupTimeout) clearTimeout(startupTimeout)
    setStatus({ state: 'disconnected' })
    client = null
    void activeClient.destroy().catch(() => {
      // ignore locked Windows session journal cleanup errors
    })
  })

  activeClient.on('message', (msg: Message) => {
    if (client !== activeClient) return
    void handleIncomingMessage(msg)
  })

  activeClient.initialize().catch((err: unknown) => {
    const message = err instanceof Error ? err.message : 'Failed to initialize WhatsApp client.'
    if (message.includes('Waiting failed') || message.includes('TimeoutError')) {
      try {
        fs.rmSync(authPath, { recursive: true, force: true })
      } catch {
        // ignore cleanup error
      }
    }
    failConnection(message)
  })

  return currentStatus
}

export async function disconnectWhatsApp(): Promise<void> {
  if (client) {
    try {
      await client.destroy()
    } catch {
      // ignore destroy errors
    }
    client = null
  }
  setStatus({ state: 'disconnected' })
}

export function listIncomingDocuments(): IncomingDocumentRecord[] {
  const shopId = getActiveShopId()
  if (!shopId) return []
  const db = getDatabase()
  return db
    .prepare(
      `SELECT d.id, d.customer_id, COALESCE(c.name, 'Unknown') AS customer_name,
              COALESCE(c.mobile, '') AS customer_mobile, d.filename, d.file_path,
              d.mime_type, d.source, d.status, d.created_at
       FROM documents d
       LEFT JOIN customers c ON c.id = d.customer_id
       WHERE d.shop_id = ?
       ORDER BY d.id DESC
       LIMIT 200`
    )
    .all(shopId) as IncomingDocumentRecord[]
}

export function getDocumentDataUrl(filePath: string, mimeType: string | null): string {
  const bytes = fs.readFileSync(filePath)
  const mime = mimeType || 'application/pdf'
  return `data:${mime};base64,${bytes.toString('base64')}`
}

export function recordPrintJob(documentId: number, copies: number): void {
  const db = getDatabase()
  db.prepare(`INSERT INTO print_jobs (document_id, copies, status) VALUES (?, ?, 'printed')`).run(
    documentId,
    copies
  )
  db.prepare(`UPDATE documents SET status = 'printed' WHERE id = ?`).run(documentId)
}

export function deleteDocument(documentId: number): void {
  const db = getDatabase()
  const row = db.prepare('SELECT file_path FROM documents WHERE id = ?').get(documentId) as
    | { file_path: string }
    | undefined
  if (row?.file_path && fs.existsSync(row.file_path)) {
    try {
      fs.unlinkSync(row.file_path)
    } catch {
      // ignore file unlink errors
    }
  }
  db.prepare('DELETE FROM documents WHERE id = ?').run(documentId)
}
