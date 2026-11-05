'use client'
import {montarPassagem,tituloPassagem} from './relatorio-plantao'
import type {Plantao} from '@/lib/leito-storage'
import type {LeitoState} from '@/lib/uti'

export function PassagemEditavelButton({plantao,hoje,hospital,setor,premium=false,states}:{
  plantao:Plantao;hoje:string;hospital:string;setor:string;premium?:boolean;states?:Record<number,LeitoState>
}){
 const abrir=(nova:boolean)=>{
  const tab=window.open('','_blank')
  if(!tab){alert('Permita abrir uma nova aba para a passagem editável.');return}
  try{
   const beds=montarPassagem(hoje,setor,premium,states)
   const documento={title:tituloPassagem(plantao,hoje,hospital,setor),beds,premium,filename:'passagem-plantao-'+(plantao.data||hoje)+'-editada.pdf'}
   // Semente apenas para primeira passagem ou criação explícita. Nunca substitui a versão do banco.
   const chave='p6-passagem-semente-'+Date.now()+'-'+Math.random().toString(36).slice(2)
   localStorage.setItem(chave,JSON.stringify(documento))
   tab.location.href='/passagem-editavel?semente='+encodeURIComponent(chave)+(nova?'&nova=1':'')
  }catch{tab.close();alert('Falha ao preparar a passagem editável.')}
 }
 return <div className="flex flex-wrap gap-2">
  <button type="button" onClick={()=>abrir(false)} className="flex min-h-11 flex-1 items-center justify-center rounded-md border border-primary px-3 py-2 text-sm font-semibold text-primary">Passagem editável → PDF (última salva)</button>
  <button type="button" onClick={()=>{if(window.confirm('Criar uma NOVA passagem a partir dos tópicos atuais? A última será arquivada e poderá ser restaurada.'))abrir(true)}} className="min-h-11 rounded-md border px-3 py-2 text-xs font-bold">Gerar nova passagem</button>
 </div>
}
