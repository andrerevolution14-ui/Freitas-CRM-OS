import { STATUS_LABEL, type AdjudicationStatus } from '@/lib/adjudicacao/shared'
import { cn } from '@/lib/utils'

const COLORS: Record<AdjudicationStatus, string> = {
  ENVIADO: 'bg-slate-100 text-slate-700 border-slate-200',
  ABERTO: 'bg-blue-50 text-blue-700 border-blue-200',
  ASSINADO: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  COMPROVATIVO: 'bg-amber-50 text-amber-800 border-amber-200',
  PAGO: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELADO: 'bg-rose-50 text-rose-700 border-rose-200',
}

export function AdjudicationStatusBadge({ status }: { status: string }) {
  const s = (status in COLORS ? status : 'ENVIADO') as AdjudicationStatus
  return (
    <span className={cn('text-[10.5px] font-bold px-2 py-0.5 rounded-[3px] border uppercase tracking-wider whitespace-nowrap', COLORS[s])}>
      {STATUS_LABEL[s]}
    </span>
  )
}
