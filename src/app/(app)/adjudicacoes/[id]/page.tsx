import { notFound } from 'next/navigation'
import { getAdjudication } from '@/server/actions/adjudicacoes'
import { getSession } from '@/lib/session'
import { PUBLIC_BASE_URL } from '@/lib/adjudicacao/config'
import type { Tranche } from '@/lib/adjudicacao/shared'
import { AdjudicacaoDetalhe } from './detalhe'

export const metadata = { title: 'Adjudicação' }
export const dynamic = 'force-dynamic'

export default async function AdjudicacaoDetailPage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string }> }) {
  const { id } = await params
  const { novo } = await searchParams
  const [a, session] = await Promise.all([getAdjudication(id), getSession()])
  if (!a) notFound()

  return (
    <AdjudicacaoDetalhe
      a={{ ...a, tranches: a.tranches as unknown as Tranche[] }}
      link={`${PUBLIC_BASE_URL}/a/${a.code}`}
      senderName={session?.user?.name?.split(' ')[0] ?? 'Freitas Renovações'}
      justCreated={novo === '1'}
    />
  )
}
