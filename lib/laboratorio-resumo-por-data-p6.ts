import type {LabSnapshot,LabValues} from './lab-history'
import {mesmoResultadoLabP6} from './valor-resultado-lab-p6'

/** Agrupamento exclusivo da apresentação. Os registros de origem não são alterados. */
export function laboratorioResumoPorDataP6(coletas:LabSnapshot[]):LabSnapshot[]{
 const dias=new Map<string,LabSnapshot[]>()
 for(const item of coletas){
  const partes=item.partesColeta?.length?item.partesColeta:[item]
  for(const parte of partes){const grupo=dias.get(parte.date)||[];grupo.push(parte);dias.set(parte.date,grupo)}
 }
 return [...dias].sort(([a],[b])=>b.localeCompare(a)).map(([date,partes])=>{
  const values:LabValues={}
  const campos=new Map<string,{valor:string;hora:string}[]>()
  const extras=new Map<string,{nome:string;valor:string;hora:string}[]>()
  for(const parte of partes){
   for(const [campo,raw] of Object.entries(parte.values||{})){
    if(campo==='outrosExames'||typeof raw!=='string'||!raw.trim())continue
    const lista=campos.get(campo)||[]
    if(!lista.some(x=>mesmoResultadoLabP6(campo,x.valor,raw)))lista.push({valor:raw.trim(),hora:parte.horaColeta||''})
    campos.set(campo,lista)
   }
   for(const extra of parte.values?.outrosExames||[]){
    const chave=extra.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR').trim()
    const lista=extras.get(chave)||[]
    if(extra.valor.trim()&&!lista.some(x=>mesmoResultadoLabP6('extra:'+chave,x.valor,extra.valor)))lista.push({...extra,hora:parte.horaColeta||''})
    extras.set(chave,lista)
   }
  }
  const juntar=(lista:{valor:string;hora:string}[])=>lista.map(x=>x.valor+(lista.length>1&&x.hora?' ('+x.hora+')':'')).join(' · ')
  for(const [campo,lista]of campos)Object.assign(values,{[campo]:juntar(lista)})
  if(extras.size)values.outrosExames=[...extras.values()].map(lista=>({nome:lista[0].nome,valor:juntar(lista)}))
  return {date,values,text:partes.map(x=>x.text).filter(Boolean).join('\n'),partesColeta:partes}
 })
}


