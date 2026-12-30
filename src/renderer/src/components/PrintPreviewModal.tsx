import { useEffect, useState, type ReactElement } from 'react'
import { Printer, RotateCw, X } from 'lucide-react'
import type { IncomingDocumentRecord } from '../../../preload/index.d'

interface PrintPreviewModalProps {
  doc: IncomingDocumentRecord
  onClose: () => void
  onPrinted: (documentId: number) => void
}

export default function PrintPreviewModal({
  doc,
  onClose,
  onPrinted
}: PrintPreviewModalProps): ReactElement {
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [copies, setCopies] = useState(1)
  const [paperSize, setPaperSize] = useState<'A4' | 'A3' | 'Letter' | 'Legal'>('A4')
  const [landscape, setLandscape] = useState(false)
  const [color, setColor] = useState(true)
  const [pageRange, setPageRange] = useState<'all' | 'custom'>('all')
  const [customPages, setCustomPages] = useState('')
  const [duplex, setDuplex] = useState<'single' | 'longEdge' | 'shortEdge'>('single')
  const [margins, setMargins] = useState<'default' | 'none' | 'minimum'>('default')
  const [rotation, setRotation] = useState(0)
  const [zoom, setZoom] = useState(100)
  const [printing, setPrinting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    let active = true
    let createdBlobUrl: string | null = null
    window.api.documents
      .getDataUrl(doc.file_path, doc.mime_type)
      .then((url) => {
        if (!active) return
        setDataUrl(url)
        if (!doc.mime_type?.startsWith('image/')) {
          const base64 = url.split(',')[1]
          if (base64) {
            const binary = atob(base64)
            const bytes = new Uint8Array(binary.length)
            for (let i = 0; i < binary.length; i++) {
              bytes[i] = binary.charCodeAt(i)
            }
            const blob = new Blob([bytes], { type: doc.mime_type || 'application/pdf' })
            createdBlobUrl = URL.createObjectURL(blob)
            setBlobUrl(createdBlobUrl)
          }
        }
      })
      .catch(() => {
        if (active) setError('Unable to load document preview.')
      })
    return () => {
      active = false
      if (createdBlobUrl) URL.revokeObjectURL(createdBlobUrl)
    }
  }, [doc.file_path, doc.mime_type])

  async function handlePrint(): Promise<void> {
    setPrinting(true)
    setError(null)
    try {
      const result = await window.api.documents.print({
        documentId: doc.id,
        filePath: doc.file_path,
        mimeType: doc.mime_type,
        copies,
        landscape,
        color
      })
      if (result.success) {
        onPrinted(doc.id)
        onClose()
      } else {
        setError(result.error || 'Print cancelled.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to print document.')
    } finally {
      setPrinting(false)
    }
  }

  const isImage = doc.mime_type?.startsWith('image/')

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex h-[90vh] w-full max-w-6xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Left: Preview */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-muted">
          <div className="flex items-center justify-between gap-3 border-b border-[#e0e0e0] bg-white px-4 py-3">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-foreground">{doc.filename}</h3>
              <p className="truncate text-xs text-muted-foreground">
                {doc.customer_name} • {doc.customer_mobile || 'No number'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                className="rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-muted"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                type="button"
              >
                <RotateCw className="mr-1 inline" size={13} />
                Rotate ({rotation}°)
              </button>
              <select
                className="rounded-lg border border-border px-2 py-1 text-xs"
                onChange={(e) => setZoom(Number(e.target.value))}
                value={zoom}
              >
                <option value={50}>50%</option>
                <option value={75}>75%</option>
                <option value={100}>100%</option>
                <option value={125}>125%</option>
                <option value={150}>150%</option>
              </select>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-auto p-6">
            {!dataUrl ? (
              <p className="text-sm text-muted-foreground">Loading preview...</p>
            ) : isImage ? (
              <img
                alt={doc.filename}
                className="max-h-full max-w-full rounded object-contain shadow-md transition-transform"
                src={dataUrl}
                style={{
                  transform: `rotate(${rotation}deg) scale(${zoom / 100})`,
                  filter: color ? 'none' : 'grayscale(100%)'
                }}
              />
            ) : (
              <iframe
                className="h-full w-full rounded-lg border border-[#d1d5db] bg-white shadow-md"
                src={blobUrl ?? dataUrl}
                style={{
                  filter: color ? 'none' : 'grayscale(100%)'
                }}
                title={doc.filename}
              />
            )}
          </div>
        </div>

        {/* Right: Print Settings / Edit Controls */}
        <div className="flex w-80 shrink-0 flex-col justify-between overflow-y-auto border-l border-border bg-white p-5">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h4 className="text-base font-semibold text-foreground">Print Settings</h4>
              <button
                aria-label="Close preview"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-[#f2f2f2]"
                onClick={onClose}
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3.5 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Copies</label>
                  <input
                    className="w-full rounded-lg border border-border px-3 py-1.5 text-sm"
                    min={1}
                    max={999}
                    onChange={(e) => setCopies(Math.max(1, Number(e.target.value) || 1))}
                    type="number"
                    value={copies}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Paper Size</label>
                  <select
                    className="w-full rounded-lg border border-border px-2.5 py-1.5 text-sm"
                    onChange={(e) =>
                      setPaperSize(e.target.value as 'A4' | 'A3' | 'Letter' | 'Legal')
                    }
                    value={paperSize}
                  >
                    <option value="A4">A4</option>
                    <option value="A3">A3</option>
                    <option value="Letter">Letter</option>
                    <option value="Legal">Legal</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Orientation
                  </label>
                  <select
                    className="w-full rounded-lg border border-border px-2.5 py-1.5 text-sm"
                    onChange={(e) => setLandscape(e.target.value === 'landscape')}
                    value={landscape ? 'landscape' : 'portrait'}
                  >
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Color Mode</label>
                  <select
                    className="w-full rounded-lg border border-border px-2.5 py-1.5 text-sm"
                    onChange={(e) => setColor(e.target.value === 'color')}
                    value={color ? 'color' : 'bw'}
                  >
                    <option value="color">Color</option>
                    <option value="bw">Black &amp; White</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Pages</label>
                <select
                  className="w-full rounded-lg border border-border px-2.5 py-1.5 text-sm"
                  onChange={(e) => setPageRange(e.target.value as 'all' | 'custom')}
                  value={pageRange}
                >
                  <option value="all">All Pages</option>
                  <option value="custom">Custom Range</option>
                </select>
                {pageRange === 'custom' && (
                  <input
                    className="mt-2 w-full rounded-lg border border-border px-3 py-1.5 text-xs"
                    onChange={(e) => setCustomPages(e.target.value)}
                    placeholder="e.g. 1-3, 5"
                    type="text"
                    value={customPages}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Two-Sided
                  </label>
                  <select
                    className="w-full rounded-lg border border-border px-2.5 py-1.5 text-sm"
                    onChange={(e) =>
                      setDuplex(e.target.value as 'single' | 'longEdge' | 'shortEdge')
                    }
                    value={duplex}
                  >
                    <option value="single">Single-sided</option>
                    <option value="longEdge">Double (Long)</option>
                    <option value="shortEdge">Double (Short)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Margins</label>
                  <select
                    className="w-full rounded-lg border border-border px-2.5 py-1.5 text-sm"
                    onChange={(e) =>
                      setMargins(e.target.value as 'default' | 'none' | 'minimum')
                    }
                    value={margins}
                  >
                    <option value="default">Default</option>
                    <option value="minimum">Minimum</option>
                    <option value="none">None</option>
                  </select>
                </div>
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}
          </div>

          <div className="mt-5 space-y-2">
            <button
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition hover:bg-[#333333] disabled:opacity-60"
              disabled={printing}
              onClick={handlePrint}
              type="button"
            >
              <Printer size={16} />
              {printing
                ? 'Sending to Printer...'
                : `Print (${copies} ${copies === 1 ? 'copy' : 'copies'})`}
            </button>
            <button
              className="w-full rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-[#444444] hover:bg-muted"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
