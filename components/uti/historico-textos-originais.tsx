'use client'
import { useState } from 'react'
import type { SectionProps } from './types'
import { Clock } from 'lucide-react'
import type { ImportacaoOriginalP6 } from '@/lib/uti'

type Props=Pick<SectionProps, "s"|"update"> & { registros?:ImportacaoOriginalP6[]; onDelete?:(id:string)=>void; onUse?:(registro:ImportacaoOriginalP6)=>void }

export function HistoricoTextosOriginais({s,update,registros,onDelete,onUse}:Props){
 const [enviado,setEnviado]=useState<string|null>(null)
 function enviar(registro:ImportacaoOriginalP6){
  if(!registro.texto.trim())return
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
    <button type="button" disabled={!item.texto.trim()} className="mt-2 mr-2 rounded bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground" onClick={()=>enviar(item)}>Enviar para evolução médica</button>
    {enviado===item.id&&<span role="status" className="text-xs">Texto aplicado à evolução deste leito.</span>}
    {onUse&&<button type="button" className="mt-2 mr-2 rounded bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground" onClick={()=>onUse(item)}>Usar este texto na importação</button>}
    {onDelete&&<button type="button" className="mt-2 rounded border border-red-500/50 px-2 py-1 text-xs text-red-600" onClick={()=>onDelete(item.id)}>Excluir esta importação do histórico</button>}
   </details>)}
  </div>
 </details>
}
