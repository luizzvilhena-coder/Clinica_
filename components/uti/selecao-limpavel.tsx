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
 return <div className="p6-data-com-limpar flex min-w-0 items-center gap-1"><input {...props} ref={ref}/><button data-p6-x data-p6-ui-keep type="button" aria-label={'Limpar '+(props['aria-label']||'data ou horário')} disabled={!props.value||props.disabled||props.readOnly} className="shrink-0 rounded border px-2 py-1" onClick={()=>{if(ref.current)limparControle(ref.current)}}>×</button></div>
}
/** Native selectors can return to an empty choice; no floating action is created. */
export function useControlesLimpaveis(){
 useEffect(()=>{
  const foco=(e:FocusEvent)=>{const el=e.target;if(!(el instanceof HTMLSelectElement)||el.disabled||el.multiple||!el.closest('.p6-nextpep-shell,[data-p6-janela-clinica],.p6-resumo-popup,[data-p6-resumo-bundle]')||el.closest('nav,.p6-navegacao-resumos,.p6-cabecalho-resumo-unico'))return
   if(!Array.from(el.options).some(o=>o.value==='')){const vazio=document.createElement('option');vazio.value='';vazio.textContent='Sem seleção';el.prepend(vazio)}
  }
  document.addEventListener('focusin',foco)
  return()=>document.removeEventListener('focusin',foco)
 },[])
}
