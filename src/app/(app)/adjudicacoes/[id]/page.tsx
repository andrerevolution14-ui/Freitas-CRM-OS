import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { getAdjudication } from '@/server/actions/adjudicacoes'
import { getSession } from '@/lib/session'
import { PUBLIC_BASE_URL } from '@/lib/adjudicacao/config'
import type { Tranche } from '@/lib/adjudicacao/shared'
import { AdjudicacaoDetalhe } from './detalhe'
import { MISSING_TABLE_MESSAGE, isMissingTable } from '@/lib/adjudicacao/errors'

export const metadata = { title: 'Adjudicação' }
export const dynamic = 'force-dynamic'

export default async function AdjudicacaoDetailPage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string }> }) {
  const { id } = await params
  const { novo } = await searchParams
  let a: Awaited<ReturnType<typeof getAdjudication>>
  try {
    a = await getAdjudication(id)
  } catch (err) {
    if (!isMissingTable(err)) throw err
    return (
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-[4px] text-sm text-amber-900 max-w-3xl">
        <strong>Falta um passo de configuração.</strong> {MISSING_TABLE_MESSAGE}
      </div>
    )
  }
  const [session, h] = await Promise.all([getSession(), headers()])
  if (!a) notFound()

  // Em produção o link usa sempre o domínio oficial. Nas pré-visualizações da Vercel e em
  // desenvolvimento usa o endereço atual, para o link de teste abrir esta mesma versão.
  const host = h.get('x-forwarded-host') || h.get('host')
  const isProduction = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === 'production' : process.env.NODE_ENV === 'production'
  const baseUrl = !isProduction && host ? `${host.startsWith('localhost') ? 'http' : 'https'}://${host}` : PUBLIC_BASE_URL

  return (
    <AdjudicacaoDetalhe
      a={{ ...a, tranches: a.tranches as unknown as Tranche[] }}
      link={`${baseUrl}/a/${a.code}`}
      senderName={session?.user?.name?.split(' ')[0] ?? 'Freitas Renovações'}
      justCreated={novo === '1'}
    />
  )
}
