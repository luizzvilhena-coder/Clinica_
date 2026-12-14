import type {LeitoState} from './uti'
import {glasgowTotal} from './uti'
export type CamposExameP6={geral:string;neurologico:string;cardiovascular:string;respiratorio:string;abdominal:string;geniturinario:string;extremidades:string}
export const segmentosExameP6:{key:keyof CamposExameP6;label:string}[]=[
 {key:'geral',label:'Geral'},{key:'neurologico',label:'Neurológico'},{key:'cardiovascular',label:'AC'},{key:'respiratorio',label:'AP'},{key:'abdominal',label:'ABD'},{key:'geniturinario',label:'GU'},{key:'extremidades',label:'Extremidades'}
]
export const vazioExameP6=():CamposExameP6=>({geral:'',neurologico:'',cardiovascular:'',respiratorio:'',abdominal:'',geniturinario:'',extremidades:''})
export function modeloExameFisicoP6(s:LeitoState):CamposExameP6{
 const f=s.sexo==='Feminino',g=glasgowTotal(s)
 const glasgow=g!==null&&g>=3&&g<=15?'Glasgow '+g:'Glasgow'
 return {...vazioExameP6(),geral:'Regular estado geral, consciente e '+(f?'orientada':'orientado')+', '+glasgow+', afebril, '+(f?'anictérica, acianótica':'anictérico, acianótico')+'.',cardiovascular:'BCNF RCR 2T S/S.',respiratorio:'MV+ BAs SRA.',abdominal:'Abdome flácido, sem cicatrizes, normotenso, indolor à palpação superficial e profunda, sem visceromegalias palpáveis, sem sinais de abdome agudo.',extremidades:'Pulsos presentes e simétricos, sem edemas em extremidades.'}
}
export function textoExameFisicoP6(partes:Partial<CamposExameP6>){
 return segmentosExameP6.filter(seg=>partes[seg.key]?.trim()).map(seg=>seg.label.toUpperCase()+': '+partes[seg.key]!.trim()).join('\n')
}
export function lerExameFisicoP6(texto:string):CamposExameP6{
 const out=vazioExameP6(),aliases:Record<string,keyof CamposExameP6>={GERAL:'geral',NEURO:'neurologico',NEUROLOGICO:'neurologico',AC:'cardiovascular',CARDIOVASCULAR:'cardiovascular',AP:'respiratorio',RESPIRATORIO:'respiratorio',ABD:'abdominal',ABDOME:'abdominal',ABDOMINAL:'abdominal',GU:'geniturinario',GENITURINARIO:'geniturinario',EXT:'extremidades',EXTREMIDADES:'extremidades'}
 let campo:keyof CamposExameP6='geral'
 for(const linha of texto.replace(/\r\n?/g,'\n').split('\n')){
  const m=/^\s*(?:[-•*]\s*)?([^:]+):[ \t]*(.*)$/.exec(linha)
  const k=m?aliases[m[1].normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase()]:undefined
  if(k){campo=k;if(m![2].trim())out[campo]+=(out[campo]?'\n':'')+m![2].trim()}
  else if(linha.trim())out[campo]+=(out[campo]?'\n':'')+linha.trim()
 }
 return out
}
