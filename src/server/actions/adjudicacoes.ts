'use server'

import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/session'
import { revalidatePath } from 'next/cache'
import { generateCode } from '@/lib/adjudicacao/server'
import { MISSING_TABLE_MESSAGE, isMissingTable } from '@/lib/adjudicacao/errors'
import { calcTrancheAmounts, round2, type Tranche } from '@/lib/adjudicacao/shared'

// Erros com mensagem para mostrar ao utilizador. Em produção o Next.js esconde as
// mensagens de erros lançados em Server Actions, por isso estas funções devolvem
// { error } em vez de lançar.
class UserError extends Error {}

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string }

async function toResult<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (err) {
    if (err instanceof UserError) return { ok: false, error: err.message }
    if (isMissingTable(err)) return { ok: false, error: MISSING_TABLE_MESSAGE }
    console.error('[ADJUDICACOES]', err)
    return { ok: false, error: 'Ocorreu um erro inesperado. Tente novamente.' }
  }
}

async function requireUserId() {
  const session = await getSession()
  const id = (session?.user as { id?: string } | undefined)?.id
  if (!session || !id) throw new UserError('Sessão expirada. Volte a entrar.')
  return id
}

const LIST_SELECT = {
  id: true,
  code: true,
  status: true,
  quoteNumber: true,
  clientName: true,
  clientPhone: true,
  workAddress: true,
  totalValue: true,
  depositAmount: true,
  startDate: true,
  openedAt: true,
  signedAt: true,
  proofUploadedAt: true,
  paidAt: true,
  createdAt: true,
  leadId: true,
} as const

export async function getAdjudications(leadId?: string) {
  await requireUserId()
  return prisma.adjudication.findMany({
    where: leadId ? { leadId } : undefined,
    orderBy: { createdAt: 'desc' },
    select: LIST_SELECT,
  })
}

export async function getAdjudication(id: string) {
  await requireUserId()
  return prisma.adjudication.findUnique({
    where: { id },
    select: {
      ...LIST_SELECT,
      clientEmail: true,
      workDescription: true,
      baseValue: true,
      vatRate: true,
      tranches: true,
      workingDays: true,
      endDate: true,
      signedName: true,
      signedNIF: true,
      signedCC: true,
      signedAddress: true,
      signedEmail: true,
      earlyStartRequested: true,
      signedIp: true,
      signedUserAgent: true,
      contractHash: true,
      proofMime: true,
      proofName: true,
      cancelledAt: true,
      lead: { select: { id: true, clientName: true } },
      createdBy: { select: { name: true } },
    },
  })
}

export type CreateAdjudicationInput = {
  leadId?: string | null
  quoteNumber: string
  clientName: string
  clientPhone: string
  clientEmail?: string | null
  workAddress: string
  workDescription: string
  baseValue: number
  vatRate: number
  depositAmount: number
  tranches: { label: string; milestone: string; percentage: number }[]
  workingDays: number
  startDate: string // yyyy-mm-dd
  endDate: string // yyyy-mm-dd
}

