import { BrowserWindow, dialog } from 'electron'
import path from 'path'
import { getDatabase } from '../database/database'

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

let activeShopId: number | null = null

export function setActiveShopId(shopId: number | null): void {
  activeShopId = shopId
}

export function getActiveShopId(): number | null {
  return activeShopId
}

export function listCustomers(): CustomerRecord[] {
  if (!activeShopId) return []
  const db = getDatabase()
  return db
    .prepare(
      `SELECT c.id, c.name, c.mobile, c.created_at,
              COUNT(d.id) AS document_count
       FROM customers c
       LEFT JOIN documents d ON d.customer_id = c.id
       WHERE c.shop_id = ?
       GROUP BY c.id
       ORDER BY c.created_at DESC`
    )
    .all(activeShopId) as CustomerRecord[]
}

export function addCustomer(name: string, mobile?: string): CustomerRecord {
  const db = getDatabase()
  const info = db
    .prepare('INSERT INTO customers (shop_id, name, mobile) VALUES (?, ?, ?)')
    .run(activeShopId, name.trim(), mobile?.trim() || null)
  return {
    id: Number(info.lastInsertRowid),
    name: name.trim(),
    mobile: mobile?.trim() || null,
    created_at: new Date().toISOString(),
    document_count: 0
  }
}

export function updateCustomer(id: number, name: string, mobile?: string): void {
  const db = getDatabase()
  db.prepare('UPDATE customers SET name = ?, mobile = ? WHERE id = ?').run(
    name.trim(),
    mobile?.trim() || null,
    id
  )
}

export function deleteCustomer(id: number): void {
  const db = getDatabase()
  db.prepare('DELETE FROM customers WHERE id = ?').run(id)
}

export function assignDocumentCustomer(documentId: number, customerId: number | null): void {
  const db = getDatabase()
  db.prepare('UPDATE documents SET customer_id = ? WHERE id = ?').run(customerId, documentId)
}

export async function importDocuments(win: BrowserWindow | null): Promise<number> {
  const options: Electron.OpenDialogOptions = {
    title: 'Import Customer Documents',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Documents & Images', extensions: ['pdf', 'png', 'jpg', 'jpeg', 'webp'] }
    ]
  }
  const result = win
    ? await dialog.showOpenDialog(win, options)
    : await dialog.showOpenDialog(options)

  if (result.canceled || result.filePaths.length === 0) {
    return 0
  }

  const db = getDatabase()
  const insert = db.prepare(
    `INSERT INTO documents (shop_id, filename, file_path, mime_type, source, status)
     VALUES (?, ?, ?, ?, 'manual', 'pending')`
  )

  for (const filePath of result.filePaths) {
    const ext = path.extname(filePath).toLowerCase()
    const mimeType =
      ext === '.pdf'
        ? 'application/pdf'
        : ext === '.png'
          ? 'image/png'
          : ext === '.webp'
            ? 'image/webp'
            : 'image/jpeg'
    insert.run(activeShopId, path.basename(filePath), filePath, mimeType)
  }

  return result.filePaths.length
}

export function listPrintJobs(): PrintJobRecord[] {
  if (!activeShopId) return []
  const db = getDatabase()
  return db
    .prepare(
      `SELECT pj.id, pj.document_id, d.filename, d.file_path, d.mime_type,
              COALESCE(c.name, 'Walk-in Customer') AS customer_name,
              pj.copies, pj.status, pj.created_at
       FROM print_jobs pj
       JOIN documents d ON d.id = pj.document_id
       LEFT JOIN customers c ON c.id = d.customer_id
       WHERE d.shop_id = ?
       ORDER BY pj.created_at DESC`
    )
    .all(activeShopId) as PrintJobRecord[]
}

export function updatePrintJobStatus(jobId: number, status: string): void {
  const db = getDatabase()
  db.prepare('UPDATE print_jobs SET status = ? WHERE id = ?').run(status, jobId)
}

export function getAllSettings(): Record<string, string> {
  const db = getDatabase()
  const rows = db.prepare('SELECT key, value FROM app_settings').all() as {
    key: string
    value: string
  }[]
  const result: Record<string, string> = {}
  for (const row of rows) {
    result[row.key] = row.value
  }
  return result
}

export function setSetting(key: string, value: string): void {
  const db = getDatabase()
  db.prepare(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, value)
}
