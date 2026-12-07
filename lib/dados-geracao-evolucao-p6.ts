import type {LeitoState} from './uti'
import {identidadeCondutas} from './identidade-condutas'

export type PedidoDadosGeracaoP6={numero:number;setor:string;identidade:string;recebido:()=>void;concluir:(dados?:LeitoState,erro?:string)=>void}

/** O editor do leito confirma a gravação antes de entregar o snapshot ao gerador. */
export function dadosConfirmadosGeracaoP6(numero:number,setor:string,identidade:string):Promise<LeitoState>{
 return new Promise((resolve,reject)=>{
  let recebido=false,encerrado=false
  const concluir=(dados?:LeitoState,erro?:string)=>{
   if(encerrado)return
   encerrado=true;clearTimeout(timer)
   if(dados&&identidadeCondutas(numero,setor,dados)===identidade)resolve(dados)
   else reject(new Error(erro||'Não foi possível confirmar os dados atuais deste paciente. A evolução foi mantida; confirme o salvamento e tente novamente.'))
  }
  const timer=setTimeout(()=>concluir(undefined,'O salvamento ainda não foi confirmado. A evolução foi mantida; aguarde e tente novamente.'),22000)
  const detail:PedidoDadosGeracaoP6={numero,setor,identidade,recebido:()=>{recebido=true},concluir}
  window.dispatchEvent(new CustomEvent('uti:preparar-geracao-evolucao',{detail}))
  if(!recebido)concluir(undefined,'Editor do leito indisponível. A evolução foi mantida; reabra o leito e tente novamente.')
 })
}
