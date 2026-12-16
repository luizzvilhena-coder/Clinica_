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

export type ItemAcrescimoDoDiaP6 = {
  id: string
  texto: string
  detalhe?: NonNullable<LeitoState['prescManualDetalhes']>[string]
  marcadores?: NonNullable<LeitoState['prescManualMarcadores']>[string]
}

/** Reúne os turnos e versões da data, sem duplicar a mesma linha de um registro cumulativo. */
export function acrescimosDoDiaP6(s: LeitoState, data: string): ItemAcrescimoDoDiaP6[] {
  const itens = new Map<string, ItemAcrescimoDoDiaP6>()
  const normal = (v: string) => v.trim().replace(/\s+/g, ' ').toLocaleUpperCase('pt-BR')
  const incluir = (texto: string, detalhe?: ItemAcrescimoDoDiaP6['detalhe'], marcadores?: ItemAcrescimoDoDiaP6['marcadores']) => {
    if (!texto.trim()) return
    const campos = Object.entries(detalhe || {}).filter(([, v]) => v !== undefined && v !== '').sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => [k, typeof v === 'string' ? normal(v) : v])
    const flags = Object.entries(marcadores || {}).filter(([, v]) => v).sort(([a], [b]) => a.localeCompare(b))
    const chave = JSON.stringify([normal(texto), campos, flags])
    if (!itens.has(chave)) itens.set(chave, { id: data + ':' + chave, texto, detalhe: detalhe ? { ...detalhe } : undefined, marcadores: marcadores ? { ...marcadores } : undefined })
  }
  const incluirRegistro = (r: AcrescimoPrescricaoP6) => r.itens.forEach((texto, i) => incluir(texto, r.detalhes?.[String(i)], r.marcadores?.[String(i)]))
  const atual=s.prescricaoAcrescimos?.find(r=>r.data===data)
  const historico=(s.prescricaoAcrescimosHistorico||[]).filter(r=>r.data===data)
  const ultimo=historico.sort((a,b)=>(a.geradoEm||'').localeCompare(b.geradoEm||'')).at(-1)
  // Uma nova edição do formulário não altera a versão já finalizada.
  if(!ultimo)return []
  if(ultimo.snapshot)incluirRegistro(ultimo.snapshot)
  else if(atual)incluirRegistro(atual) // compatibilidade com registros antigos sem snapshot
  else ultimo.itens.forEach(texto=>incluir(texto))
  return [...itens.values()]
}

/** Acrescenta sem substituir nem renumerar linhas e detalhes da prescrição atual. */
export function adicionarAcrescimosNaPrescricaoP6(s: LeitoState, itens: readonly ItemAcrescimoDoDiaP6[]): LeitoState {
  const novos = itens.filter(item => item.texto.trim())
  if (!novos.length) return s
  const prescManual = [...s.prescManual]
  const detalhes = { ...s.prescManualDetalhes }, marcadores = { ...s.prescManualMarcadores }
  for (const item of novos) {
    const indice = String(prescManual.length)
    prescManual.push(item.texto)
    if (item.detalhe) detalhes[indice] = { ...item.detalhe }
    if (item.marcadores) marcadores[indice] = { ...item.marcadores }
  }
  if (!prescManual.some(item => !item.trim())) prescManual.push('')
  return { ...s, prescManual, prescManualDetalhes: detalhes, prescManualMarcadores: marcadores }
}


