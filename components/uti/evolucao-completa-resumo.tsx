'use client'
import {useEffect,useRef,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {ExportarCondutaResumo} from './exportar-conduta-resumo'
export function EvolucaoCompletaResumo({s,numero,setor,profissional,somenteLeitura=false,permitirExportar=true}:{s:LeitoState;numero:number;setor:string;profissional:string;somenteLeitura?:boolean;permitirExportar?:boolean}){
 const registro=s as LeitoState&{evolucaoRascunhoP6?:string;evolucoesEstruturadasP6?:{evolucao:string;salvoEm?:string;data:string}[];evolucoesClinicasP6?:{texto:string;data:string}[]}
 const salvas=[...(registro.evolucoesEstruturadasP6||[])].sort((a,b)=>(a.salvoEm||a.data).localeCompare(b.salvoEm||b.data))
 const origem=typeof registro.evolucaoRascunhoP6==='string'?registro.evolucaoRascunhoP6:(salvas.at(-1)?.evolucao||registro.evolucoesClinicasP6?.at(-1)?.texto||'')
 const [texto,setTexto]=useState(origem),[excel,setExcel]=useState<string|null>(null),[aviso,setAviso]=useState(''),[salvando,setSalvando]=useState(false)
 const ref=useRef<HTMLTextAreaElement>(null),pendente=useRef<string|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),editado=useRef(false),montado=useRef(true)
 const identidade=identidadeCondutas(numero,setor,s)
 const enviar=(texto:string,salvar=false)=>window.dispatchEvent(new CustomEvent('uti:editar-evolucao-completa',{detail:{numero,setor,identidade,texto,salvar,profissional,concluir:(ok:boolean)=>{if(!montado.current)return;setSalvando(false);if(salvar)setAviso(ok?'Evolução salva no banco.':'Salvamento não confirmado. Mantenha esta janela aberta e tente novamente.')}}}))
 const flush=()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;if(pendente.current!==null){const valor=pendente.current;pendente.current=null;enviar(valor)}window.dispatchEvent(new CustomEvent('uti:sincronizar-resumo',{detail:{numero,setor,identidade}}))}
 useEffect(()=>{if(pendente.current===null)setTexto(origem)},[origem])
 useEffect(()=>{montado.current=true;const ocultar=()=>{if(document.visibilityState==='hidden')flush()};window.addEventListener('uti:flush-evolucao-completa',flush);window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',ocultar);return()=>{montado.current=false;flush();window.removeEventListener('uti:flush-evolucao-completa',flush);window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',ocultar)}},[identidade])
 return <section className="p6-evolucao-completa-resumo flex h-full min-h-0 flex-col gap-2 rounded-lg border bg-card p-2" aria-label="Evolução do leito">
 <header className="flex flex-wrap items-center justify-between gap-2"><strong>Evolução · Leito {numero}</strong><span className="text-xs">Salvamento automático</span><button type="button" disabled={somenteLeitura||salvando} className="rounded border bg-primary px-2 py-1 text-primary-foreground" onClick={()=>{flush();setSalvando(true);setAviso('Salvando…');enviar(texto,true)}}>{salvando?'Salvando…':'Salvar'}</button></header>
 <textarea ref={ref} aria-label="Editar evolução completa no resumo" readOnly={somenteLeitura} className="min-h-0 w-full flex-1 resize-none rounded border bg-background p-2 text-sm leading-relaxed" value={texto} placeholder="Escreva a evolução, incluindo as condutas ao final." onChange={e=>{editado.current=true;setAviso('Sincronização automática');setTexto(e.target.value);enviar(e.target.value)}} onBlur={flush}/>
 {permitirExportar&&excel===null&&<button type="button" className="p6-exportar-abrir rounded border px-1 py-0.5 font-semibold" onClick={()=>{const campo=ref.current;const selecao=campo?texto.slice(campo.selectionStart,campo.selectionEnd):'';setExcel(selecao);setAviso('')}}>Exportar conduta / Excel</button>}
 {permitirExportar&&excel!==null&&<div className="p6-exportar-conduta-area min-h-0 overflow-hidden"><ExportarCondutaResumo key={identidade+excel} s={s} numero={numero} setor={setor} inicial={excel} somenteLeitura={somenteLeitura} onClose={()=>setExcel(null)}/></div>}
 {aviso&&<p role="status" className="text-xs">{aviso}</p>}
 </section>
}


