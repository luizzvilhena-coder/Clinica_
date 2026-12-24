'use client'
import {montarPassagem,tituloPassagem} from './relatorio-plantao'
import type {Plantao} from '@/lib/leito-storage'
export function PassagemEditavelButton({plantao,hoje,hospital,setor,premium=false}:{plantao:Plantao;hoje:string;hospital:string;setor:string;premium?:boolean}){
 const abrir=async()=>{
  const tab=window.open('about:blank','_blank')
  if(!tab){alert('Permita abrir nova aba para editar a passagem.');return}
  try{
   const beds=await montarPassagem(hoje,setor,premium,true)
   if(!beds.length){tab.close();alert('Nenhum leito preenchido. A última edição salva foi preservada.');return}
   const chave='p6-passagem-semente-'+crypto.randomUUID()
   localStorage.setItem(chave,JSON.stringify({title:tituloPassagem(plantao,hoje,hospital,setor),beds,premium,setor,filename:'passagem-plantao-'+(plantao.data||hoje)+'-editada.pdf'}))
   tab.location.href='/passagem-editavel?nova=1&setor='+encodeURIComponent(setor)+'&semente='+encodeURIComponent(chave)
  }catch(erro){tab.close();alert(erro instanceof Error?erro.message:'Falha ao preparar a passagem editável. A última salva foi preservada.')}
 }
 return <button type="button" onClick={()=>void abrir()} className="flex h-11 items-center justify-center rounded-md border border-primary px-4 text-sm font-semibold text-primary" data-p6-acao="documento">Passagem editável → PDF</button>
}
