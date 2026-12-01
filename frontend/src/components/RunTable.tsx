import { StatusBadge } from './StatusBadge'
import { issueCount } from '../runStats'
import type { ReconciliationRun } from '../types'

interface RunTableProps {
  runs: ReconciliationRun[]
  selectedId: string | null
  onSelect: (run: ReconciliationRun) => void
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function RunTable({ runs, selectedId, onSelect }: RunTableProps) {
  return (
    <section id="runs" className="min-w-0 scroll-mt-6 overflow-hidden rounded-xl border border-line bg-white">
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">Recent runs</h2>
          <p className="mt-1 text-sm text-slate-500">Select a file to inspect its results</p>
        </div>
        <span className="text-sm text-slate-600">
          {runs.length} {runs.length === 1 ? 'run' : 'runs'}
        </span>
      </div>
      {runs.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="font-medium text-slate-800">No reconciliation runs yet</p>
          <p className="mt-1 text-sm text-slate-500">Upload the sample CSV to create your first traceable run.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-slate-600">
              <tr>
                <th className="px-6 py-3 font-medium">File</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Records</th>
                <th className="px-4 py-3 text-right font-medium">Issues</th>
                <th className="px-6 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {runs.map((run) => {
                const issues = issueCount(run)
                const selected = run.id === selectedId
                return (
                  <tr
                    key={run.id}
                    aria-selected={selected}
                    className={`transition hover:bg-slate-50 ${selected ? 'bg-teal-50/70 shadow-[inset_3px_0_0_#0f766e]' : ''}`}
                  >
                    <td className="px-6 py-4">
                      <button
                        className="max-w-64 truncate text-left font-mono text-slate-900 underline-offset-4 hover:text-teal-700 hover:underline"
                        type="button"
                        onClick={() => onSelect(run)}
                      >
                        {run.fileName}
                      </button>
                    </td>
                    <td className="px-4 py-4"><StatusBadge status={run.status} /></td>
                    <td className="px-4 py-4 text-right font-mono tabular-nums text-slate-700">
                      {run.totalCount.toLocaleString()}
                    </td>
                    <td className={`px-4 py-4 text-right font-mono tabular-nums ${issues > 0 ? 'text-amber-700' : 'text-slate-700'}`}>
                      {issues.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {dateFormatter.format(new Date(run.createdAt))}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
