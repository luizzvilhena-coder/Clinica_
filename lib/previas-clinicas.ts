import {linhasDietaHidratacao,textoSolucaoPrescricaoP6} from './dieta-hidratacao'
import {resumoAntibioticoP6} from './antibiotico-resumo-p6'
import { chaveGasometriaP6, separarGasometrias, type TipoGasometria } from './gasometria'
import { parseLabText } from './lab-history'
import type { LeitoState } from './uti'

const camposGasometria = [
  ['ph', 'pH', 'ph'],
  ['pco2', 'PCO₂', 'pco2'],
  ['po2', 'PO₂', 'po2'],
  ['hco3', 'HCO₃⁻', 'bicarbonato'],
  ['be', 'BE', 'baseExcess'],
] as const

type Coleta = { data: string; tipo?: TipoGasometria; valores: Partial<LeitoState['gaso']> }

function formatarData(data?: string) {
  return data?.replace(/^(\d{4})-(\d{2})-(\d{2}).*$/, '$3/$2/$1') || ''
}

export function previaGasometria(s?: LeitoState) {
  if (!s) return ''
  const laboratorios = (s.labHistory || []).filter(lab => lab?.date).sort((a,b) => b.date.localeCompare(a.date))
  const coletas: Coleta[] = []
  for (const coleta of [...(s.gasometriasP6 || [])].reverse()) coletas.push(coleta)
  if (s.gaso) coletas.push({ data: s.gasometriaAtualP6?.data || '', tipo: s.gasometriaAtualP6?.tipo, valores: s.gaso })
  for (const lab of laboratorios) {
    const gasometrias = separarGasometrias(lab.text || '', Number(lab.date.slice(0,4)) || undefined).gasometrias
    if(gasometrias.length){
      for (const coleta of gasometrias.reverse()){
        const registro={...coleta,data:coleta.data||lab.date}
        if(!s.gasometriasExcluidasP6?.[chaveGasometriaP6(registro)])coletas.push(registro)
      }
      continue
    }
    const valoresLab = { ...parseLabText(lab.text || ''), ...lab.values }
    // Bicarbonato isolado também pode pertencer à bioquímica.
    if (!(valoresLab.ph || valoresLab.pco2 || valoresLab.po2 || valoresLab.baseExcess)) continue
    const registro={
      data: lab.date,
      valores: Object.fromEntries(camposGasometria.map(([campo,,chave]) => [campo,valoresLab[chave]])),
    }
    if(!s.gasometriasExcluidasP6?.[chaveGasometriaP6(registro)])coletas.push(registro)
  }
  const comValores = (coleta: Coleta) => camposGasometria.some(([campo]) => coleta.valores?.[campo]?.trim())
  const candidatas = coletas.filter(comValores)
  const ultimaDataLab = laboratorios[0]?.date
  const escolhida = (ultimaDataLab && candidatas.find(coleta => coleta.data === ultimaDataLab))
    || candidatas.sort((a,b) => b.data.localeCompare(a.data))[0]
  if (!escolhida) return ''
  const medidas = camposGasometria.flatMap(([campo,rotulo]) => {
    const valor = escolhida.valores[campo]?.trim()
    return valor ? [rotulo + ' ' + valor] : []
  })
  return [formatarData(escolhida.data), escolhida.tipo, ...medidas].filter(Boolean).join(' · ')
}

export function previasEspecialistas(s: LeitoState) {
  const legadas = Object.entries(s.avaliacaoPreviaEspecialistas || {})
    .filter(([,avaliado]) => avaliado)
    .map(([especialidade]) => ({ especialidade, data: s.avaliacaoPreviaDetalhes?.[especialidade]?.data }))
  const registros = [...(s.avaliacoesEspecialistasP6 || []), ...legadas]
    .filter(registro => registro.especialidade?.trim())
    .sort((a,b) => chaveData(b.data).localeCompare(chaveData(a.data)))
  const unicas = new Map<string,string>()
  for (const { especialidade, data } of registros) {
    const nome = especialidade.trim().replace(/\s+/g, ' ')
    const chave = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
    if (!unicas.has(chave)) unicas.set(chave, [nome, formatarData(data)].filter(Boolean).join(' — '))
  }
  return [...unicas.values()]
}

function chaveData(data = '') {
  return data.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, '$3-$2-$1')
}

export function previaDieta(s: LeitoState) {
  const linhas=linhasDietaHidratacao(s),dieta=linhas.find(x=>/^Dieta\b/i.test(x))||''
  const texto = (v?: string) => String(v ?? '').trim()
  const venosa = (solucao?: string, volume?: string, vazao?: string) => [
    texto(solucao),
    texto(volume) ? texto(volume) + ' mL em 24 horas' : texto(vazao) ? texto(vazao) + ' mL/h' : '',
  ].filter(Boolean).join(' · ')
  const oral = (solucao?: string, dose?: string, intervalo?: string) => [
    texto(solucao),
    texto(dose) ? texto(dose) + ' mL' : '',
    texto(intervalo) ? 'de ' + texto(intervalo) + ' em ' + texto(intervalo) + ' horas' : '',
  ].filter(Boolean).join(' · ')
  const hidratacao = s.hidroVia === 'ambas'
    ? [venosa(s.hidroVenosaSol, s.hidroVenosaVol, s.hidroVenosaMlH), oral(s.hidroOralSol, s.hidroOralDoseMl, s.hidroOralIntervaloH)].join(' + ')
    : s.hidroVia === 'venosa' ? venosa(s.hidroSol, s.hidroVol, s.hidroMlH)
    : s.hidroVia === 'oral_gavagem' ? oral(s.hidroSol, s.hidroDoseMl, s.hidroIntervaloH) : ''
  return [dieta, hidratacao,linhas.find(x=>/^Hidratação: Restrição/i.test(x))||''].filter(Boolean).map(textoSolucaoPrescricaoP6)
}

export function previaProfilaxias(s: LeitoState) {
  return [s.tevSim ? 'TEV +' : 'TEV ×', s.lamgSim ? 'LAMG +' : 'LAMG ×']
}

export function previaAntibioticosAtuais(s: LeitoState,hoje?:string) {
  if (s.confirmacoes?.atb && !s.atbSim) return []
  return (s.atbs || []).flatMap(item => {
    const nome = item.nome?.split(' — ')[0].trim()
    return nome ? [resumoAntibioticoP6(s,item,hoje)] : []
  })
}
