import { StatusBadge } from './StatusBadge'
import { exceptionBreakdown, issueCount, matchRate, type ExceptionGroup } from '../runStats'
import type { ReconciliationRun } from '../types'

const groupColor: Record<ExceptionGroup['key'], string> = {
  mismatched: 'bg-amber-600',
  missingInLedger: 'bg-violet-600',
  missingInFile: 'bg-slate-700',
  invalid: 'bg-rose-600',
}

function duration(run: ReconciliationRun) {
  if (!run.startedAt || !run.finishedAt) return null
  const seconds = (new Date(run.finishedAt).getTime() - new Date(run.startedAt).getTime()) / 1000
  return seconds < 60 ? `${seconds.toFixed(1)} s` : `${Math.round(seconds / 60)} min`
}

function ledgerLabel(version: number) {
  return version === 0 ? 'the seeded demo ledger' : `ledger v${version}`
}

/** The selected run at a glance: how much matched, and where the exceptions are. */
export function RunSummary({ run }: { run: ReconciliationRun | null }) {
  if (!run) {
    return (
      <section className="flex min-w-0 flex-col justify-center rounded-xl border border-dashed border-slate-300 p-6" aria-label="Selected run">
        <h2 className="text-lg font-semibold">No run selected</h2>
        <p className="mt-1 text-sm text-slate-600">Upload a gateway CSV, or pick a run from the history below.</p>
      </section>
    )
  }

  const finished = run.status === 'COMPLETED'
  const issues = issueCount(run)
  const groups = exceptionBreakdown(run)
  const took = duration(run)

  return (
    <section className="flex min-w-0 flex-col gap-5 rounded-xl border border-line bg-white p-6" aria-labelledby="run-summary-heading">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <h2 id="run-summary-heading" className="min-w-0 truncate font-mono text-sm font-medium">{run.fileName}</h2>
        <StatusBadge status={run.status} />
        <span className="text-sm text-slate-600">
          against {ledgerLabel(run.ledgerVersion)}
          {took ? ` · ${took}` : ''}
        </span>
      </div>

      {finished ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-sm text-slate-600">Match rate</p>
              <p className="mt-1.5 font-mono text-5xl font-medium leading-none tracking-[-0.04em] tabular-nums">
                {matchRate(run).toFixed(1)}
                <span className="text-[28px] text-slate-500">%</span>
              </p>
              <p className="mt-2 text-sm text-slate-600">
                <span className="font-mono text-slate-900">{run.matchedCount.toLocaleString()}</span> of{' '}
                <span className="font-mono text-slate-900">{run.totalCount.toLocaleString()}</span> file lines agree on amount, account and date
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-600">Exceptions</p>
              <p className={`mt-1.5 font-mono text-[32px] font-medium leading-none tracking-[-0.03em] tabular-nums ${issues > 0 ? 'text-amber-700' : ''}`}>
                {issues.toLocaleString()}
              </p>
            </div>
          </div>

          {issues > 0 ? (
            <div className="mt-auto flex flex-col gap-3 border-t border-line-soft pt-4">
              <div className="flex h-2.5 gap-[3px] overflow-hidden rounded-[3px]" aria-hidden="true">
                {groups.filter((group) => group.count > 0).map((group) => (
                  <span key={group.key} className={groupColor[group.key]} style={{ flexGrow: group.count, flexBasis: 0 }} />
                ))}
              </div>
              <dl className="grid grid-cols-2 gap-2.5 text-sm sm:grid-cols-4">
                {groups.map((group) => (
                  <div key={group.key}>
                    <dt className="flex items-center gap-1.5 text-slate-600">
                      <span className={`h-2 w-2 rounded-[2px] ${groupColor[group.key]}`} aria-hidden="true" />
                      {group.label}
                    </dt>
                    <dd className="mt-0.5 font-mono font-medium tabular-nums">{group.count.toLocaleString()}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : (
            <p className="border-t border-line-soft pt-4 text-sm text-slate-600">
              Every valid row matched its ledger entry, and every ledger entry in the date range was in the file.
            </p>
          )}
        </>
      ) : run.status === 'FAILED' ? (
        <p className="text-sm text-rose-800" role="alert">Run failed: {run.failureMessage ?? 'no reason was recorded.'}</p>
      ) : (
        <p className="text-sm text-slate-600">The batch job is still working. Totals appear here as soon as it finishes.</p>
      )}
    </section>
  )
}
