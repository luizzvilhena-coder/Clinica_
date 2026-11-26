export type MedicacaoConduta = {
  nome: string
  dose: string
  via: string
  intervalo: string
  diluicao: string
  observacoes: string
}

export type FonteConduta = { titulo: string; url: string; ano: string }

export type ProtocoloConduta = {
  id: string
  titulo: string
  categoria: string
  aliases?: string[]
  contexto: string
  avaliacao: string[]
  conduta: string[]
  medicacoes: MedicacaoConduta[]
  alertas: string[]
  fontes: FonteConduta[]
  revisadoEm: string
}
