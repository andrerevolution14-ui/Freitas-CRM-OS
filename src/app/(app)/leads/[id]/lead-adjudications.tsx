import Link from 'next/link'
import { FileSignature, Plus, ChevronRight } from 'lucide-react'
import { eur, dataPt } from '@/lib/adjudicacao/shared'
import { AdjudicationStatusBadge } from '../../adjudicacoes/status-badge'

type Item = {
  id: string
  status: string
  quoteNumber: string
  totalValue: number
  depositAmount: number
  createdAt: Date
}

export function LeadAdjudicationsSection({ leadId, items }: { leadId: string; items: Item[] }) {
  return (
    <div className="bg-white border border-slate-200 rounded-[4px] p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <FileSignature className="w-4 h-4" /> Adjudicação
        </h2>
        <Link
          href={`/adjudicacoes/nova?leadId=${leadId}`}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[4px] bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
        >
          <Plus className="w-3.5 h-3.5" /> Gerar link de adjudicação
        </Link>
      </div>
      {items.length > 0 && (
        <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
          {items.map((a) => (
            <Link key={a.id} href={`/adjudicacoes/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-slate-50 px-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-slate-900">Orç. {a.quoteNumber}</span>
                <AdjudicationStatusBadge status={a.status} />
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="hidden sm:inline">{dataPt(a.createdAt)}</span>
                <span className="font-bold text-slate-900">{eur(a.totalValue)}</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
