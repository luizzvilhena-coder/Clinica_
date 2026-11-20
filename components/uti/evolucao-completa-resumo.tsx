'use client'
import {useEffect,useRef,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {copiarCondutasPorColunas} from '@/lib/copiar-condutas-colunas'
export function EvolucaoCompletaResumo({s,numero,setor,profissional,somenteLeitura=false}:{s:LeitoState;numero:number;setor:string;profissional:string;somenteLeitura?:boolean}){
 const registro=s as LeitoState&{evolucaoRascunhoP6?:string;evolucoesEstruturadasP6?:{evolucao:string;salvoEm?:string;data:string}[];evolucoesClinicasP6?:{texto:string;data:string}[]}
 const salvas=[...(registro.evolucoesEstruturadasP6||[])].sort((a,b)=>(a.salvoEm||a.data).localeCompare(b.salvoEm||b.data))
 const origem=registro.evolucaoRascunhoP6||salvas.at(-1)?.evolucao||registro.evolucoesClinicasP6?.at(-1)?.texto||''
 const [texto,setTexto]=useState(origem),[excel,setExcel]=useState<string|null>(null),[aviso,setAviso]=useState(''),[salvando,setSalvando]=useState(false)
 const ref=useRef<HTMLTextAreaElement>(null),pendente=useRef<string|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),editado=useRef(false),montado=useRef(true)
 const identidade=identidadeCondutas(numero,setor,s)
 const enviar=(texto:string,salvar=false)=>window.dispatchEvent(new CustomEvent('uti:editar-evolucao-completa',{detail:{numero,setor,identidade,texto,salvar,profissional,concluir:(ok:boolean)=>{if(!montado.current)return;setSalvando(false);if(salvar)setAviso(ok?'Evolução salva no banco.':'Salvamento não confirmado. Mantenha esta janela aberta e tente novamente.')}}}))
 const flush=()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;if(pendente.current!==null){const valor=pendente.current;pendente.current=null;enviar(valor)}}
 useEffect(()=>{if(!editado.current)setTexto(origem)},[origem])
 useEffect(()=>{montado.current=true;const ocultar=()=>{if(document.visibilityState==='hidden')flush()};window.addEventListener('uti:flush-evolucao-completa',flush);window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',ocultar);return()=>{montado.current=false;flush();window.removeEventListener('uti:flush-evolucao-completa',flush);window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',ocultar)}},[identidade])
 return <section className="p6-evolucao-completa-resumo flex h-full min-h-0 flex-col gap-2 rounded-lg border bg-card p-2" aria-label="Evolução completa do leito">
 <header className="flex flex-wrap items-center justify-between gap-2"><strong>Evolução completa · Leito {numero}</strong><button type="button" disabled={somenteLeitura||salvando} className="rounded border bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50" onClick={()=>{flush();setSalvando(true);setAviso('Salvando…');enviar(texto,true)}}>{salvando?'Salvando…':'Salvar evolução'}</button></header>
 <textarea ref={ref} aria-label="Editar evolução completa no resumo" readOnly={somenteLeitura} className="min-h-0 w-full flex-1 resize-none rounded border bg-background p-2 text-sm leading-relaxed" value={texto} placeholder="Escreva a evolução completa, incluindo as condutas ao final." onChange={e=>{editado.current=true;setTexto(e.target.value);pendente.current=e.target.value;if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(flush,1200)}} onBlur={flush}/>
 <button type="button" className="rounded border px-3 py-2 font-semibold" onClick={()=>{const campo=ref.current;const selecao=campo?texto.slice(campo.selectionStart,campo.selectionEnd):'';setExcel(selecao);setAviso('')}}>Exportar para Excel</button>
 {excel!==null&&<div className="flex min-h-0 max-h-[45%] flex-col gap-2 rounded border p-2"><p className="text-xs">Revise o trecho selecionado ou cole as condutas. Cada linha será uma coluna da planilha.</p><textarea aria-label="Condutas para copiar ao Excel" className="min-h-20 flex-1 rounded border bg-background p-2 text-sm" value={excel} onChange={e=>setExcel(e.target.value)}/><div className="flex gap-2"><button type="button" className="rounded border px-2 py-1" disabled={!excel.trim()} onClick={()=>void copiarCondutasPorColunas(excel).then(()=>setAviso('Copiado por colunas.')).catch(()=>setAviso('Não foi possível copiar. Tente novamente.'))}>Copiar por colunas</button><button type="button" className="rounded border px-2 py-1" onClick={()=>setExcel(null)}>Fechar preparação</button></div></div>}
 {aviso&&<p role="status" className="text-xs">{aviso}</p>}
 </section>
}
