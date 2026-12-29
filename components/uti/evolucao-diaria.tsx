'use client'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { LeitoState } from '@/lib/uti'
import { identidadeCondutas } from '@/lib/identidade-condutas'
import { abrirEvolucaoDiaria, type EdicaoEvolucaoDiaria, type EvolucaoDiaria } from '@/lib/evolucao-diaria'
import { numeroFisicoLeito, rotuloLeitoP6 } from '@/lib/setores-p6'
import { downloadEvolucaoEditavelPdf } from '@/lib/pdf-evolucao-editavel'
import { narrativaAutomaticaP6 } from './evolucao-plantao'
import { montarEvolucaoP6 } from './documentos-evolucao-p6'
import { textoSecoesPediatricas } from '@/lib/evolucao-pediatrica'

type Props={numero:number;setor:string;dados:LeitoState;hoje:string;somenteLeitura?:boolean;premium?:boolean;hospital?:string;profissional?:string;navegacao?:ReactNode}
const chaveRascunho=(identidade:string)=>'p6-evolucao-diaria-rascunho:'+identidade

export function EditorEvolucaoDiaria(props:Props&{compact?:boolean;invalido?:boolean}){
 const identidade=identidadeCondutas(props.numero,props.setor,props.dados)
 return <EditorDiarioPaciente key={identidade} {...props} identidade={identidade}/>
}

