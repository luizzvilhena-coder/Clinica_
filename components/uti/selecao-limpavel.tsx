'use client'
import {useEffect,useRef,type InputHTMLAttributes} from 'react'
/** Use native events so the existing React handler, autosave and validation still run. */
export function limparControle(el:HTMLInputElement|HTMLSelectElement){
 if(el.disabled||el instanceof HTMLInputElement&&el.readOnly)return
 if(el instanceof HTMLSelectElement&&!Array.from(el.options).some(o=>o.value==='')){const vazio=document.createElement('option');vazio.value='';vazio.textContent='Sem seleção';el.prepend(vazio)}
 const proto=el instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype
 Object.getOwnPropertyDescriptor(proto,'value')!.set!.call(el,'')
 el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.blur()
}
export function ControleLimpavel(props:InputHTMLAttributes<HTMLInputElement>){
 const ref=useRef<HTMLInputElement>(null)
 return <div className="p6-data-com-limpar flex min-w-0 items-center gap-1"><input {...props} ref={ref}/><button data-p6-ui-keep type="button" aria-label={'Limpar '+(props['aria-label']||'data ou horário')} disabled={!props.value||props.disabled||props.readOnly} className="shrink-0 rounded border px-2 py-1" onClick={()=>{if(ref.current)limparControle(ref.current)}}>×</button></div>
}
/** A single focus accessory covers native date/time/select controls without changing card geometry. */
export function useControlesLimpaveis(){
 useEffect(()=>{
  let alvo:HTMLInputElement|HTMLSelectElement|null=null
  const botao=document.createElement('button');botao.type='button';botao.dataset.p6UiKeep='true';botao.textContent='Limpar';botao.className='p6-limpar-controle-ativo';botao.hidden=true;document.body.append(botao)
  const valido=(el:unknown):el is HTMLInputElement|HTMLSelectElement=>el instanceof HTMLSelectElement||el instanceof HTMLInputElement&&['date','time','datetime-local','month','week'].includes(el.type)
  const posicionar=()=>{if(!alvo?.isConnected||!alvo.value){botao.hidden=true;return}const r=alvo.getBoundingClientRect();botao.style.left=Math.max(4,Math.min(window.innerWidth-82,r.right-78))+'px';botao.style.top=Math.max(4,Math.min(window.innerHeight-44,r.bottom+2))+'px';botao.hidden=false}
  const foco=(e:Event)=>{if(e.target===botao)return;const el=e.target;if(!valido(el)||el.disabled||el instanceof HTMLInputElement&&el.readOnly||!el.closest('.p6-nextpep-shell,[data-p6-janela-clinica],.p6-resumo-popup,[data-p6-resumo-bundle]')||el.closest('.p6-data-com-limpar,nav,[role="tablist"],.p6-navegacao-resumos,.p6-cabecalho-resumo-unico')){alvo=null;botao.hidden=true;return}alvo=el;botao.setAttribute('aria-label','Limpar '+(el.getAttribute('aria-label')||el.closest('label')?.textContent?.trim().slice(0,80)||'seleção'));posicionar()}
  const sair=()=>{queueMicrotask(()=>{if(document.activeElement!==alvo&&document.activeElement!==botao){alvo=null;botao.hidden=true}})}
  const mudar=()=>{if(alvo)posicionar()}
  botao.onpointerdown=e=>e.preventDefault();botao.onclick=e=>{e.preventDefault();e.stopPropagation();if(alvo)limparControle(alvo);botao.hidden=true}
  document.addEventListener('focusin',foco);document.addEventListener('focusout',sair);document.addEventListener('change',mudar);document.addEventListener('input',mudar);window.addEventListener('resize',mudar);document.addEventListener('scroll',mudar,true)
  return()=>{botao.remove();document.removeEventListener('focusin',foco);document.removeEventListener('focusout',sair);document.removeEventListener('change',mudar);document.removeEventListener('input',mudar);window.removeEventListener('resize',mudar);document.removeEventListener('scroll',mudar,true)}
 },[])
}
