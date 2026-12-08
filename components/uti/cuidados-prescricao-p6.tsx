'use client'
import {useState,useRef} from 'react'
import type {LeitoState} from '@/lib/uti'
import {CUIDADOS_PRESCRICAO_P6,adicionarCuidadoPrescricaoP6,cuidadoCabeceiraP6,grausCuidadoCabeceiraP6,nomeCuidadoCabeceiraP6,sugestaoCabeceiraPrescricaoP6} from '@/lib/cuidados-prescricao-p6'
import {EntradaPrescricaoFluida} from './entrada-prescricao-fluida'
import {flushSync} from 'react-dom'
import {sincronizarCamposTexto} from './campo-texto-fluido'

function GrausCabeceira({nome,onChange}:{nome:string;onChange:(nome:string)=>void}){
 const graus=grausCuidadoCabeceiraP6(nome)
 return <label>Cabeceira<select aria-label="Graus da cabeceira" className="block w-full rounded border bg-background p-2" value={graus} onChange={e=>onChange(nomeCuidadoCabeceiraP6(e.target.value))}><option value="">Selecionar</option>{[...new Set(['0','15','30','45','60','90',...(graus?[graus]:[])])].sort((a,b)=>Number(a.replace(',','.'))-Number(b.replace(',','.'))).map(g=><option key={g} value={g}>{g}°</option>)}</select></label>
}
export function AdicionarCuidadosPrescricaoP6({s,update,acima=false}:{s:LeitoState;acima?:boolean;update:(fn:(s:LeitoState)=>LeitoState)=>void}){
 const [aberto,setAberto]=useState(false),[nome,setNome]=useState(''),[frequencia,setFrequencia]=useState(''),[observacao,setObservacao]=useState('')
 const Caixa=acima?'div':'li'
 const atual=useRef({nome,frequencia,observacao});atual.current={nome,frequencia,observacao}
 return <Caixa className="p6-prescricao-item mt-1 flex min-w-0 flex-wrap items-center gap-1 rounded border border-sky-300 bg-card px-1 py-0.5">
  <button type="button" aria-expanded={aberto} className="min-w-0 flex-1 text-left text-xs font-semibold uppercase text-primary" onClick={()=>setAberto(v=>!v)}>Adicionar cuidados</button>
  <button type="button" aria-label="Abrir seleção de cuidados" className="rounded border px-2" onClick={()=>setAberto(v=>!v)}>{aberto?'−':'+'}</button>
  {aberto&&<div className="grid w-full gap-2 border-t pt-2 text-xs">
   <label>Cuidado<select aria-label="Selecionar cuidado" className="block w-full rounded border bg-background p-2" value={cuidadoCabeceiraP6(nome)?'CABECEIRA':CUIDADOS_PRESCRICAO_P6.some(c=>c.nome===nome)?nome:''} onChange={e=>{const c=CUIDADOS_PRESCRICAO_P6.find(c=>c.nome===e.target.value);if(c){setNome(cuidadoCabeceiraP6(c.nome)?nomeCuidadoCabeceiraP6(sugestaoCabeceiraPrescricaoP6(s)):c.nome);setFrequencia(c.frequencia);setObservacao(c.observacao||'')}}}><option value="">Selecionar ou escrever abaixo</option>{CUIDADOS_PRESCRICAO_P6.map(c=><option key={c.nome}>{c.nome}</option>)}</select></label>
   {cuidadoCabeceiraP6(nome)?<GrausCabeceira nome={nome} onChange={setNome}/>:<label>Texto do cuidado<EntradaPrescricaoFluida aria-label="Texto do cuidado" value={nome} onValueChange={v=>setNome(v)} className="w-full rounded border bg-background p-2"/></label>}
   <label>Frequência<EntradaPrescricaoFluida aria-label="Frequência do cuidado" value={frequencia} onValueChange={v=>setFrequencia(v)} className="w-full rounded border bg-background p-2"/></label>
   <label>Observações<EntradaPrescricaoFluida aria-label="Observações do cuidado" value={observacao} onValueChange={v=>setObservacao(v)} className="w-full rounded border bg-background p-2"/></label>
   <button type="button" className="rounded border bg-primary p-2 font-bold text-primary-foreground" onClick={()=>{flushSync(sincronizarCamposTexto);const v=atual.current;if(!v.nome.trim())return;update(s=>adicionarCuidadoPrescricaoP6(s,v.nome,v.frequencia,v.observacao));setNome('');setFrequencia('');setObservacao('');setAberto(false)}}>Adicionar cuidado</button>
  </div>}
 </Caixa>
}

export function LinhaCuidadoPrescricaoP6({s,update,index,numero,onRemover}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;index:number;numero:number;onRemover:()=>void}){
 const [aberto,setAberto]=useState(false),nome=s.prescManual[index]||'',d=s.prescManualDetalhes?.[index]||{}
 const detalhe=(campo:string,valor:string)=>update(st=>({...st,prescManualDetalhes:{...st.prescManualDetalhes,[index]:{...st.prescManualDetalhes?.[index],[campo]:valor}}}))
 return <li className="p6-prescricao-item flex min-w-0 flex-wrap items-center gap-1 rounded border border-sky-300 bg-card px-1 py-0.5 text-[10px]">
  <span className="w-5 shrink-0 text-right font-semibold tabular-nums">{numero}.</span><button type="button" className="min-w-0 flex-1 break-words text-left uppercase" onClick={()=>setAberto(v=>!v)}>{[cuidadoCabeceiraP6(nome)?nomeCuidadoCabeceiraP6(grausCuidadoCabeceiraP6(nome)):nome.replace(/^CUIDADOS?\s*:\s*/i,''),d.aprazamento,d.modoAdministracao].filter(Boolean).join(' · ')}</button>
  <button type="button" aria-label={(aberto?'Confirmar ':'Editar ')+nome} className="p6-acao-azul rounded border px-2" onClick={()=>setAberto(v=>!v)}>{aberto?'✓':'✎'}</button><button type="button" aria-label={'Remover '+nome} className="rounded border px-2 text-destructive" onClick={onRemover}>×</button>
  {aberto&&<div className="grid w-full gap-2 border-t pt-2">{cuidadoCabeceiraP6(nome)?<GrausCabeceira nome={nome} onChange={valor=>update(st=>({...st,prescManual:st.prescManual.map((v,i)=>i===index?'CUIDADO: '+valor:v)}))}/>:<label>Cuidado<EntradaPrescricaoFluida value={nome.replace(/^CUIDADO:\s*/i,'')} onValueChange={valor=>update(st=>({...st,prescManual:st.prescManual.map((v,i)=>i===index?'CUIDADO: '+valor:v)}))} className="w-full rounded border bg-background p-2"/></label>}<label>Frequência<EntradaPrescricaoFluida value={d.aprazamento||''} onValueChange={v=>detalhe('aprazamento',v)} className="w-full rounded border bg-background p-2"/></label><label>Observações<EntradaPrescricaoFluida value={d.modoAdministracao||''} onValueChange={v=>detalhe('modoAdministracao',v)} className="w-full rounded border bg-background p-2"/></label><button type="button" onClick={()=>{flushSync(sincronizarCamposTexto);setAberto(false)}} className="p6-acao-azul rounded border p-2 font-semibold">OK</button></div>}
 </li>
}
