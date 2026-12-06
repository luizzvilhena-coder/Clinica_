'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {HEMOCOMPONENTES_P6,FONTE_HEMOCOMPONENTES_P6,FONTE_AABB_P6,identificarHemocomponenteP6,volumeHemocomponenteP6,confirmarHemocomponenteP6,type HemocomponenteP6} from '@/lib/hemocomponentes-prescricao-p6'

type Update=(fn:(s:LeitoState)=>LeitoState)=>void
function InformacoesHemocomponente({produto}:{produto:HemocomponenteP6}){
 const [aberto,setAberto]=useState(false)
 return <><button type="button" className="rounded border border-amber-600/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 underline underline-offset-2 dark:text-amber-200" aria-expanded={aberto} onClick={()=>setAberto(v=>!v)}>⚠ Indicações do hemocomponente</button>
 {aberto&&<section aria-label={'Indicações de '+produto.nome} className="w-full space-y-2 rounded border border-amber-500/50 bg-card p-3 text-xs normal-case">
  <div className="flex items-center justify-between gap-2"><strong>{produto.nome}</strong><button type="button" aria-label="Fechar indicações" className="rounded border px-2" onClick={()=>setAberto(false)}>×</button></div>
  <p><b>Indicação clínica:</b> {produto.indicacao}</p><p><b>Dados relevantes:</b> {produto.dados}</p><p><b>Exceções e limites:</b> {produto.excecoes}</p>
  <p>Adultos, pediatria e neonatologia exigem avaliações próprias; não extrapole regras entre esses grupos.</p>
  <p><b>Protocolo institucional:</b> não disponibilizado nem validado neste aplicativo. Versão local: não informada. Referências gerais abaixo não são protocolo local.</p>
  <p><a className="underline" href={FONTE_HEMOCOMPONENTES_P6} target="_blank" rel="noreferrer">Ministério da Saúde · Guia para uso de hemocomponentes · 2ª edição (2014), 1ª reimpressão (2015)</a>{produto.id==='hemacias'&&<> · <a className="underline" href={FONTE_AABB_P6} target="_blank" rel="noreferrer">AABB · Diretriz de concentrado de hemácias, 2023 · DOI 10.1001/jama.2023.12914</a></>}</p>
 </section>}</>
}
function VolumeManual({produto,valorInicial='',onConfirmar,onCancelar}:{produto:HemocomponenteP6;valorInicial?:string;onConfirmar:(ml:string)=>void;onCancelar:()=>void}){
 const [volume,setVolume]=useState(valorInicial),[erro,setErro]=useState('')
 return <div className="grid w-full gap-2 border-t pt-2 text-xs normal-case">
  <p>Informe o volume definido pelo profissional em mL. Não há conversão para bolsas ou volume presumido por unidade.</p>
  <label>Volume manual (mL)<input aria-label="Volume manual do hemocomponente (mL)" inputMode="decimal" autoComplete="off" value={volume} onChange={e=>{setVolume(e.target.value);setErro('')}} className="block w-full rounded border bg-background p-2"/></label>
  <button type="button" disabled className="rounded border p-2 opacity-60">Calculadora desabilitada</button>
  <p>Falta protocolo institucional vigente e aprovação explícita do serviço de hemoterapia para adulto, pediatria ou neonatologia. Nenhuma dose ou volume é sugerido; Hb isolada não determina o volume.</p>
  <InformacoesHemocomponente produto={produto}/>
  {erro&&<p role="alert" className="text-destructive">{erro}</p>}
  <div className="flex flex-wrap gap-2"><button type="button" className="rounded border bg-primary p-2 font-bold text-primary-foreground" onClick={()=>{const ml=volumeHemocomponenteP6(volume);if(ml===null){setErro('Informe um volume numérico maior que zero em mL.');return}onConfirmar(ml)}}>Confirmar volume e incluir na prescrição</button><button type="button" className="rounded border p-2" onClick={onCancelar}>Cancelar</button></div>
 </div>
}
export function AdicionarHemocomponentePrescricaoP6({update}:{update:Update}){
 const [aberto,setAberto]=useState(false),[id,setId]=useState('')
 const produto=HEMOCOMPONENTES_P6.find(h=>h.id===id)
 const fechar=()=>{setAberto(false);setId('')}
 return <li className="mt-1 flex flex-wrap items-center gap-2 rounded-md border border-primary/40 bg-card p-2">
  <button type="button" aria-expanded={aberto} className="min-w-0 flex-1 text-left text-xs font-semibold uppercase text-primary" onClick={()=>aberto?fechar():setAberto(true)}>Adicionar hemocomponente</button><button type="button" aria-label="Abrir seleção de hemocomponentes" className="rounded border px-2" onClick={()=>aberto?fechar():setAberto(true)}>{aberto?'−':'+'}</button>
  {aberto&&<div className="grid w-full gap-2 border-t pt-2 text-xs"><label>Hemocomponente<select aria-label="Selecionar hemocomponente" className="block w-full rounded border bg-background p-2" value={id} onChange={e=>setId(e.target.value)}><option value="">Selecione</option>{HEMOCOMPONENTES_P6.map(h=><option key={h.id} value={h.id}>{h.nome}</option>)}</select></label>{produto&&<VolumeManual key={id} produto={produto} onCancelar={fechar} onConfirmar={ml=>{update(s=>confirmarHemocomponenteP6(s,produto.id,ml));fechar()}}/>}</div>}
 </li>
}
export function LinhaHemocomponentePrescricaoP6({s,update,index,numero,onRemover}:{s:LeitoState;update:Update;index:number;numero:number;onRemover:()=>void}){
 const [editando,setEditando]=useState(false),[erro,setErro]=useState('')
 const nome=s.prescManual[index],produto=identificarHemocomponenteP6(nome),dose=s.prescManualDetalhes?.[index]?.dose||''
 if(!produto)return null
 return <li className="p6-prescricao-item flex min-w-0 flex-wrap items-center gap-2 rounded border border-sky-300 bg-card p-2 text-xs">
  <span>{numero}.</span><span className="min-w-0 flex-1 break-words uppercase">{nome} · {dose} · EV</span>
  <button type="button" aria-label={'Editar volume de '+nome} className="rounded border px-2" onClick={()=>{setErro('');setEditando(v=>!v)}}>✎</button><button type="button" aria-label={'Remover '+nome} className="rounded border px-2 text-destructive" onClick={onRemover}>×</button>
  <InformacoesHemocomponente produto={produto}/>
  {editando&&<VolumeManual key={dose} produto={produto} valorInicial={dose.replace(/\s*mL$/i,'')} onCancelar={()=>setEditando(false)} onConfirmar={ml=>{update(st=>{if(st.prescManual[index]!==nome||st.prescManualDetalhes?.[index]?.dose!==dose){setErro('A prescrição mudou. Confira a linha e repita a edição.');return st}return confirmarHemocomponenteP6(st,produto.id,ml,index)});setEditando(false)}}/>}
  {erro&&<p role="alert" className="w-full text-destructive">{erro}</p>}
 </li>
}
