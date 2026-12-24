'use client'
import {plantaoAtual} from '@/lib/plantao-atual'
import {useState,useEffect} from 'react'
import type {LeitoState} from '@/lib/uti'
import {textosComparativosP6,modoInicialComparativoP6,dataRegistroComparativoP6,datasEvolucoesComparativasP6,evolucoesComparativasDaDataP6,dataEvolucaoColadaP6} from '@/lib/texto-comparativo-p6'
import {historicoEvolucoesP6,historicoEvolucoesDaDataP6,historicoAdmissoesP6} from '@/lib/historico-evolucoes-p6'
import {AjusteFonteEvolucao} from './ajuste-fonte-evolucao'

function rotuloRegistro(e:{profissional?:string;titulo:string;data:string;salvoEm?:string;turno?:string}){
 const data=dataRegistroComparativoP6(e).split('-').reverse().join('/')
 const hora=new Date(e.salvoEm||(e.data.length===10?e.data+'T12:00:00':e.data)).toLocaleTimeString('pt-BR',{timeZone:'America/Belem',hour:'2-digit',minute:'2-digit'})
 const turno=e.turno||(e.salvoEm&&!Number.isNaN(Date.parse(e.salvoEm))?plantaoAtual(new Date(e.salvoEm)).turno:'')
 return `${e.profissional||e.titulo.replace(/Admissão salva/gi,'Evolução inicial — importação')} · ${data} ${hora}${turno?' · '+turno:''}`
}
export function HistoricoEvolucoesP6({s,onEscolher,onFechar}:{s:LeitoState;onEscolher:(id:string)=>void;onFechar:()=>void}){
 const registros=historicoEvolucoesP6(s)
 const [data,setData]=useState(()=>registros[0]?dataRegistroComparativoP6(registros[0]):plantaoAtual().data)
 const evolucoes=historicoEvolucoesDaDataP6(s,data)
 return <div className="p6-escolher-evolucao">
  <header className="p6-comparativo-modal-cabecalho"><span/><h3>Histórico de evoluções</h3><button data-p6-x type="button" aria-label="Fechar histórico de evoluções" className="p6-fechar-clinico" onClick={onFechar} data-p6-acao="fechar">×</button></header>
  <label className="block text-sm font-semibold">Data das evoluções<input aria-label="Data do histórico de evoluções" type="date" value={data} onChange={e=>setData(e.target.value)} className="mt-1 block min-h-10 max-w-full rounded border bg-background px-2"/></label>
  <div className="p6-comparativo-opcoes">{evolucoes.length?evolucoes.map((e,i)=><button type="button" key={e.id} onClick={()=>onEscolher(e.id)}>{rotuloRegistro(e)} · Registro {evolucoes.length-i}</button>):<p>Nenhuma evolução salva para este paciente nesta data.</p>}</div>
 </div>
}

export function HistoricoAdmissoesP6({s,onEscolher,onFechar}:{s:LeitoState;onEscolher:(id:string)=>void;onFechar:()=>void}){
 const registros=historicoAdmissoesP6(s)
 return <div className="p6-escolher-evolucao">
  <header className="p6-comparativo-modal-cabecalho"><span/><h3>Histórico de admissão</h3><button data-p6-x type="button" aria-label="Fechar histórico de admissão" onClick={onFechar} data-p6-acao="fechar">×</button></header>
  <p className="text-sm">Admissões salvas pela importação deste prontuário. Escolha para comparar ou substituir a evolução atual.</p>
  <div className="p6-comparativo-opcoes">{registros.length?registros.map(e=><button type="button" key={e.id} onClick={()=>onEscolher(e.id)}>{rotuloRegistro(e)}</button>):<p>Nenhuma admissão importada salva para este paciente.</p>}</div>
 </div>
}

