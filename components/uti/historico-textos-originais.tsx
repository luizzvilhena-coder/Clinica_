'use client'
import { useState } from 'react'
import type { SectionProps } from './types'
import { Clock } from 'lucide-react'
import type { ImportacaoOriginalP6 } from '@/lib/uti'

type Props=Partial<Pick<SectionProps, "s"|"update">> & { registros?:ImportacaoOriginalP6[]; onDelete?:(id:string)=>void; onUse?:(registro:ImportacaoOriginalP6)=>void }

export function HistoricoTextosOriginais({s,update,registros,onDelete,onUse}:Props){
 const [copia,setCopia]=useState<{id:string;mensagem:string}|null>(null)
 const acao="inline-flex min-h-8 items-center justify-center rounded border px-2 py-1 text-xs font-semibold disabled:opacity-50"
 async function copiar(item:ImportacaoOriginalP6){
  try{
   try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(item.texto.toLocaleUpperCase('pt-BR'))}catch{
    const campo=document.createElement("textarea"),anterior=document.activeElement as HTMLElement|null
    campo.value=item.texto.toLocaleUpperCase('pt-BR');campo.style.cssText="position:fixed;left:0;top:0;opacity:0;font-size:16px";document.body.appendChild(campo)
    try{campo.focus({preventScroll:true});campo.select();campo.setSelectionRange(0,campo.value.length);if(!document.execCommand("copy"))throw Error()}finally{campo.remove();anterior?.focus({preventScroll:true})}
   }
   setCopia({id:item.id,mensagem:"Texto completo copiado."})
  }catch{setCopia({id:item.id,mensagem:"Não foi possível copiar. Selecione o texto acima e copie."})}
 }
 const [enviado,setEnviado]=useState<string|null>(null)
 function enviar(registro:ImportacaoOriginalP6){
  if(!s||!update||!registro.texto.trim())return
  const dados=s as typeof s & {evolucaoRascunhoP6?:string;evolucoesEstruturadasP6?:{evolucao:string}[];evolucoesClinicasP6?:{texto:string}[]}
  const existente=dados.evolucaoRascunhoP6 ?? (dados.evolucoesEstruturadasP6?.at(-1)?.evolucao || dados.evolucoesClinicasP6?.at(-1)?.texto || '')
  if(existente.trim() && existente!==registro.texto && !window.confirm('Substituir a evolução médica atual deste leito pelo texto integral desta importação?'))return
  update(prev=>({...prev,evolucaoRascunhoP6:registro.texto}))
  setEnviado(registro.id)
 }
 const validos=(registros||[]).filter(item=>item&&typeof item.id==='string'&&typeof item.texto==='string')
 return <details className="mt-2 rounded-md border bg-background p-2">
  <summary className="cursor-pointer text-xs font-semibold"><Clock aria-hidden="true" className="p6-historico-icone"/>Textos originais importados ({validos.length})</summary>
  <p className="mt-2 text-xs text-muted-foreground">Cópia integral preservada como foi colada, inclusive observações e notas de rodapé. Excluir a cópia não desfaz informações clínicas já aplicadas.</p>
  {!validos.length&&<p className="mt-2 text-xs text-muted-foreground">Nenhuma importação integral arquivada para este paciente.</p>}
  <div className="mt-2 space-y-2">
   {[...validos].reverse().map(item=><details key={item.id} className="min-w-0 rounded border p-2">
    <summary className="cursor-pointer text-xs font-medium">Importação de {item.importadoEm&&!Number.isNaN(Date.parse(item.importadoEm))?new Date(item.importadoEm).toLocaleString('pt-BR',{timeZone:'America/Belem'}):'data não informada'} — ver texto completo</summary>
    <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded bg-muted/40 p-2 text-xs font-sans">{item.texto}</pre>
    <div className="mt-2 flex flex-wrap items-center gap-2" data-p6-acoes="linha">
     <button type="button" disabled={!item.texto.trim()||!s||!update} className={acao+" bg-primary text-primary-foreground"} onClick={()=>enviar(item)} data-p6-acao="principal">Enviar para evolução médica</button>
     {onUse&&<button type="button" className={acao+" bg-primary text-primary-foreground"} onClick={()=>onUse(item)} data-p6-acao="principal">Usar este texto na importação</button>}
     <button type="button" disabled={!item.texto} className={acao+" bg-primary text-primary-foreground"} onClick={()=>void copiar(item)} data-p6-acao="secundaria">Copiar</button>
     {onDelete&&<button type="button" className={acao+" border-red-500/50 text-red-600"} onClick={()=>onDelete(item.id)} data-p6-acao="perigo">Excluir</button>}
    </div>
    {enviado===item.id&&<p role="status" className="mt-1 text-xs">Texto aplicado à evolução deste leito.</p>}
    {copia?.id===item.id&&<p role="status" aria-live="polite" className="mt-1 text-xs">{copia.mensagem}</p>}
   </details>)}
  </div>
 </details>
}
