import { useState } from 'react'
import type { MatchSuggestion, ReconciliationRun } from '../types'

interface SuggestionPanelProps {
  run: ReconciliationRun | null
  suggestions: MatchSuggestion[]
  onDecide: (suggestion: MatchSuggestion, decision: 'confirm' | 'reject', note?: string) => Promise<void>
}

const money = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const statusStyle: Record<MatchSuggestion['status'], string> = {
  PENDING: 'bg-amber-50 text-amber-800',
  CONFIRMED: 'bg-[#e6f4f1] text-[#0d5f58]',
  REJECTED: 'bg-[#eef2f4] text-slate-600',
}

const statusLabel: Record<MatchSuggestion['status'], string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Same payment',
  REJECTED: 'Not the same',
}

/**
 * "Probably the same payment": a gateway line missing from the ledger next to a ledger row
 * missing from the file, with the same account, amount and date and an ID that differs by a
 * character or two. The analyst decides; nothing is matched automatically.
 */
export function SuggestionPanel({ run, suggestions, onDecide }: SuggestionPanelProps) {
  const [busyId, setBusyId] = useState<number | null>(null)

  if (!run || run.status !== 'COMPLETED' || run.suggestedPairCount === 0) return null
  const pending = suggestions.filter((item) => item.status === 'PENDING').length

  async function decide(suggestion: MatchSuggestion, decision: 'confirm' | 'reject') {
    const note = decision === 'reject' ? window.prompt('Why is this not the same payment? (optional)') ?? undefined : undefined
    setBusyId(suggestion.id)
    try {
      await onDecide(suggestion, decision, note)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section id="suggestions" className="min-w-0 scroll-mt-6 overflow-hidden rounded-xl border border-line bg-white">
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">Probably the same payment</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Same account, amount and date, and the transaction IDs differ by at most 2 characters. Confirming records
            your decision; the original results stay as they are.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-amber-800">
          <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
          {pending} open of {run.suggestedPairCount}
        </span>
      </div>
      <ul className="divide-y divide-line-soft">
        {suggestions.map((item) => (
          <li key={item.id} className="grid gap-3 px-6 py-4 text-sm lg:grid-cols-[1fr_1fr_auto] lg:items-center">
            <div>
              <p className="text-xs text-slate-500">In the file (line {item.gatewayLineNumber})</p>
              <p className="font-mono text-slate-900">{item.gatewayTransactionId}</p>
              <p className="text-xs text-slate-500">
                {item.gatewayAccountNumber} &middot; {money.format(item.gatewayAmount)} &middot; {item.gatewayDate}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">In the ledger</p>
              <p className="font-mono text-slate-900">{item.ledgerTransactionId}</p>
              <p className="text-xs text-slate-500">
                {item.ledgerAccountNumber} &middot; {money.format(item.ledgerAmount)} &middot; {item.ledgerDate}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <span className="text-xs text-slate-500">
                IDs differ by {item.idDistance} {item.idDistance === 1 ? 'character' : 'characters'}
              </span>
              {item.ambiguous ? (
                <span className="rounded-[5px] bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-800">
                  One of several
                </span>
              ) : null}
              {item.status === 'PENDING' ? (
                <>
                  <button
                    className="h-8 rounded-lg bg-teal-700 px-3 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-40"
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => decide(item, 'confirm')}
                  >
                    Same payment
                  </button>
                  <button
                    className="h-8 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 transition-colors hover:border-rose-400 hover:text-rose-800 disabled:opacity-40"
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => decide(item, 'reject')}
                  >
                    Not the same
                  </button>
                </>
              ) : (
                <span className={`rounded-[5px] px-2 py-0.5 text-xs font-medium ${statusStyle[item.status]}`}>
                  {statusLabel[item.status]}
                  {item.decidedBy ? ` by ${item.decidedBy}` : ''}
                </span>
              )}
            </div>
            {item.decisionNote ? <p className="text-xs text-slate-500 lg:col-span-3">Note: {item.decisionNote}</p> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
