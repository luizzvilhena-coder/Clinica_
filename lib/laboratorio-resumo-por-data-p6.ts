import {compararColetasLabP6,parseLabText,type LabSnapshot,type LabValues} from './lab-history'
import {valoresPadraoResumoLabP6} from './selecao-resumo-laboratorio-p6'
import {mesmoResultadoLabP6} from './valor-resultado-lab-p6'

/** Um resultado por exame e dia, sem alterar as coletas salvas. */
export function laboratorioResumoPorDataP6(coletas:LabSnapshot[],manual=false){
 const dias=new Map<string,LabSnapshot[]>()
 for(const item of coletas){
  const partes=item.partesColeta?.length?item.partesColeta:[item]
  for(const parte of partes){const grupo=dias.get(parte.date)||[];grupo.push(parte);dias.set(parte.date,grupo)}
 }
 return [...dias].sort(([a],[b])=>b.localeCompare(a)).map(([date,partes])=>{
  const values:LabValues={},anteriores:LabValues={}
  const horas=new Map<string,string>()
  const extras=new Set<string>()
  // Horas conhecidas primeiro. Em empates, conservar a ordem do histórico (mais novo primeiro).
  partes.sort((a,b)=>compararColetasLabP6(b,a))
  for(const parte of partes){
   const hora=parte.horaColeta||''
   const lidos=parte.values||{}
   const visiveis=manual?lidos:valoresPadraoResumoLabP6(Object.keys(lidos).length?lidos:parseLabText(parte.text||''))
   const {outrosExames,...campos}=visiveis
   for(const campo of Object.keys(campos) as (keyof typeof campos)[]){
    const raw=campos[campo]
    if(typeof raw!=='string'||!raw.trim())continue
    const valor=raw.trim()
    if(!values[campo]){
     values[campo]=valor
     horas.set(campo,hora)
    }else if(!anteriores[campo]){
     // Ignorar cópia da mesma medida. Duas coletas com horas distintas podem indicar estabilidade.
     if((!hora||hora===horas.get(campo))&&mesmoResultadoLabP6(campo,values[campo],valor))continue
     anteriores[campo]=valor
    }
   }
   for(const extra of outrosExames||[]){
    const chave=extra.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR').trim()
    if(!extra.valor.trim()||extras.has(chave))continue
    extras.add(chave)
    ;(values.outrosExames??=[]).push({nome:extra.nome,valor:extra.valor.trim()})
   }
  }
  // Vários horários no mesmo dia: só a data identifica o conjunto inteiro.
  const horaColeta=partes.every(p=>p.horaColeta===partes[0].horaColeta)?partes[0].horaColeta||'':''
  return {date,horaColeta,values,anteriores,partesColeta:partes}
 })
}
