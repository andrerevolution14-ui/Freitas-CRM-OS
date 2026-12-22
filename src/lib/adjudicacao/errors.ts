export const MISSING_TABLE_MESSAGE =
  'A tabela das adjudicações ainda não existe na base de dados. Corra o SQL de criação no SQL Editor da Supabase.'

/** Prisma P2021: a tabela não existe na base de dados. */
export function isMissingTable(err: unknown) {
  return !!err && typeof err === 'object' && 'code' in err && (err as { code?: string }).code === 'P2021'
}
