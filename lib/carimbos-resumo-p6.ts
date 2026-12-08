import type {LeitoState} from './uti'
import {LAB_FIELDS} from './lab-history'

const camposLab=[...LAB_FIELDS.map(([key])=>key),'labHistory','outrosLaboratorios','labTexto','outrosLabs'] as readonly string[]
const camposVitais=[
 'fc','pa','fr','spo2','temp','glicemia','glicemiaValor','svdDebito','balanco',
 'fcMin','fcMax','pasMin','padMin','pasMax','padMax','spo2Min','spo2Max',
 'glicemiaMin','glicemiaMax','tempMin','tempMax','tempStatus','spo2Status',
 'febreSim','hipotermiaSim','p6ControlesHistorico','fotosSinaisVitais',
 'diureseSemSvd','diureseEnfermariaP6','diureseHoras','evac','evacUltima',
] as readonly string[]
const modificado=(antigo:LeitoState,novo:LeitoState,chaves:readonly string[])=>
 chaves.some(chave=>(antigo as unknown as Record<string,unknown>)[chave]!==
 (novo as unknown as Record<string,unknown>)[chave])
/** Stores the actual edit time for the two independent summary cards.
 * Historical examination date and edit date are different concepts. */
export function marcarAlteracoesResumoP6(antigo:LeitoState,novo:LeitoState,agora=new Date()):LeitoState{
 const laboratorio=modificado(antigo,novo,camposLab)
 const vitais=modificado(antigo,novo,camposVitais)||
   antigo.p6Integracoes?.diureseMl!==novo.p6Integracoes?.diureseMl||
   antigo.p6Integracoes?.diureseHoras!==novo.p6Integracoes?.diureseHoras
 if(!laboratorio&&!vitais)return novo
 const carimbo=agora.toISOString()
 return {...novo,datasUltimaAlteracaoTopicosP6:{
  ...(antigo.datasUltimaAlteracaoTopicosP6||{}),
  ...(laboratorio?{laboratorio:carimbo}:{}),
  ...(vitais?{vitais:carimbo}:{})
 }}
}
export function dataUltimaAlteracaoResumoP6(data?:string):string{
 if(!data||Number.isNaN(Date.parse(data)))return ''
 const iso=data.slice(0,10)
 return /^\d{4}-\d{2}-\d{2}$/.test(iso)?iso.split('-').reverse().join('/'): ''
}
