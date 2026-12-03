import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { buildSignedPdf } from '@/lib/adjudicacao/pdf'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const normalized = code.trim().toUpperCase()
  if (!/^[A-Z0-9]{6,12}$/.test(normalized)) return new NextResponse('Não encontrado', { status: 404 })
  const a = await prisma.adjudication.findUnique({
    where: { code: normalized },
    select: {
      code: true, contractText: true, contractHash: true, signedName: true, signedNIF: true, signedAt: true,
      signedIp: true, signedUserAgent: true, clientPhone: true, signatureImage: true, createdAt: true,
    },
  })
  if (!a || !a.signedAt || !a.contractText || !a.contractHash || !a.signedName) {
    return new NextResponse('O contrato ainda não foi assinado.', { status: 404 })
  }
  const bytes = await buildSignedPdf({ ...a, contractText: a.contractText, contractHash: a.contractHash, signedName: a.signedName, signedAt: a.signedAt })
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="contrato-empreitada-${a.code}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
