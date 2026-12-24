'use client'
import {relatosClinicosBundleP6} from '@/lib/relato-clinico-bundle-p6'
import {useEffect,useRef,useState} from 'react'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import type {LeitoState} from '@/lib/uti'
import {gerarResumoBundle,textoResumoBundle,separarItensResumoBundle} from '@/lib/resumo-bundle'
import {destinoLeitoBundle,indiceSecaoBundle,topicoEditorBundle} from '@/lib/navegacao-bundle'
import {rotuloLeitoP6} from '@/lib/setores-p6'
import {NavegacaoResumos} from './navegacao-resumos'
import {CabecalhoResumo} from './cabecalho-resumo'
type Props={premium?:boolean;ocultarNavegacao?:boolean;onRetornarEvolucao?:()=>void;s:LeitoState|null;leito:number;leitos:number[];setor:string;chave:string;onLeito:(n:number)=>void;onClose:()=>void;zoom:number;onZoom:(n:number)=>void;padrao:number;onResumo:()=>void;onApp:()=>void;escalaAtalhos:number;escalaReferencia?:number;somenteLeitura?:boolean;onEditar?:(topico:string,alvo?:HTMLElement)=>void;embutido?:boolean}
function ConteudoResumoBundle({s,leito,leitos,setor,chave,onLeito,onClose,zoom,onZoom,padrao,onResumo,onApp,escalaAtalhos,escalaReferencia=100,somenteLeitura=false,onEditar,embutido=false,ocultarNavegacao=false,onRetornarEvolucao}:Props){
 const painel=useRef<HTMLDivElement>(null),fechar=useRef(onClose),irResumo=useRef(onResumo),navegacao=useRef({leitos,onLeito,leito}),secaoAtiva=useRef(-1)
 fechar.current=onClose;irResumo.current=onResumo;navegacao.current={leitos,onLeito,leito}
 const [copia,setCopia]=useState('')
 const [editoresAbertos,setEditoresAbertos]=useState<string[]>([])
 const contexto=identidadeCondutas(leito,setor,s)+':'+chave
 useEffect(()=>()=>{window.dispatchEvent(new CustomEvent('uti:fechar-editores-bundle',{detail:{numero:leito,setor}}))},[leito,setor,contexto])
 useEffect(()=>{
  const anterior=document.activeElement as HTMLElement|null,overflow=document.body.style.overflow
  if(!embutido){document.body.style.overflow='hidden';painel.current?.focus({preventScroll:true})}
  const tecla=(e:KeyboardEvent)=>{
   if(document.querySelector('.p6-editor-card-resumo')||(e.target instanceof Element&&e.target.closest('[data-p6-janela-clinica],[data-p6-foto-sinais-vitais-aberta]')))return
   if(embutido&&!(e.target instanceof Node&&painel.current?.contains(e.target)))return
   if(e.isComposing||e.repeat&&e.altKey)return
   if(e.altKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyC'||e.key.toLocaleLowerCase()==='c')){e.preventDefault();e.stopImmediatePropagation();fechar.current();return}
   if(e.altKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){const codigo=e.code||'',k=/^(?:Digit|Numpad)[0-9]$/.test(codigo)?codigo.slice(-1):e.key;if(/^[0-9]$/.test(k)){const n=Number(k)===0?10:Number(k);if(navegacao.current.leitos.includes(n)){e.preventDefault();e.stopImmediatePropagation();navegacao.current.onLeito(n);return}}}
   if((e.key==='Shift'&&e.altKey||e.key==='Alt'&&e.shiftKey)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();irResumo.current();return}
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();fechar.current();return}
   const alvo=e.target as HTMLElement|null
   if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&!alvo?.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]')){
    e.preventDefault();e.stopImmediatePropagation()
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){const n=navegacao.current;n.onLeito(destinoLeitoBundle(n.leitos,n.leito,e.key));return}
    const rolagem=painel.current?.querySelector<HTMLElement>('[data-bundle-papel-rolagem]')
    const secoes=Array.from(painel.current?.querySelectorAll<HTMLElement>('[data-bundle-resumo-secao]')||[])
    secaoAtiva.current=indiceSecaoBundle(secaoAtiva.current,secoes.length,e.key)
    secoes.forEach((sec,i)=>{sec.dataset.bundleSelecionada=String(i===secaoAtiva.current)})
    const destino=secoes[secaoAtiva.current]
    if(rolagem&&destino)rolagem.scrollTo({top:rolagem.scrollTop+destino.getBoundingClientRect().top-rolagem.getBoundingClientRect().top-8,behavior:'auto'})
    return
   }
   if(embutido||e.key!=='Tab')return
   const xs=Array.from(painel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')||[])
   const primeiro=xs[0],ultimo=xs.at(-1)
   if(e.shiftKey&&(document.activeElement===primeiro||document.activeElement===painel.current)){e.preventDefault();ultimo?.focus()}
   else if(!e.shiftKey&&(document.activeElement===ultimo||!painel.current?.contains(document.activeElement))){e.preventDefault();primeiro?.focus()}
  }
  window.addEventListener('keydown',tecla,true)
  return()=>{window.removeEventListener('keydown',tecla,true);if(!embutido){document.body.style.overflow=overflow;if(anterior?.isConnected)anterior.focus({preventScroll:true})}}
 },[embutido])
 useEffect(()=>{setCopia('');secaoAtiva.current=-1;painel.current?.querySelector('[data-bundle-papel-rolagem]')?.scrollTo({top:0});painel.current?.querySelectorAll<HTMLElement>('[data-bundle-resumo-secao]').forEach(sec=>delete sec.dataset.bundleSelecionada)},[leito,chave])
 useEffect(()=>{
  const raiz=painel.current
  if(!raiz)return
  const sincronizar=()=>{
   const ids=Array.from(raiz.querySelectorAll<HTMLElement>('[data-bundle-resumo-secao]')).filter(sec=>sec.querySelector('[data-p6-bundle-editor-local] [data-p6-janela-clinica]')).map(sec=>sec.dataset.bundleResumoSecao!)
   setEditoresAbertos(antes=>antes.join('|')===ids.join('|')?antes:ids)
  }
  sincronizar()
  const observador=new MutationObserver(sincronizar)
  observador.observe(raiz,{childList:true,subtree:true})
  return()=>observador.disconnect()
 },[contexto,!!s])
 const alternarEdicao=(secao:HTMLElement,id:string)=>{
  if(somenteLeitura||!onEditar)return
  const alvo=secao.querySelector<HTMLElement>('[data-p6-bundle-editor-local]')
  if(!alvo)return
  const jaAberto=!!alvo.querySelector('[data-p6-janela-clinica]')
  const rolagem=painel.current?.querySelector<HTMLElement>('[data-bundle-papel-rolagem]')
  const antes=secao.getBoundingClientRect().top
  onEditar(topicoEditorBundle(id),alvo)
  if(!jaAberto&&rolagem)requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(secao.isConnected)rolagem.scrollTop+=secao.getBoundingClientRect().top-antes
  }))
 }
 const secoes=s?gerarResumoBundle(s,chave):[]
 const relatos=s?relatosClinicosBundleP6(s,chave):[]
 const narrativas=new Map(relatos.map(r=>[r.id,r.linhas]))
 const data=chave.split(':')[0].split('-').reverse().join('/'),turno=chave.split(':').slice(1).join(':')
 const copiar=async()=>{if(!s)return;try{await navigator.clipboard.writeText((`LEITO ${rotuloLeitoP6(setor,leito)}${s.iniciais?' — '+s.iniciais:''}\nREVISÃO DO BUNDLE — ${data} · ${turno}\n\n`+relatos.filter(r=>r.linhas.length).map(r=>'# '+r.titulo+'\n'+r.linhas.join(' ')).join('\n\n')).toLocaleUpperCase('pt-BR'));setCopia('Copiado')}catch{setCopia('Falha ao copiar')}}
 return <div data-p6-resumo-bundle={!embutido||undefined} className={embutido?"p6-bundle-resumo-embutido":"p6-bundle-resumo-fundo"} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
 <div ref={painel} tabIndex={-1} role={embutido?"region":"dialog"} aria-modal={embutido?undefined:true} aria-label="Revisão do bundle" className="p6-bundle-resumo-painel">
  {!embutido&&<CabecalhoResumo identidade={'LEITO '+rotuloLeitoP6(setor,leito)+((s?.nomeCompleto||s?.iniciais)?' — '+(s.nomeCompleto||s.iniciais):'')} diagnostico={s?.diag} zoom={zoom} onZoom={onZoom} padrao={padrao} area="bundle" onClose={onClose} acoes={<button type="button" className="p6-bundle-copiar" disabled={!s} onClick={()=>void copiar()} data-p6-acao="secundaria">{copia||'Copiar'}</button>}/>}
  <div data-bundle-papel-rolagem className="p6-bundle-resumo-rolagem">{s?<article key={contexto} className="p6-bundle-resumo-papel" style={{zoom:zoom/100,'--p6-fechar-zoom':zoom/100} as React.CSSProperties}>{secoes.map(sec=><section key={sec.id} data-bundle-resumo-secao={sec.id} data-bundle-clicavel={!somenteLeitura&&!!onEditar||undefined} onClick={e=>{
    if((e.target as Element).closest('[data-p6-bundle-editor-local],[data-p6-bundle-fechar-local]'))return
    alternarEdicao(e.currentTarget,sec.id)
   }}><div className="p6-bundle-secao-cabecalho"><h4><button data-p6-ui-keep type="button" disabled={somenteLeitura||!onEditar} className="p6-bundle-titulo-fechar" aria-expanded={editoresAbertos.includes(sec.id)} aria-label={(editoresAbertos.includes(sec.id)?'Recolher edição de ':'Abrir edição de ')+sec.titulo.toLocaleLowerCase('pt-BR')}><span>{sec.titulo}</span><span className="p6-bundle-card-chevron" aria-hidden="true">⌄</span></button></h4><div data-p6-bundle-fechar-local className="p6-bundle-fechar-local"/></div>{sec.atual.length>0&&<p><b>Atual: </b>{separarItensResumoBundle(sec.atual)}</p>}{(narrativas.get(sec.id)?.length||0)>0&&<p data-p6-relato-bundle={sec.id}>{narrativas.get(sec.id)!.join(' ')}</p>}<div data-p6-bundle-editor-local style={{zoom:escalaReferencia/zoom,'--acao-zoom':escalaReferencia/100} as React.CSSProperties} className="empty:hidden mt-2 min-w-0"/></section>)}</article>:<p className="p-6 text-center text-sm">Sem dados do paciente neste leito.</p>}</div>
 {!ocultarNavegacao&&<NavegacaoResumos area="bundle" onRetornar={onRetornarEvolucao} escala={escalaAtalhos} leitos={leitos} leito={leito} setor={setor} onLeito={onLeito} onApp={onApp} onResumo={onResumo}/>}
 </div></div>
}



export function ResumoBundle(props:Props){
 return <ConteudoResumoBundle {...props}/>
}
