// Dados da empresa usados no contrato e na página de pagamento do sinal.
// Campos a null não aparecem no contrato nem na página.
export const EMPRESA = {
  nomeLegal: 'Esboço Lisonjeiro, Lda.',
  nomeComercial: 'Freitas Renovações',
  morada: 'Rua do Magistério Primário, 3800-212 Aveiro',
  nipc: null as string | null,
  alvara: null as string | null, // Alvará / Título de Registo IMPIC
  representante: 'André Barbosa Queirós',
  foro: 'Aveiro',
}

export const PAGAMENTO = {
  iban: 'PT50 0033 0000 4583 6091 7170 5',
  titular: 'Esboço Lisonjeiro, Lda.',
  mbway: null as string | null, // número MB WAY, quando existir
}

export const SINAL = {
  percentagem: 5,
  minimo: 500,
}

export const PUBLIC_BASE_URL =
  process.env.NEXT_PUBLIC_ADJUDICACAO_URL?.replace(/\/$/, '') || 'https://app.grupofreitasrenovacoes.pt'
