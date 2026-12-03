// Tipos e cálculos partilhados entre o servidor e o browser.

export type Tranche = {
  label: string
  milestone: string
  percentage: number
  amount: number
}

export type AdjudicationStatus = 'ENVIADO' | 'ABERTO' | 'ASSINADO' | 'COMPROVATIVO' | 'PAGO' | 'CANCELADO'

export const STATUS_LABEL: Record<AdjudicationStatus, string> = {
  ENVIADO: 'Enviado',
  ABERTO: 'Aberto pelo cliente',
  ASSINADO: 'Assinado',
  COMPROVATIVO: 'Comprovativo enviado',
  PAGO: 'Sinal pago',
  CANCELADO: 'Cancelado',
}

export const STATUS_STEPS: AdjudicationStatus[] = ['ENVIADO', 'ABERTO', 'ASSINADO', 'COMPROVATIVO', 'PAGO']

export const DEFAULT_TRANCHES: Omit<Tranche, 'amount'>[] = [
  { label: '1ª prestação', milestone: 'Na assinatura do contrato (inclui o sinal de reserva)', percentage: 30 },
  { label: '2ª prestação', milestone: 'Conclusão das infraestruturas (canalização e eletricidade)', percentage: 30 },
  { label: '3ª prestação', milestone: 'Conclusão dos revestimentos e acabamentos principais', percentage: 30 },
  { label: '4ª prestação', milestone: 'Vistoria final, limpeza e entrega de chaves', percentage: 10 },
]

export function round2(n: number) {
  return Math.round(n * 100) / 100
}

export function calcDeposit(total: number, percent: number, minimum: number) {
  if (!total || total <= 0) return 0
  return round2(Math.min(total, Math.max(minimum, (total * percent) / 100)))
}

/** Valores das prestações sobre o total com IVA; a última absorve os cêntimos de arredondamento. */
export function calcTrancheAmounts(total: number, tranches: { percentage: number }[]) {
  const amounts = tranches.map((t) => round2((total * t.percentage) / 100))
  const diff = round2(total - amounts.reduce((a, b) => a + b, 0))
  if (amounts.length && Math.abs(diff) < 1) amounts[amounts.length - 1] = round2(amounts[amounts.length - 1] + diff)
  return amounts
}

// Formatação feita à mão (sem Intl) para dar exatamente o mesmo texto no
// browser e no servidor: o texto do contrato é comparado letra a letra.
export function eur(n: number) {
  const neg = n < 0
  const [int, dec] = Math.abs(round2(n)).toFixed(2).split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${neg ? '-' : ''}${grouped},${dec} €`
}

/** Data dd/mm/aaaa. As datas guardadas são ao meio-dia UTC, por isso o dia é o mesmo em Portugal. */
export function dataPt(d: Date | string) {
  const x = new Date(d)
  const p = (v: number) => String(v).padStart(2, '0')
  return `${p(x.getUTCDate())}/${p(x.getUTCMonth() + 1)}/${x.getUTCFullYear()}`
}

/** Data de hoje em Portugal, no formato aaaa-mm-dd. */
export function todayLisbon() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  return parts
}

export function dataHoraPt(d: Date | string) {
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Lisbon',
  }).format(new Date(d))
}

/** Número em formato internacional para wa.me (assume Portugal se tiver 9 dígitos). */
export function whatsappNumber(phone: string) {
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length === 9) digits = '351' + digits
  return digits
}

export function isValidNif(nif: string) {
  const n = nif.replace(/\s/g, '')
  if (!/^\d{9}$/.test(n)) return false
  let sum = 0
  for (let i = 0; i < 8; i++) sum += Number(n[i]) * (9 - i)
  const check = 11 - (sum % 11)
  return Number(n[8]) === (check >= 10 ? 0 : check)
}
