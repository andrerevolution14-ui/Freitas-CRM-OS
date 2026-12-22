import Link from 'next/link'
import { Plus, FileSignature } from 'lucide-react'
import { getAdjudications } from '@/server/actions/adjudicacoes'
import { eur, dataPt } from '@/lib/adjudicacao/shared'
import { AdjudicationStatusBadge } from './status-badge'
import { MISSING_TABLE_MESSAGE, isMissingTable } from '@/lib/adjudicacao/errors'

export const metadata = { title: 'Adjudicações' }
export const dynamic = 'force-dynamic'

export default async function AdjudicacoesPage() {
  let items: Awaited<ReturnType<typeof getAdjudications>> = []
  let setupError: string | null = null
  try {
    items = await getAdjudications()
  } catch (err) {
    if (!isMissingTable(err)) throw err
    setupError = MISSING_TABLE_MESSAGE
  }

  return (
    <div className="space-y-4 animate-fade-in max-w-4xl">
      <div className="flex items-center justify-between gap-3 p-4 bg-white border border-slate-200 rounded-[4px] shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Adjudicações</h1>
          <p className="text-xs text-slate-500 mt-0.5">Links para o cliente assinar o contrato e pagar o sinal.</p>
        </div>
        <Link href="/adjudicacoes/nova" className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[4px] bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700">
          <Plus className="w-4 h-4" /> Novo link
        </Link>
      </div>

      {setupError ? (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-[4px] text-sm text-amber-900">
          <strong>Falta um passo de configuração.</strong> {setupError}
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 bg-white border border-slate-200 rounded-[4px] text-center">
          <FileSignature className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm text-slate-600 mt-2">Ainda não há links de adjudicação.</p>
          <p className="text-xs text-slate-500 mt-1">Crie um a partir da ficha de uma lead ou com o botão “Novo link”.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-[4px] shadow-sm divide-y divide-slate-100">
          {items.map((a) => (
            <Link key={a.id} href={`/adjudicacoes/${a.id}`} className="flex items-center justify-between gap-3 p-3.5 hover:bg-slate-50">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-slate-900 text-sm">{a.clientName}</span>
                  <AdjudicationStatusBadge status={a.status} />
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  Orç. {a.quoteNumber} · {a.workAddress} · início {dataPt(a.startDate)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-bold text-slate-900">{eur(a.totalValue)}</p>
                <p className="text-[11px] text-slate-500">sinal {eur(a.depositAmount)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
