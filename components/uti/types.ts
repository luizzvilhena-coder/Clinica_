import type { LeitoState } from '@/lib/uti'

export type SectionProps = {
  s: LeitoState
  set: (patch: Partial<LeitoState>) => void
  update: (fn: (s: LeitoState) => LeitoState) => void
  /** Confirma no banco o conteúdo de uma ação explícita de salvar. */
  confirmarSalvamento?: (confere: (dados: LeitoState) => boolean) => Promise<boolean>
  /** Data de referência (data do plantão ou hoje), formato YYYY-MM-DD. */
  hoje: string
  numero?: number
  hospital?: string
  profissional?: string
  setor?: string
  premium?: boolean
}

