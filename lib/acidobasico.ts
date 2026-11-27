export type EntradaAcidoBase = {
  ph: string; pco2: string; hco3: string; be: string
  sodio: string; cloro: string; albumina: string; co2Total: string
  limiteGap: string; limiteCloro: string
  lactato?: string; cetonas?: string; cloroUrina?: string; potassio?: string
}

export type ComponenteAcidoBase = 'acidoseMetabolica' | 'alcaloseMetabolica' | 'acidoseRespiratoria' | 'alcaloseRespiratoria'

const numero = (s: string) => /^[+-]?\d+(?:[.,]\d+)?$/.test(s.trim()) ? Number(s.replace(',', '.')) : NaN
const valido = (v: number, minimo: number, maximo: number) => Number.isFinite(v) && v >= minimo && v <= maximo
const fmt = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

export function analisarAcidoBase(e: EntradaAcidoBase) {
  const ph = numero(e.ph), co2 = numero(e.pco2), hco3 = numero(e.hco3)
  if (!valido(ph, 6.5, 8) || !valido(co2, 5, 250) || !valido(hco3, 1, 100)) {
    return { erro: 'Confira pH, PaCO₂ e HCO₃⁻ arterial da mesma coleta e as unidades informadas.' } as const
  }
  const phEstimado = 6.1 + Math.log10(hco3 / (0.03 * co2))
  if (Math.abs(ph - phEstimado) > 0.06) {
    return { erro: 'pH, PaCO₂ e HCO₃⁻ pouco coerentes entre si. Confira se os três são da mesma gasometria arterial e se o bicarbonato é o atual.' } as const
  }

  const estado = ph < 7.35 ? 'Acidemia' : ph > 7.45 ? 'Alcalemia' : 'pH na faixa arterial habitual'
  const calculos: string[] = []
  const notas: string[] = []
  const componentes = new Set<ComponenteAcidoBase>()
  const primarioIncerto = ph >= 7.35 && ph <= 7.45
  let padrao = 'Sem padrão primário claro pelos valores informados'
  const faixa = (min: number, max: number) => fmt(min) + '–' + fmt(max)
  const compensacaoMetabolica = (acida: boolean) => {
    componentes.add(acida ? 'acidoseMetabolica' : 'alcaloseMetabolica')
    padrao = acida ? 'Acidose metabólica' : 'Alcalose metabólica'
    const inverno = 1.5 * hco3 + 8
    const min = acida ? inverno - 2 : Math.min(55, 40 + 0.6 * (hco3 - 24))
    const max = acida ? inverno + 2 : Math.min(55, 40 + 0.75 * (hco3 - 24))
    calculos.push(`PaCO₂ esperada ${acida ? '(Winter)' : '(compensação da alcalose)'}: ${faixa(min,max)} mmHg. Medida: ${fmt(co2)} mmHg.`)
    if (co2 > max) { notas.push('PaCO₂ acima da esperada, sugerindo acidose respiratória associada.'); componentes.add('acidoseRespiratoria') }
    else if (co2 < min) { notas.push('PaCO₂ abaixo da esperada, sugerindo alcalose respiratória associada.'); componentes.add('alcaloseRespiratoria') }
    else notas.push('PaCO₂ na faixa de compensação estimada.')
  }
  const compensacaoRespiratoria = (acida: boolean) => {
    componentes.add(acida ? 'acidoseRespiratoria' : 'alcaloseRespiratoria')
    padrao = acida ? 'Acidose respiratória' : 'Alcalose respiratória'
    const delta = Math.abs(co2 - 40) / 10
    const agudo = acida ? [24 + delta, 24 + 2 * delta] : [24 - 2 * delta, 24 - delta]
    const cronico = acida ? [24 + 3 * delta, 24 + 4 * delta] : [24 - 5 * delta, 24 - 4 * delta]
    calculos.push(`HCO₃⁻ esperado: agudo ${faixa(agudo[0],agudo[1])} e crônico ${faixa(cronico[0],cronico[1])} mmol/L. Medido: ${fmt(hco3)} mmol/L.`)
    if (hco3 < Math.min(agudo[0], cronico[0])) { notas.push('HCO₃⁻ abaixo das duas faixas, sugerindo acidose metabólica associada.'); componentes.add('acidoseMetabolica') }
    else if (hco3 > Math.max(agudo[1], cronico[1])) { notas.push('HCO₃⁻ acima das duas faixas, sugerindo alcalose metabólica associada.'); componentes.add('alcaloseMetabolica') }
    else notas.push('Compare com a faixa aguda ou crônica conforme a duração do quadro.')
  }

  if (ph < 7.35 && hco3 < 22 && co2 > 45) {
    compensacaoMetabolica(true)
    padrao = 'Acidose mista · metabólica e respiratória'
  } else if (ph > 7.45 && hco3 > 26 && co2 < 35) {
    compensacaoMetabolica(false)
    padrao = 'Alcalose mista · metabólica e respiratória'
  } else if (ph < 7.35 && hco3 < 22) compensacaoMetabolica(true)
  else if (ph > 7.45 && hco3 > 26) compensacaoMetabolica(false)
  else if (ph < 7.35 && co2 > 45) compensacaoRespiratoria(true)
  else if (ph > 7.45 && co2 < 35) compensacaoRespiratoria(false)
  else if (ph >= 7.35 && ph <= 7.45 && (hco3 < 22 || hco3 > 26 || co2 < 35 || co2 > 45)) {
    padrao = 'PaCO₂ ou HCO₃⁻ alterado apesar do pH na faixa'
    notas.push('Considere compensação ou distúrbio misto. A direção primária exige contexto clínico e comparação com gasometrias anteriores.')
    if (hco3 < 22 || hco3 > 26) {
      const titulo = padrao
      compensacaoMetabolica(hco3 < 22)
      padrao = titulo + ' · comparação se o componente primário for metabólico'
    }
    // Uma única coleta com pH habitual não distingue compensação crônica de distúrbios mistos.
    if (co2 > 45) componentes.add('acidoseRespiratoria')
    if (co2 < 35) componentes.add('alcaloseRespiratoria')
  }

  const na = numero(e.sodio), cl = numero(e.cloro), albumina = numero(e.albumina)
  const co2Total = e.co2Total.trim() ? numero(e.co2Total) : hco3
  const limiteGap = numero(e.limiteGap), limiteCloro = numero(e.limiteCloro)
  const be = numero(e.be)
  let gap: { valor: number; corrigido: number | null; classificacao: 'elevado' | 'naoElevado' | 'indeterminado'; cloroElevado: boolean | null } | null = null
  if (Number.isFinite(be)) calculos.push(`Excesso de bases informado: ${fmt(be)} mmol/L.`)
  if (valido(na, 70, 220) && valido(cl, 40, 180) && valido(co2Total, 1, 100)) {
    const valor = na - cl - co2Total
    const corrigido = valido(albumina, 0.1, 8) ? valor + 2.5 * (4 - albumina) : null
    gap = { valor, corrigido, classificacao: valido(limiteGap, 1, 30) ? ((corrigido ?? valor) > limiteGap ? 'elevado' : 'naoElevado') : 'indeterminado', cloroElevado: valido(limiteCloro, 60, 140) ? cl > limiteCloro : null }
    calculos.push(`Ânion gap sem K⁺: ${fmt(valor)} mmol/L, usando ${e.co2Total.trim() ? 'CO₂ total sérico' : 'HCO₃⁻ arterial (estimativa)'}.`)
    if (corrigido !== null) calculos.push(`Ânion gap corrigido pela albumina: ${fmt(corrigido)} mmol/L.`)
    else notas.push('Sem correção pela albumina. A hipoalbuminemia pode mascarar um gap elevado.')
    if (valido(limiteGap, 1, 30)) {
      const elevado = (corrigido ?? valor) > limiteGap
      if (elevado) { notas.push(`Ânion gap acima do limite informado (${fmt(limiteGap)}), sugerindo componente de acidose metabólica com gap elevado.`); componentes.add('acidoseMetabolica') }
      else if (padrao.includes('metabólica') && ph < 7.35 && hco3 < 22) {
        notas.push(valido(limiteCloro, 60, 140) && cl > limiteCloro
          ? 'Acidose metabólica com gap não elevado e cloro acima do limite informado, compatível com padrão hiperclorêmico.'
          : 'Componente de acidose metabólica com gap não elevado pelo limite informado.')
      }
    } else notas.push('Informe o limite de referência do laboratório para classificar o ânion gap.')
  } else notas.push('Preencha sódio e cloro da mesma avaliação para calcular o ânion gap.')
  return { estado, padrao, calculos, notas, componentes: [...componentes], primarioIncerto, gap } as const
}
