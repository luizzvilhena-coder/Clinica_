import type {LeitoState} from './uti'
import {identidadeCondutas} from './identidade-condutas'

export type PedidoDadosGeracaoP6={numero:number;setor:string;identidade:string;recebido:()=>void;concluir:(dados?:LeitoState,erro?:string)=>void}

/** Reads the current local chart. Network persistence is independent of generation. */
export function dadosConfirmadosGeracaoP6(numero:number,setor:string,identidade:string,local?:LeitoState):Promise<LeitoState>{
 return new Promise((resolve,reject)=>{
  let recebido=false,encerrado=false
  const concluir=(dados?:LeitoState,erro?:string)=>{
   if(encerrado)return
   encerrado=true;clearTimeout(timer)
   if(dados&&identidadeCondutas(numero,setor,dados)===identidade)resolve(dados)
   else reject(new Error(erro||'Não foi possível ler os dados atuais deste paciente. O texto foi preservado.'))
  }
  const timer=setTimeout(()=>concluir(local,'Não foi possível ler os dados locais deste paciente. O texto foi preservado.'),250)
  const detail:PedidoDadosGeracaoP6={numero,setor,identidade,recebido:()=>{recebido=true},concluir}
  window.dispatchEvent(new CustomEvent('uti:preparar-geracao-evolucao',{detail}))
  if(!recebido)concluir(local,'Editor do leito indisponível e sem dados locais deste paciente. O texto foi preservado.')
 })
}
