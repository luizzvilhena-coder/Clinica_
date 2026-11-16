'use client'
import {montarPassagem,tituloPassagem} from './relatorio-plantao'
import type {Plantao} from '@/lib/leito-storage'
export function PassagemEditavelButton({plantao,hoje,hospital,setor,premium=false}:{plantao:Plantao;hoje:string;hospital:string;setor:string;premium?:boolean}){
 const abrir=async()=>{const tab=window.open('','_blank');if(!tab){alert('Permita abrir nova aba.');return}
 try{const beds=await montarPassagem(hoje,setor,premium,true);if(!beds.length){tab.close();alert('Nenhum leito preenchido.');return}
 const key='p6-passagem-editavel-'+(plantao.data||hoje)+'-'+(plantao.turno||'plantao')
 localStorage.setItem(key,JSON.stringify({title:tituloPassagem(plantao,hoje,hospital,setor),beds,premium,filename:'passagem-plantao-'+(plantao.data||hoje)+'-editada.pdf'}))
 tab.location.href='/passagem-editavel?chave='+encodeURIComponent(key)
 }catch{tab.close();alert('Falha ao preparar passagem editável.')}}
 return <button type="button" onClick={abrir} className="flex h-11 items-center justify-center rounded-md border border-primary px-4 text-sm font-semibold text-primary">Passagem editável → PDF</button>
}
