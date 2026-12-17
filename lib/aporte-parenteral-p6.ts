import {KABIVEN_1026} from './kabiven-1026-p6'

const kcalPorGramaGlicose = 3.4
const kcalPorGramaAminoacidos = 4
const horasPorDia = 24

export const EMULSOES_PARENTERAL_P6 = [
  {id: 'lip10', nome: 'Emulsão lipídica 10%', referencia: 'Intralipid 10%', kcalPorMl: 1.1, bula: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/017643s083%2C018449s050s051%2C019942s021%2C020248s027s028lbl.pdf'},
  {id: 'lip20', nome: 'Emulsão lipídica 20%', referencia: 'Intralipid 20%', kcalPorMl: 2, bula: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2022/018449s049lbl.pdf'},
  {id: 'tcm10', nome: 'Emulsão lipídica TCM 10%', referencia: 'Lipofundin MCT/LCT 10%', kcalPorMl: 1.035, bula: 'https://cima.aemps.es/cima/dochtml/ft/58660/FichaTecnica_58660.html'},
  {id: 'tcm20', nome: 'Emulsão lipídica TCM 20%', referencia: 'Lipofundin MCT/LCT 20%', kcalPorMl: 1.935, bula: 'https://buscadispo.anmat.gob.ar/BuscaDispoPDF/2025/enero/0468-2025-B_BRAUN_MEDICAL_S.A.-PROSPECTOS-M.pdf#page=15'},
] as const

export type CampoParenteralP6 = {name: string; label: string}
type Aporte = {volume: number; kcal: number; proteina: number}
type AporteParenteralP6 = {
  etapas?: (Aporte & {etapa:number})[]
  total?: Aporte
  dia?: Aporte
  aviso?: string
  volumeDivergente?: boolean
  motivoDia?: string
  volumeEstimado?: boolean
  componentesDesconhecidos?: boolean
}

function lerDecimal(texto = '', agrupar = true): number {
  let valor = texto.trim()
  if (agrupar && /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(valor)) {
    valor = valor.replace(/\./g, '')
  }
  if (!/^\d+([,.]\d+)?$/.test(valor)) return NaN
  return Number(valor.replace(',', '.'))
}

/** Soma os volumes conhecidos; UI não é volume e ampolas sem volume definido ficam pendentes. */
export function volumesEtapasParenteralP6(valores:Record<string,string>,campos:readonly CampoParenteralP6[]){
  return ([1,2] as const).map(etapa=>{
    let soma=0,preenchido=false,incompleto=false,erro=''
    for(const {name,label} of campos){
      if(!name.startsWith('np-')||!name.endsWith('-'+etapa)||!valores[name]?.trim())continue
      preenchido=true
      const quantidade=lerDecimal(valores[name])
      if(!Number.isFinite(quantidade)){erro='Confira '+label;continue}
      if(label.endsWith('(mL)'))soma+=quantidade
      else if(name===`np-frutovitam-${etapa}`)soma+=quantidade*10
      else if(label.endsWith('(amp)')&&quantidade>0)incompleto=true
    }
    return {etapa,soma:Number(soma.toFixed(6)),preenchido,incompleto,erro}
  })
}

export function calcularAporteParenteralP6(valores: Record<string, string>, campos: readonly CampoParenteralP6[]): AporteParenteralP6 {
  if (valores.padraoParenteral === KABIVEN_1026.id) {
    if (valores.viaPeriferica) return {aviso: 'Kabiven 1026 mL requer via central.'}
    // Usar a energia declarada pelo fabricante, sem reconstruir uma mistura manipulada.
    const {volume, kcal, proteina} = KABIVEN_1026
    return resumirEtapas(valores, [{volume, kcal, proteina, etapa:1}])
  }
  const etapasPreenchidas = [1, 2].filter(etapa => (valores[`volumeTotal-${etapa}`]?.trim() && lerDecimal(valores[`volumeTotal-${etapa}`]) !== 0) ||
    campos.some(({name}) => name.startsWith('np-') && name.endsWith(`-${etapa}`) && valores[name]?.trim() && lerDecimal(valores[name]) !== 0),
  )
  if (!etapasPreenchidas.length) return {aviso: 'Preencha os componentes da NPT para calcular o aporte.'}

  const etapas: (Aporte & {etapa:number})[] = []
  let volumeEstimado = false
  let componentesDesconhecidos = false

  for (const etapa of etapasPreenchidas) {
    const componentes: Record<string, number> = {}
    let volumeMedido = 0
    for (const {name, label} of campos) {
      if (!name.startsWith('np-') || !name.endsWith(`-${etapa}`) || !valores[name]?.trim()) continue
      const quantidade = lerDecimal(valores[name])
      if (!Number.isFinite(quantidade)) return {aviso: `Confira o valor do campo ${label}.`}
      componentes[name.slice(3, -2)] = quantidade
      if (label.endsWith('(mL)')) volumeMedido += quantidade
    }
    if (!Object.values(componentes).some(quantidade => quantidade > 0)) {
      return {aviso: `Preencha os componentes da ${etapa}ª etapa para calcular o aporte.`}
    }

    const declarado = valores[`volumeTotal-${etapa}`]?.trim()
      || (etapasPreenchidas.length === 1 ? valores.volumeFinal?.trim() : '')
    let volume = volumeMedido + (componentes.frutovitam ?? 0) * 10
    if (declarado) {
      const total = lerDecimal(declarado)
      if (!Number.isFinite(total) || total <= 0 || total + 0.01 < volume) {
        return {aviso: `Confira o volume total da ${etapa}ª etapa. Ele deve cobrir os volumes dos componentes preenchidos.`}
      }
      volume = total
    } else {
      if (componentes.oligo5) return {aviso: `Informe o volume total da ${etapa}ª etapa com os oligoelementos em ampolas.`}
      volumeEstimado = true
    }
    if (volume <= 0) return {aviso: `Preencha o volume da ${etapa}ª etapa.`}

    const proteina = (componentes.amino10 ?? 0) * 0.1
    const glicose = (componentes.glicose5 ?? 0) * 0.05 + (componentes.glicose10 ?? 0) * 0.1 + (componentes.glicose50 ?? 0) * 0.5
    let kcal = glicose * kcalPorGramaGlicose + proteina * kcalPorGramaAminoacidos
    for (const emulsao of EMULSOES_PARENTERAL_P6) {
      const quantidade = componentes[emulsao.id] ?? 0
      if (!quantidade) continue
      const densidadeInformada = valores[`npt-kcal-${emulsao.id}`]?.trim()
      const densidade = densidadeInformada ? lerDecimal(densidadeInformada, false) : emulsao.kcalPorMl
      if (!Number.isFinite(densidade) || densidade <= 0) return {aviso: `Confira as kcal/mL de ${emulsao.nome}.`}
      kcal += quantidade * densidade
    }
    componentesDesconhecidos ||= !!componentes.outros
    etapas.push({volume, kcal, proteina, etapa})
  }

  if (valores.volumeFinal?.trim()) {
    const final = lerDecimal(valores.volumeFinal)
    const soma = etapas.reduce((s,e)=>s+e.volume,0)
    if (!Number.isFinite(final) || Math.abs(final-soma)>0.01) {
      return {volumeDivergente:true,aviso:'O volume final difere da soma das etapas ('+soma.toLocaleString('pt-BR')+' mL). Confira os campos ou apague o volume final para recalcular.'}
    }
  }
  return resumirEtapas(valores, etapas, volumeEstimado, componentesDesconhecidos)
}

function resumirEtapas(valores: Record<string,string>, etapas: (Aporte & {etapa:number})[], volumeEstimado=false, componentesDesconhecidos=false): AporteParenteralP6 {
  const total = {volume: 0, kcal: 0, proteina: 0}
  for (const etapa of etapas) {
    total.volume += etapa.volume
    total.kcal += etapa.kcal
    total.proteina += etapa.proteina
  }
  if (!Object.values(total).every(Number.isFinite)) return {aviso: 'Confira os valores da composição da NPT.'}
  const resultado = {total, etapas, volumeEstimado, componentesDesconhecidos}
  if (!valores.gotejamento?.trim()) {
    return {...resultado, motivoDia: 'Preencha a velocidade de infusão (mL/h) na ficha para ver a estimativa em 24 h.'}
  }
  const kabiven = valores.padraoParenteral === KABIVEN_1026.id
  const velocidade = lerDecimal(valores.gotejamento, false)
  if (!Number.isFinite(velocidade)) return {...resultado, motivoDia: 'Confira a velocidade de infusão (mL/h).'}
  if (valores.bolsasDia?.trim() && lerDecimal(valores.bolsasDia) !== etapas.length) {
    if (kabiven) return {...resultado, motivoDia: 'A estimativa desta apresentação considera uma única bolsa. Confira o número de bolsas por dia.'}
    return {...resultado, motivoDia: 'Para estimar 24 h, confira se o número de bolsas/dia corresponde às etapas preenchidas.'}
  }

  let restante = velocidade * horasPorDia
  const dia = {volume: 0, kcal: 0, proteina: 0}
  for (const etapa of etapas) {
    const volume = Math.min(restante, etapa.volume)
    const fracao = volume / etapa.volume
    dia.volume += volume
    dia.kcal += etapa.kcal * fracao
    dia.proteina += etapa.proteina * fracao
    restante -= volume
  }
  return {...resultado, dia}
}
