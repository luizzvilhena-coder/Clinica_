'use client'
import {useState,useEffect} from 'react'
import {plantaoAtual} from '@/lib/plantao-atual'
import type {LeitoState} from '@/lib/uti'
import {textosComparativosP6,ultimasEvolucoesPorProfissionalP6} from '@/lib/texto-comparativo-p6'
import {AjusteFonteEvolucao} from './ajuste-fonte-evolucao'

function rotuloRegistro(e:{profissional?:string;titulo:string;data:string;salvoEm?:string}){
 const data=e.data.slice(0,10).split('-').reverse().join('/')
 const hora=new Date(e.salvoEm||(e.data.length===10?e.data+'T12:00:00':e.data)).toLocaleTimeString('pt-BR',{timeZone:'America/Belem',hour:'2-digit',minute:'2-digit'})
 return `${e.profissional||e.titulo} · ${data} ${hora}`
}
export function EscolherTextoComparativoP6({s,onEscolher,onAdicionar,somenteLeitura=false,profissionalAtual='',onFechar}:{s:LeitoState;onEscolher:(id:string)=>void;onAdicionar?:(texto:string,data:string,autor?:string)=>Promise<boolean>;somenteLeitura?:boolean;profissionalAtual?:string;onFechar?:()=>void}){
 const evolucoes=ultimasEvolucoesPorProfissionalP6(s)
 const [modo,setModo]=useState<'escolher'|'adicionar'|'listar'>('escolher')
 const [autor,setAutor]=useState(profissionalAtual),[texto,setTexto]=useState(''),[data,setData]=useState(plantaoAtual().data),[salvando,setSalvando]=useState(false),[erro,setErro]=useState('')
 const salvar=async()=>{if(!onAdicionar||salvando||!texto.trim()||!data)return;setSalvando(true);setErro('');try{if(!await onAdicionar(texto,data,autor))setErro('O banco ainda não confirmou. O texto foi mantido; tente salvar novamente.')}catch{setErro('Não foi possível salvar. O texto foi mantido.')}finally{setSalvando(false)}}
 return <div className="p6-escolher-evolucao">
  <header className="p6-comparativo-modal-cabecalho">
   {modo!=='escolher'?<button type="button" disabled={salvando} aria-label="Voltar às opções da evolução anterior" onClick={()=>{setModo('escolher');setErro('')}}>←</button>:<span/>}
   <h3>{modo==='adicionar'?'Adicionar evolução':modo==='listar'?'Replicar última evolução':'Usar evolução anterior'}</h3>
   <button type="button" disabled={salvando} aria-label="Fechar seleção de texto comparativo" onClick={onFechar}>×</button>
  </header>
  {modo==='escolher'&&<div className="p6-comparativo-opcoes">
   <button type="button" disabled={!evolucoes.length} onClick={()=>setModo('listar')}>Replicar última evolução</button>
   <button type="button" disabled={somenteLeitura||!onAdicionar} onClick={()=>setModo('adicionar')}>Adicionar nova evolução</button>
  </div>}
  {modo==='listar'&&<div className="p6-comparativo-opcoes">{evolucoes.map(e=><button type="button" key={e.id} onClick={()=>onEscolher(e.id)}>{rotuloRegistro(e)}</button>)}</div>}
  {modo==='adicionar'&&<div className="p6-comparativo-formulario">
   <div className="p6-comparativo-metadados"><label>Profissional<input autoFocus aria-label="Profissional da evolução adicionada" value={autor} onChange={e=>setAutor(e.target.value)} disabled={salvando}/></label><label>Data<input aria-label="Data da evolução adicionada" type="date" value={data} disabled={salvando} onChange={e=>setData(e.target.value)}/></label></div>
   <textarea aria-label="Nova evolução para comparação" rows={12} disabled={salvando} value={texto} onChange={e=>setTexto(e.target.value)} placeholder="Cole ou escreva a evolução…"/>
   <button type="button" className="p6-comparativo-salvar" disabled={salvando||!texto.trim()||!data} onClick={()=>void salvar()}>{salvando?'Salvando…':'Salvar e usar na comparação'}</button>
  </div>}
  {erro&&<p role="alert">{erro}</p>}
 </div>
}
export function TextoComparativoP6({s,id,onSelecionar,onFechar}:{s:LeitoState;id:string;onSelecionar:(id:string)=>void;onFechar:()=>void}){
 const textos=ultimasEvolucoesPorProfissionalP6(s)
 const [original,setOriginal]=useState(()=>textosComparativosP6(s).find(x=>x.id===id))
 useEffect(()=>{setOriginal(textosComparativosP6(s).find(x=>x.id===id))},[id])
 const opcoes=!textos.some(x=>x.id===original?.id)&&original?[original,...textos]:textos
 return <section aria-label="Texto salvo para comparação" className="p6-texto-comparativo flex h-full min-h-0 min-w-0 flex-col rounded-lg border bg-card p-2">
  <header className="p6-comparativo-barra">
   {opcoes.length>1?<select aria-label="Selecionar texto comparativo" value={original?.id||''} onChange={e=>onSelecionar(e.target.value)}>{!original&&<option value="">Selecionar evolução</option>}{opcoes.map(e=><option key={e.id} value={e.id}>{rotuloRegistro(e)}</option>)}</select>:<strong title={original?rotuloRegistro(original):'Texto comparativo'}>{original?rotuloRegistro(original):'Texto comparativo'}</strong>}
   <AjusteFonteEvolucao chave="texto-comparativo" seletor="[data-p6-fonte-comparativa]" rotulo="Fonte do texto comparativo" compacto/>
   <button type="button" aria-label="Fechar comparação e voltar ao resumo" onClick={onFechar}>×</button>
  </header>
  {original?<textarea aria-label="Texto comparativo salvo, somente leitura" readOnly value={original.texto} data-p6-fonte-comparativa="true" className="min-h-0 w-full flex-1 resize-none select-text rounded border bg-background p-2 text-[9.6px] leading-relaxed" spellCheck={false}/>:<p className="text-xs text-muted-foreground">Este texto não está mais disponível neste leito.</p>}
 </section>
}