export function EditorDiarioPaciente({numero,setor,dados,hoje,identidade,compact=false,somenteLeitura=false,invalido=false,premium=false,hospital='',profissional='',navegacao}:Props&{identidade:string;compact?:boolean;invalido?:boolean}){
 const salvo=dados.evolucaoDiariaP6
 const [texto,setTexto]=useState(salvo?.texto||'')
 const [aviso,setAviso]=useState(''),[salvando,setSalvando]=useState(false)
 const [recuperavel,setRecuperavel]=useState('')
 const textoRef=useRef(texto),sujo=useRef(false),valido=useRef(!invalido),montado=useRef(true)
 valido.current=!invalido&&!somenteLeitura
 const guardar=()=>{try{localStorage.setItem(chaveRascunho(identidade),JSON.stringify({identidade,texto:textoRef.current,data:hoje,em:Date.now()}))}catch{}}
 const gravar=(confirmar=false):Promise<boolean>=>{
  if(!valido.current)return Promise.resolve(false)
  if(!sujo.current&&!confirmar)return Promise.resolve(true)
  guardar()
  const registro:EvolucaoDiaria={data:hoje,texto:textoRef.current,atualizadoEm:new Date().toISOString()}
  sujo.current=false
  return new Promise(resolve=>{
   let finalizado=false
   const timer=window.setTimeout(()=>concluir(false),confirmar?20000:1000)
   const concluir=(ok:boolean)=>{
    if(finalizado)return;finalizado=true;window.clearTimeout(timer)
    if(!ok)sujo.current=true
    if(montado.current)setAviso(ok?(confirmar?'Salvo no banco.':''): 'Salvamento não confirmado. O rascunho está preservado neste aparelho; tente salvar novamente.')
    resolve(ok)
   }
   window.dispatchEvent(new CustomEvent<EdicaoEvolucaoDiaria>('uti:salvar-evolucao-diaria',{detail:{numero,setor,identidade,registro,confirmar,concluir}}))
  })
 }
 const gravarRef=useRef(gravar);gravarRef.current=gravar
 useEffect(()=>{
  try{const r=JSON.parse(localStorage.getItem(chaveRascunho(identidade))||'null');if(r?.identidade===identidade&&typeof r.texto==='string'&&r.texto!==(salvo?.texto||''))setRecuperavel(r.texto)}catch{}
 },[identidade])
 useEffect(()=>{if(!sujo.current&&!invalido){textoRef.current=salvo?.texto||'';setTexto(textoRef.current)}},[salvo?.texto,invalido])
 useEffect(()=>{
  if(!sujo.current)return
  const backup=window.setTimeout(guardar,250),timer=window.setTimeout(()=>void gravarRef.current(),3000)
  return()=>{window.clearTimeout(backup);window.clearTimeout(timer)}
 },[texto])
 useEffect(()=>{
  montado.current=true
  const flush=()=>{void gravarRef.current()},ocultar=()=>{if(document.visibilityState==='hidden')flush()}
  window.addEventListener('uti:flush-evolucao-diaria',flush)
  window.addEventListener('uti:salvar-tudo',flush)
  window.addEventListener('pagehide',flush)
  document.addEventListener('visibilitychange',ocultar)
  return()=>{montado.current=false;flush();window.removeEventListener('uti:flush-evolucao-diaria',flush);window.removeEventListener('uti:salvar-tudo',flush);window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',ocultar)}
 },[identidade])
 const editar=(valor:string)=>{textoRef.current=valor;sujo.current=true;setTexto(valor);setAviso('')}
 return <div className={'p6-diaria-editor '+(compact?'p6-diaria-editor-compact':'')} data-p6-editor-diario>
  <div className="p6-diaria-acoes" data-p6-acoes="linha">
   {navegacao}
   {premium&&<button type="button" disabled={somenteLeitura||invalido} onClick={()=>{const gerado=setor==='Pediatria'?textoSecoesPediatricas(montarEvolucaoP6(dados,hoje,setor,'')):narrativaAutomaticaP6(dados,hoje,setor);if(textoRef.current.trim()&&textoRef.current!==gerado&&!window.confirm('Substituir o texto da evolução diária pelo texto gerado a partir deste leito?'))return;editar(gerado);void gravarRef.current()}} data-p6-acao="principal">Gerar evolução</button>}
   <button type="button" disabled={salvando||somenteLeitura||invalido} onClick={async()=>{setSalvando(true);await gravarRef.current(true);if(montado.current)setSalvando(false)}} data-p6-acao="principal">{salvando?'Salvando…':'Salvar'}</button>
   <button type="button" disabled={!texto} onClick={async()=>{try{await navigator.clipboard.writeText(textoRef.current.toLocaleUpperCase('pt-BR'));setAviso('Evolução copiada.')}catch{setAviso('Não foi possível copiar. Selecione o texto e copie.')}}} data-p6-acao="secundaria">Copiar</button>
   <button type="button" disabled={!texto.trim()||invalido} onClick={async()=>{void gravarRef.current();try{await downloadEvolucaoEditavelPdf('evolucao-diaria-leito-'+rotuloLeitoP6(setor,numero)+'-'+hoje+'.pdf',{nome:dados.nomeCompleto||dados.iniciais||'PACIENTE NÃO IDENTIFICADO',leito:numeroFisicoLeito(setor,numero),data:hoje,hospital,profissional,prontuario:dados.prontuario||'',texto:textoRef.current});setAviso('PDF editável gerado.')}catch{setAviso('Não foi possível gerar o PDF. O texto continua preservado.')}}} data-p6-acao="documento">PDF editável</button>
   {recuperavel&&<button type="button" disabled={invalido||somenteLeitura} onClick={()=>{editar(recuperavel);setRecuperavel('')}} data-p6-acao="secundaria">Recuperar rascunho</button>}

  </div>
  {(invalido||aviso)&&<span className="p6-diaria-status" role="status">{invalido?'O paciente deste leito mudou. Este texto não será gravado no novo paciente.':aviso}</span>}
  <textarea aria-label={'Evolução diária do leito '+rotuloLeitoP6(setor,numero)} value={texto} onChange={e=>editar(e.target.value)} onBlur={()=>void gravarRef.current()} readOnly={somenteLeitura||invalido} placeholder={premium?"Escreva a evolução diária ou clique em Gerar evolução.":"Escreva ou cole a evolução diária."}/>
 </div>
}

export function EvolucaoDiariaCard(props:Props){
 const [noTopo,setNoTopo]=useState(false)
 const identidade=identidadeCondutas(props.numero,props.setor,props.dados)
 useEffect(()=>{
  const acompanhar=(e:Event)=>setNoTopo((e as CustomEvent<string|null>).detail===identidade)
  setNoTopo(document.querySelector('[data-p6-diaria-identidade]')?.getAttribute('data-p6-diaria-identidade')===identidade)
  window.addEventListener('uti:evolucao-diaria-aberta',acompanhar)
  return()=>window.removeEventListener('uti:evolucao-diaria-aberta',acompanhar)
 },[identidade])
 return <section className="p6-diaria-card rounded-md border p-3">
  <button type="button" className="mb-2 rounded-md border border-primary px-3 py-2 font-semibold" onClick={()=>abrirEvolucaoDiaria(props.numero,props.setor)} data-p6-acao="secundaria">Abrir evolução diária no topo</button>
  {noTopo?<p className="text-sm text-muted-foreground">Edição aberta no topo da tela para este paciente.</p>:<EditorEvolucaoDiaria {...props}/>}
 </section>
}

export function EvolucaoDiariaPainel({setor,estados,hoje,premium,somenteLeitura,onAltura,leitoAtual,onSelecionarLeito,hospital='',profissional=''}:{leitoAtual:number|null;onSelecionarLeito:(numero:number)=>void;hospital?:string;profissional?:string;setor:string;estados:Record<number,LeitoState>;hoje:string;premium:boolean;somenteLeitura:boolean;onAltura:(altura:number)=>void}){
 const [alvo,setAlvo]=useState<{numero:number;identidade:string;dados:LeitoState}|null>(null)
 const painel=useRef<HTMLElement>(null),estadosRef=useRef(estados);estadosRef.current=estados
 const medirRef=useRef(onAltura);medirRef.current=onAltura
 useEffect(()=>{
  const abrir=(e:Event)=>{
   const d=(e as CustomEvent<{numero:number;setor:string}>).detail
   if(d?.setor!==setor)return
   let dados=estadosRef.current[d.numero]
   window.dispatchEvent(new CustomEvent('uti:ler-leito-evolucao-diaria',{detail:{...d,receber:(atual:LeitoState)=>{dados=atual}}}))
   if(!dados){window.alert('Abra um leito antes de editar a evolução diária.');return}
   setAlvo({numero:d.numero,identidade:identidadeCondutas(d.numero,setor,dados),dados})
  }
  window.addEventListener('uti:abrir-evolucao-diaria',abrir)
  return()=>window.removeEventListener('uti:abrir-evolucao-diaria',abrir)
 },[setor])
 useEffect(()=>{setAlvo(null)},[setor])
 useEffect(()=>{
  if(!alvo)return
  if(leitoAtual===alvo.numero)return
  window.dispatchEvent(new Event('uti:flush-evolucao-diaria'))
  if(leitoAtual===null)setAlvo(null)
  else abrirEvolucaoDiaria(leitoAtual,setor)
 },[leitoAtual,setor])

 useLayoutEffect(()=>{
  window.dispatchEvent(new CustomEvent('uti:evolucao-diaria-aberta',{detail:alvo?.identidade||null}))
  const medir=()=>medirRef.current(painel.current?.getBoundingClientRect().height||0)
  medir();const observer=new ResizeObserver(medir)
  if(painel.current)observer.observe(painel.current)
  return()=>{observer.disconnect();medirRef.current(0)}
 },[alvo?.identidade])
 if(!alvo)return null
 const atual=estados[alvo.numero]||alvo.dados
 const invalido=identidadeCondutas(alvo.numero,setor,atual)!==alvo.identidade
 const dados=invalido?alvo.dados:{...atual,...((alvo.dados.evolucaoDiariaP6?.atualizadoEm||'')>(atual.evolucaoDiariaP6?.atualizadoEm||'')?{evolucaoDiariaP6:alvo.dados.evolucaoDiariaP6}:{})}
 return createPortal(<section ref={painel} className="p6-diaria-painel" aria-label="Evolução diária fixa no topo" data-p6-editor-diario data-p6-diaria-identidade={alvo.identidade}>
  <header><strong>Evolução diária · Leito {rotuloLeitoP6(setor,alvo.numero)} · {dados.nomeCompleto||dados.iniciais||'Sem identificação'}</strong><button data-p6-x type="button" aria-label="Fechar evolução diária" onClick={()=>{window.dispatchEvent(new Event('uti:flush-evolucao-diaria'));setAlvo(null)}} data-p6-acao="secundaria">Fechar ×</button></header>

  <EditorEvolucaoDiaria navegacao={<nav className="p6-diaria-leitos" aria-label="Escolher leito da evolução diária">
   {Array.from({length:10},(_,i)=>i+1).map(n=><button type="button" key={n} aria-label={'Editar evolução diária do leito '+rotuloLeitoP6(setor,n)} aria-pressed={alvo.numero===n} onClick={()=>{window.dispatchEvent(new Event('uti:flush-evolucao-diaria'));onSelecionarLeito(n);abrirEvolucaoDiaria(n,setor)}}>{n}</button>)}
  </nav>} key={alvo.identidade} numero={alvo.numero} setor={setor} dados={dados} hoje={hoje} hospital={hospital} profissional={profissional} compact premium={premium} somenteLeitura={somenteLeitura} invalido={invalido}/>
 </section>,document.body)
}
