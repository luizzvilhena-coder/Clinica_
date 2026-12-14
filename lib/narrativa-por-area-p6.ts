import {evolucaoSalvaDoAutorP6} from './evolucao-por-autor-p6'
import {narrativaEvolucaoP6} from './narrativa-evolucao-p6'
import type {LeitoState} from './uti'

type Opcoes={s:LeitoState;data:string;profissional:string;premium:boolean;narrativaManual:string;permaneceAutomatica:boolean;permiteAutomatica:boolean}
const temConteudo=(texto:string)=>!!texto.replace(/[-•*\s]/g,'')
/** O modo normal nunca inicia texto automático nem recicla rascunhos como registros salvos. */
export function narrativaParaNovaEvolucaoP6({s,data,profissional,premium,narrativaManual,permaneceAutomatica,permiteAutomatica}:Opcoes){
 const salva=narrativaEvolucaoP6(evolucaoSalvaDoAutorP6(s,profissional,data).texto)
 if(!premium)return {narrativa:temConteudo(salva)?salva:'',automatica:false}
 if(!permaneceAutomatica&&temConteudo(narrativaManual))return {narrativa:narrativaManual,automatica:false}
 if(temConteudo(salva))return {narrativa:salva,automatica:false}
 return {narrativa:'',automatica:permiteAutomatica}
}
