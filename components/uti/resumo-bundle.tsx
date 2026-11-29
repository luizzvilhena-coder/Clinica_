'use client'
import {useEffect,useRef,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {gerarResumoBundle,textoResumoBundle} from '@/lib/resumo-bundle'
import {rotuloLeitoP6} from '@/lib/setores-p6'
import {NavegacaoResumos} from './navegacao-resumos'
import {CabecalhoResumo} from './cabecalho-resumo'
type Props={s:LeitoState|null;leito:number;leitos:number[];setor:string;chave:string;onLeito:(n:number)=>void;onClose:()=>void;zoom:number;onZoom:(n:number)=>void;padrao:number;onResumo:()=>void;onApp:()=>void;escalaAtalhos:number}
export function ResumoBundle({s,leito,leitos,setor,chave,onLeito,onClose,zoom,onZoom,padrao,onResumo,onApp,escalaAtalhos}:Props){
 const painel=useRef<HTMLDivElement>(null),fechar=useRef(onClose),irResumo=useRef(onResumo),navegacao=useRef({leitos,onLeito})
 fechar.current=onClose;irResumo.current=onResumo;navegacao.current={leitos,onLeito}
 const [copia,setCopia]=useState('')
 useEffect(()=>{
  const anterior=document.activeElement as HTMLElement|null,overflow=document.body.style.overflow
  document.body.style.overflow='hidden';painel.current?.focus({preventScroll:true})
  const tecla=(e:KeyboardEvent)=>{
   if(e.isComposing||e.repeat&&e.altKey)return
   if(e.altKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyC'||e.key.toLocaleLowerCase()==='c')){e.preventDefault();e.stopImmediatePropagation();fechar.current();return}
   if(e.altKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){const codigo=e.code||'',k=/^(?:Digit|Numpad)[0-9]$/.test(codigo)?codigo.slice(-1):e.key;if(/^[0-9]$/.test(k)){const n=Number(k)===0?10:Number(k);if(navegacao.current.leitos.includes(n)){e.preventDefault();e.stopImmediatePropagation();navegacao.current.onLeito(n);return}}}
   if((e.key==='Shift'&&e.altKey||e.key==='Alt'&&e.shiftKey)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();irResumo.current();return}
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();fechar.current();return}
   if(e.key!=='Tab')return
   const xs=Array.from(painel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')||[])
   const primeiro=xs[0],ultimo=xs.at(-1)
   if(e.shiftKey&&(document.activeElement===primeiro||document.activeElement===painel.current)){e.preventDefault();ultimo?.focus()}
   else if(!e.shiftKey&&(document.activeElement===ultimo||!painel.current?.contains(document.activeElement))){e.preventDefault();primeiro?.focus()}
  }
  window.addEventListener('keydown',tecla,true)
  return()=>{window.removeEventListener('keydown',tecla,true);document.body.style.overflow=overflow;if(anterior?.isConnected)anterior.focus({preventScroll:true})}
 },[])
 useEffect(()=>{setCopia('');painel.current?.querySelector('[data-bundle-papel-rolagem]')?.scrollTo({top:0})},[leito,chave])
 const secoes=s?gerarResumoBundle(s,chave):[]
 const data=chave.split(':')[0].split('-').reverse().join('/'),turno=chave.split(':').slice(1).join(':')
 return <div data-p6-resumo-bundle className="p6-bundle-resumo-fundo" onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
 <div ref={painel} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Revisão do bundle" className="p6-bundle-resumo-painel">
  <CabecalhoResumo identidade={'LEITO '+rotuloLeitoP6(setor,leito)+((s?.nomeCompleto||s?.iniciais)?' — '+(s.nomeCompleto||s.iniciais):'')} diagnostico={s?.diag} zoom={zoom} onZoom={onZoom} padrao={padrao} area="bundle" onClose={onClose}/>
  <div className="p6-bundle-resumo-barra"><button type="button" disabled={!s} onClick={async()=>{try{await navigator.clipboard.writeText(`LEITO ${rotuloLeitoP6(setor,leito)}${s?.iniciais?' — '+s.iniciais:''}\nREVISÃO DO BUNDLE — ${data} · ${turno}\n\n`+textoResumoBundle(s!,chave));setCopia('Copiado')}catch{setCopia('Não foi possível copiar')}}}>{copia||'Copiar'}</button></div>
  <div data-bundle-papel-rolagem className="p6-bundle-resumo-rolagem">{s?<article className="p6-bundle-resumo-papel" style={{zoom:zoom/100}}><p className="p6-bundle-resumo-nota">Tratamentos atuais e revisões registradas. Registros de revisão por plantão: {data} · {turno}.</p>{secoes.map(sec=><section key={sec.id}><h4>{sec.titulo}</h4>{sec.atual.length>0&&<p><b>Atual: </b>{sec.atual.join(' ')}</p>}{sec.revisao.length>0?<p><b>Revisão: </b>{sec.revisao.join(' ')}</p>:<p className="p6-bundle-resumo-sem-registro">Sem revisão específica registrada neste plantão.</p>}</section>)}</article>:<p className="p-6 text-center text-sm">Sem dados do paciente neste leito.</p>}</div>
 <NavegacaoResumos area="bundle" escala={escalaAtalhos} leitos={leitos} leito={leito} setor={setor} onLeito={onLeito} onApp={onApp} onResumo={onResumo}/>
 </div></div>
}
