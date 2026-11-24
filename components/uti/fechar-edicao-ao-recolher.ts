'use client'
import {useEffect,useRef} from 'react'

/** Ao recolher o tópico, descarta seleção temporária do editor sem apagar
 * nenhum dado salvo. Necessário porque os cards permanecem montados no P6. */
export function useFecharEdicaoAoRecolherP6(onFechar:()=>void){
 const ref=useRef<HTMLDivElement>(null)
 const callback=useRef(onFechar)
 callback.current=onFechar
 useEffect(()=>{
  const raiz=ref.current
  if(!raiz)return
  const detalhe=raiz.closest<HTMLDetailsElement>('details[data-topico-leito]')
  const grupo=raiz.closest<HTMLElement>('[data-grupo-card]')
  if(!detalhe&&!grupo)return
  const conferir=()=>{
   if((detalhe&&!detalhe.open)||(grupo&&grupo.dataset.expandido!=='true'))
    callback.current()
  }
  const observer=new MutationObserver(conferir)
  if(detalhe)observer.observe(detalhe,{attributes:true,attributeFilter:['open']})
  if(grupo)observer.observe(grupo,{attributes:true,attributeFilter:['data-expandido']})
  return()=>observer.disconnect()
 },[])
 return ref
}
