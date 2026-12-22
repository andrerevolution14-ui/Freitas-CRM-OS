'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check, Copy, Download, ExternalLink, FileImage, Loader2, MessageCircle, XCircle } from 'lucide-react'
import { cancelAdjudication, confirmAdjudicationPayment } from '@/server/actions/adjudicacoes'
import { STATUS_STEPS, STATUS_LABEL, dataHoraPt, dataPt, eur, whatsappNumber, type Tranche } from '@/lib/adjudicacao/shared'
import { AdjudicationStatusBadge } from '../status-badge'
import { cn } from '@/lib/utils'

type A = {
  id: string
  code: string
  status: string
  quoteNumber: string
  clientName: string
  clientPhone: string
  clientEmail: string | null
  workAddress: string
  workDescription: string
  baseValue: number
  vatRate: number
  totalValue: number
  depositAmount: number
  tranches: Tranche[]
  workingDays: number
  startDate: Date
  endDate: Date
  openedAt: Date | null
  signedAt: Date | null
  signedName: string | null
  signedNIF: string | null
  signedCC: string | null
  signedAddress: string | null
  signedEmail: string | null
  earlyStartRequested: boolean
  signedIp: string | null
  signedUserAgent: string | null
  contractHash: string | null
  proofUploadedAt: Date | null
  proofMime: string | null
  proofName: string | null
  paidAt: Date | null
  cancelledAt: Date | null
  createdAt: Date
  lead: { id: string; clientName: string } | null
  createdBy: { name: string } | null
}

