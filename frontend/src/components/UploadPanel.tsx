import { useRef, useState, type ChangeEvent } from 'react'
import type { GatewayFormat } from '../types'

interface UploadPanelProps {
  busy: boolean
  formats: GatewayFormat[]
  formatId: number | null
  onFormatChange: (formatId: number | null) => void
  onUpload: (file: File) => Promise<void>
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(bytes >= 1024 * 10 ? 0 : 1)} KB`
}

/** The dark card: start a new run from a gateway CSV. */
export function UploadPanel({ busy, formats, formatId, onFormatChange, onUpload }: UploadPanelProps) {
  const [selected, setSelected] = useState<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    setSelected(event.target.files?.[0] ?? null)
  }

  async function upload() {
    if (!selected) return
    await onUpload(selected)
    setSelected(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-xl bg-sidebar p-6 text-white" aria-labelledby="upload-heading">
      <div>
        <h2 id="upload-heading" className="text-lg font-semibold">Start a run</h2>
        <p className="mt-1 text-sm leading-6 text-slate-300">
          Compare a gateway CSV with the current ledger, in both directions. An identical file reopens its earlier run
          unless the ledger has changed or that run failed.
        </p>
      </div>

      <label className="flex min-w-0 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-white/25 px-4 py-3 transition-colors hover:border-teal-300">
        <span className="min-w-0">
          <span className="block truncate font-mono text-sm">{selected?.name ?? 'Choose a CSV file'}</span>
          <span className="mt-0.5 block text-xs text-slate-400">
            {selected ? `${formatFileSize(selected.size)} selected` : 'Uses the layout picked below'}
          </span>
        </span>
        <input ref={inputRef} className="sr-only" type="file" accept=".csv,text/csv" onChange={selectFile} />
      </label>

      <label className="text-sm text-slate-300">
        File layout
        <select
          className="mt-1.5 block h-10 w-full rounded-lg border border-white/15 bg-sidebar-raised px-3 text-sm text-white"
          value={formatId ?? ''}
          onChange={(event) => onFormatChange(event.target.value ? Number(event.target.value) : null)}
        >
          <option value="">Standard (4 columns)</option>
          {formats.map((format) => (
            <option key={format.id} value={format.id}>
              {format.name}
            </option>
          ))}
        </select>
      </label>

      <button
        className="mt-auto h-10 self-start rounded-lg bg-teal-300 px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-teal-200 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-400"
        type="button"
        disabled={!selected || busy}
        onClick={upload}
      >
        {busy ? 'Starting...' : 'Start reconciliation'}
      </button>
    </section>
  )
}
