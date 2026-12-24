'use client'
import { createContext, useContext, useState, type ReactNode } from 'react'
import type { LeitoState } from '@/lib/uti'
import { identidadeCondutas } from '@/lib/identidade-condutas'

export type AvaliacaoSalva={id:string;nome:string;realizadoEm:string;resultado:string;entradas:Record<string,string>|string[]}
type Dados=LeitoState&{avaliacoesInstrumentosP6?:AvaliacaoSalva[]}
type Contexto={dados:Dados;numero:number;setor:string;somenteLeitura?:boolean;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento?:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>}
const Context=createContext<Contexto|null>(null)
export function HistoricoInstrumentosProvider({children,...props}:Contexto&{children:ReactNode}){return <Context.Provider value={props}>{children}</Context.Provider>}
export function incluirAvaliacao(atual:Dados,numero:number,setor:string,identidade:string,registro:AvaliacaoSalva):Dados{
 if(identidadeCondutas(numero,setor,atual)!==identidade)return atual
 const anteriores=atual.avaliacoesInstrumentosP6||[]
 if(anteriores.some(item=>item.id===registro.id))return atual
 return {...atual,avaliacoesInstrumentosP6:[...anteriores,registro]}
}
export function useRegistroInstrumento(nome:string){
 const contexto=useContext(Context)
 const historico=(contexto?.dados.avaliacoesInstrumentosP6||[]).filter(item=>item.nome===nome)
 return {nome,contexto,historico,ultimo:historico.at(-1)}
}
const data=(iso:string)=>new Date(iso).toLocaleString('pt-BR')
export function SalvarInstrumento({registro,resultado,entradas,valido}:{registro:ReturnType<typeof useRegistroInstrumento>;resultado:string;entradas:AvaliacaoSalva['entradas'];valido:boolean}){
 const [salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 const ctx=registro.contexto
 const salvar=async()=>{
  if(!ctx||!valido||ctx.somenteLeitura||salvando)return
  const identidade=identidadeCondutas(ctx.numero,ctx.setor,ctx.dados)
  const item:AvaliacaoSalva={id:crypto.randomUUID(),nome:registro.nome,realizadoEm:new Date().toISOString(),resultado,entradas:JSON.parse(JSON.stringify(entradas))}
  setSalvando(true);setAviso('Salvando…')
  ctx.update(atual=>incluirAvaliacao(atual,ctx.numero,ctx.setor,identidade,item))
  try{
   const ok=await ctx.confirmarSalvamento?.(atual=>identidadeCondutas(ctx.numero,ctx.setor,atual)===identidade&&Boolean((atual as Dados).avaliacoesInstrumentosP6?.some(r=>r.id===item.id&&r.resultado===resultado)))
   setAviso(ok?'Resultado salvo no banco.':'Resultado guardado no leito; a confirmação no banco ainda está pendente. Use Salvar prontuário para tentar novamente.')
  }catch{setAviso('Confirmação no banco pendente. Use Salvar prontuário para tentar novamente.')}
  finally{setSalvando(false)}
 }
 return <section className="p6-instrumento-salvar space-y-2 rounded-md border border-primary/30 p-2" data-p6-acoes="bloco">
  <button type="button" disabled={!ctx||!valido||salvando||ctx.somenteLeitura} onClick={()=>void salvar()} className="ml-auto block w-fit rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="principal">{salvando?'Salvando…':'Salvar resultado no paciente'}</button>
  {aviso&&<p role="status">{aviso}</p>}
  {registro.historico.slice().reverse().map(item=><article key={item.id} className="rounded border bg-muted/20 p-2"><strong>Realizado em {data(item.realizadoEm)} · registro salvo</strong><p className="whitespace-pre-wrap">{item.resultado}</p></article>)}
 </section>
}
export function ResumoInstrumentosSalvos({nomes,onAbrir}:{nomes:string[];onAbrir:(nome:string)=>void}){
 const ctx=useContext(Context),registros=(ctx?.dados.avaliacoesInstrumentosP6||[]).filter(item=>nomes.includes(item.nome))
 if(!registros.length)return null
 return <section className="space-y-2 rounded-md border p-2" aria-label="Resultados salvos neste paciente"><strong>Resultados registrados neste paciente</strong>{registros.slice().reverse().map(item=><button type="button" key={item.id} className="block w-full rounded border p-2 text-left" onClick={()=>onAbrir(item.nome)}><b>{item.nome}</b> · {data(item.realizadoEm)}<span className="block whitespace-pre-wrap">{item.resultado}</span></button>)}</section>
}
