import type { analisarAcidoBase, EntradaAcidoBase } from './acidobasico'

export const fontesAcidoBase = {
  acidose: { titulo: 'SRLF/SFMU · Acidose metabólica (2019)', url: 'https://doi.org/10.1186/s13613-019-0563-2' },
  alcalose: { titulo: 'AJKD · Core Curriculum: alcalose metabólica (2022)', url: 'https://doi.org/10.1053/j.ajkd.2021.12.016' },
  geral: { titulo: 'CJASN · Distúrbios ácido-base no paciente crítico (2023)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10101555/' },
  cetose: { titulo: 'ADA/EASD e sociedades · Crises hiperglicêmicas (2024)', url: 'https://doi.org/10.2337/dci24-0032' },
} as const

export type GrupoEtiologico = {
  id: string; titulo: string; contexto: string
  hipoteses: string[]; investigar: string[]; fontes: (keyof typeof fontesAcidoBase)[]
}

const ler = (s?: string) => s && /^[+-]?\d+(?:[.,]\d+)?$/.test(s.trim()) ? Number(s.replace(',', '.')) : NaN
const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

/** Hipóteses para revisão clínica; nunca converte uma causa possível em diagnóstico. */
export function sugerirEtiologiasAcidoBase(entrada: EntradaAcidoBase, resultado: ReturnType<typeof analisarAcidoBase>) {
  const grupos: GrupoEtiologico[] = [], avisos: string[] = []
  if ('erro' in resultado) return { grupos, avisos }
  const tem = (c: typeof resultado.componentes[number]) => resultado.componentes.includes(c)
  const opcional = (chave: 'lactato' | 'cetonas' | 'cloroUrina' | 'potassio', titulo: string, max: number) => {
    const valor = ler(entrada[chave])
    if (entrada[chave]?.trim() && (!Number.isFinite(valor) || valor < 0 || valor > max)) {
      avisos.push(`${titulo} inválido; dado desconsiderado. Confira o valor e a unidade.`)
      return NaN
    }
    return valor
  }
  const lactato = opcional('lactato', 'Lactato', 50)
  const cetonas = opcional('cetonas', 'β-hidroxibutirato', 50)
  const clUrina = opcional('cloroUrina', 'Cloro urinário', 500)
  const potassio = opcional('potassio', 'Potássio', 15)
  if (resultado.primarioIncerto && resultado.componentes.length) avisos.push('Com pH na faixa habitual, os painéis abaixo são possibilidades: compensação e distúrbios mistos podem produzir valores semelhantes. Não são diagnósticos primários simultâneos confirmados.')
  if (tem('acidoseMetabolica')) {
    const classificacao = resultado.gap?.classificacao
    const elevado = classificacao === 'elevado', naoElevado = classificacao === 'naoElevado'
    const contexto = elevado ? 'Gap acima do limite informado, após correção por albumina quando disponível.'
      : naoElevado ? (resultado.gap?.corrigido === null ? 'Gap não elevado sem correção por albumina; classificação provisória, pois hipoalbuminemia pode ocultar elevação.' : 'Gap não elevado pelo limite informado.')
      : 'Gap indeterminado: faltam eletrólitos válidos da mesma avaliação ou o limite do laboratório. Não é possível separar acidose com gap elevado de não elevado.'
    const hipoteses: string[] = [], investigar: string[] = []
    if (!naoElevado || resultado.gap?.corrigido === null) {
      hipoteses.push('Acúmulo de lactato: hipoperfusão/hipóxia, sepse, convulsões ou fármacos; insuficiência renal; intoxicações selecionadas (salicilato, metanol, etilenoglicol).')
      investigar.push('Dosar lactato e avaliar perfusão, oxigenação, função renal e exposições. Se houver suspeita toxicológica, dosagens específicas e osmolalidade; gap osmolar normal não exclui intoxicação.')
    }
    // Cetose pode coexistir com acidose hiperclorêmica, inclusive durante a recuperação da CAD.
    hipoteses.push('Cetoacidose diabética (inclusive euglicêmica com inibidor de SGLT2), alcoólica ou de jejum; pode coexistir com outros componentes.')
    investigar.push('Verificar glicemia, β-hidroxibutirato sanguíneo, diabetes/SGLT2, jejum e álcool. Cetonas isoladas não confirmam cetoacidose diabética.')
    if (!elevado) {
      hipoteses.push('Perda de bicarbonato (diarreia, fístulas), infusão rica em cloro, acidose tubular renal ou acetazolamida; componente sem gap durante recuperação da cetoacidose.')
      investigar.push('Rever perdas digestivas, fluidos, medicamentos, creatinina e K⁺. Sem causa evidente e com suspeita renal, considerar NH₄⁺ urinário/pH urinário; gap urinário é indireto e tem limitações, especialmente em cetose.')
    }
    if (elevado) {
      hipoteses.push('O gap elevado pode coexistir com acidose sem gap (diarreia, fluidos ricos em cloro) ou alcalose metabólica (vômitos/diuréticos), mesmo com pH habitual.')
      investigar.push('Comparar aumento do gap corrigido com a queda de HCO₃⁻ (delta gap/delta HCO₃⁻), usando um gap basal/normal apropriado: o limite superior informado não é necessariamente esse basal. A comparação, junto das perdas e medicamentos, ajuda a investigar componente metabólico misto; não é calculada automaticamente sem essa referência.')
    }
    if (naoElevado) avisos.push(resultado.gap?.cloroElevado === true
      ? 'Cloro sérico acima do limite informado: padrão compatível com componente hiperclorêmico; não identifica sozinho a causa.'
      : resultado.gap?.cloroElevado === false
        ? 'Cloro sérico não elevado em termos absolutos (normoclorêmico pelo limite informado). Isso não exclui aumento relativo de cloro nem define a etiologia; considere o sódio e distúrbios associados.'
        : 'Sem limite de cloro válido, não se classifica hipercloremia absoluta.')
    if (Number.isFinite(lactato)) investigar.unshift(`Lactato informado: ${fmt(lactato)} mmol/L. Compare com a referência, tendência e condições da coleta; não confirma sepse nem exclui outras causas.`)
    if (Number.isFinite(cetonas)) investigar.unshift(`β-hidroxibutirato informado: ${fmt(cetonas)} mmol/L.${cetonas >= 3 ? ' Valor ≥3 apoia cetose significativa; confirmar os demais critérios e o contexto de cetoacidose.' : ' Valor abaixo de 3 não deve ser usado isoladamente para excluir quadro já em tratamento.'}`)
    grupos.push({ id: 'acidose-metabolica', titulo: `Acidose metabólica · ${elevado ? 'gap elevado' : naoElevado ? 'gap não elevado' : 'gap a esclarecer'}`, contexto, hipoteses, investigar, fontes: ['acidose', 'cetose'] })
  }
  if (tem('alcaloseMetabolica')) {
    const baixo = clUrina < 20, alto = clUrina > 20
    const contexto = !Number.isFinite(clUrina) ? 'Cloro urinário não informado: avaliar ambos os grupos. Cloro sérico não substitui o urinário.'
      : `Cloro urinário ${fmt(clUrina)} mmol/L: ${baixo ? 'favorece depleção de cloro (clororresponsiva)' : alto ? 'favorece perda renal persistente ou excesso mineralocorticoide (possível clororresistente)' : 'no ponto de corte; interpretação indeterminada'}. Diurético recente e reposição de cloro modificam o resultado.`
    const hipoteses: string[] = []
    if (!alto) hipoteses.push('Clororresponsiva: vômitos/aspiração gástrica, diurético já suspenso, depleção de volume/cloro ou fase pós-hipercápnica.')
    if (!baixo) hipoteses.push('Possível clororresistente: diurético em atividade; com hipertensão, excesso mineralocorticoide; sem hipertensão, considerar Bartter/Gitelman conforme contexto.')
    hipoteses.push('Carga de álcali/citrato com excreção renal reduzida; hipocalemia/hipomagnesemia podem manter a alcalose.')
    grupos.push({ id:'alcalose-metabolica', titulo:'Alcalose metabólica · resposta ao cloro a investigar', contexto, hipoteses,
      investigar:['Avaliar volemia, pressão arterial, K⁺, Mg²⁺, função renal, perdas gástricas e horário dos diuréticos. Medir/repetir cloro urinário se necessário.', 'Se hipertensão e suspeita mineralocorticoide persistirem, investigar renina/aldosterona considerando interferência de medicamentos e eletrólitos.'], fontes:['alcalose'] })
  }
  if (tem('acidoseRespiratoria')) grupos.push({ id:'acidose-respiratoria', titulo:'Acidose respiratória · aguda, crônica ou agudização', contexto:'As faixas de compensação orientam, mas uma coleta não define a duração. Comparar valores prévios e evolução clínica.',
    hipoteses:['Hipoventilação: obstrução/DPOC, depressão por sedativos/opioides, fraqueza neuromuscular ou hipoventilação da obesidade.', 'Em VM: ventilação alveolar insuficiente, maior espaço morto ou hipercapnia permissiva.'],
    investigar:['Rever frequência/esforço respiratório, consciência, fármacos, oxigenação e ventilação; comparar gasometrias anteriores e cronologia.'], fontes:['geral'] })
  if (tem('alcaloseRespiratoria')) grupos.push({ id:'alcalose-respiratoria', titulo:'Alcalose respiratória · aguda ou crônica a esclarecer', contexto:'Hiperventilação pode ser primária ou compensatória; cronicidade exige tempo de evolução e gasometrias anteriores.',
    hipoteses:['Hipoxemia, sepse, dor, febre, ansiedade, doença hepática, gestação, lesão do SNC ou salicilato; em VM, ventilação excessiva.'],
    investigar:['Avaliar oxigenação, sinais infecciosos, dor, medicamentos e ajustes ventilatórios. Investigar pneumonia/TEP ou lesão neurológica apenas conforme suspeita clínica.'], fontes:['geral'] })
  if (resultado.componentes.length > 1) grupos.push({ id:'misto', titulo:'Compensação ou componentes associados', contexto:'Investigue em conjunto; compensação não exclui uma segunda alteração.',
    hipoteses:[tem('acidoseMetabolica') && tem('alcaloseRespiratoria') ? 'Exemplos a avaliar: sepse com lactato e hiperventilação; intoxicação por salicilato.' : 'Exemplos a avaliar conforme os componentes: perdas gástricas/diuréticos com outra acidose; hipoventilação com acidose metabólica.'],
    investigar:['Confrontar compensação esperada, gap corrigido, perdas, fármacos e medidas seriadas. pH habitual não exclui distúrbio misto; as possibilidades não são mutuamente exclusivas.'], fontes:['geral'] })
  if (Number.isFinite(potassio) && grupos.length) avisos.push(`K⁺ informado: ${fmt(potassio)} mmol/L. Use a referência e o contexto renal/medicamentoso; o valor isolado não define acidose tubular ou causa de alcalose.`)
  if (!grupos.length) avisos.push('Sem padrão ácido-base claro pelos dados informados. A gasometria isolada não estabelece etiologia nem exclui doença; rever contexto e tendência se houver suspeita.')
  return { grupos, avisos }
}
