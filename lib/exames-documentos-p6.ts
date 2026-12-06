import type {LeitoState} from './uti'
import {LAB_FIELDS,currentLab,type LabField,type LabValues} from './lab-history'
export type FonteExameDocumentoP6={campo:LabField;nome:string;valor:string;data:string}
/** Último resultado não vazio de cada exame. Exclusivo de documentos: não altera cálculos clínicos. */
export function ultimosExamesDocumentoP6(s:LeitoState){
 const valores:LabValues={},fontes:FonteExameDocumentoP6[]=[],historico=[...(s.labHistory||[])].sort((a,b)=>b.date.localeCompare(a.date)),legado=currentLab(s)
 for(const [campo,nome] of LAB_FIELDS){
  const encontrado=historico.find(r=>typeof r.values[campo]==='string'&&r.values[campo]!.trim())
  const valor=encontrado?.values[campo]||legado[campo]
  if(valor?.trim()){valores[campo]=valor;fontes.push({campo,nome,valor,data:encontrado?.date||''})}
 }
 return {valores,fontes}
}
export function resumoExamesDocumentoP6(s:LeitoState){return ultimosExamesDocumentoP6(s).fontes.map(f=>f.nome+' '+f.valor+' ('+(f.data?f.data.split('-').reverse().join('/'):'data não registrada')+')').join(' | ')}
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\(quadrinho\)/g,'').trim()
/** Somente campos de medida inequívocos; resultados codificados/diagnósticos não são inferidos. */
export function examesCamposDocumentoP6(s:LeitoState,campos:{key?:string;name?:string;label?:string;mark?:boolean;square?:boolean;comb?:number;numeric?:boolean;kind?:string;cells?:unknown[]}[]){
 const {valores}=ultimosExamesDocumentoP6(s),saida:Record<string,string>={}
 const aliases:Record<string,LabField>={hemoglobina:'hb',hematocrito:'ht','contagem de plaquetas':'plaquetas',creatinina:'creat',glicemia:'glicose',sodio:'sodio',potassio:'potassio',fibrinogenio:'fibrinogenio',inr:'inr',tp:'tp',ttpa:'ttpa'}
 for(const f of campos){const key=f.key||f.name||'',label=normal(f.label||''),campo=(LAB_FIELDS.find(([k])=>normal(key)===normal(k))?.[0]||aliases[label]),v=campo&&valores[campo]
  if(!key||!v||f.mark||['check','radio','select'].includes(f.kind||''))continue
  const n=f.comb||f.cells?.length||0
  if((f.square||f.numeric||n>0)&&(!/^\d+$/.test(v)||n<=1||v.length>n))continue
  saida[key]=v
 }
 return saida
}
