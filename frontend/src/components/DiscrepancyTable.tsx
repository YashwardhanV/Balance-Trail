import type React from 'react'
import { StatusBadge } from './StatusBadge'
import { displayId, issueCount, sourceLabel } from '../runStats'
import type { Discrepancy, ReconciliationRun } from '../types'

interface DiscrepancyTableProps {
  selectedRun: ReconciliationRun | null
  discrepancies: Discrepancy[]
  page: number
  totalPages: number
  loading: boolean
  exporting: boolean
  onPageChange: (page: number) => void
  onExport: () => void
}

const money = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function displayAmount(value: number | null) {
  return value === null ? '\u2014' : money.format(value)
}

type Field = 'amount' | 'account' | 'date'

/** Which field disagrees, so the same field can be highlighted on both sides of the row. */
const differingField: Partial<Record<Discrepancy['status'], Field>> = {
  AMOUNT_MISMATCH: 'amount',
  ACCOUNT_MISMATCH: 'account',
  DATE_MISMATCH: 'date',
}

function Value({ highlight, children }: { highlight: boolean; children: React.ReactNode }) {
  return highlight ? (
    <mark className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">{children}</mark>
  ) : (
    <>{children}</>
  )
}

/** One side of the comparison: amount, with account and date underneath. */
function Side({
  amount,
  account,
  date,
  differs,
}: {
  amount: number | null
  account: string | null
  date: string | null
  differs: Field | undefined
}) {
  return (
    <>
      <span className="font-mono tabular-nums">
        <Value highlight={differs === 'amount'}>{displayAmount(amount)}</Value>
      </span>
      {account || date ? (
        <span className="mt-1.5 flex justify-end gap-1.5 font-mono text-xs text-slate-500">
          {account ? <Value highlight={differs === 'account'}>{account}</Value> : null}
          {account && date ? <span aria-hidden="true">·</span> : null}
          {date ? <Value highlight={differs === 'date'}>{date}</Value> : null}
        </span>
      ) : null}
    </>
  )
}

export function DiscrepancyTable({
  selectedRun,
  discrepancies,
  page,
  totalPages,
  loading,
  exporting,
  onPageChange,
  onExport,
}: DiscrepancyTableProps) {
  const issues = selectedRun ? issueCount(selectedRun) : 0
  const canExport = selectedRun?.status === 'COMPLETED' && issues > 0

  return (
    <section id="discrepancies" className="min-w-0 scroll-mt-6 overflow-hidden rounded-xl border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Discrepancies</h2>
          <p className="mt-0.5 max-w-lg truncate font-mono text-xs text-slate-500">
            {selectedRun ? selectedRun.fileName : 'Select a completed run'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-sm text-slate-600">
            {loading ? 'Loading...' : `${issues.toLocaleString()} ${issues === 1 ? 'issue' : 'issues'}`}
          </span>
          <button
            className="h-8 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 transition-colors hover:bg-ground disabled:cursor-not-allowed disabled:opacity-40"
            type="button"
            disabled={!canExport || exporting}
            onClick={onExport}
          >
            {exporting ? 'Preparing...' : 'Export CSV'}
          </button>
        </div>
      </div>
      {!selectedRun ? (
        <div className="px-6 py-14 text-center">
          <p className="font-medium text-slate-800">No run selected</p>
          <p className="mt-1 text-sm text-slate-500">Choose a row from run history to inspect its exceptions.</p>
        </div>
      ) : discrepancies.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="font-medium text-slate-800">
            {selectedRun.status === 'RUNNING' || selectedRun.status === 'PENDING'
              ? 'Reconciliation in progress'
              : 'No discrepancies found'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {selectedRun.status === 'RUNNING' || selectedRun.status === 'PENDING'
              ? 'Results will appear here as soon as processing finishes.'
              : 'Every valid row matched its ledger entry, and every ledger entry in the date range was in the file.'}
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="text-xs text-slate-600">
                <tr className="border-b border-line">
                  <th className="px-5 py-2.5 font-medium">Transaction</th>
                  <th className="px-4 py-2.5 font-medium">Type</th>
                  <th className="px-4 py-2.5 text-right font-medium">Gateway file</th>
                  <th className="px-4 py-2.5 text-right font-medium">Ledger</th>
                  <th className="px-5 py-2.5 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {discrepancies.map((item) => {
                  const differs = differingField[item.status]
                  return (
                    <tr key={`${item.lineNumber ?? 'ledger'}-${item.ledgerTransactionId ?? ''}-${item.status}`}>
                      <td className="px-5 py-3 align-top">
                        <p className="font-mono">{displayId(item)}</p>
                        <p className="mt-1 text-xs text-slate-500">{sourceLabel(item)}</p>
                      </td>
                      <td className="px-4 py-3 align-top"><StatusBadge status={item.status} /></td>
                      <td className="px-4 py-3 text-right align-top">
                        <Side amount={item.gatewayAmount} account={item.accountNumber} date={item.transactionDate} differs={differs} />
                      </td>
                      <td className="px-4 py-3 text-right align-top">
                        <Side amount={item.ledgerAmount} account={item.ledgerAccountNumber} date={item.ledgerTransactionDate} differs={differs} />
                      </td>
                      <td className="max-w-sm px-5 py-3 align-top leading-5 text-slate-600">{item.reason}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm">
            <span className="text-slate-500">Page {page + 1} of {Math.max(totalPages, 1)}</span>
            <div className="flex gap-2">
              <button
                className="h-8 rounded-lg border border-slate-300 bg-white px-3 font-medium text-slate-800 transition-colors hover:bg-ground disabled:opacity-40"
                type="button"
                disabled={page === 0}
                onClick={() => onPageChange(page - 1)}
              >
                Previous
              </button>
              <button
                className="h-8 rounded-lg border border-slate-300 bg-white px-3 font-medium text-slate-800 transition-colors hover:bg-ground disabled:opacity-40"
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
