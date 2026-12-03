import type { LeitoState } from './uti'

export type AcrescimoPrescricaoP6 = NonNullable<LeitoState['prescricaoAcrescimos']>[number]

export function editarAcrescimoP6(s: LeitoState, data: string, editar: (registro: AcrescimoPrescricaoP6) => AcrescimoPrescricaoP6): LeitoState {
  const atual = s.prescricaoAcrescimos?.find(r => r.data === data) || { data, itens: [''] }
  const novo = editar(atual)
  const registros = (s.prescricaoAcrescimos || []).filter(r => r.data !== data)
  if (novo.itens.some(item => item.trim())) registros.push({ ...novo, data })
  return { ...s, prescricaoAcrescimos: registros.sort((a, b) => a.data.localeCompare(b.data)) }
}

export function removerAcrescimoP6(s: LeitoState, data: string, indice: number): LeitoState {
  return editarAcrescimoP6(s, data, registro => {
    const remapear = <T,>(valores: Record<string, T> | undefined) => Object.fromEntries(
      Object.entries(valores || {}).filter(([k]) => Number(k) !== indice).map(([k, v]) => [String(Number(k) > indice ? Number(k) - 1 : Number(k)), v])
    )
    return {
      ...registro,
      itens: registro.itens.filter((_, i) => i !== indice),
      detalhes: remapear(registro.detalhes),
      marcadores: remapear(registro.marcadores),
    }
  })
}
