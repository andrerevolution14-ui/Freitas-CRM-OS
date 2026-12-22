import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPublicAdjudication } from '@/lib/adjudicacao/public'
import { PAGAMENTO } from '@/lib/adjudicacao/config'
import { AdjudicacaoCliente } from './cliente'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Adjudicação da obra · Freitas Renovações',
  robots: { index: false, follow: false },
}

export default async function AdjudicacaoPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const a = await getPublicAdjudication(code)
  if (!a) notFound()

  // Só o necessário para o browser (sem IDs internos).
  const { id: _id, leadId: _leadId, ...publicData } = a
  void _id
  void _leadId

  return <AdjudicacaoCliente data={publicData} payment={PAGAMENTO} />
}
