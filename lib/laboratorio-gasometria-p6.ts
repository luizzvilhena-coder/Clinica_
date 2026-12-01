import {separarLaboratoriosPorData,parseLabText,type LabImportBlock} from './lab-history'
import {separarGasometrias,atualizarGasometrias,type GasometriaImportada} from './gasometria'
import type {LeitoState} from './uti'
export type BlocoLabGasoP6=LabImportBlock&{gasometrias?:GasometriaImportada[]}
export function lerBlocoLabGasoP6(text:string,ano:number){
 const g=separarGasometrias(text,ano)
 return {values:parseLabText(g.restante),gasometrias:g.gasometrias}
}
export function separarLabGasoP6(text:string,ano:number):BlocoLabGasoP6[]{
 const {gasometrias,restante}=separarGasometrias(text,ano)
 const blocos:BlocoLabGasoP6[]=separarLaboratoriosPorData(restante,ano,true,true)
 for(const g of gasometrias){
  const b=g.data?blocos.find(x=>x.date===g.data):undefined
  if(b){b.text+='\n'+g.texto;b.gasometrias=[...(b.gasometrias||[]),g]}
  else blocos.push({id:crypto.randomUUID(),date:g.data,text:g.texto,values:{},gasometrias:[g]})
 }
 return blocos
}
export function temResultadosLabGasoP6(b:BlocoLabGasoP6){return Object.keys(b.values).length>0||!!b.gasometrias?.length}
export function datasLabGasoValidasP6(b:BlocoLabGasoP6){
 const d=new Date(b.date+'T00:00:00Z');return /^\d{4}-\d{2}-\d{2}$/.test(b.date)&&Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===b.date&&!b.gasometrias?.some(g=>g.data&&g.data!==b.date)
}
export function salvarLabGasoP6(s:LeitoState,blocos:BlocoLabGasoP6[]){
 let st=s
 for(const b of blocos){
  if(!datasLabGasoValidasP6(b)||!temResultadosLabGasoP6(b))continue
  if(Object.keys(b.values).length){
   const anterior=(st.labHistory||[]).find(x=>x.date===b.date)
   const extras=[...(anterior?.values.outrosExames||[]),...(b.values.outrosExames||[])]
   const outrosExames=[...new Map(extras.map(e=>[e.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase(),e])).values()]
   st={...st,labHistory:[...(st.labHistory||[]).filter(x=>x.date!==b.date),{date:b.date,text:[anterior?.text,b.text].filter(Boolean).join('\n'),values:{...anterior?.values,...b.values,...(outrosExames.length?{outrosExames}:{})}}].sort((a,b)=>a.date.localeCompare(b.date))}
  }
  st=atualizarGasometrias(st,(b.gasometrias||[]).map(g=>({...g,data:b.date})))
 }
 return st
}
export function labGasoSalvoP6(s:LeitoState,b:BlocoLabGasoP6){
 const lab=s.labHistory?.find(x=>x.date===b.date)
 return (!Object.keys(b.values).length||!!lab&&Object.entries(b.values).every(([k,v])=>k==='outrosExames'?(b.values.outrosExames||[]).every(e=>lab.values.outrosExames?.some(x=>x.nome===e.nome&&x.valor===e.valor)):lab.values[k as keyof typeof lab.values]===v))&&(b.gasometrias||[]).every(g=>s.gasometriasP6?.some(x=>x.data===b.date&&x.tipo===g.tipo&&JSON.stringify(x.valores)===JSON.stringify(g.valores)&&JSON.stringify(x.complementares)===JSON.stringify(g.complementares)))
}
