'use client'

import Image from 'next/image'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  CalendarDays, Check, ChevronDown, ChevronRight, Copy, Download, FileText, Loader2, MapPin, PenLine, ShieldCheck,
  Upload, Wallet, AlertCircle, RotateCcw,
} from 'lucide-react'
import { buildContract, contractToText } from '@/lib/adjudicacao/contract'
import { dataPt, eur, isValidNif, todayLisbon, type Tranche } from '@/lib/adjudicacao/shared'

type Data = {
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
  startDate: Date | string
  endDate: Date | string
  openedAt: Date | string | null
  signedAt: Date | string | null
  signedName: string | null
  proofUploadedAt: Date | string | null
  proofName: string | null
  paidAt: Date | string | null
}

type Payment = { iban: string; titular: string; mbway: string | null }

type Step = 'resumo' | 'contrato' | 'assinar'

export function AdjudicacaoCliente({ data, payment }: { data: Data; payment: Payment }) {
  const router = useRouter()
  const [step, setStep] = useState<Step>('resumo')

  useEffect(() => {
    if (!data.openedAt) fetch(`/api/a/${data.code}/open`, { method: 'POST' }).catch(() => {})
  }, [data.code, data.openedAt])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  const refresh = () => router.refresh()

  let body: React.ReactNode
  if (data.status === 'CANCELADO') {
    body = (
      <Card>
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-slate-500 mt-0.5" />
          <div>
            <h2 className="font-bold text-slate-900">Este link já não está ativo</h2>
            <p className="text-sm text-slate-600 mt-1">Fale connosco para receber uma proposta atualizada.</p>
          </div>
        </div>
      </Card>
    )
  } else if (data.paidAt || data.status === 'PAGO') {
    body = <Confirmacao data={data} paid />
  } else if (data.proofUploadedAt) {
    body = (
      <>
        <Confirmacao data={data} paid={false} />
        <Pagamento data={data} payment={payment} onDone={refresh} replacing />
      </>
    )
  } else if (data.signedAt) {
    body = <Pagamento data={data} payment={payment} onDone={refresh} />
  } else if (step === 'resumo') {
    body = <Resumo data={data} onNext={() => setStep('contrato')} />
  } else {
    body = <ContratoEAssinatura data={data} step={step} setStep={setStep} onSigned={refresh} />
  }

  const progress = data.paidAt ? 4 : data.proofUploadedAt ? 4 : data.signedAt ? 3 : step === 'resumo' ? 1 : 2

  return (
    <div className="min-h-screen bg-[#eef1f5]">
      <header className="bg-[#0b0d15] text-white">
        <div className="max-w-xl mx-auto px-4 pt-4 pb-5">
          <div className="flex items-center justify-between">
            <Image src="/logo.png" alt="Freitas Renovações" width={96} height={72} className="h-11 w-auto object-contain" priority />
            <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">Orçamento {data.quoteNumber}</span>
          </div>
          {data.status !== 'CANCELADO' && (
            <ol className="mt-4 grid grid-cols-4 gap-1.5 text-[10.5px] font-semibold">
              {['Resumo', 'Contrato', 'Sinal', 'Concluído'].map((label, i) => (
                <li key={label} className="space-y-1">
                  <div className={`h-1 rounded-full ${i < progress ? 'bg-blue-500' : 'bg-white/15'}`} />
                  <span className={i < progress ? 'text-white' : 'text-slate-500'}>{label}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </header>
      <main className="max-w-xl mx-auto px-3.5 py-4 space-y-3.5 pb-16">{body}</main>
      <footer className="max-w-xl mx-auto px-4 pb-10 text-center text-[11px] text-slate-500">
        Freitas Renovações · Aveiro · Link seguro {data.code}
      </footer>
    </div>
  )
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 ${className}`}>{children}</section>
}

function PrimaryButton({ children, disabled, onClick, type = 'button' }: { children: React.ReactNode; disabled?: boolean; onClick?: () => void; type?: 'button' | 'submit' }) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="w-full h-12 rounded-lg bg-blue-600 text-white font-bold text-[15px] flex items-center justify-center gap-2 active:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {children}
    </button>
  )
}

function Resumo({ data, onNext }: { data: Data; onNext: () => void }) {
  const first = data.clientName.split(' ')[0]
  return (
    <>
      <Card>
        <p className="text-sm text-slate-600">Olá {first},</p>
        <h1 className="text-xl font-bold text-slate-900 mt-1 leading-snug">Está tudo pronto para reservarmos a sua obra.</h1>
        <p className="text-sm text-slate-600 mt-2">Leia o resumo e o contrato, assine com o dedo e pague o sinal para garantir as datas.</p>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-start gap-3">
          <MapPin className="w-4.5 h-4.5 text-blue-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Obra</p>
            <p className="text-sm font-semibold text-slate-900">{data.workAddress}</p>
            <p className="text-sm text-slate-600 mt-1 whitespace-pre-line">{data.workDescription}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <CalendarDays className="w-4.5 h-4.5 text-blue-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Datas</p>
            <p className="text-sm font-semibold text-slate-900">
              {dataPt(data.startDate)} → {dataPt(data.endDate)}
            </p>
            <p className="text-sm text-slate-600">{data.workingDays} dias úteis</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-4.5 h-4.5 text-blue-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Garantia</p>
            <p className="text-sm text-slate-900">5 anos em acabamentos e instalações, 10 anos na estrutura.</p>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-baseline justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Preço fechado</p>
          <p className="text-2xl font-bold text-slate-900">{eur(data.totalValue)}</p>
        </div>
        <p className="text-xs text-slate-500 text-right">{eur(data.baseValue)} + IVA {data.vatRate}%</p>
        <div className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
          {data.tranches.map((t) => (
            <div key={t.label} className="py-2.5 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {t.label} <span className="text-slate-400 font-medium">· {t.percentage}%</span>
                </p>
                <p className="text-xs text-slate-500">{t.milestone}</p>
              </div>
              <p className="text-sm font-bold text-slate-900 whitespace-nowrap">{eur(t.amount)}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-lg bg-blue-50 border border-blue-100 p-3 flex items-start gap-2.5">
          <Wallet className="w-4.5 h-4.5 text-blue-700 mt-0.5 shrink-0" />
          <p className="text-sm text-blue-900">
            <strong>Sinal para reservar as datas: {eur(data.depositAmount)}</strong>. É descontado na 1.ª prestação.
          </p>
        </div>
      </Card>

      <PrimaryButton onClick={onNext}>
        Ler o contrato <ChevronRight className="w-5 h-5" />
      </PrimaryButton>
    </>
  )
}

function ContratoEAssinatura({
  data, step, setStep, onSigned,
}: { data: Data; step: Step; setStep: (s: Step) => void; onSigned: () => void }) {
  const [name, setName] = useState(data.clientName)
  const [nif, setNif] = useState('')
  const [cc, setCc] = useState('')
  const [address, setAddress] = useState('')
  const [email, setEmail] = useState(data.clientEmail ?? '')
  const [earlyStart, setEarlyStart] = useState(false)
  const [accept, setAccept] = useState(false)
  const [signature, setSignature] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const signDate = useMemo(() => todayLisbon(), [])

  const contract = useMemo(
    () => buildContract(data, { name: name.trim().replace(/\s+/g, ' '), nif: nif.replace(/\s/g, ''), cc: cc.trim() || null, address: address.trim(), earlyStart }, `${signDate}T12:00:00Z`),
    [data, name, nif, cc, address, earlyStart, signDate],
  )

  const nifOk = isValidNif(nif)
  const ready = name.trim().length >= 3 && nifOk && address.trim().length >= 5 && accept && !!signature

  async function submit() {
    setError(null)
    if (!ready) return
    setSending(true)
    try {
      const res = await fetch(`/api/a/${data.code}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, nif, cc, address, email, earlyStart, accept, signature, signDate, contractText: contractToText(contract) }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(json.error || 'Não foi possível assinar. Tente novamente.')
        if (json.reload) setTimeout(() => window.location.reload(), 2500)
        return
      }
      onSigned()
    } catch {
      setError('Sem ligação à internet. Tente novamente.')
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <Card>
        <div className="flex items-center gap-2">
          <FileText className="w-4.5 h-4.5 text-blue-600" />
          <h2 className="font-bold text-slate-900">Contrato de empreitada</h2>
        </div>
        <p className="text-sm text-slate-600 mt-1.5">
          Preço fechado de {eur(data.totalValue)}, início a {dataPt(data.startDate)}, garantia legal e direito de desistir em 14 dias.
        </p>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="mt-3 w-full h-11 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800 flex items-center justify-center gap-1.5"
        >
          {open ? 'Fechar o contrato' : 'Ler o contrato completo'}
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && (
          <article className="mt-3 max-h-[60vh] overflow-y-auto rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-[13px] leading-relaxed text-slate-800 space-y-3">
            <h3 className="font-bold text-sm uppercase">{contract.title}</h3>
            {contract.intro.map((p, i) => <p key={i}>{p}</p>)}
            {contract.sections.map((s) => (
              <div key={s.heading} className="space-y-1.5">
                <h4 className="font-bold">{s.heading}</h4>
                {s.paragraphs.map((p, i) => <p key={i} className={p.startsWith('   ') ? 'pl-3' : ''}>{p.trim()}</p>)}
              </div>
            ))}
            {contract.closing.map((p, i) => <p key={i}>{p}</p>)}
          </article>
        )}
        <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-3 text-[13px] text-amber-900">
          <strong>Desistência em 14 dias:</strong> pode desistir sem custos nos 14 dias seguintes à assinatura e devolvemos o sinal.
        </div>
        <label className="mt-3 flex items-start gap-3 text-sm text-slate-800">
          <input type="checkbox" checked={earlyStart} onChange={(e) => setEarlyStart(e.target.checked)} className="mt-0.5 w-5 h-5 accent-blue-600 shrink-0" />
          <span>Peço que a obra possa começar antes de passarem os 14 dias. Se desistir depois do início, pago só o que já tiver sido feito.</span>
        </label>
      </Card>

      {step === 'contrato' ? (
        <PrimaryButton onClick={() => setStep('assinar')}>
          Continuar para assinar <ChevronRight className="w-5 h-5" />
        </PrimaryButton>
      ) : (
        <Card className="space-y-3.5">
          <div className="flex items-center gap-2">
            <PenLine className="w-4.5 h-4.5 text-blue-600" />
            <h2 className="font-bold text-slate-900">Os seus dados e assinatura</h2>
          </div>
          <Field label="Nome completo">
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="input-client" />
          </Field>
          <Field label="NIF" hint={nif && !nifOk ? 'Confirme o NIF: tem 9 algarismos.' : undefined}>
            <input value={nif} onChange={(e) => setNif(e.target.value)} inputMode="numeric" maxLength={11} className="input-client" />
          </Field>
          <Field label="Morada de residência">
            <input value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" placeholder="Rua, n.º, código postal, localidade" className="input-client" />
            {!address && (
              <button type="button" onClick={() => setAddress(data.workAddress)} className="mt-1 text-xs font-semibold text-blue-600">
                É a mesma morada da obra
              </button>
            )}
          </Field>
          <Field label="N.º do Cartão de Cidadão (opcional)">
            <input value={cc} onChange={(e) => setCc(e.target.value)} className="input-client" />
          </Field>
          <Field label="Email para receber o contrato (opcional)">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" className="input-client" />
          </Field>

          <SignaturePad onChange={setSignature} />

          <label className="flex items-start gap-3 text-sm text-slate-800">
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-0.5 w-5 h-5 accent-blue-600 shrink-0" />
            <span>Li e aceito o contrato de empreitada e o orçamento n.º {data.quoteNumber}.</span>
          </label>

          {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">{error}</p>}

          <PrimaryButton disabled={!ready || sending} onClick={submit}>
            {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
            Assinar contrato
          </PrimaryButton>
          {!ready && <p className="text-xs text-center text-slate-500">Preencha o nome, o NIF e a morada, assine e confirme que leu o contrato.</p>}
        </Card>
      )}
    </>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-600">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="text-xs text-red-600">{hint}</span>}
    </label>
  )
}

function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const strokes = useRef(0)
  const [empty, setEmpty] = useState(true)

  useEffect(() => {
    const canvas = canvasRef.current!
    const resize = () => {
      const ratio = Math.max(window.devicePixelRatio || 1, 1)
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * ratio
      canvas.height = rect.height * ratio
      const ctx = canvas.getContext('2d')!
      ctx.scale(ratio, ratio)
      ctx.lineWidth = 2.2
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#0f172a'
      strokes.current = 0
      setEmpty(true)
      onChange(null)
    }
    resize()
    window.addEventListener('orientationchange', resize)
    return () => window.removeEventListener('orientationchange', resize)
  }, [onChange])

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const exportPng = () => {
    // Reduz para no máximo 600 px de largura, para ficar leve.
    const src = canvasRef.current!
    const scale = Math.min(1, 600 / src.width)
    const out = document.createElement('canvas')
    out.width = Math.round(src.width * scale)
    out.height = Math.round(src.height * scale)
    out.getContext('2d')!.drawImage(src, 0, 0, out.width, out.height)
    return out.toDataURL('image/png')
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600">Assine aqui com o dedo</span>
        {!empty && (
          <button
            type="button"
            className="text-xs font-semibold text-slate-500 flex items-center gap-1"
            onClick={() => {
              const c = canvasRef.current!
              c.getContext('2d')!.clearRect(0, 0, c.width, c.height)
              strokes.current = 0
              setEmpty(true)
              onChange(null)
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Limpar
          </button>
        )}
      </div>
      <canvas
        ref={canvasRef}
        className="mt-1 w-full h-40 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 touch-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drawing.current = true
          const ctx = canvasRef.current!.getContext('2d')!
          const p = point(e)
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(p.x + 0.1, p.y + 0.1)
          ctx.stroke()
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return
          const ctx = canvasRef.current!.getContext('2d')!
          const p = point(e)
          ctx.lineTo(p.x, p.y)
          ctx.stroke()
        }}
        onPointerUp={() => {
          if (!drawing.current) return
          drawing.current = false
          strokes.current += 1
          setEmpty(false)
          onChange(exportPng())
        }}
        onPointerCancel={() => {
          drawing.current = false
        }}
      />
    </div>
  )
}

function CopyRow({ label, value, compact = false }: { label: string; value: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="text-[15px] font-semibold text-slate-900 break-words">{value}</p>
      </div>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(compact ? value.replace(/\s/g, '') : value)
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
          } catch {}
        }}
        className="shrink-0 h-9 px-3 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? 'Copiado' : 'Copiar'}
      </button>
    </div>
  )
}

