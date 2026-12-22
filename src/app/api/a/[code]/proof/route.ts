import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getPublicAdjudication } from '@/lib/adjudicacao/public'
import { notifyTelegram } from '@/lib/adjudicacao/server'
import { eur } from '@/lib/adjudicacao/shared'

const MAX_BYTES = 4 * 1024 * 1024
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf']

export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const a = await getPublicAdjudication(code)
  if (!a) return NextResponse.json({ error: 'Link inválido.' }, { status: 404 })
  if (a.status === 'CANCELADO') return NextResponse.json({ error: 'Este link foi cancelado.' }, { status: 409 })
  if (!a.signedAt) return NextResponse.json({ error: 'Assine primeiro o contrato.' }, { status: 409 })
  if (a.status === 'PAGO') return NextResponse.json({ error: 'O pagamento já foi confirmado.' }, { status: 409 })

  let file: File | null = null
  try {
    const form = await req.formData()
    const f = form.get('file')
    file = f instanceof File ? f : null
  } catch {
    return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
  }
  if (!file || file.size === 0) return NextResponse.json({ error: 'Escolha uma foto ou um PDF do comprovativo.' }, { status: 400 })
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'O ficheiro é demasiado grande (máximo 4 MB).' }, { status: 413 })
  const mime = file.type || 'application/octet-stream'
  if (!ALLOWED.includes(mime)) return NextResponse.json({ error: 'Envie uma imagem (JPG, PNG) ou um PDF.' }, { status: 415 })

  const data = Buffer.from(await file.arrayBuffer())
  const firstTime = !a.proofUploadedAt
  await prisma.adjudication.update({
    where: { id: a.id },
    data: {
      proofData: data,
      proofMime: mime,
      proofName: file.name.slice(0, 200) || 'comprovativo',
      proofUploadedAt: new Date(),
      status: 'COMPROVATIVO',
    },
  })

  await notifyTelegram(
    `💶 ${a.signedName ?? a.clientName} ${firstTime ? 'enviou' : 'substituiu'} o comprovativo do sinal (${eur(a.depositAmount)})\nOrçamento ${a.quoteNumber}\nConfirme a receção no CRM.`,
  )
  return NextResponse.json({ ok: true })
}
