import {LAB_FIELDS,parseLabText,type LabSnapshot,type LabValues} from './lab-history'
import {valoresPadraoResumoLabP6} from './selecao-resumo-laboratorio-p6'
import {mesmoResultadoLabP6} from './valor-resultado-lab-p6'

export type LinhaHorarioLabP6={hora:string;exames:string[]}
type Medida={valor:string;hora:string}
const rotulos=new Map<string,string>(LAB_FIELDS.map(([campo,nome])=>[campo,nome]))

/** Agrupamento exclusivo da apresentação. Os registros de origem não são alterados. */
export function laboratorioResumoPorDataP6(coletas:LabSnapshot[],manual=false){
 const dias=new Map<string,LabSnapshot[]>()
 for(const item of coletas){
  const partes=item.partesColeta?.length?item.partesColeta:[item]
  for(const parte of partes){const grupo=dias.get(parte.date)||[];grupo.push(parte);dias.set(parte.date,grupo)}
 }
 return [...dias].sort(([a],[b])=>b.localeCompare(a)).map(([date,partes])=>{
  const values:LabValues={}
  const campos=new Map<string,{nome:string;medidas:Medida[]}>()
  function incluir(campo:string,nome:string,raw:string,hora:string){
   const valor=raw.trim()
   if(!valor)return
   const grupo=campos.get(campo)??{nome,medidas:[] as Medida[]}
   if(!grupo.medidas.some(m=>m.hora===hora&&mesmoResultadoLabP6(campo,m.valor,valor)))grupo.medidas.push({valor,hora})
   campos.set(campo,grupo)
  }
  for(const parte of partes){
   const hora=parte.horaColeta?.trim()||''
   const lidos=parte.values||{}
   const visiveis=manual?lidos:valoresPadraoResumoLabP6(Object.keys(lidos).length?lidos:parseLabText(parte.text||''))
   for(const [campo,raw] of Object.entries(visiveis)){
    if(typeof raw==='string')incluir(campo,rotulos.get(campo)||'',raw,hora)
   }
   for(const extra of visiveis.outrosExames||[]){
    const chave=extra.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR').trim()
    incluir('extra:'+chave,extra.nome,extra.valor,hora)
   }
  }
  // Só abrir linhas por horário se o mesmo exame tiver resultados diferentes.
  // Um valor sem hora nunca recebe a hora de outra coleta ou a de liberação.
  const porHora=new Map<string,string[]>()
  for(const [campo,{nome,medidas}] of campos){
   const valor=medidas[0].valor
   if(medidas.every(m=>mesmoResultadoLabP6(campo,m.valor,valor))){
    if(campo.startsWith('extra:'))(values.outrosExames??=[]).push({nome,valor})
    else Object.assign(values,{[campo]:valor})
    continue
   }
   for(const medida of medidas){
    if(!medida.hora&&medidas.some(m=>m.hora&&mesmoResultadoLabP6(campo,m.valor,medida.valor)))continue
    const itens=porHora.get(medida.hora)||[]
    itens.push(nome&&campo!=='sorologias'?nome+' '+medida.valor:medida.valor)
    porHora.set(medida.hora,itens)
   }
  }
  const porHorario:LinhaHorarioLabP6[]=[...porHora].sort(([a],[b])=>b.localeCompare(a))
   .map(([hora,exames])=>({hora:hora||'Sem horário',exames}))
  return {date,values,porHorario,partesColeta:partes}
 })
}
