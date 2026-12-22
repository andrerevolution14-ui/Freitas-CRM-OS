import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/session'

// Só para a equipa: devolve o ficheiro do comprovativo do sinal.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return new NextResponse('Não autorizado', { status: 401 })
  const { id } = await params
  const a = await prisma.adjudication.findUnique({ where: { id }, select: { proofData: true, proofMime: true, proofName: true } })
  if (!a?.proofData) return new NextResponse('Sem comprovativo', { status: 404 })
  const safeName = (a.proofName || 'comprovativo').replace(/[^\w.\-]/g, '_')
  return new NextResponse(Buffer.from(a.proofData), {
    headers: {
      'Content-Type': a.proofMime || 'application/octet-stream',
      'Content-Disposition': `inline; filename="${safeName}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
