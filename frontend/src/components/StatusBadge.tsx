import type { ItemStatus, RunStatus } from '../types'

const styles: Record<RunStatus | ItemStatus, { label: string; badge: string; dot: string }> = {
  PENDING: { label: 'Pending', badge: 'bg-[#eef2f4] text-slate-600', dot: 'bg-slate-400' },
  RUNNING: { label: 'Running', badge: 'bg-sky-50 text-sky-800', dot: 'bg-sky-600' },
  COMPLETED: { label: 'Completed', badge: 'bg-[#e6f4f1] text-[#0d5f58]', dot: 'bg-teal-600' },
  FAILED: { label: 'Failed', badge: 'bg-rose-50 text-rose-800', dot: 'bg-rose-600' },
  MATCHED: { label: 'Matched', badge: 'bg-[#e6f4f1] text-[#0d5f58]', dot: 'bg-teal-600' },
  AMOUNT_MISMATCH: { label: 'Amount', badge: 'bg-amber-50 text-amber-800', dot: 'bg-amber-600' },
  ACCOUNT_MISMATCH: { label: 'Account', badge: 'bg-amber-50 text-amber-800', dot: 'bg-amber-600' },
  DATE_MISMATCH: { label: 'Date', badge: 'bg-amber-50 text-amber-800', dot: 'bg-amber-600' },
  MISSING_IN_LEDGER: { label: 'Missing in ledger', badge: 'bg-violet-50 text-violet-800', dot: 'bg-violet-600' },
  MISSING_IN_GATEWAY: { label: 'Missing in file', badge: 'bg-[#eef2f4] text-slate-700', dot: 'bg-slate-700' },
  INVALID: { label: 'Invalid', badge: 'bg-rose-50 text-rose-800', dot: 'bg-rose-600' },
  DUPLICATE: { label: 'Duplicate', badge: 'bg-rose-50 text-rose-800', dot: 'bg-rose-600' },
}

interface StatusBadgeProps {
  status: RunStatus | ItemStatus
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = styles[status]
  return (
    <span className={`inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-[5px] px-2 text-xs font-medium ${style.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {style.label}
    </span>
  )
}
