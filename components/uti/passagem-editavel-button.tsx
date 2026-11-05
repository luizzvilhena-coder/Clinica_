'use client'
import {montarPassagem,tituloPassagem} from './relatorio-plantao'
import type {Plantao} from '@/lib/leito-storage'
import type {LeitoState} from '@/lib/uti'

export function PassagemEditavelButton({plantao,hoje,hospital,setor,premium=false,states}:{
 plantao:Plantao;hoje:string;hospital:string;setor:string;premium?:boolean;states?:Record<number,LeitoState>
}){
 const abrir=(nova:boolean)=>{
  // Abrir no clique (evita bloqueadores de pop-up); em nenhuma hipótese fechar a aba automaticamente.
  const tab=window.open('/passagem-editavel?carregando=1','_blank')
  if(!tab){alert('O navegador bloqueou a nova aba. Permita pop-ups para abrir a passagem editável.');return}
  try{
   const beds=montarPassagem(hoje,setor,premium,states)
   // Sem conteúdo novo? Ainda assim a última versão salva deve abrir.
   if(nova&&!beds.length)throw Error('Não há dados de pacientes suficientes para montar uma nova passagem. A última salva não foi alterada.')
   const documento={
    title:tituloPassagem(plantao,hoje,hospital,setor),beds,premium,
    filename:'passagem-plantao-'+(plantao.data||hoje)+'-editada.pdf'
   }
   const chave='p6-passagem-semente-'+Date.now()+'-'+Math.random().toString(36).slice(2)
   localStorage.setItem(chave,JSON.stringify(documento))
   tab.location.replace('/passagem-editavel?semente='+encodeURIComponent(chave)+(nova?'&nova=1':''))
  }catch(e){
   const mensagem=e instanceof Error?e.message:'Falha ao preparar a passagem'
   // A última pode sempre ser lida diretamente do banco sem gerar uma nova tabela.
   tab.location.replace('/passagem-editavel'+(nova?'?erro='+encodeURIComponent(mensagem):''))
  }
 }
 return <div className="flex flex-wrap gap-2">
  <button type="button" onClick={()=>abrir(false)} className="flex min-h-11 flex-1 items-center justify-center rounded-md border border-primary px-3 py-2 text-sm font-semibold text-primary">Passagem editável → PDF (última salva)</button>
  <button type="button" onClick={()=>{if(window.confirm('Criar uma NOVA passagem a partir dos tópicos atuais? A última será arquivada e poderá ser restaurada.'))abrir(true)}} className="min-h-11 rounded-md border px-3 py-2 text-xs font-bold">Gerar nova passagem</button>
 </div>
}
