'use client'
import {useLayoutEffect,useRef,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {filtrarEvolucoesP6,evolucoesProntuarioP6} from '@/lib/prontuario-evolucoes-p6'
import {dataRegistroComparativoP6} from '@/lib/texto-comparativo-p6'
export function ProntuarioMedicoP6({s,comparar=false,onComparar,onFechar}:{s:LeitoState;comparar?:boolean;onComparar?:(id:string)=>void;onFechar?:()=>void}){
 const [inicio,setInicio]=useState(''),[fim,setFim]=useState(''),[selecionado,setSelecionado]=useState(''),[leitura,setLeitura]=useState('')
 const leitor=useRef<HTMLElement>(null)
 useLayoutEffect(()=>{
  const el=leitor.current,body=el?.closest<HTMLElement>('.p6-medical-dialog-body');if(!el||!body)return
  const ajustar=()=>{const estilo=getComputedStyle(body),editor=el.closest<HTMLElement>('.p6-opcoes-editor'),zoom=editor?parseFloat(getComputedStyle(editor).zoom)||1:1;const altura=body.clientHeight-parseFloat(estilo.paddingTop)-parseFloat(estilo.paddingBottom);el.style.setProperty('--p6-prontuario-altura',Math.max(0,altura)/zoom+'px')}
  ajustar();const observer=new ResizeObserver(ajustar);observer.observe(body);window.addEventListener('resize',ajustar);return()=>{observer.disconnect();window.removeEventListener('resize',ajustar)}
 },[leitura])
 const erro=!!inicio&&!!fim&&inicio>fim,registros=filtrarEvolucoesP6(s,inicio,fim)
 const original=evolucoesProntuarioP6(s).find(r=>r.id===leitura)
 const rotulo=(r:typeof registros[number])=>r.titulo+' · '+(r.profissional||'Profissional não informado')+' · '+dataRegistroComparativoP6(r).split('-').reverse().join('/')
 if(original)return <section ref={leitor} className="p6-prontuario-leitura"><header><strong>{rotulo(original)}</strong><button type="button" onClick={()=>setLeitura('')} data-p6-acao="secundaria">Voltar ao histórico</button></header><textarea readOnly aria-label="Evolução salva completa" value={original.texto}/></section>
 return <section className="p6-prontuario-historico">
  <header><strong>{comparar?'Comparar evoluções':'Histórico de evoluções'}</strong>{onFechar&&<button data-p6-x type="button" aria-label="Fechar histórico de evoluções" className="p6-fechar-clinico" onClick={onFechar} data-p6-acao="fechar">×</button>}</header>
  <div className="p6-prontuario-periodo"><label>De<input type="date" aria-label="Data inicial do histórico" value={inicio} onChange={e=>{setInicio(e.target.value);setSelecionado('')}}/></label><label>Até<input type="date" aria-label="Data final do histórico" value={fim} onChange={e=>{setFim(e.target.value);setSelecionado('')}}/></label><button type="button" onClick={()=>{setInicio('');setFim('');setSelecionado('')}} data-p6-acao="secundaria">Todas as datas</button></div>
  {erro&&<p role="alert">A data inicial deve ser anterior ou igual à data final.</p>}
  <div className="p6-prontuario-registros" role={comparar?'radiogroup':undefined} aria-label="Evoluções salvas">{registros.map(r=><article key={r.id} data-p6-acoes="bloco">{comparar?<label><input type="radio" name="evolucao-comparar" checked={selecionado===r.id} onChange={()=>setSelecionado(r.id)}/><span>{rotulo(r)}</span></label>:<strong>{rotulo(r)}</strong>}<button type="button" aria-label={'Visualizar '+r.titulo} onClick={()=>setLeitura(r.id)} data-p6-acao="secundaria">Visualizar completa</button></article>)}{!registros.length&&!erro&&<p>Nenhuma evolução salva neste período.</p>}</div>
  {comparar&&<footer data-p6-acoes="linha"><button type="button" disabled={!registros.some(r=>r.id===selecionado)} onClick={()=>{if(registros.some(r=>r.id===selecionado))onComparar?.(selecionado)}} data-p6-acao="principal">Confirmar comparar</button></footer>}
 </section>
}
