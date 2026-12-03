import { prisma } from '@/lib/prisma'
import { NovaAdjudicacaoForm } from './form'

export const metadata = { title: 'Novo link de adjudicação' }
export const dynamic = 'force-dynamic'

type Search = Record<string, string | string[] | undefined>

// Aceita dados por URL para mais tarde o editor de orçamentos abrir esta página já preenchida:
// /adjudicacoes/nova?leadId=&orcamento=&cliente=&telefone=&email=&morada=&trabalhos=&valor=&iva=&dias=
export default async function NovaAdjudicacaoPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const get = (k: string) => {
    const v = sp[k]
    return (Array.isArray(v) ? v[0] : v)?.trim() || ''
  }

  const leadId = get('leadId')
  const lead = leadId
    ? await prisma.lead.findUnique({
        where: { id: leadId },
        select: { id: true, clientName: true, phone: true, email: true, address: true, aRealizar: true, estimatedValue: true },
      })
    : null

  const num = (v: string) => {
    const n = Number(v.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'))
    return isFinite(n) && n > 0 ? String(n) : ''
  }

  return (
    <NovaAdjudicacaoForm
      initial={{
        leadId: lead?.id ?? null,
        leadName: lead?.clientName ?? null,
        quoteNumber: get('orcamento'),
        clientName: get('cliente') || lead?.clientName || '',
        clientPhone: get('telefone') || lead?.phone || '',
        clientEmail: get('email') || lead?.email || '',
        workAddress: get('morada') || lead?.address || '',
        workDescription: get('trabalhos') || lead?.aRealizar || '',
        baseValue: num(get('valor')),
        vatRate: ['6', '13', '23'].includes(get('iva')) ? get('iva') : '23',
        workingDays: get('dias').replace(/\D/g, ''),
      }}
    />
  )
}
