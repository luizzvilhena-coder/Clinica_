import type { LeitoState } from '@/lib/uti'

export type SectionProps = {
  s: LeitoState
  set: (patch: Partial<LeitoState>) => void
  update: (fn: (s: LeitoState) => LeitoState) => void
  /** Data de referência (data do plantão ou hoje), formato YYYY-MM-DD. */
  hoje: string
  numero?: number
  hospital?: string
  profissional?: string
}
