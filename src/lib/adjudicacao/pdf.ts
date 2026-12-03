import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { EMPRESA } from './config'
import { dataHoraPt } from './shared'

type SignedAdjudication = {
  code: string
  contractText: string
  contractHash: string
  signedName: string
  signedNIF: string | null
  signedAt: Date
  signedIp: string | null
  signedUserAgent: string | null
  clientPhone: string
  signatureImage: string | null
  createdAt: Date
  createdByName?: string | null
}

// As fontes padrão do PDF só suportam WinAnsi: troca o que não for suportado.
function clean(text: string) {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/ | /g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ€–—•…]/g, '?')
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number) {
  const lines: string[] = []
  const indentMatch = text.match(/^\s*/)
  const indent = indentMatch ? indentMatch[0] : ''
  const words = text.trim().split(/\s+/)
  let line = indent
  for (const w of words) {
    const candidate = line.trim() ? `${line} ${w}` : `${indent}${w}`
    if (font.widthOfTextAtSize(candidate, size) > maxWidth && line.trim()) {
      lines.push(line)
      line = `${indent}  ${w}`
    } else {
      line = candidate
    }
  }
  if (line.trim()) lines.push(line)
  return lines
}

export async function buildSignedPdf(a: SignedAdjudication) {
  const pdf = await PDFDocument.create()
  pdf.setTitle(`Contrato de empreitada ${a.code}`)
  pdf.setAuthor(EMPRESA.nomeComercial)
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)

  const W = 595.28
  const H = 841.89
  const M = 56
  const maxW = W - 2 * M
  let page: PDFPage = pdf.addPage([W, H])
  let y = H - M

  const footer = (p: PDFPage) =>
    p.drawText(clean(`${EMPRESA.nomeComercial} · Adjudicação ${a.code} · SHA-256 ${a.contractHash.slice(0, 16)}…`), {
      x: M, y: 28, size: 7.5, font, color: rgb(0.45, 0.48, 0.55),
    })
  footer(page)

  const ensure = (h: number) => {
    if (y - h < M) {
      page = pdf.addPage([W, H])
      footer(page)
      y = H - M
    }
  }

  const write = (text: string, opts: { size?: number; f?: PDFFont; gap?: number; color?: [number, number, number] } = {}) => {
    const size = opts.size ?? 9.5
    const f = opts.f ?? font
    const lh = size * 1.38
    for (const l of wrap(clean(text), f, size, maxW)) {
      ensure(lh)
      page.drawText(l, { x: M, y: y - size, size, font: f, color: rgb(...(opts.color ?? [0.1, 0.12, 0.16])) })
      y -= lh
    }
    y -= opts.gap ?? 0
  }

  const lines = a.contractText.split('\n')
  lines.forEach((l, i) => {
    if (i === 0) return write(l, { size: 13, f: bold, gap: 8 })
    if (!l.trim()) return (y -= 6)
    const isHeading = l === l.toUpperCase() && /CLÁUSULA/.test(l)
    if (isHeading) {
      ensure(30)
      y -= 4
      return write(l, { size: 9.5, f: bold, gap: 2 })
    }
    write(l, { gap: 2 })
  })

  // Bloco de assinaturas
  ensure(190)
  y -= 18
  const colW = maxW / 2 - 10
  const top = y
  page.drawText('O Primeiro Outorgante', { x: M, y: top - 10, size: 9, font: bold })
  page.drawText('O Segundo Outorgante', { x: M + colW + 20, y: top - 10, size: 9, font: bold })

  if (a.signatureImage?.startsWith('data:image/png;base64,')) {
    try {
      const png = await pdf.embedPng(Buffer.from(a.signatureImage.split(',')[1], 'base64'))
      const scale = Math.min(colW / png.width, 70 / png.height)
      page.drawImage(png, { x: M, y: top - 90, width: png.width * scale, height: png.height * scale })
    } catch (err) {
      console.error('[PDF] assinatura inválida', err)
    }
  }
  page.drawLine({ start: { x: M, y: top - 94 }, end: { x: M + colW, y: top - 94 }, thickness: 0.6, color: rgb(0.6, 0.6, 0.6) })
  page.drawText(clean(a.signedName), { x: M, y: top - 106, size: 8.5, font })

  page.drawText(clean('Aceite eletronicamente ao emitir'), { x: M + colW + 20, y: top - 60, size: 8, font, color: rgb(0.35, 0.38, 0.45) })
  page.drawText(clean(`o link em ${dataHoraPt(a.createdAt)}`), { x: M + colW + 20, y: top - 71, size: 8, font, color: rgb(0.35, 0.38, 0.45) })
  page.drawLine({ start: { x: M + colW + 20, y: top - 94 }, end: { x: W - M, y: top - 94 }, thickness: 0.6, color: rgb(0.6, 0.6, 0.6) })
  page.drawText(clean(`${EMPRESA.representante} (${EMPRESA.nomeLegal})`), { x: M + colW + 20, y: top - 106, size: 8.5, font })
  y = top - 124

  // Registo da assinatura eletrónica
  ensure(120)
  write('Registo da assinatura eletrónica', { size: 9.5, f: bold, gap: 4 })
  const audit = [
    `Assinado por: ${a.signedName}${a.signedNIF ? ` (NIF ${a.signedNIF})` : ''}`,
    `Data e hora: ${dataHoraPt(a.signedAt)} (hora de Lisboa)`,
    `Telefone associado ao link: ${a.clientPhone}`,
    `Endereço IP: ${a.signedIp ?? '—'}`,
    `Dispositivo: ${a.signedUserAgent ?? '—'}`,
    `Link de adjudicação: ${a.code}`,
    `Impressão digital do texto (SHA-256): ${a.contractHash}`,
  ]
  for (const l of audit) write(l, { size: 8, color: [0.3, 0.33, 0.4], gap: 1 })

  return pdf.save()
}