async function compressImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/heic' || file.type === 'image/heif') return file
  try {
    const bitmap = await createImageBitmap(file)
    const max = 1800
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.82))
    return blob && blob.size < file.size ? blob : file
  } catch {
    return file
  }
}

function Pagamento({ data, payment, onDone, replacing = false }: { data: Data; payment: Payment; onDone: () => void; replacing?: boolean }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  async function upload(file: File) {
    setError(null)
    setUploading(true)
    try {
      const blob = await compressImage(file)
      if (blob.size > 4 * 1024 * 1024) {
        setError('O ficheiro é demasiado grande (máximo 4 MB). Tire uma fotografia ou captura de ecrã.')
        return
      }
      const form = new FormData()
      const isJpeg = blob !== file
      form.append('file', blob, isJpeg ? file.name.replace(/\.[^.]+$/, '') + '.jpg' : file.name)
      const res = await fetch(`/api/a/${data.code}/proof`, { method: 'POST', body: form })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(json.error || 'Não foi possível enviar. Tente novamente.')
        return
      }
      onDone()
    } catch {
      setError('Sem ligação à internet. Tente novamente.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <>
      {!replacing && (
        <Card className="bg-emerald-50 border-emerald-200">
          <div className="flex items-start gap-3">
            <Check className="w-5 h-5 text-emerald-700 mt-0.5" />
            <div>
              <h2 className="font-bold text-emerald-900">Contrato assinado</h2>
              <p className="text-sm text-emerald-800 mt-0.5">Falta só o sinal para reservarmos as datas da obra.</p>
              <a href={`/api/a/${data.code}/pdf`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 underline">
                <Download className="w-4 h-4" /> Descarregar contrato assinado (PDF)
              </a>
            </div>
          </div>
        </Card>
      )}

      {!replacing && (
        <Card>
          <div className="flex items-baseline justify-between">
            <h2 className="font-bold text-slate-900">Pagar o sinal</h2>
            <p className="text-2xl font-bold text-slate-900">{eur(data.depositAmount)}</p>
          </div>
          <p className="text-sm text-slate-600 mt-1">Por transferência bancária{payment.mbway ? ' ou MB WAY' : ''}. Indique o orçamento {data.quoteNumber} no descritivo.</p>
          <div className="mt-2 divide-y divide-slate-100 border-t border-slate-100">
            <CopyRow label="Valor" value={data.depositAmount.toFixed(2).replace('.', ',')} />
            <CopyRow label="IBAN" value={payment.iban} compact />
            <CopyRow label="Titular" value={payment.titular} />
            {payment.mbway && <CopyRow label="MB WAY" value={payment.mbway} compact />}
            <CopyRow label="Descritivo" value={`Orcamento ${data.quoteNumber}`} />
          </div>
        </Card>
      )}

      <Card>
        <h2 className="font-bold text-slate-900">{replacing ? 'Enviar outro comprovativo' : 'Enviar o comprovativo'}</h2>
        <p className="text-sm text-slate-600 mt-1">
          {replacing ? 'Se enviou o ficheiro errado, pode substituí-lo.' : 'Depois de pagar, envie uma fotografia, captura de ecrã ou PDF do comprovativo.'}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) upload(f)
          }}
        />
        <div className="mt-3">
          <PrimaryButton disabled={uploading} onClick={() => inputRef.current?.click()}>
            {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
            {uploading ? 'A enviar…' : 'Escolher ficheiro'}
          </PrimaryButton>
        </div>
        {error && <p className="mt-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">{error}</p>}
      </Card>
    </>
  )
}

function Confirmacao({ data, paid }: { data: Data; paid: boolean }) {
  return (
    <Card className={paid ? 'bg-emerald-50 border-emerald-200' : ''}>
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${paid ? 'bg-emerald-600' : 'bg-blue-600'}`}>
          <Check className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="font-bold text-lg text-slate-900">{paid ? 'Data reservada' : 'Comprovativo recebido'}</h2>
          <p className="text-sm text-slate-700 mt-0.5">
            {paid
              ? `A sua obra está marcada para começar a ${dataPt(data.startDate)}. Obrigado pela confiança!`
              : 'Obrigado! Vamos confirmar o pagamento e avisamos assim que as datas ficarem reservadas.'}
          </p>
          <p className="text-xs text-slate-500 mt-2">Orçamento {data.quoteNumber} · Ref. {data.code}</p>
          <a href={`/api/a/${data.code}/pdf`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 underline">
            <Download className="w-4 h-4" /> Contrato assinado (PDF)
          </a>
        </div>
      </div>
    </Card>
  )
}