export function EscolherTextoComparativoP6({s,onEscolher,onAdicionar,somenteLeitura=false,onFechar}:{s:LeitoState;onEscolher:(id:string)=>void;onAdicionar?:(texto:string,data:string,autor?:string)=>Promise<boolean>;somenteLeitura?:boolean;onFechar?:()=>void}){
 const datas=datasEvolucoesComparativasP6(s),[data,setData]=useState('')
 const dataAtiva=data||datas[0]||''
 const evolucoes=evolucoesComparativasDaDataP6(s,dataAtiva)
 const admissoes=textosComparativosP6(s).filter(e=>e.tipo==='admissao')
 const [passo,setModo]=useState<'escolher'|'adicionar'|'listar'|'admissoes'>('escolher')
 const inicial=modoInicialComparativoP6(s),modo=passo==='escolher'?inicial:passo
 const [texto,setTexto]=useState(''),[salvando,setSalvando]=useState(false),[erro,setErro]=useState('')
 const salvar=async()=>{if(!onAdicionar||salvando||!texto.trim())return;setSalvando(true);setErro('');try{if(!await onAdicionar(texto,dataEvolucaoColadaP6(texto),''))setErro('O banco ainda não confirmou. O texto foi mantido; tente salvar novamente.')}catch{setErro('Não foi possível salvar. O texto foi mantido.')}finally{setSalvando(false)}}
 return <div className="p6-escolher-evolucao">
  <header className="p6-comparativo-modal-cabecalho">
   {modo!==inicial?<button type="button" disabled={salvando} aria-label="Voltar às opções da evolução anterior" onClick={()=>{setModo('escolher');setErro('')}}>←</button>:<span/>}
   <h3>{modo==='adicionar'?'Adicionar evolução':modo==='listar'?'Evoluções da data':modo==='admissoes'?'Admissões salvas':'Usar evolução anterior'}</h3>
   <button data-p6-x type="button" disabled={salvando} aria-label="Fechar seleção de texto comparativo" onClick={onFechar} data-p6-acao="fechar">×</button>
  </header>
  {(modo==='escolher'||modo==='listar')&&<label className="block text-sm font-semibold">Data das evoluções<input aria-label="Data das evoluções salvas" type="date" value={dataAtiva} onChange={e=>setData(e.target.value)} className="mt-1 block min-h-10 max-w-full rounded border bg-background px-2"/></label>}
  {modo==='escolher'&&<div className="p6-comparativo-opcoes" data-p6-acoes="linha">
   <button type="button" disabled={!datas.length} onClick={()=>setModo('listar')} data-p6-acao="principal">Replicar evolução da data</button>
   {admissoes.length>0&&<button type="button" onClick={()=>setModo('admissoes')} data-p6-acao="principal">Usar admissão salva</button>}
   <button type="button" disabled={somenteLeitura||!onAdicionar} onClick={()=>setModo('adicionar')} data-p6-acao="incluir">Adicionar nova evolução</button>
  </div>}
  {modo==='listar'&&<div className="p6-comparativo-opcoes">{evolucoes.length?evolucoes.map(e=><button type="button" key={e.id} onClick={()=>onEscolher(e.id)}>{rotuloRegistro(e)}</button>):<p>Nenhuma evolução salva nesta data.</p>}</div>}
  {modo==='admissoes'&&<div className="p6-comparativo-opcoes">{admissoes.map(e=><button type="button" key={e.id} onClick={()=>onEscolher(e.id)}>{rotuloRegistro(e)}</button>)}</div>}
  {(modo==='listar'||modo==='admissoes')&&!somenteLeitura&&onAdicionar&&<div className="p6-comparativo-opcoes" data-p6-acoes="linha"><button type="button" onClick={()=>setModo('adicionar')} data-p6-acao="incluir">Adicionar nova evolução</button></div>}
  {modo==='adicionar'&&<div className="p6-comparativo-formulario" data-p6-acoes="bloco">

   <textarea autoFocus aria-label="Nova evolução para comparação" rows={12} disabled={salvando} value={texto} onChange={e=>setTexto(e.target.value)} placeholder="Cole ou escreva a evolução…"/>
   <button type="button" className="p6-comparativo-salvar" disabled={salvando||!texto.trim()} onClick={()=>void salvar()} data-p6-acao="principal">{salvando?'Salvando…':'Salvar e usar na comparação'}</button>
  </div>}
  {erro&&<p role="alert">{erro}</p>}
 </div>
}
export function TextoComparativoP6({s,id,onSelecionar,onFechar,atalhoResumo=true}:{atalhoResumo?:boolean;s:LeitoState;id:string;onSelecionar:(id:string)=>void;onFechar:()=>void}){
 const [original,setOriginal]=useState(()=>textosComparativosP6(s).find(x=>x.id===id))
 useEffect(()=>{setOriginal(textosComparativosP6(s).find(x=>x.id===id))},[id])
 const datas=datasEvolucoesComparativasP6(s),dataAtiva=original?dataRegistroComparativoP6(original):datas[0]||''
 const textos=evolucoesComparativasDaDataP6(s,dataAtiva)
 const opcoes=!textos.some(x=>x.id===original?.id)&&original?[original,...textos]:textos
 return <section aria-label="Texto salvo para comparação" className="p6-texto-comparativo p6-evolucao-completa-resumo flex h-full min-h-0 min-w-0 flex-col rounded-lg border bg-card p-2">
  <header className="p6-evolucao-cabecalho-texto p6-painel-cabecalho">
   <div className="p6-painel-titulo"><strong>Evolução médica anterior</strong></div>
   <div className="p6-evolucao-meta">
    {original?.tipo==='evolucao'&&datas.length>0?<select aria-label="Data da evolução para comparação" value={dataAtiva} onChange={e=>{const primeira=evolucoesComparativasDaDataP6(s,e.target.value)[0];if(primeira)onSelecionar(primeira.id)}}>{datas.map(d=><option key={d} value={d}>{d.split('-').reverse().join('/')}</option>)}</select>:<input type="date" aria-label="Data da evolução para comparação" value={dataAtiva} readOnly/>}
   </div>
  </header>
  <div className="p6-evolucao-toolbar">
   {opcoes.length>1?<select className="p6-comparativo-autor" aria-label="Selecionar texto comparativo" value={original?.id||''} onChange={e=>onSelecionar(e.target.value)}>{!original&&<option value="">Selecionar evolução</option>}{opcoes.map(e=><option key={e.id} value={e.id}>{rotuloRegistro(e)}</option>)}</select>:<span className="p6-autosave-status" title={original?rotuloRegistro(original):'Texto comparativo'}>{original?rotuloRegistro(original):'Texto comparativo'}</span>}
   <div className="p6-evolucao-controles">
    <AjusteFonteEvolucao chave="texto-comparativo" seletor="[data-p6-fonte-comparativa]" rotulo="Fonte do texto comparativo" compacto/>
    <button data-p6-x type="button" aria-label="Fechar comparação" className="p6-fechar-clinico" onClick={onFechar} data-p6-acao="fechar">×</button>
   </div>
  </div>
  {original?<textarea aria-label="Texto comparativo salvo, somente leitura" readOnly value={original.texto} data-p6-fonte-comparativa="true" className="min-h-0 w-full flex-1 resize-none select-text rounded border bg-background p-2 text-[9.6px] leading-relaxed" spellCheck={false}/>:<p className="text-xs text-muted-foreground">Este texto não está mais disponível neste leito.</p>}
  {atalhoResumo&&<footer className="p6-comparacao-coluna-atalhos"><button type="button" onClick={()=>window.dispatchEvent(new Event('uti:consultar-resumo-retorno'))}>Resumo dos leitos</button></footer>}
 </section>
}