export function AdjudicacaoDetalhe({ a, link, senderName, justCreated }: { a: A; link: string; senderName: string; justCreated: boolean }) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const firstName = a.clientName.split(' ')[0]
  const message =
    `Olá ${firstName}! Segue o link para adjudicar a obra (orçamento ${a.quoteNumber}):\n${link}\n\n` +
    `Aí pode ver o resumo, ler e assinar o contrato com o dedo e pagar o sinal de ${eur(a.depositAmount)} para reservarmos as datas (início a ${dataPt(a.startDate)}).\n\n` +
    `Qualquer dúvida, diga. ${senderName} — Freitas Renovações`
  const waUrl = `https://wa.me/${whatsappNumber(a.clientPhone)}?text=${encodeURIComponent(message)}`

  const cancelled = a.status === 'CANCELADO'
  const currentIdx = STATUS_STEPS.indexOf(a.status as (typeof STATUS_STEPS)[number])
  const stepDates: Record<string, Date | null> = {
    ENVIADO: a.createdAt, ABERTO: a.openedAt, ASSINADO: a.signedAt, COMPROVATIVO: a.proofUploadedAt, PAGO: a.paidAt,
  }

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setError(null)
    startTransition(async () => {
      try {
        const res = await fn()
        if (!res.ok) {
          setError(res.error ?? 'Ocorreu um erro.')
          return
        }
        router.refresh()
      } catch {
        setError('Ocorreu um erro. Verifique a ligação e tente novamente.')
      }
    })
  }

  return (
    <div className="space-y-4 animate-fade-in max-w-3xl">
      <div className="flex items-center justify-between gap-3 p-4 bg-white border border-slate-200 rounded-[4px] shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <Link href={a.lead ? `/leads/${a.lead.id}` : '/adjudicacoes'} className="text-slate-400 hover:text-slate-900 p-1.5 hover:bg-slate-100 rounded-[3px]">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">{a.clientName}</h1>
              <AdjudicationStatusBadge status={a.status} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              Orç. {a.quoteNumber} · {eur(a.totalValue)} · criado por {a.createdBy?.name ?? '—'} a {dataPt(a.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {!cancelled && !a.signedAt && (
        <section className={cn('p-4 rounded-[4px] border shadow-sm space-y-3', justCreated ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200')}>
          {justCreated && <p className="text-sm font-bold text-emerald-900">Link criado. Envie-o ao cliente:</p>}
          <div className="flex items-center gap-2">
            <code className="flex-1 min-w-0 truncate text-sm bg-white border border-slate-200 rounded-[4px] px-3 py-2 text-slate-800">{link}</code>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(link).catch(() => {})
                setCopied(true)
                setTimeout(() => setCopied(false), 1800)
              }}
              className="h-9 px-3 rounded-[4px] border border-slate-300 bg-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <a href={waUrl} target="_blank" rel="noreferrer" className="h-11 px-4 rounded-[4px] bg-[#25D366] text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-95">
              <MessageCircle className="w-4 h-4" /> Enviar por WhatsApp
            </a>
            <a href={link} target="_blank" rel="noreferrer" className="h-11 px-4 rounded-[4px] border border-slate-300 bg-white text-sm font-semibold inline-flex items-center justify-center gap-2 text-slate-700">
              <ExternalLink className="w-4 h-4" /> Ver como o cliente
            </a>
          </div>
          <details className="text-xs text-slate-600">
            <summary className="cursor-pointer font-semibold">Mensagem que vai no WhatsApp</summary>
            <p className="mt-2 whitespace-pre-line bg-white border border-slate-200 rounded-[4px] p-3">{message}</p>
          </details>
        </section>
      )}

      <section className="bg-white border border-slate-200 rounded-[4px] p-4 shadow-sm">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Estado</h2>
        {cancelled ? (
          <p className="text-sm text-rose-700">Cancelado a {a.cancelledAt ? dataHoraPt(a.cancelledAt) : '—'}. O cliente já não consegue assinar.</p>
        ) : (
          <ol className="space-y-2.5">
            {STATUS_STEPS.map((s, i) => {
              const done = i <= currentIdx
              const when = stepDates[s]
              return (
                <li key={s} className="flex items-center gap-3">
                  <span className={cn('w-6 h-6 rounded-full flex items-center justify-center shrink-0', done ? 'bg-blue-600' : 'bg-slate-200')}>
                    {done && <Check className="w-3.5 h-3.5 text-white" />}
                  </span>
                  <span className={cn('text-sm', done ? 'font-semibold text-slate-900' : 'text-slate-400')}>{STATUS_LABEL[s]}</span>
                  {done && when && <span className="text-xs text-slate-500 ml-auto">{dataHoraPt(when)}</span>}
                </li>
              )
            })}
          </ol>
        )}

        {!cancelled && a.proofUploadedAt && !a.paidAt && (
          <div className="mt-4 p-3 rounded-[4px] bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <p className="text-sm text-amber-900">Confirme no banco que recebeu <strong>{eur(a.depositAmount)}</strong> e marque como pago.</p>
            <button
              type="button"
              disabled={isPending}
              onClick={() => run(() => confirmAdjudicationPayment(a.id))}
              className="h-10 px-4 rounded-[4px] bg-emerald-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-emerald-700 disabled:opacity-60"
            >
              {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Sinal recebido
            </button>
          </div>
        )}
        {!cancelled && a.signedAt && !a.proofUploadedAt && !a.paidAt && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                if (confirm('O cliente pagou sem enviar comprovativo? Marcar o sinal como recebido?')) run(() => confirmAdjudicationPayment(a.id))
              }}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Marcar sinal como recebido sem comprovativo
            </button>
          </div>
        )}
        {error && <p className="mt-3 text-sm text-rose-700">{error}</p>}
      </section>

      {(a.signedAt || a.proofUploadedAt) && (
        <section className="bg-white border border-slate-200 rounded-[4px] p-4 shadow-sm space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Documentos</h2>
          <div className="flex flex-col sm:flex-row gap-2">
            {a.signedAt && (
              <a href={`/api/a/${a.code}/pdf`} target="_blank" rel="noreferrer" className="h-10 px-4 rounded-[4px] border border-slate-300 text-sm font-semibold inline-flex items-center justify-center gap-2 text-slate-700 hover:bg-slate-50">
                <Download className="w-4 h-4" /> Contrato assinado (PDF)
              </a>
            )}
            {a.proofUploadedAt && (
              <a href={`/api/adjudicacoes/${a.id}/comprovativo`} target="_blank" rel="noreferrer" className="h-10 px-4 rounded-[4px] border border-slate-300 text-sm font-semibold inline-flex items-center justify-center gap-2 text-slate-700 hover:bg-slate-50">
                <FileImage className="w-4 h-4" /> Comprovativo do sinal
              </a>
            )}
          </div>
          {a.signedAt && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
              <Row k="Assinado por" v={a.signedName} />
              <Row k="NIF" v={a.signedNIF} />
              <Row k="Cartão de Cidadão" v={a.signedCC} />
              <Row k="Email" v={a.signedEmail} />
              <Row k="Morada" v={a.signedAddress} />
              <Row k="Início antes dos 14 dias" v={a.earlyStartRequested ? 'Sim, pedido pelo cliente' : 'Não'} />
              <Row k="IP" v={a.signedIp} />
              <Row k="Impressão digital (SHA-256)" v={a.contractHash ? `${a.contractHash.slice(0, 24)}…` : null} />
            </dl>
          )}
          {a.signedAt && !a.earlyStartRequested && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-[4px] p-2.5">
              O cliente não pediu para começar antes dos 14 dias de desistência: a obra só pode começar depois de {dataPt(new Date(new Date(a.signedAt).getTime() + 14 * 86400000))}.
            </p>
          )}
        </section>
      )}

      <section className="bg-white border border-slate-200 rounded-[4px] p-4 shadow-sm space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Resumo enviado</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
          <Row k="Telefone" v={a.clientPhone} />
          <Row k="Obra" v={a.workAddress} />
          <Row k="Valor" v={`${eur(a.baseValue)} + IVA ${a.vatRate}% = ${eur(a.totalValue)}`} />
          <Row k="Sinal" v={eur(a.depositAmount)} />
          <Row k="Datas" v={`${dataPt(a.startDate)} → ${dataPt(a.endDate)} (${a.workingDays} dias úteis)`} />
          {a.lead && <Row k="Lead" v={<Link className="text-blue-600 hover:underline" href={`/leads/${a.lead.id}`}>{a.lead.clientName}</Link>} />}
        </dl>
        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {a.tranches.map((t) => (
            <div key={t.label} className="py-2 flex justify-between gap-3 text-xs">
              <span className="text-slate-700"><strong>{t.label}</strong> ({t.percentage}%) — {t.milestone}</span>
              <span className="font-semibold text-slate-900 whitespace-nowrap">{eur(t.amount)}</span>
            </div>
          ))}
        </div>
      </section>

      {!cancelled && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              const msg = a.signedAt
                ? 'O cliente já assinou. Cancelar só se ele desistiu (14 dias) ou por acordo. Se já pagou o sinal, tem de o devolver. Cancelar?'
                : 'Cancelar este link? O cliente deixa de conseguir assinar.'
              if (confirm(msg)) run(() => cancelAdjudication(a.id))
            }}
            className="text-xs font-semibold text-rose-600 inline-flex items-center gap-1 hover:underline"
          >
            <XCircle className="w-3.5 h-3.5" /> Cancelar adjudicação
          </button>
        </div>
      )}
    </div>
  )
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  if (v === null || v === undefined || v === '') return null
  return (
    <div className="flex gap-2">
      <dt className="text-slate-500 shrink-0">{k}:</dt>
      <dd className="text-slate-900 font-medium break-all">{v}</dd>
    </div>
  )
}
