import type {LeitoState} from './uti'
export function ausenciaSuporteTextoP6(s:LeitoState,topico:string,texto:string):LeitoState|null{
 const n=texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/^[-•*]\s*/,'').replace(/[.!]+$/,'').trim()
 const tipo=topico==='SEDACAO'?'sedo':topico==='DROGAS VASOATIVAS'?'dva':null
 if(!tipo)return null
 const ausente=/^(?:NAO|AUSENTE|NENHUM|SEM)$/.test(n)||(tipo==='dva'?/^(?:SEM|NAO (?:USA|UTILIZA|RECEBE|EM USO DE))\s+(?:DVA|DROGAS? VASOATIVAS?|VASOPRESSORES?)$/:/^(?:SEM|NAO (?:USA|UTILIZA|RECEBE|EM USO DE))\s+(?:SEDOANALGESIA|SEDACAO(?:\s*(?:E|\/)\s*ANALGESIA)?|SEDATIVOS?(?:\s*(?:E|\/)\s*ANALGESICOS?)?)$/).test(n)
 if(!ausente)return null
 return tipo==='dva'?{...s,dvaSim:false,confirmacoes:{...s.confirmacoes,dva:true}}:{...s,sedoSim:false,confirmacoes:{...s.confirmacoes,sedo:true}}
}
