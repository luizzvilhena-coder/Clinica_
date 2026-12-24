'use client'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {EXAMES_MANUAIS_RAPIDOS_P6 as exames,blocoLaboratorioManualP6} from '@/lib/laboratorio-manual-rapido-p6'
import {datasLabGasoValidasP6,salvarLabGasoP6,labGasoSalvoP6} from '@/lib/laboratorio-gasometria-p6'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import type {LabValues} from '@/lib/lab-history'
import type {SectionProps} from './types'
export function LaboratorioManualRapidoP6({s,numero,setor='UTI',hoje,update,confirmarSalvamento,acoesImportacao,opcaoDetalhesImportacao}:Pick<SectionProps,'s'|'numero'|'setor'|'hoje'|'update'|'confirmarSalvamento'>&{acoesImportacao?:[ReactNode,ReactNode];opcaoDetalhesImportacao?:ReactNode}){
 const identidade=identidadeCondutas(numero||0,setor,s)
 return <EntradaManual key={identidade} identidade={identidade} hoje={hoje} s={s} update={update} confirmarSalvamento={confirmarSalvamento} acoesImportacao={acoesImportacao} opcaoDetalhesImportacao={opcaoDetalhesImportacao}/>
}
function EntradaManual({identidade,hoje,update,confirmarSalvamento,acoesImportacao,opcaoDetalhesImportacao}:Pick<SectionProps,'s'|'hoje'|'update'|'confirmarSalvamento'>&{identidade:string;acoesImportacao?:[ReactNode,ReactNode];opcaoDetalhesImportacao?:ReactNode}){
 const [aberto,setAberto]=useState(false),[data,setData]=useState(hoje),[hora,setHora]=useState(''),[indice,setIndice]=useState(-1),[valores,setValores]=useState<LabValues>({}),[ocupado,setOcupado]=useState(false),[aviso,setAviso]=useState('')
 const campoRef=useRef<HTMLInputElement>(null),dataRef=useRef<HTMLInputElement>(null),montado=useRef(true)
 const coletaId=useRef('')
 const chave='p6-lab-manual-rapido:'+identidade
 const acao='min-h-10 rounded border px-3 py-2 text-sm font-semibold disabled:opacity-50'
 useEffect(()=>{montado.current=true;return()=>{montado.current=false}},[])
 useEffect(()=>{if(aberto&&indice>=0&&indice<exames.length){campoRef.current?.focus();campoRef.current?.select()}},[indice,aberto])
 useEffect(()=>{if(aberto)try{localStorage.setItem(chave,JSON.stringify({id:coletaId.current,data,hora,indice,valores}))}catch{}},[aberto,chave,data,hora,indice,valores])
 const abrir=()=>{
  coletaId.current=crypto.randomUUID()
  setAviso('');setIndice(-1);setValores({});setData(hoje);setHora('')
  try{const r=JSON.parse(localStorage.getItem(chave)||'null');if(r&&typeof r.data==='string'&&r.valores&&typeof r.valores==='object'){coletaId.current=typeof r.id==='string'?r.id:coletaId.current;setData(r.data);setHora(typeof r.hora==='string'?r.hora:'');setValores(blocoLaboratorioManualP6(r.data,r.valores).values);setIndice(-1);setAviso('Rascunho recuperado. Confira a data e continue.')}}catch{}
  setAberto(true);setTimeout(()=>dataRef.current?.focus(),0)
 }
 const avancar=()=>{
  if(ocupado)return
  if(!datasLabGasoValidasP6(blocoLaboratorioManualP6(data,valores,coletaId.current,hora))){setAviso('Informe uma data válida para esta coleta.');dataRef.current?.focus();return}
  setAviso('');setIndice(i=>Math.min(exames.length,i+1))
 }
 const fechar=()=>{
  if(ocupado)return
  if(Object.values(valores).some(Boolean)&&!window.confirm('Descartar estes valores ainda não salvos?'))return
  try{localStorage.removeItem(chave)}catch{};setValores({});setIndice(-1);setAberto(false);setAviso('')
 }
 const salvar=async()=>{
  if(ocupado)return
  const bloco=blocoLaboratorioManualP6(data,valores,coletaId.current,hora)
  if(!datasLabGasoValidasP6(bloco)){setAviso('Informe uma data válida.');return}
  if(!Object.keys(bloco.values).length){setAviso('Nenhum valor preenchido. Volte e informe pelo menos um exame.');return}
  setOcupado(true);setAviso('Salvando no banco...')
  try{
   update(st=>labGasoSalvoP6(st,bloco)?st:salvarLabGasoP6(st,[bloco]))
   const ok=await confirmarSalvamento?.(dados=>labGasoSalvoP6(dados,bloco))
   if(!montado.current)return
   if(ok){try{localStorage.removeItem(chave)}catch{};setAberto(false);setValores({});setIndice(-1);setAviso('Laboratório de '+data.split('-').reverse().join('/')+' salvo no banco.')}
   else setAviso('O banco ainda não confirmou. Os valores foram mantidos. Tente salvar novamente.')
  }catch{if(montado.current)setAviso('Falha ao salvar. Os valores foram mantidos para tentar novamente.')}
  finally{if(montado.current)setOcupado(false)}
 }
 const campo=exames[indice]
 return <section aria-label="Adicionar laboratório manualmente" className="space-y-2" data-p6-acoes="bloco">
  {acoesImportacao?<div data-p6-frame="none" className="p6-laboratorio-acoes grid grid-cols-3 items-stretch gap-3 text-xs">
   <button type="button" disabled={ocupado} aria-expanded={aberto} className="flex min-h-14 w-full min-w-0 items-center justify-center rounded border border-slate-400 bg-white px-2 py-2 text-center font-semibold text-slate-900 disabled:opacity-50" onClick={aberto?fechar:abrir} data-p6-acao="incluir">{aberto?'Fechar preenchimento':'Adicionar manualmente'}</button>
   {acoesImportacao[1]}{acoesImportacao[0]}
   {opcaoDetalhesImportacao&&<div className="col-span-full flex min-w-0 justify-end">{opcaoDetalhesImportacao}</div>}
  </div>:!aberto&&<button type="button" className={acao} onClick={abrir} data-p6-acao="incluir">Adicionar manualmente</button>}
  {aberto&&<div className="space-y-3 rounded border border-primary/40 bg-background p-3">
   <div className="flex flex-wrap items-center justify-between gap-2"><strong>Laboratório · preenchimento rápido</strong><button type="button" disabled={ocupado} className={acao} onClick={fechar} data-p6-acao="cancelar">Cancelar</button></div>
   <label className="block text-sm font-semibold">Data da coleta<input ref={dataRef} aria-label="Data da coleta manual" type="date" className="mt-1 block min-h-10 rounded border bg-background px-2" disabled={ocupado} value={data} onChange={e=>setData(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(indice===-1)avancar();else campoRef.current?.focus()}}}/></label>
   <label className="block text-sm font-semibold">Horário da coleta (opcional)<input aria-label="Horário da coleta manual" type="time" className="mt-1 block min-h-10 rounded border bg-background px-2" disabled={ocupado} value={hora} onChange={e=>setHora(e.target.value)}/></label>
   {indice===-1?<><p className="text-xs text-muted-foreground">Uma data para todos os resultados. Enter confirma e passa ao próximo; vazio pula. Você pode voltar para corrigir.</p><div className="flex justify-end" data-p6-acoes="linha"><button type="button" className={acao+' bg-primary text-primary-foreground'} onClick={avancar} data-p6-acao="principal">Começar · Enter</button></div></>:campo?<>
    <label className="block font-bold">{campo.label}<span className="ml-2 text-xs font-normal text-muted-foreground">{indice+1} de {exames.length}</span><input ref={campoRef} key={campo.key} aria-label={'Valor de '+campo.label} type="text" inputMode="decimal" enterKeyHint="next" autoComplete="off" className="mt-2 block min-h-12 w-full rounded border bg-background px-3 text-lg" value={String(valores[campo.key]||'')} disabled={ocupado} onChange={e=>{const valor=e.target.value;setValores(v=>({...v,[campo.key]:valor}))}} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();avancar()}}}/></label>
    <p className="text-xs text-muted-foreground">Enter para confirmar · Enter vazio para pular{exames[indice+1]?' · Próximo: '+exames[indice+1].label:' · Próximo: revisar e salvar'}.</p>
    <div className="flex justify-end gap-2" data-p6-acoes="linha"><button type="button" disabled={ocupado} className={acao} onClick={()=>setIndice(i=>i-1)} data-p6-acao="secundaria">Voltar</button><button type="button" disabled={ocupado} className={acao+' bg-primary text-primary-foreground'} onClick={avancar} data-p6-acao="principal">{String(valores[campo.key]||'').trim()?'Confirmar e avançar':'Pular'}</button></div>
   </>:<>
    <strong>Revisar · {data.split('-').reverse().join('/')}</strong>
    <div className="grid grid-cols-2 gap-2">{exames.filter(c=>String(valores[c.key]||'').trim()).map(c=><button key={c.key} type="button" disabled={ocupado} className="rounded border px-2 py-2 text-left text-sm" onClick={()=>setIndice(exames.indexOf(c))}><b>{c.label}</b>: {String(valores[c.key])}</button>)}</div>
    {!Object.keys(blocoLaboratorioManualP6(data,valores,coletaId.current,hora).values).length&&<p className="text-sm">Nenhum resultado preenchido.</p>}
    <p className="text-xs text-muted-foreground">Esta é uma nova coleta. Outros resultados da mesma data serão preservados.</p>
    <div className="flex justify-end gap-2" data-p6-acoes="linha"><button type="button" disabled={ocupado} className={acao} onClick={()=>setIndice(exames.length-1)} data-p6-acao="secundaria">Voltar</button><button type="button" disabled={ocupado} className={acao+' bg-primary text-primary-foreground'} onClick={()=>void salvar()} data-p6-acao="principal">{ocupado?'Salvando...':'Confirmar e salvar laboratório'}</button></div>
   </>}
  </div>}
  {aviso&&<p role="status" className="text-sm font-semibold">{aviso}</p>}
 </section>
}
