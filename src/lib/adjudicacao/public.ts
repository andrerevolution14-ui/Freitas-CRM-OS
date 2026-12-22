import { prisma } from '@/lib/prisma'
import type { Tranche } from './shared'

/** Dados que a página pública pode ver (nunca inclui o ficheiro do comprovativo). */
export async function getPublicAdjudication(code: string) {
  const normalized = code.trim().toUpperCase()
  if (!/^[A-Z0-9]{6,12}$/.test(normalized)) return null
  const a = await prisma.adjudication.findUnique({
    where: { code: normalized },
    select: {
      id: true,
      code: true,
      status: true,
      leadId: true,
      quoteNumber: true,
      clientName: true,
      clientPhone: true,
      clientEmail: true,
      workAddress: true,
      workDescription: true,
      baseValue: true,
      vatRate: true,
      totalValue: true,
      depositAmount: true,
      tranches: true,
      workingDays: true,
      startDate: true,
      endDate: true,
      openedAt: true,
      signedAt: true,
      signedName: true,
      proofUploadedAt: true,
      proofName: true,
      paidAt: true,
    },
  })
  if (!a) return null
  return { ...a, tranches: a.tranches as unknown as Tranche[] }
}

export type PublicAdjudication = NonNullable<Awaited<ReturnType<typeof getPublicAdjudication>>>
