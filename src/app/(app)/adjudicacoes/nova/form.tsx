'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, Plus, Trash2, Link2 } from 'lucide-react'
import { createAdjudication } from '@/server/actions/adjudicacoes'
import { DEFAULT_TRANCHES, calcDeposit, calcTrancheAmounts, eur, round2 } from '@/lib/adjudicacao/shared'
import { SINAL } from '@/lib/adjudicacao/config'

type Initial = {
  leadId: string | null
  leadName: string | null
  quoteNumber: string
  clientName: string
  clientPhone: string
  clientEmail: string
  workAddress: string
  workDescription: string
  baseValue: string
  vatRate: string
  workingDays: string
}

type TrancheInput = { label: string; milestone: string; percentage: string }

function toIso(d: Date) {
  return d.toISOString().slice(0, 10)
}

/** Soma dias úteis (sem fins de semana; feriados não contam). O dia de início conta como 1.º dia. */
function addWorkingDays(startIso: string, days: number) {
  const d = new Date(`${startIso}T12:00:00Z`)
  if (isNaN(d.getTime()) || !(days > 0)) return ''
  let left = days - 1
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1)
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1)
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) left--
  }
  return toIso(d)
}

const inputCls = 'w-full h-10 px-3 rounded-[4px] border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15'

export function NovaAdjudicacaoForm({ initial }: { initial: Initial }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [quoteNumber, setQuoteNumber] = useState(initial.quoteNumber)
  const [clientName, setClientName] = useState(initial.clientName)
  const [clientPhone, setClientPhone] = useState(initial.clientPhone)
  const [clientEmail, setClientEmail] = useState(initial.clientEmail)
  const [workAddress, setWorkAddress] = useState(initial.workAddress)
  const [workDescription, setWorkDescription] = useState(initial.workDescription)
  const [baseValue, setBaseValue] = useState(initial.baseValue)
  const [vatRate, setVatRate] = useState(initial.vatRate)
  const [workingDays, setWorkingDays] = useState(initial.workingDays)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [endTouched, setEndTouched] = useState(false)
  const [depositOverride, setDepositOverride] = useState<string | null>(null)
  const [tranches, setTranches] = useState<TrancheInput[]>(
    DEFAULT_TRANCHES.map((t) => ({ label: t.label, milestone: t.milestone, percentage: String(t.percentage) })),
  )

  const base = Number(baseValue.replace(',', '.')) || 0
  const total = round2(base * (1 + Number(vatRate) / 100))
  const autoDeposit = calcDeposit(total, SINAL.percentagem, SINAL.minimo)
  const deposit = depositOverride !== null ? Number(depositOverride.replace(',', '.')) || 0 : autoDeposit
  const pctSum = tranches.reduce((a, t) => a + (Number(t.percentage.replace(',', '.')) || 0), 0)
  const amounts = calcTrancheAmounts(total, tranches.map((t) => ({ percentage: Number(t.percentage.replace(',', '.')) || 0 })))

  const suggestedEnd = startDate && Number(workingDays) > 0 ? addWorkingDays(startDate, Number(workingDays)) : ''
  const shownEnd = endTouched ? endDate : suggestedEnd

  const updateTranche = (i: number, patch: Partial<TrancheInput>) =>
    setTranches((prev) => prev.map((t, j) => (j === i ? { ...t, ...patch } : t)))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      try {
        const res = await createAdjudication({
          leadId: initial.leadId,
          quoteNumber,
          clientName,
          clientPhone,
          clientEmail,
          workAddress,
          workDescription,
          baseValue: base,
          vatRate: Number(vatRate),
          depositAmount: deposit,
          tranches: tranches.map((t) => ({ ...t, percentage: Number(t.percentage.replace(',', '.')) || 0 })),
          workingDays: Number(workingDays),
          startDate,
          endDate: shownEnd,
        })
        if (!res.ok) {
          setError(res.error)
          return
        }
        router.push(`/adjudicacoes/${res.data.id}?novo=1`)
      } catch (err) {
        console.error(err)
        setError('Não foi possível criar o link. Verifique a ligação e tente novamente.')
      }
    })
  }

  return (
    <form onSubmit={submit} className="space-y-4 animate-fade-in max-w-3xl">
      <div className="flex items-center gap-3 p-4 bg-white border border-slate-200 rounded-[4px] shadow-sm">
        <Link href={initial.leadId ? `/leads/${initial.leadId}` : '/adjudicacoes'} className="text-slate-400 hover:text-slate-900 p-1.5 hover:bg-slate-100 rounded-[3px]">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Novo link de adjudicação</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {initial.leadName ? `Lead: ${initial.leadName}` : 'Confirme os dados do orçamento antes de enviar ao cliente.'}
          </p>
        </div>
      </div>

      <Section title="Cliente e obra">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="N.º do orçamento"><input className={inputCls} value={quoteNumber} onChange={(e) => setQuoteNumber(e.target.value)} placeholder="FR-2026-0123" required /></Field>
          <Field label="Nome do cliente"><input className={inputCls} value={clientName} onChange={(e) => setClientName(e.target.value)} required /></Field>
          <Field label="Telefone (WhatsApp)"><input className={inputCls} value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} inputMode="tel" required /></Field>
          <Field label="Email (opcional)"><input className={inputCls} value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} type="email" /></Field>
        </div>
        <Field label="Morada da obra"><input className={inputCls} value={workAddress} onChange={(e) => setWorkAddress(e.target.value)} required /></Field>
        <Field label="Resumo dos trabalhos (aparece no contrato)">
          <textarea className={`${inputCls} h-24 py-2`} value={workDescription} onChange={(e) => setWorkDescription(e.target.value)} placeholder="Remodelação completa da casa de banho: …" required />
        </Field>
      </Section>

      <Section title="Preço">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Field label="Valor sem IVA (€)"><input className={inputCls} value={baseValue} onChange={(e) => setBaseValue(e.target.value)} inputMode="decimal" required /></Field>
          <Field label="IVA">
            <select className={inputCls} value={vatRate} onChange={(e) => setVatRate(e.target.value)}>
              <option value="6">6% (verba 2.27)</option>
              <option value="13">13%</option>
              <option value="23">23%</option>
            </select>
          </Field>
          <div className="col-span-2 sm:col-span-1 flex flex-col justify-end">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total com IVA</p>
            <p className="text-xl font-bold text-slate-900">{eur(total)}</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-600 mb-1.5">Prestações (sobre o total com IVA)</p>
          <div className="space-y-2">
            {tranches.map((t, i) => (
              <div key={i} className="grid grid-cols-[1fr_4.5rem_auto] sm:grid-cols-[8rem_1fr_4.5rem_6.5rem_auto] gap-2 items-center p-2 rounded-[4px] bg-slate-50 border border-slate-200">
                <input className={`${inputCls} hidden sm:block`} value={t.label} onChange={(e) => updateTranche(i, { label: e.target.value })} />
                <input className={inputCls} value={t.milestone} onChange={(e) => updateTranche(i, { milestone: e.target.value })} placeholder="Momento do pagamento" />
                <div className="relative">
                  <input className={`${inputCls} pr-6`} value={t.percentage} onChange={(e) => updateTranche(i, { percentage: e.target.value })} inputMode="decimal" />
                  <span className="absolute right-2 top-2.5 text-xs text-slate-400">%</span>
                </div>
                <span className="hidden sm:block text-sm font-semibold text-slate-800 text-right">{eur(amounts[i] ?? 0)}</span>
                <button type="button" disabled={tranches.length <= 1} onClick={() => setTranches((p) => p.filter((_, j) => j !== i))} className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between mt-2">
            <button
              type="button"
              onClick={() => setTranches((p) => [...p, { label: `${p.length + 1}ª prestação`, milestone: '', percentage: '0' }])}
              className="text-xs font-semibold text-blue-600 inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar prestação
            </button>
            <span className={`text-xs font-semibold ${Math.abs(pctSum - 100) < 0.01 ? 'text-emerald-700' : 'text-rose-600'}`}>
              Soma: {round2(pctSum)}%
            </span>
          </div>
        </div>

        <div className="p-3 rounded-[4px] bg-blue-50 border border-blue-100 flex flex-wrap items-end gap-3">
          <Field label={`Sinal de reserva (${SINAL.percentagem}%, mínimo ${eur(SINAL.minimo)})`}>
            <input
              className={`${inputCls} w-36`}
              value={depositOverride ?? String(autoDeposit)}
              onChange={(e) => setDepositOverride(e.target.value)}
              inputMode="decimal"
            />
          </Field>
          {depositOverride !== null && (
            <button type="button" onClick={() => setDepositOverride(null)} className="text-xs font-semibold text-blue-700 pb-3">
              Repor cálculo automático ({eur(autoDeposit)})
            </button>
          )}
          <p className="text-xs text-blue-900 pb-3">Descontado na 1.ª prestação.</p>
        </div>
      </Section>

      <Section title="Datas">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Prazo (dias úteis)"><input className={inputCls} value={workingDays} onChange={(e) => setWorkingDays(e.target.value.replace(/\D/g, ''))} inputMode="numeric" required /></Field>
          <Field label="Início"><input className={inputCls} type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required /></Field>
          <Field label="Fim previsto">
            <input
              className={inputCls}
              type="date"
              value={shownEnd}
              onChange={(e) => {
                setEndTouched(true)
                setEndDate(e.target.value)
              }}
              required
            />
          </Field>
        </div>
        {!endTouched && suggestedEnd && <p className="text-xs text-slate-500">Fim calculado pelos dias úteis, sem contar feriados. Confirme ou altere.</p>}
      </Section>

      {error && <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-[4px] p-3">{error}</p>}

      <button
        type="submit"
        disabled={isPending}
        className="w-full sm:w-auto h-11 px-5 rounded-[4px] bg-blue-600 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-blue-700 disabled:opacity-60"
      >
        {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
        Criar link
      </button>
    </form>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-slate-200 rounded-[4px] p-4 sm:p-5 shadow-sm space-y-3">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">{title}</h2>
      {children}
    </section>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-600">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  )
}
