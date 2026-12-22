// Texto do contrato de empreitada, gerado a partir dos dados da adjudicação.
// É uma função pura: o browser usa-a para mostrar o contrato ao cliente e o
// servidor volta a gerá-la na assinatura para confirmar que o texto é o mesmo.

import { EMPRESA, PAGAMENTO } from './config'
import { dataPt, eur, type Tranche } from './shared'

export type ContractData = {
  code: string
  quoteNumber: string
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
}

export type ContractClient = {
  name: string
  nif: string
  cc?: string | null
  address: string
  earlyStart: boolean
}

export type ContractSection = { heading: string; paragraphs: string[] }
export type Contract = { title: string; intro: string[]; sections: ContractSection[]; closing: string[] }

const blank = (v: string | null | undefined, placeholder: string) => (v && v.trim() ? v.trim() : placeholder)

export function buildContract(d: ContractData, c: ContractClient, signDate: Date | string): Contract {
  const empresaId = [
    `${EMPRESA.nomeLegal}, com o nome comercial ${EMPRESA.nomeComercial}`,
    `com sede na ${EMPRESA.morada}`,
    EMPRESA.nipc ? `NIPC ${EMPRESA.nipc}` : null,
    EMPRESA.alvara ? `titular do Alvará / Título de Registo IMPIC n.º ${EMPRESA.alvara}` : null,
    `representada neste ato por ${EMPRESA.representante}`,
  ]
    .filter(Boolean)
    .join(', ')

  const clienteId = [
    blank(c.name, '[nome completo]'),
    `residente em ${blank(c.address, '[morada]')}`,
    c.cc && c.cc.trim() ? `titular do Cartão de Cidadão n.º ${c.cc.trim()}` : null,
    `contribuinte fiscal (NIF) n.º ${blank(c.nif, '[NIF]')}`,
  ]
    .filter(Boolean)
    .join(', ')

  const remainingFirst = d.tranches.length ? Math.max(0, d.tranches[0].amount - d.depositAmount) : 0

  const trancheLines = d.tranches.map((t, i) => {
    const extra = i === 0 && d.depositAmount > 0 ? ` (dos quais ${eur(d.depositAmount)} pagos como sinal de reserva; restam ${eur(remainingFirst)})` : ''
    return `${t.label} — ${t.percentage}% — ${eur(t.amount)}${extra}: ${t.milestone}.`
  })

  const sections: ContractSection[] = [
    {
      heading: 'Cláusula 1.ª — Objeto da empreitada',
      paragraphs: [
        `1. O Primeiro Outorgante adjudica ao Segundo Outorgante, que aceita, a execução dos trabalhos de remodelação/construção no imóvel sito em ${d.workAddress}.`,
        `2. Resumo dos trabalhos: ${d.workDescription}`,
        `3. Os trabalhos e os materiais a aplicar são os descritos em detalhe no Orçamento n.º ${d.quoteNumber}, que o Primeiro Outorgante recebeu e aceitou, e que faz parte integrante deste contrato. Em caso de dúvida, prevalece o descrito no orçamento.`,
        '4. Qualquer alteração ao projeto inicial, trabalho adicional ou escolha de materiais de gama superior à orçamentada tem de ser pedida por escrito pelo Primeiro Outorgante e fica sujeita a novo orçamento e aprovação, com o respetivo ajuste de prazo e preço. O Segundo Outorgante pode, de boa-fé, aceitar pequenos ajustes sem custo.',
      ],
    },
    {
      heading: 'Cláusula 2.ª — Prazo de execução e compromisso de entrega',
      paragraphs: [
        `1. A obra tem início previsto a ${dataPt(d.startDate)} e um prazo de execução de ${d.workingDays} dias úteis, com conclusão prevista a ${dataPt(d.endDate)}.`,
        '2. Penalização por atraso: por cada 3 (três) dias úteis de atraso injustificado face ao prazo acordado, o Segundo Outorgante suporta uma penalização de 1% (um por cento) do valor total da obra, a deduzir no último pagamento.',
        '3. O prazo fica suspenso, sem lugar a penalização, enquanto se verificar alguma das seguintes situações: (a) condições meteorológicas que impeçam trabalhos no exterior; (b) atraso no fornecimento de materiais da responsabilidade do Primeiro Outorgante, ou rutura de stock imprevisível dos fornecedores; (c) atraso do Primeiro Outorgante em qualquer pagamento previsto na Cláusula 3.ª; (d) trabalhos adicionais pedidos pelo Primeiro Outorgante.',
      ],
    },
    {
      heading: 'Cláusula 3.ª — Preço e plano de pagamentos',
      paragraphs: [
        `1. O preço é fechado e corresponde a ${eur(d.baseValue)}, acrescido de IVA à taxa de ${d.vatRate}%, no total de ${eur(d.totalValue)} (IVA incluído). O preço só pode ser alterado nos termos do n.º 4 da Cláusula 1.ª.`,
        `2. Os pagamentos são feitos por transferência bancária para o IBAN ${PAGAMENTO.iban}, titulado por ${PAGAMENTO.titular}, nas seguintes prestações:`,
        ...trancheLines.map((l) => `   • ${l}`),
        `3. Sinal de reserva: com a assinatura deste contrato, o Primeiro Outorgante paga ${eur(d.depositAmount)} a título de sinal, para reservar as datas da obra na agenda do Segundo Outorgante. As datas só ficam reservadas após a receção do sinal. O sinal é descontado na 1.ª prestação.`,
        '4. Cada prestação intermédia vence com a conclusão do marco respetivo, comunicada pelo Segundo Outorgante, e deve ser paga no prazo de 5 (cinco) dias úteis. A falta de pagamento de qualquer prestação dá ao Segundo Outorgante o direito de suspender os trabalhos nos termos da Cláusula 7.ª, acrescendo juros de mora à taxa legal.',
      ],
    },
    {
      heading: 'Cláusula 4.ª — Direito de livre resolução (14 dias)',
      paragraphs: [
        '1. Este contrato é celebrado à distância. Nos termos do Decreto-Lei n.º 24/2014, de 14 de fevereiro, o Primeiro Outorgante pode desistir do contrato no prazo de 14 (catorze) dias a contar da data da assinatura, sem indicar motivo e sem qualquer custo, comunicando-o por escrito ao Segundo Outorgante (por exemplo, por email ou mensagem).',
        '2. Em caso de desistência dentro desse prazo, o Segundo Outorgante devolve todos os valores recebidos, incluindo o sinal, no prazo máximo de 14 (catorze) dias, pelo mesmo meio de pagamento.',
        c.earlyStart
          ? '3. O Primeiro Outorgante pediu expressamente que os trabalhos possam começar antes de terminar o prazo de 14 dias. Se desistir depois de os trabalhos terem começado, paga apenas o valor proporcional aos trabalhos já executados e aos materiais já encomendados até à comunicação da desistência.'
          : '3. O Primeiro Outorgante não pediu o início dos trabalhos antes de terminar o prazo de 14 dias; os trabalhos não começam antes desse prazo, salvo novo pedido expresso e por escrito.',
      ],
    },
    {
      heading: 'Cláusula 5.ª — Garantias e assistência pós-obra',
      paragraphs: [
        '1. O Segundo Outorgante garante a obra, nos termos da lei portuguesa, pelos seguintes prazos, a contar da entrega: (a) 10 anos para defeitos em elementos construtivos estruturais; (b) 5 anos para defeitos em elementos construtivos não estruturais (acabamentos, pinturas, revestimentos) e nas infraestruturas (canalização e eletricidade); (c) 2 anos para equipamentos e eletrodomésticos faturados pelo Segundo Outorgante.',
        '2. Protocolo rápido de garantia: depois de notificado por escrito de uma anomalia coberta pela garantia, o Segundo Outorgante inspeciona o local no prazo máximo de 4 (quatro) dias úteis e inicia a correção no prazo máximo de 8 (oito) dias úteis, suportando todos os custos de mão de obra e materiais.',
        '3. A garantia não cobre anomalias resultantes de mau uso, falta de manutenção ou intervenção de terceiros na obra sem autorização do Segundo Outorgante.',
      ],
    },
    {
      heading: 'Cláusula 6.ª — Obrigações das partes',
      paragraphs: [
        '1. O Segundo Outorgante obriga-se a: (a) executar a obra segundo as regras da arte de construir (leges artis); (b) garantir que todo o pessoal em obra, próprio ou subcontratado, tem seguro de acidentes de trabalho válido, assumindo total responsabilidade perante a ACT e a Segurança Social; (c) ter seguro de responsabilidade civil válido; (d) manter a obra limpa e encaminhar os entulhos para destino licenciado.',
        '2. O Primeiro Outorgante obriga-se a: (a) dar livre acesso ao local da obra durante o horário de trabalho; (b) disponibilizar, a seu cargo, a água e a eletricidade necessárias aos trabalhos; (c) tratar do licenciamento camarário, quando aplicável, e da comunicação ao condomínio; (d) fazer os pagamentos nas datas acordadas.',
      ],
    },
    {
      heading: 'Cláusula 7.ª — Incumprimento, suspensão e direito de retenção',
      paragraphs: [
        '1. O incumprimento grave deste contrato por qualquer das partes dá à outra o direito de o resolver e de ser indemnizada pelos danos sofridos.',
        '2. Em caso de atraso ou falta de pagamento de qualquer prestação, o Segundo Outorgante pode suspender de imediato os trabalhos. O período de suspensão não conta como atraso e o prazo de execução é prolongado na mesma medida.',
        '3. Se o atraso no pagamento durar mais de 10 (dez) dias úteis após o vencimento, o Segundo Outorgante pode resolver o contrato com justa causa. Nesse caso tem direito a receber os trabalhos executados e os materiais encomendados, acrescidos de juros de mora à taxa legal sobre o valor em dívida e de uma indemnização de 20% do valor do contrato ainda não executado.',
        '4. O Segundo Outorgante goza do direito de retenção legal sobre a obra: enquanto houver valores vencidos e não pagos, pode recusar a entrega da obra e das chaves.',
        `5. Os litígios que não sejam resolvidos por acordo são submetidos ao foro da Comarca de ${EMPRESA.foro}, sem prejuízo dos direitos que a lei reconhece ao consumidor, incluindo o recurso aos centros de arbitragem de conflitos de consumo.`,
      ],
    },
    {
      heading: 'Cláusula 8.ª — Assinatura eletrónica e dados pessoais',
      paragraphs: [
        `1. As partes aceitam que este contrato é assinado por meio eletrónico, através do link de adjudicação n.º ${d.code}. Ficam registados o nome, a assinatura manuscrita digital, a data e hora, o endereço IP e o dispositivo do Primeiro Outorgante, bem como a impressão digital (SHA-256) do texto exato assinado, que permite verificar que o texto não foi alterado.`,
        `2. O Segundo Outorgante aceitou este contrato ao emitir o link de adjudicação. Cada parte fica com um exemplar em PDF.`,
        '3. Os dados pessoais do Primeiro Outorgante são usados apenas para executar este contrato e cumprir obrigações legais e fiscais, e são tratados nos termos do Regulamento Geral sobre a Proteção de Dados.',
      ],
    },
  ]

  return {
    title: 'Contrato de Empreitada de Obras Particulares',
    intro: [
      `Primeiro Outorgante (Dono da Obra): ${clienteId}.`,
      `Segundo Outorgante (Empreiteiro): ${empresaId}.`,
      'As partes celebram, de boa-fé, o presente contrato de empreitada, que se rege pelas cláusulas seguintes.',
    ],
    sections,
    closing: [`${EMPRESA.foro}, ${dataPt(signDate)}.`],
  }
}

/** Texto simples do contrato: é este texto exato que fica gravado e cuja impressão digital é calculada. */
export function contractToText(k: Contract): string {
  const out: string[] = [k.title.toUpperCase(), '', ...k.intro, '']
  for (const s of k.sections) {
    out.push(s.heading.toUpperCase(), ...s.paragraphs, '')
  }
  out.push(...k.closing)
  return out.join('\n')
}
