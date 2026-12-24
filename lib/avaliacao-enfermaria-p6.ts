import {glasgowTotal,type LeitoState} from './uti'

export const PADROES_RESPIRATORIOS_P6=[{value:'eupneico',label:'Eupneico'},{value:'taquipneico',label:'Taquipneico'},{value:'bradipneico',label:'Bradipneico'},{value:'dispneico',label:'Dispneico'},{value:'apneico',label:'Apneico'}]
export const ESTADOS_GERAIS_P6=[{value:'bom',label:'Bom estado geral'},{value:'regular',label:'Regular estado geral'},{value:'mau',label:'Mau estado geral'},{value:'grave',label:'Grave estado geral'},{value:'gravissimo',label:'Gravíssimo estado geral'}]

export const AVALIACAO_ENFERMARIA_P6={
 titulo:'Avaliação à beira-leito',
 oxigenio:'Oxigênio suplementar e padrão respiratório',
 neurologia:'Estado geral e avaliação neurológica',
}

type TopicoPesquisa={id:string;label:string;aliases?:string}
// Filtrar antes de buscar, inclusive nos atalhos e nas sugestões prioritárias.
export function topicosDoSetorP6(itens:readonly TopicoPesquisa[],setor:string){
 return itens.filter(({id})=>{
  if(setor==='Enfermaria'&&['4','6','9','21','saps3'].includes(id))return false
  return setor==='Pediatria'?id!=='saps3':id!=='pediatria'
 }).map(item=>{
  if(setor!=='Enfermaria')return item
  if(item.id==='2')return {...item,label:AVALIACAO_ENFERMARIA_P6.oxigenio,aliases:'o2 o₂ fluxo interface cateter nasal máscara inalante ventilatório'}
  if(item.id==='3')return {...item,label:AVALIACAO_ENFERMARIA_P6.neurologia,aliases:'glasgow neurologia descrição neurológica'}
  return item
 })
}

export function previaOxigenioEnfermariaP6(s:LeitoState){
 const padrao=PADROES_RESPIRATORIOS_P6.find(p=>p.value===s.padraoRespiratorioEnfermariaP6)?.label
 const via=s.o2Interface==='MNR'?'Máscara não reinalante':s.o2Interface==='tqt'?'Traqueostomia':s.o2Interface==='iot'?'Tubo orotraqueal':s.o2Interface
 const suporte=s.o2Sim
  ?[via||'O₂ suplementar',s.o2Litros?.trim()&&s.o2Litros+' L/min'].filter(Boolean).join(' · ')
  :s.confirmacoes?.o2?'Sem O₂ suplementar':''
 return [suporte,padrao].filter(Boolean).join(' · ')
}
export function previaNeuroEnfermariaP6(s:LeitoState){
 const estado=ESTADOS_GERAIS_P6.find(e=>e.value===s.estadoGeralP6)?.label||''
 const g=glasgowTotal(s)
 const neurologia=[g!==null&&'Glasgow '+g+(s.glasgowVerbal==='T'?'T':'/15'),s.neuroDescricao?.trim()].filter(Boolean).join(' · ')
 return {estado,neurologia}
}
