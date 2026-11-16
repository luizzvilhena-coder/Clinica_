export const setores = ['UTI', 'UTI 2', 'Sala Vermelha', 'Sala Amarela', 'Enfermaria', 'Pediatria'] as const
export type SetorP6 = typeof setores[number]

export function setorP6(valor: unknown): SetorP6 | null {
  if (valor === 'TI2' || valor === 'UTI2') return 'UTI 2'
  return setores.find(setor => setor === valor) ?? null
}

export function rotaSetor(caminho: string, setor: string) {
  return caminho + (caminho.includes('?') ? '&' : '?') + 'setor=' + encodeURIComponent(setor)
}
