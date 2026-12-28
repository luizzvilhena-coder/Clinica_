'use client'
import {useEffect,useRef,useState} from 'react'
import {copiarCondutasPorColunas} from '@/lib/copiar-condutas-colunas'
import {chaveRascunhoCondutas,rascunhosCondutas,identidadeCondutas} from '@/lib/identidade-condutas'

type Props={identidade:string;value:string[];onSave:(value:string)=>void;compact?:boolean;dados?:Parameters<typeof rascunhosCondutas>[2]}
/** Uma sessão de edição nunca é reutilizada para outro leito/paciente. */
export function CondutasEditor(props:Props){return <EditorPaciente key={props.identidade} {...props}/>}

export function EditorPaciente({identidade,value,onSave,compact=false,dados}:Props){
 const serialized=(value||[]).join('\n')
 const [draft,setDraft]=useState(serialized),[emColunas,setEmColunas]=useState(false)
 const [copiaStatus,setCopiaStatus]=useState(''),[copiando,setCopiando]=useState(false)
 const [rascunhos,setRascunhos]=useState(()=>rascunhosCondutas(identidade,serialized,dados))
 useEffect(()=>setRascunhos(rascunhosCondutas(identidade,serialized,dados)),[identidade,serialized,dados])
 const draftRef=useRef(serialized),sujoRef=useRef(false),onSaveRef=useRef(onSave)
 const aguardandoBanco=useRef<string|null>(null)
 const [situacao,setSituacao]=useState('')
 const timerRef=useRef<number|null>(null),backupTimer=useRef<number|null>(null)
 const editandoRef=useRef(false),alterouNaSessaoRef=useRef(false),enviadoRef=useRef<string|null>(null)
 onSaveRef.current=onSave
 const guardarRascunho=()=>{
  if(!sujoRef.current)return
  try{localStorage.setItem(chaveRascunhoCondutas(identidade),JSON.stringify({identidade,texto:draftRef.current,em:Date.now()}))}catch{}
 }
 const salvarPendente=()=>{
  if(timerRef.current!==null)window.clearTimeout(timerRef.current)
  if(backupTimer.current!==null)window.clearTimeout(backupTimer.current)
  if(!sujoRef.current)return
  guardarRascunho()
  const texto=draftRef.current
  if(enviadoRef.current===texto)return
  enviadoRef.current=texto
  if(dados){
   aguardandoBanco.current=texto
   setSituacao('Aguardando confirmação das condutas…')
  }
  onSaveRef.current(texto)
 }
 const salvarRef=useRef(salvarPendente)
 salvarRef.current=salvarPendente
 useEffect(()=>{
  // Enviar não confirma o recebimento. Manter o rascunho até o estado
  // refletir esse texto; o foco também protege contra uma resposta antiga
  // que chegue depois dessa confirmação durante a mesma edição.
  if(serialized===draftRef.current){sujoRef.current=false;enviadoRef.current=null;return}
  if(aguardandoBanco.current!==null)return
  if(sujoRef.current||enviadoRef.current!==null||editandoRef.current&&alterouNaSessaoRef.current){
   if(editandoRef.current&&alterouNaSessaoRef.current){sujoRef.current=true;enviadoRef.current=null;guardarRascunho()}
   return
  }
  draftRef.current=serialized;setDraft(serialized);setSituacao('')
 },[serialized])
 useEffect(()=>{
  if(!sujoRef.current)return
  timerRef.current=window.setTimeout(()=>salvarRef.current(),600)
  backupTimer.current=window.setTimeout(guardarRascunho,300)
  return()=>{if(timerRef.current!==null)window.clearTimeout(timerRef.current);if(backupTimer.current!==null)window.clearTimeout(backupTimer.current)}
 },[draft,identidade])
 useEffect(()=>{
  // Uma alteração no estado do card não é confirmação do banco.
  const conferir=(ev:Event)=>{
   if(aguardandoBanco.current===null)return
   const d=(ev as CustomEvent<{numero:number;setor:string;dados:Props['dados']}>).detail
   if(!d?.dados||identidadeCondutas(d.numero,d.setor,d.dados)!==identidade)return
   const atual=(d.dados.condutas||[]).join('\n')
   if(atual!==aguardandoBanco.current||atual!==draftRef.current){
    setSituacao('Condutas ainda não confirmadas. O texto permanece neste aparelho.')
    return
   }
   aguardandoBanco.current=null;sujoRef.current=false;enviadoRef.current=null
   setSituacao('Condutas salvas no banco.')
  }
  window.addEventListener('uti:leito-banco-confirmado',conferir)
  const flush=()=>salvarRef.current()
  const ocultar=()=>{if(document.visibilityState==='hidden')flush()}
  const flushPaciente=(evento:Event)=>{const alvo=(evento as CustomEvent<{identidade?:string}>).detail?.identidade;if(alvo===identidade)flush()}
  window.addEventListener('uti:flush-condutas-paciente',flushPaciente)
  if(compact)window.addEventListener('uti:flush-condutas-resumo',flush)
  window.addEventListener('uti:salvar-tudo',flush)
  window.addEventListener('pagehide',flush)
  document.addEventListener('visibilitychange',ocultar)
  return()=>{
   window.removeEventListener('uti:leito-banco-confirmado',conferir)
   window.removeEventListener('uti:flush-condutas-paciente',flushPaciente)
   if(compact)window.removeEventListener('uti:flush-condutas-resumo',flush)
   window.removeEventListener('uti:salvar-tudo',flush);window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',ocultar)
   flush()
  }
 },[identidade,compact])
 const iniciarEdicao=()=>{editandoRef.current=true}
 const encerrarEdicao=()=>{editandoRef.current=false;salvarRef.current();alterouNaSessaoRef.current=false}
 const change=(next:string)=>{aguardandoBanco.current=null;setSituacao('');editandoRef.current=true;alterouNaSessaoRef.current=true;draftRef.current=next;sujoRef.current=true;guardarRascunho();setDraft(next);setCopiaStatus('')}
 const copiar=async()=>{
  if(copiando)return
  setCopiando(true);setCopiaStatus('')
  try{
   let formatado=false
   const quantidade=await copiarCondutasPorColunas(draftRef.current,valor=>{formatado=valor})
   setCopiaStatus(!quantidade?'Escreva uma conduta por linha antes de copiar.':formatado?'Copiado em colunas. Selecione a primeira célula da planilha e cole.':'Copiado em colunas como texto simples. A formatação será a da planilha.')
  }
  catch(e){setCopiaStatus(e instanceof Error?e.message:'Não foi possível copiar as condutas.')}
  finally{setCopiando(false)}
 }
 const colunas=draft.split('\n')
 const editarColuna=(i:number,texto:string)=>change(colunas.map((valor,j)=>j===i?texto.replace(/\r\n?|\n|\t/g,' '):valor).join('\n'))
 return <div className="min-w-0" data-p6-condutas-identidade={identidade}>
  {emColunas?<div className="flex max-w-full items-start gap-2 overflow-x-auto pb-2" data-p6-no-swipe>
   {colunas.map((conduta,i)=><div key={i} className="w-56 min-w-48 shrink-0 rounded-md border border-border bg-background p-2">
    <div className="mb-1 flex items-center justify-between gap-2"><label htmlFor={`conduta-${encodeURIComponent(identidade)}-${i}`} className="text-xs font-bold">Conduta {i+1}</label><button data-p6-x type="button" aria-label={`Remover coluna da conduta ${i+1}`} onClick={()=>change(colunas.filter((_,j)=>j!==i).join('\n'))} className="rounded border px-1 text-xs" data-p6-acao="remover">×</button></div>
    <textarea lang="pt-BR" spellCheck={true} autoCorrect="on" autoCapitalize="sentences" id={`conduta-${encodeURIComponent(identidade)}-${i}`} aria-label={`Conduta ${i+1}`} value={conduta} onChange={e=>editarColuna(i,e.target.value)} onFocus={iniciarEdicao} onBlur={encerrarEdicao} rows={5} className="w-full resize-y rounded border border-border bg-background p-2 text-sm !normal-case !not-italic text-foreground"/>
   </div>)}
   <button type="button" onClick={()=>change(draft+'\n')} className="min-h-10 shrink-0 rounded-md border px-3 py-2 text-xs font-semibold" data-p6-acao="incluir">+ Conduta</button>
  </div>:<textarea lang="pt-BR" spellCheck={true} autoCorrect="on" autoCapitalize="sentences" aria-label="Condutas" rows={5} value={draft} onChange={e=>change(e.target.value)} onFocus={iniciarEdicao} onBlur={encerrarEdicao} placeholder={compact?'Escreva ou cole a conduta...':'Digite ou cole a conduta...'} className={`w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-sm !normal-case !not-italic text-foreground ${compact?'min-h-28 lg:text-base':'min-h-28 p-3'}`}/>}
  <div className="p6-condutas-acoes mt-2 grid grid-cols-2 items-stretch gap-2">
   <button type="button" data-p6-acao="secundaria" onClick={()=>setEmColunas(v=>!v)} aria-pressed={emColunas} className="min-h-10 rounded-md border border-primary/40 bg-primary/5 px-2 py-1 text-xs font-semibold text-primary">{emColunas?'Voltar ao texto':'Organizar em colunas'}</button>
   <button type="button" onClick={()=>void copiar()} disabled={copiando||!draft.trim()} className="min-h-10 rounded-md border border-primary/40 bg-primary/5 px-2 py-1 text-xs font-semibold text-primary disabled:opacity-50" data-p6-acao="secundaria">{copiando?'Copiando…':'Copiar por colunas'}</button>
   {rascunhos.length>0&&<button type="button" onClick={()=>{
    const item=rascunhos[0]
    if(window.confirm('Recuperar este rascunho do mesmo paciente?\n\n'+item.texto)){change(item.texto);setRascunhos(rascunhos.slice(1))}
   }} className="min-h-10 rounded-md border border-amber-500 px-2 py-1 text-xs font-semibold" data-p6-acao="secundaria">Recuperar rascunho anterior</button>}
  </div>
  {situacao&&<p className="mt-1 text-xs" role="status">{situacao}</p>}
  {copiaStatus&&<p role="status" className="mt-1 text-xs text-muted-foreground">{copiaStatus}</p>}
 </div>
}
