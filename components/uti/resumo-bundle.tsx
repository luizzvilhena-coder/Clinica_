'use client'
import {useEffect,useRef,useState} from 'react'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import type {LeitoState} from '@/lib/uti'
import {gerarResumoBundle,textoResumoBundle,separarItensResumoBundle} from '@/lib/resumo-bundle'
import {destinoLeitoBundle,indiceSecaoBundle,topicoEditorBundle} from '@/lib/navegacao-bundle'
import {rotuloLeitoP6} from '@/lib/setores-p6'
import {NavegacaoResumos} from './navegacao-resumos'
import {CabecalhoResumo} from './cabecalho-resumo'
type Props={s:LeitoState|null;leito:number;leitos:number[];setor:string;chave:string;onLeito:(n:number)=>void;onClose:()=>void;zoom:number;onZoom:(n:number)=>void;padrao:number;onResumo:()=>void;onApp:()=>void;escalaAtalhos:number;escalaReferencia?:number;somenteLeitura?:boolean;onEditar?:(topico:string,alvo?:HTMLElement)=>void;embutido?:boolean}
export function ResumoBundle({s,leito,leitos,setor,chave,onLeito,onClose,zoom,onZoom,padrao,onResumo,onApp,escalaAtalhos,escalaReferencia=100,somenteLeitura=false,onEditar,embutido=false}:Props){
 const painel=useRef<HTMLDivElement>(null),fechar=useRef(onClose),irResumo=useRef(onResumo),navegacao=useRef({leitos,onLeito,leito}),secaoAtiva=useRef(-1)
 fechar.current=onClose;irResumo.current=onResumo;navegacao.current={leitos,onLeito,leito}
 const [copia,setCopia]=useState('')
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
 const secoes=s?gerarResumoBundle(s,chave):[]
 const data=chave.split(':')[0].split('-').reverse().join('/'),turno=chave.split(':').slice(1).join(':')
 const copiar=async()=>{if(!s)return;try{await navigator.clipboard.writeText(`LEITO ${rotuloLeitoP6(setor,leito)}${s.iniciais?' — '+s.iniciais:''}\nREVISÃO DO BUNDLE — ${data} · ${turno}\n\n`+textoResumoBundle(s,chave));setCopia('Copiado')}catch{setCopia('Falha ao copiar')}}
 return <div data-p6-resumo-bundle={!embutido||undefined} className={embutido?"p6-bundle-resumo-embutido":"p6-bundle-resumo-fundo"} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
 <div ref={painel} tabIndex={-1} role={embutido?"region":"dialog"} aria-modal={embutido?undefined:true} aria-label="Revisão do bundle" className="p6-bundle-resumo-painel">
  {!embutido&&<CabecalhoResumo identidade={'LEITO '+rotuloLeitoP6(setor,leito)+((s?.nomeCompleto||s?.iniciais)?' — '+(s.nomeCompleto||s.iniciais):'')} diagnostico={s?.diag} zoom={zoom} onZoom={onZoom} padrao={padrao} area="bundle" onClose={onClose} acoes={<button type="button" className="p6-bundle-copiar" disabled={!s} onClick={()=>void copiar()}>{copia||'Copiar'}</button>}/>}
  {embutido&&<div className="flex shrink-0 items-center justify-between gap-1 border-b px-2 py-1"><b className="text-xs">REVISÃO DO BUNDLE</b></div>}
  <div data-bundle-papel-rolagem className="p6-bundle-resumo-rolagem">{s?<article key={contexto} className="p6-bundle-resumo-papel" style={{zoom:zoom/100}}><p className="p6-bundle-resumo-nota">Tratamentos atuais e revisões registradas. Registros de revisão por plantão: {data} · {turno}.</p>{secoes.map(sec=><section key={sec.id} data-bundle-resumo-secao={sec.id}><div className="p6-bundle-secao-cabecalho"><h4><button data-p6-ui-keep type="button" disabled={somenteLeitura||!onEditar} className="p6-bundle-titulo-fechar" aria-label={'Fechar edição de '+sec.titulo.toLocaleLowerCase('pt-BR')} onClick={e=>{const alvo=e.currentTarget.closest('[data-bundle-resumo-secao]')?.querySelector<HTMLElement>('[data-p6-bundle-editor-local]');if(alvo?.querySelector('[data-p6-janela-clinica]'))onEditar?.(topicoEditorBundle(sec.id),alvo)}}>{sec.titulo}</button></h4>{onEditar&&<button type="button" className="p6-resumo-editar" aria-label={'Editar '+sec.titulo.toLocaleLowerCase('pt-BR')+' no bundle'} disabled={somenteLeitura} onClick={e=>{const secao=e.currentTarget.closest<HTMLElement>('[data-bundle-resumo-secao]');const alvo=secao?.querySelector<HTMLElement>('[data-p6-bundle-editor-local]');if(!alvo)return;const jaAberto=!!alvo.querySelector('[data-p6-janela-clinica]');const rolagem=painel.current?.querySelector<HTMLElement>('[data-bundle-papel-rolagem]');const antes=secao?.getBoundingClientRect().top;onEditar(topicoEditorBundle(sec.id),alvo);if(!jaAberto&&rolagem&&secao&&antes!==undefined)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!secao.isConnected)return;const depois=secao.getBoundingClientRect().top;rolagem.scrollTop+=depois-antes}))}}>Editar</button>}<div data-p6-bundle-fechar-local className="p6-bundle-fechar-local"/></div>{sec.atual.length>0&&<p><b>Atual: </b>{separarItensResumoBundle(sec.atual)}</p>}{sec.revisao.length>0?<p><b>Revisão: </b>{separarItensResumoBundle(sec.revisao)}</p>:sec.naoAvaliavel&&sec.atual.length>0?null:<p className="p6-bundle-resumo-sem-registro">{sec.naoAvaliavel?'Não avaliável':'Sem revisão específica registrada neste plantão.'}</p>}<div data-p6-bundle-editor-local style={{zoom:escalaReferencia/zoom}} className="empty:hidden mt-2 min-w-0"/></section>)}</article>:<p className="p-6 text-center text-sm">Sem dados do paciente neste leito.</p>}</div>
 <NavegacaoResumos area="bundle" escala={escalaAtalhos} leitos={leitos} leito={leito} setor={setor} onLeito={onLeito} onApp={onApp} onResumo={onResumo}/>
 </div></div>
}

