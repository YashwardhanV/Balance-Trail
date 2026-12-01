import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import { BrandMark } from './components/BrandMark'
import { DiscrepancyTable } from './components/DiscrepancyTable'
import { FormatPanel } from './components/FormatPanel'
import { SuggestionPanel } from './components/SuggestionPanel'
import { LedgerPanel } from './components/LedgerPanel'
import { RunTable } from './components/RunTable'
import { RunSummary } from './components/RunSummary'
import { issueCount } from './runStats'
import { UploadPanel } from './components/UploadPanel'
import type {
  Credentials,
  CurrentUser,
  Discrepancy,
  FormatForm,
  GatewayFormat,
  LedgerImport,
  MappingSuggestion,
  MatchSuggestion,
  ReconciliationRun,
} from './types'

interface DashboardProps {
  credentials: Credentials
  user: CurrentUser
  onLogout: () => void
}

export function Dashboard({ credentials, user, onLogout }: DashboardProps) {
  const [runs, setRuns] = useState<ReconciliationRun[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([])
  const [discrepancyPage, setDiscrepancyPage] = useState(0)
  const [discrepancyPages, setDiscrepancyPages] = useState(0)
  const [loadingDiscrepancies, setLoadingDiscrepancies] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [ledgerImports, setLedgerImports] = useState<LedgerImport[]>([])
  const [ledgerUploading, setLedgerUploading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [formats, setFormats] = useState<GatewayFormat[]>([])
  const [formatId, setFormatId] = useState<number | null>(null)
  const [suggestions, setSuggestions] = useState<MatchSuggestion[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const selectedRun = runs.find((run) => run.id === selectedId) ?? null
  const hasActiveRun =
    runs.some((run) => run.status === 'PENDING' || run.status === 'RUNNING') ||
    ledgerImports.some((item) => item.status === 'PENDING' || item.status === 'RUNNING')

  const loadRuns = useCallback(
    async (signal?: AbortSignal) => {
      const [page, ledgerPage, formatList] = await Promise.all([
        api.listRuns(credentials, signal),
        api.listLedgerImports(credentials, signal),
        api.listFormats(credentials, signal),
      ])
      setRuns(page.content)
      setLedgerImports(ledgerPage.content)
      setFormats(formatList)
      setSelectedId((current) => current ?? page.content[0]?.id ?? null)
    },
    [credentials],
  )

  useEffect(() => {
    const controller = new AbortController()
    loadRuns(controller.signal).catch((reason: unknown) => {
      if (reason instanceof DOMException && reason.name === 'AbortError') return
      setError(reason instanceof Error ? reason.message : 'Could not load reconciliation history')
    })
    return () => controller.abort()
  }, [loadRuns])

  useEffect(() => {
    if (!hasActiveRun) return undefined
    const timer = window.setInterval(() => {
      loadRuns().catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : 'Could not refresh run status')
      })
    }, 2000)
    return () => window.clearInterval(timer)
  }, [hasActiveRun, loadRuns])

  useEffect(() => {
    if (!selectedId) {
      setDiscrepancies([])
      return undefined
    }
    const controller = new AbortController()
    setLoadingDiscrepancies(true)
    api
      .discrepancies(credentials, selectedId, discrepancyPage, controller.signal)
      .then((page) => {
        setDiscrepancies(page.content)
        setDiscrepancyPages(page.totalPages)
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return
        setError(reason instanceof Error ? reason.message : 'Could not load discrepancies')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingDiscrepancies(false)
      })
    return () => controller.abort()
  }, [credentials, selectedId, discrepancyPage, selectedRun?.status])

  const suggestionsToLoad =
    selectedRun?.status === 'COMPLETED' && selectedRun.suggestedPairCount > 0 ? selectedRun.id : null

  useEffect(() => {
    if (!suggestionsToLoad) {
      setSuggestions([])
      return undefined
    }
    const controller = new AbortController()
    api
      .suggestions(credentials, suggestionsToLoad, controller.signal)
      .then((page) => setSuggestions(page.content))
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return
        setError(reason instanceof Error ? reason.message : 'Could not load suggested pairs')
      })
    return () => controller.abort()
  }, [credentials, suggestionsToLoad])

  async function decideSuggestion(suggestion: MatchSuggestion, decision: 'confirm' | 'reject', note?: string) {
    if (!selectedRun) return
    try {
      await api.decideSuggestion(credentials, selectedRun.id, suggestion.id, decision, note)
      // Confirming can close other suggestions too, so reload the whole list.
      setSuggestions((await api.suggestions(credentials, selectedRun.id)).content)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save the decision')
    }
  }

  async function suggestMapping(file: File): Promise<MappingSuggestion | null> {
    setError(null)
    try {
      return await api.suggestMapping(credentials, file)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not read the sample file')
      return null
    }
  }

  async function saveFormat(suggestion: MappingSuggestion, form: FormatForm): Promise<boolean> {
    setError(null)
    try {
      const created = await api.createFormat(credentials, {
        ...form,
        name: form.name.trim(),
        headers: suggestion.headers,
        // If the analyst changed a suggested column, the mapping is theirs, not the suggester's.
        suggestedBy:
          form.transactionIdColumn === suggestion.transactionIdColumn &&
          form.accountNumberColumn === suggestion.accountNumberColumn &&
          form.amountColumn === suggestion.amountColumn &&
          form.transactionDateColumn === suggestion.transactionDateColumn
            ? suggestion.suggestedBy
            : 'MANUAL',
      })
      setFormats(await api.listFormats(credentials))
      setFormatId(created.id)
      setMessage(`Format "${created.name}" saved and selected for your next upload.`)
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save the format')
      return false
    }
  }

  async function upload(file: File) {
    setUploading(true)
    setError(null)
    setMessage(null)
    try {
      const response = await api.upload(credentials, file, formatId)
      setSelectedId(response.reconciliation.id)
      setDiscrepancyPage(0)
      setMessage(
        response.idempotentReplay
          ? 'Identical file detected. Opened the existing reconciliation run.'
          : 'Upload accepted. The batch job is now processing.',
      )
      await loadRuns()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not upload the CSV')
    } finally {
      setUploading(false)
    }
  }

  async function uploadLedger(file: File) {
    setLedgerUploading(true)
    setError(null)
    setMessage(null)
    try {
      const created = await api.uploadLedger(credentials, file)
      setMessage(
        `Ledger import v${created.id} accepted. Runs started after it finishes are compared with the new ledger.`,
      )
      await loadRuns()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not upload the ledger')
    } finally {
      setLedgerUploading(false)
    }
  }

  async function exportDiscrepancies() {
    if (!selectedRun) return
    setExporting(true)
    try {
      const blob = await api.exportDiscrepancies(credentials, selectedRun.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `discrepancies-${selectedRun.fileName.replace(/\.csv$/i, '')}.csv`
      link.click()
      URL.revokeObjectURL(url)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not download the discrepancies')
    } finally {
      setExporting(false)
    }
  }

  async function loadLedgerErrors(importId: number) {
    try {
      return (await api.ledgerImportErrors(credentials, importId)).content
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load rejected ledger lines')
      return []
    }
  }

  function selectRun(run: ReconciliationRun) {
    setSelectedId(run.id)
    setDiscrepancyPage(0)
  }

  const issues = selectedRun ? issueCount(selectedRun) : 0
  const pendingSuggestions = suggestions.filter((item) => item.status === 'PENDING').length
  const currentLedger = ledgerImports.find((item) => item.status === 'COMPLETED')
  const navLink =
    'flex h-10 items-center justify-between rounded-lg px-3 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white'
  const siblingLink =
    'flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13px] text-slate-300 transition-colors hover:bg-white/5 hover:text-white'

  return (
    <div className="min-h-screen text-slate-950 lg:flex">
      <aside className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-sidebar px-4 py-3 text-white lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:items-stretch lg:justify-start lg:gap-9 lg:overflow-y-auto lg:px-4 lg:pb-5 lg:pt-7">
        <div className="lg:px-2">
          <BrandMark inverse />
        </div>
        <nav className="flex flex-wrap gap-1 lg:flex-col" aria-label="Sections on this page">
          <a className={navLink} href="#runs">
            Runs <span className="ml-3 font-mono text-xs text-slate-400">{runs.length}</span>
          </a>
          <a className={navLink} href="#discrepancies">
            Discrepancies
            {issues > 0 ? (
              <span className="ml-3 inline-flex items-center gap-1.5 font-mono text-xs text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
                {issues.toLocaleString()}
              </span>
            ) : null}
          </a>
          {selectedRun?.status === 'COMPLETED' && selectedRun.suggestedPairCount > 0 ? (
            <a className={navLink} href="#suggestions">
              Suggested pairs <span className="ml-3 font-mono text-xs text-slate-400">{pendingSuggestions}</span>
            </a>
          ) : null}
          <a className={navLink} href="#ledger">Ledger imports</a>
          <a className={navLink} href="#formats">
            Gateway formats <span className="ml-3 font-mono text-xs text-slate-400">{formats.length}</span>
          </a>
        </nav>
        <div className="mt-auto hidden flex-col gap-5 lg:flex">
          <div className="flex items-start gap-2.5 rounded-lg border border-white/10 p-3">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-400" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-slate-400">
              <span className="block text-[13px] font-semibold text-white">Spring Batch</span>
              Chunked matching. An identical file replays its earlier run instead of starting a new one.
            </p>
          </div>
          <div className="flex flex-col gap-0.5 border-t border-white/10 pt-4">
            <p className="px-3 pb-1.5 text-xs text-slate-400">Also by Yashwardhan</p>
            <a className={siblingLink} href="https://signaldock-one.vercel.app">
              <svg width="18" height="18" viewBox="0 0 34 34" fill="none" aria-hidden="true">
                <circle cx="17" cy="17" r="4" fill="#FF6B4A" />
                <circle cx="17" cy="17" r="9.5" stroke="#FF6B4A" strokeWidth="2.5" opacity="0.7" />
                <circle cx="17" cy="17" r="15.5" stroke="#FF6B4A" strokeWidth="2.5" opacity="0.35" />
              </svg>
              SignalDock
            </a>
            <a className={siblingLink} href="https://line-pilot.vercel.app">
              <svg width="18" height="18" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <circle cx="7" cy="16" r="4.5" fill="#A7F3E3" />
                <circle cx="17" cy="16" r="3.5" stroke="#A7F3E3" strokeWidth="2" />
                <circle cx="26" cy="16" r="3.5" stroke="#A7F3E3" strokeWidth="2" opacity="0.5" />
              </svg>
              LinePilot
            </a>
            <a className={siblingLink} href="https://github.com/YashwardhanV/Balance-Trail">
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M5.5 4 2 8l3.5 4" />
                <path d="M10.5 4 14 8l-3.5 4" />
              </svg>
              Source on GitHub
            </a>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[68px] flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 lg:px-10">
          <p className="flex items-center gap-2.5 text-[13px]" role="status">
            <span
              className={`h-2 w-2 rounded-full ${hasActiveRun ? 'bg-sky-600 shadow-[0_0_0_4px_rgba(2,132,199,0.15)]' : 'bg-teal-600'}`}
              aria-hidden="true"
            />
            <span className="font-medium">{hasActiveRun ? 'Job running' : 'Up to date'}</span>
            <span className="text-slate-600">
              {hasActiveRun ? '· refreshing every 2 s' : currentLedger ? `· ledger v${currentLedger.id}` : '· seeded demo ledger'}
            </span>
          </p>
          <div className="flex items-center gap-3.5 text-[13px]">
            <span className="text-right leading-tight">
              <span className="block font-semibold">{user.username}</span>
              <span className="text-xs capitalize text-slate-600">{user.role.toLowerCase()}</span>
            </span>
            <button
              className="h-9 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 transition-colors hover:bg-ground"
              type="button"
              onClick={onLogout}
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] space-y-6 px-5 py-8 lg:px-10 lg:py-9">
          <div>
            <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.025em]">Reconciliation runs</h1>
            <p className="mt-1.5 max-w-2xl text-[15px] text-slate-600">
              Gateway files matched against the ledger in both directions. Every record that does not line up is listed below.
            </p>
          </div>

          <div aria-live="polite" className="space-y-3 empty:hidden">
            {message ? (
              <p className="rounded-lg border border-teal-200 bg-[#e6f4f1] px-4 py-3 text-sm text-[#0d5f58]" role="status">
                {message}
              </p>
            ) : null}
            {error ? (
              <div className="flex items-start justify-between gap-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
                <span>{error}</span>
                <button className="font-medium underline underline-offset-2" type="button" onClick={() => setError(null)} aria-label="Dismiss error">
                  Dismiss
                </button>
              </div>
            ) : null}
          </div>

          <div className="grid items-stretch gap-4 lg:grid-cols-[1.7fr_1fr]">
            <RunSummary run={selectedRun} />
            <UploadPanel
              busy={uploading}
              formats={formats}
              formatId={formatId}
              onFormatChange={setFormatId}
              onUpload={upload}
            />
          </div>

          <SuggestionPanel run={selectedRun} suggestions={suggestions} onDecide={decideSuggestion} />

          <div className="grid items-start gap-4 2xl:grid-cols-[0.95fr_1.3fr]">
            <RunTable runs={runs} selectedId={selectedId} onSelect={selectRun} />
            <DiscrepancyTable
              selectedRun={selectedRun}
              discrepancies={discrepancies}
              page={discrepancyPage}
              totalPages={discrepancyPages}
              loading={loadingDiscrepancies}
              exporting={exporting}
              onPageChange={setDiscrepancyPage}
              onExport={exportDiscrepancies}
            />
          </div>

          <div className="space-y-4 pt-4">
            <h2 className="text-lg font-semibold">Setup</h2>
            <LedgerPanel
              imports={ledgerImports}
              busy={ledgerUploading}
              onUpload={uploadLedger}
              loadErrors={loadLedgerErrors}
            />
            <FormatPanel onSuggest={suggestMapping} onSave={saveFormat} />
          </div>
        </main>

        <footer className="mx-5 mt-auto flex flex-col gap-1 border-t border-line py-6 text-[13px] text-slate-600 sm:flex-row sm:justify-between lg:mx-10">
          <p><span className="font-semibold text-slate-900">BalanceTrail</span> by Yashwardhan Verma</p>
          <p>Spring Batch · PostgreSQL · two-way reconciliation</p>
        </footer>
      </div>
    </div>
  )
}