async function createAdjudicationImpl(input: CreateAdjudicationInput) {
  const createdById = await requireUserId()

  const req = (v: string | undefined | null, label: string) => {
    const s = (v ?? '').trim()
    if (!s) throw new UserError(`Falta preencher: ${label}`)
    return s
  }
  const quoteNumber = req(input.quoteNumber, 'número do orçamento')
  const clientName = req(input.clientName, 'nome do cliente')
  const clientPhone = req(input.clientPhone, 'telefone')
  const workAddress = req(input.workAddress, 'morada da obra')
  const workDescription = req(input.workDescription, 'resumo dos trabalhos')

  const baseValue = round2(Number(input.baseValue))
  if (!(baseValue > 0)) throw new UserError('O valor sem IVA tem de ser maior que zero.')
  const vatRate = Number(input.vatRate)
  if (![6, 13, 23].includes(vatRate)) throw new UserError('Taxa de IVA inválida.')
  const totalValue = round2(baseValue * (1 + vatRate / 100))

  const percentages = input.tranches.map((t) => Number(t.percentage))
  if (!input.tranches.length || percentages.some((p) => !(p > 0))) throw new UserError('Cada prestação tem de ter uma percentagem maior que zero.')
  if (Math.abs(percentages.reduce((a, b) => a + b, 0) - 100) > 0.01) throw new UserError('As prestações têm de somar 100%.')
  const amounts = calcTrancheAmounts(totalValue, input.tranches)
  const tranches: Tranche[] = input.tranches.map((t, i) => ({
    label: req(t.label, 'nome da prestação'),
    milestone: req(t.milestone, 'momento de pagamento da prestação'),
    percentage: Number(t.percentage),
    amount: amounts[i],
  }))

  const depositAmount = round2(Number(input.depositAmount))
  if (!(depositAmount >= 0) || depositAmount > tranches[0].amount) {
    throw new UserError('O sinal não pode ser maior que a 1.ª prestação.')
  }

  const workingDays = Math.round(Number(input.workingDays))
  if (!(workingDays > 0)) throw new UserError('Indique o prazo em dias úteis.')
  const startDate = new Date(`${input.startDate}T12:00:00Z`)
  const endDate = new Date(`${input.endDate}T12:00:00Z`)
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) throw new UserError('Datas inválidas.')
  if (endDate < startDate) throw new UserError('A data de fim é anterior à data de início.')

  let leadId: string | null = input.leadId || null
  if (leadId) {
    const lead = await prisma.lead.findUnique({ where: { id: leadId }, select: { id: true } })
    if (!lead) leadId = null
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const adj = await prisma.adjudication.create({
        data: {
          code: generateCode(),
          leadId,
          quoteNumber,
          clientName,
          clientPhone,
          clientEmail: input.clientEmail?.trim() || null,
          workAddress,
          workDescription,
          baseValue,
          vatRate,
          totalValue,
          depositAmount,
          tranches,
          workingDays,
          startDate,
          endDate,
          createdById,
        },
        select: { id: true, code: true },
      })
      revalidatePath('/adjudicacoes')
      if (leadId) revalidatePath(`/leads/${leadId}`)
      return adj
    } catch (err: unknown) {
      // Código repetido (muito raro): tenta outro
      if (err && typeof err === 'object' && 'code' in err && (err as { code?: string }).code === 'P2002') continue
      throw err
    }
  }
  throw new UserError('Não foi possível gerar o link. Tente novamente.')
}

async function confirmAdjudicationPaymentImpl(id: string) {
  await requireUserId()
  const adj = await prisma.adjudication.findUnique({ where: { id }, select: { status: true, signedAt: true } })
  if (!adj) throw new UserError('Adjudicação não encontrada.')
  if (!adj.signedAt) throw new UserError('O cliente ainda não assinou o contrato.')
  if (adj.status === 'CANCELADO') throw new UserError('Esta adjudicação foi cancelada.')
  await prisma.adjudication.update({ where: { id }, data: { status: 'PAGO', paidAt: new Date() } })
  revalidatePath(`/adjudicacoes/${id}`)
  revalidatePath('/adjudicacoes')
}

async function cancelAdjudicationImpl(id: string) {
  await requireUserId()
  const adj = await prisma.adjudication.findUnique({ where: { id }, select: { status: true } })
  if (!adj) throw new UserError('Adjudicação não encontrada.')
  await prisma.adjudication.update({ where: { id }, data: { status: 'CANCELADO', cancelledAt: new Date() } })
  revalidatePath(`/adjudicacoes/${id}`)
  revalidatePath('/adjudicacoes')
}

export async function createAdjudication(input: CreateAdjudicationInput) {
  return toResult(() => createAdjudicationImpl(input))
}

export async function confirmAdjudicationPayment(id: string) {
  return toResult(() => confirmAdjudicationPaymentImpl(id))
}

export async function cancelAdjudication(id: string) {
  return toResult(() => cancelAdjudicationImpl(id))
}
