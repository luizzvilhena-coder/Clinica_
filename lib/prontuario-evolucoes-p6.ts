import type {LeitoState} from './uti'
import {historicoEvolucoesP6,historicoAdmissoesP6} from './historico-evolucoes-p6'
import {dataRegistroComparativoP6} from './texto-comparativo-p6'
/** Unifica apenas a apresentação; preserva IDs, textos e origem dos registros. */
export function evolucoesProntuarioP6(s:LeitoState){
 const ordem=(a:{data:string;salvoEm?:string},b:{data:string;salvoEm?:string})=>(a.salvoEm||a.data).localeCompare(b.salvoEm||b.data)
 return [...historicoAdmissoesP6(s).sort(ordem),...historicoEvolucoesP6(s).sort(ordem)].map((r,i)=>({...r,numero:i+1,titulo:i===0&&r.tipo==='admissao'?'Evolução inicial — importação':'Evolução '+(i+1)}))
}
export function filtrarEvolucoesP6(s:LeitoState,inicio='',fim=''){
 if(inicio&&fim&&inicio>fim)return []
 return evolucoesProntuarioP6(s).filter(r=>{const data=dataRegistroComparativoP6(r);return (!inicio||data>=inicio)&&(!fim||data<=fim)})
}
export function ultimaEvolucaoProntuarioP6(s:LeitoState){return evolucoesProntuarioP6(s).at(-1)}
