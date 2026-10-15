'use client'
import { montarPassagem, tituloPassagem } from './relatorio-plantao'
import type { Plantao } from '@/lib/leito-storage'
export function PassagemEditavelButton({plantao,hoje,hospital,setor}:{plantao:Plantao;hoje:string;hospital:string;setor:string}){
 const abrir=()=>{
  const nova=window.open('','_blank');
  if(!nova){alert('Permita a abertura de uma nova aba para editar a passagem.');return}
  try{
   const beds=montarPassagem(hoje,setor)
   if(!beds.length){nova.close();alert('Nenhum leito preenchido.');return}
   const key='rm-passagem-editavel-'+(plantao.data||hoje)+'-'+(plantao.turno||'plantao')
   localStorage.setItem(key,JSON.stringify({title:tituloPassagem(plantao,hoje,hospital,setor),beds,filename:'passagem-plantao-'+(plantao.data||hoje)+'-editada.pdf'}))
   nova.location.href='/passagem-editavel?chave='+encodeURIComponent(key)
  }catch{nova.close();alert('Não foi possível preparar a passagem editável. Verifique o armazenamento do navegador.')}
 }
 return <button type="button" onClick={abrir} className="flex h-11 items-center justify-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary">Gerar passagem editável</button>
}
