import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getPublicAdjudication } from '@/lib/adjudicacao/public'
import { notifyTelegram } from '@/lib/adjudicacao/server'
import { eur } from '@/lib/adjudicacao/shared'

// Regista a primeira abertura do link pelo cliente e avisa a equipa.
export async function POST(_req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const a = await getPublicAdjudication(code)
  if (!a) return NextResponse.json({ error: 'Link inválido' }, { status: 404 })
  if (a.openedAt || a.status === 'CANCELADO') return NextResponse.json({ ok: true })

  const updated = await prisma.adjudication.updateMany({
    where: { id: a.id, openedAt: null },
    data: { openedAt: new Date(), ...(a.status === 'ENVIADO' ? { status: 'ABERTO' } : {}) },
  })
  if (updated.count) {
    await notifyTelegram(`👀 ${a.clientName} abriu o link de adjudicação\nOrçamento ${a.quoteNumber} · ${eur(a.totalValue)}\nObra: ${a.workAddress}`)
  }
  return NextResponse.json({ ok: true })
}
