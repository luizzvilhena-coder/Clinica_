import {rotaSetor} from './setores-p6'
import {invalidarLeitosEmLoteP6,sincronizacaoEmPausaP6} from './leitura-leitos-em-lote-p6'

export function acompanharGravacoesP6(setor:string){
 if(typeof EventSource==='undefined')return
 let conexao:EventSource|undefined,timer:number|undefined
 const conferir=()=>{
  timer=undefined
  if(document.visibilityState!=='visible')return
  if(sincronizacaoEmPausaP6()){timer=window.setTimeout(conferir,250);return}
  invalidarLeitosEmLoteP6()
  window.dispatchEvent(new CustomEvent('uti:reler-setor',{detail:setor}))
 }
 const fechar=()=>{
  window.clearTimeout(timer)
  timer=undefined
  conexao?.close()
  conexao=undefined
 }
 const iniciar=()=>{
  if(document.visibilityState!=='visible'){fechar();return}
  if(conexao&&conexao.readyState!==EventSource.CLOSED)return
  try{
   conexao=new EventSource(rotaSetor('/api/leito/avisos',setor))
   conexao.onmessage=e=>{
    if(e.data==='reler'&&timer===undefined)timer=window.setTimeout(conferir,80)
   }
  }catch{fechar()}
 }
 iniciar()
 document.addEventListener('visibilitychange',iniciar)
 window.addEventListener('online',iniciar)
 window.addEventListener('pagehide',fechar)
 window.addEventListener('pageshow',iniciar)
 return ()=>{
  fechar()
  document.removeEventListener('visibilitychange',iniciar)
  window.removeEventListener('online',iniciar)
  window.removeEventListener('pagehide',fechar)
  window.removeEventListener('pageshow',iniciar)
 }
}
