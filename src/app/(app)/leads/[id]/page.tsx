import { getLead } from '@/server/actions/leads'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Phone, Mail, MapPin, Euro, Calendar, AlertCircle, TrendingUp, Hammer } from 'lucide-react'
import { formatCurrency, formatLeadValue, formatDate, getStatusLabel, getUrgencyBadge, cn } from '@/lib/utils'
import type { LeadStatus } from '@prisma/client'
import { DeleteLeadButton } from './delete-lead-button'
import { EditLeadButton } from './edit-lead-button'
import { LeadNotesSection } from './lead-notes-section'
import { LeadProfitShareSection } from './lead-profit-share'
import { LeadAdjudicationsSection } from './lead-adjudications'
import { getAdjudications } from '@/server/actions/adjudicacoes'

const STATUS_COLOR: Record<LeadStatus, string> = {
  NOVA_LEAD: 'badge-blue',
  VISITA_AGENDADA: 'badge-purple',
  ORCAMENTO_ENVIADO: 'badge-yellow',
  CONTRATO_ASSINADO: 'badge-green',
  PERDIDA: 'badge-red',
}

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [lead, adjudications] = await Promise.all([
    getLead(id),
    // Não deixa a ficha da lead falhar se a tabela de adjudicações ainda não existir na base de dados.
    getAdjudications(id).catch(() => []),
  ])
  if (!lead) notFound()

  const urgencyBadge = getUrgencyBadge(lead.urgency)

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="flex items-center justify-between gap-3 p-4 bg-white border border-slate-200 rounded-[4px] shadow-sm">
        <div className="flex items-center gap-3">
          <Link href="/leads" className="text-slate-400 hover:text-slate-900 transition-colors p-1.5 hover:bg-slate-100 rounded-[3px]">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{lead.clientName}</h1>
              <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-[3px] border uppercase tracking-wider', urgencyBadge.bg, urgencyBadge.color, urgencyBadge.border)}>
                {urgencyBadge.label}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-1.5">
              <span className={cn('text-[10.5px] px-2 py-0.5 rounded-[3px] font-bold uppercase tracking-wider', STATUS_COLOR[lead.status as LeadStatus] || 'badge-gray')}>
                {getStatusLabel(lead.status)}
              </span>
              <span className="text-xs text-slate-500 font-medium">{lead.source}</span>
              {lead.project && (
                <Link href={`/obras/${lead.project.id}`} className="text-xs font-bold text-blue-600 hover:underline">
                  → Ver Obra associada
                </Link>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!lead.deletedAt && <EditLeadButton lead={lead as any} />}
          <DeleteLeadButton
            leadId={lead.id}
            clientName={lead.clientName}
            isDeleted={!!lead.deletedAt}
          />
        </div>
      </div>

      {lead.deletedAt && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-[4px] flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-rose-900">
                Esta lead foi movida para o Lixo
              </p>
              <p className="text-xs text-rose-700 mt-0.5">
                <strong>Motivo / Justificação:</strong>{' '}
                <span className="font-semibold">{lead.deleteReason || 'Sem justificação'}</span>
              </p>
              <p className="text-[11px] text-rose-500 mt-0.5">
                Eliminada a {formatDate(lead.deletedAt)}
              </p>
            </div>
          </div>
          <DeleteLeadButton
            leadId={lead.id}
            clientName={lead.clientName}
            isDeleted={true}
          />
        </div>
      )}

      {!lead.deletedAt && <LeadAdjudicationsSection leadId={lead.id} items={adjudications} />}

      {/* Widget de Divisão de Lucro Provisório */}
      <LeadProfitShareSection
        leadId={lead.id}
        provisionalProfit={lead.provisionalProfit}
        initialAndrePaid={lead.andrePaid}
        initialJorgePaid={lead.jorgePaid}
        initialProfitShareSettled={lead.profitShareSettled}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-[4px] p-5 space-y-4 shadow-sm">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Informação do Cliente</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <Phone className="w-4 h-4 text-slate-400" />
              <a href={`tel:${lead.phone}`} className="text-slate-800 hover:text-blue-600 transition-colors font-medium">{lead.phone}</a>
            </div>
            {lead.email && (
              <div className="flex items-center gap-3 text-sm">
                <Mail className="w-4 h-4 text-slate-400" />
                <a href={`mailto:${lead.email}`} className="text-slate-800 hover:text-blue-600 transition-colors font-medium">{lead.email}</a>
              </div>
            )}
            <div className="flex items-start gap-3 text-sm">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
              <span className="text-slate-800">{lead.address}</span>
            </div>
            {lead.aRealizar && (
              <div className="flex items-start gap-3 text-sm">
                <Hammer className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                <div>
                  <span className="text-slate-500 text-xs font-semibold block">A Realizar:</span>
                  <span className="text-slate-800 font-medium">{lead.aRealizar}</span>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3 text-sm">
              <AlertCircle className="w-4 h-4 text-slate-400" />
              <span className="text-slate-600 text-xs font-medium">
                Urgência: <strong className={urgencyBadge.color}>{urgencyBadge.label}</strong>
              </span>
            </div>
            {lead.estimatedValue && (
              <div className="flex items-center gap-3 text-sm">
                <Euro className="w-4 h-4 text-slate-400" />
                <span className="text-slate-700 text-xs">Valor do Negócio: <strong className="text-slate-900 text-sm font-bold ml-1">{formatLeadValue(lead.estimatedValue)}</strong></span>
              </div>
            )}
            {lead.provisionalProfit && (
              <div className="flex items-center gap-3 text-sm">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span className="text-slate-700 text-xs">Lucro Provisório: <strong className="text-emerald-700 text-sm font-bold ml-1">{formatCurrency(lead.provisionalProfit)}</strong></span>
              </div>
            )}
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span className="text-slate-500 text-xs">Criado em {formatDate(lead.createdAt)}</span>
            </div>
          </div>
        </div>

        <LeadNotesSection leadId={lead.id} initialNotes={lead.notes as any} />
      </div>
    </div>
  )
}
