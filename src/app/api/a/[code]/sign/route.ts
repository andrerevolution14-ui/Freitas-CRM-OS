import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getPublicAdjudication } from '@/lib/adjudicacao/public'
import { buildContract, contractToText } from '@/lib/adjudicacao/contract'
import { clientIp, notifyTelegram, sha256 } from '@/lib/adjudicacao/server'
import { eur, isValidNif } from '@/lib/adjudicacao/shared'

type Body = {
  name?: string
  nif?: string
  cc?: string
  address?: string
  email?: string
  earlyStart?: boolean
  accept?: boolean
  signature?: string
  contractText?: string
  signDate?: string
}

const MAX_SIGNATURE = 400_000 // ~300 KB de PNG

export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const a = await getPublicAdjudication(code)
  if (!a) return NextResponse.json({ error: 'Link inválido.' }, { status: 404 })
  if (a.status === 'CANCELADO') return NextResponse.json({ error: 'Este link foi cancelado. Contacte a Freitas Renovações.' }, { status: 409 })
  if (a.signedAt) return NextResponse.json({ error: 'Este contrato já foi assinado.' }, { status: 409 })

  let body: Body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
  }

  const name = (body.name ?? '').trim().replace(/\s+/g, ' ')
  const nif = (body.nif ?? '').replace(/\s/g, '')
  const cc = (body.cc ?? '').trim() || null
  const address = (body.address ?? '').trim()
  const email = (body.email ?? '').trim() || null
  const earlyStart = body.earlyStart === true
  const signature = body.signature ?? ''

  if (name.length < 3 || name.length > 160) return NextResponse.json({ error: 'Indique o seu nome completo.' }, { status: 400 })
  if (!isValidNif(nif)) return NextResponse.json({ error: 'O NIF não é válido.' }, { status: 400 })
  if (address.length < 5 || address.length > 300) return NextResponse.json({ error: 'Indique a sua morada.' }, { status: 400 })
  if (cc && cc.length > 30) return NextResponse.json({ error: 'Número do Cartão de Cidadão inválido.' }, { status: 400 })
  if (email && (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return NextResponse.json({ error: 'O email não é válido.' }, { status: 400 })
  if (body.accept !== true) return NextResponse.json({ error: 'Tem de confirmar que leu e aceita o contrato.' }, { status: 400 })
  if (!signature.startsWith('data:image/png;base64,') || signature.length > MAX_SIGNATURE) {
    return NextResponse.json({ error: 'Falta a assinatura.' }, { status: 400 })
  }

  // O texto é gerado de novo no servidor e tem de ser igual ao que o cliente leu.
  const now = new Date()
  const signDate = body.signDate && /^\d{4}-\d{2}-\d{2}$/.test(body.signDate) ? new Date(`${body.signDate}T12:00:00Z`) : now
  if (Math.abs(signDate.getTime() - now.getTime()) > 36 * 3600 * 1000) {
    return NextResponse.json({ error: 'A data do dispositivo está errada. Atualize a página.' }, { status: 400 })
  }
  const contractText = contractToText(buildContract(a, { name, nif, cc, address, earlyStart }, signDate))
  if (contractText !== body.contractText) {
    return NextResponse.json({ error: 'O contrato foi atualizado entretanto. Atualize a página e reveja-o antes de assinar.', reload: true }, { status: 409 })
  }

  const updated = await prisma.adjudication.updateMany({
    where: { id: a.id, signedAt: null, status: { not: 'CANCELADO' } },
    data: {
      status: 'ASSINADO',
      signedName: name,
      signedNIF: nif,
      signedCC: cc,
      signedAddress: address,
      signedEmail: email,
      earlyStartRequested: earlyStart,
      signatureImage: signature,
      contractText,
      contractHash: sha256(contractText),
      signedAt: now,
      signedIp: clientIp(req),
      signedUserAgent: (req.headers.get('user-agent') ?? '').slice(0, 400),
      openedAt: a.openedAt ?? now,
    },
  })
  if (!updated.count) return NextResponse.json({ error: 'Este contrato já foi assinado.' }, { status: 409 })

  if (a.leadId) {
    await prisma.lead.update({ where: { id: a.leadId }, data: { status: 'CONTRATO_ASSINADO' } }).catch(() => {})
  }

  await notifyTelegram(
    `✍️ ${name} assinou o contrato!\nOrçamento ${a.quoteNumber} · ${eur(a.totalValue)}\nSinal a receber: ${eur(a.depositAmount)}${earlyStart ? '\nPediu início antes dos 14 dias.' : ''}`,
  )
  return NextResponse.json({ ok: true })
}
