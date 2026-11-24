'use client'
import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'

type Lado='esquerda'|'direita'
// Measure only the existing cards, never the extra card: otherwise moving it
// to a shorter column would cause a ResizeObserver feedback loop.
function alturaBase(coluna:HTMLElement){
 const filhos=Array.from(coluna.children).filter(el=>!el.hasAttribute('data-p6-resumo-extra'))
 if(!filhos.length)return 0
 return filhos[filhos.length-1].getBoundingClientRect().bottom-filhos[0].getBoundingClientRect().top
}
export function colunaMaisLivre(esquerda:number,direita:number):Lado{
 return esquerda<=direita?'esquerda':'direita'
}
export function ColunasResumoAdaptaveis({esquerda,direita,extra}:{esquerda:ReactNode;direita:ReactNode;extra:ReactNode}){
 const [lado,setLado]=useState<Lado>('esquerda')
 const refEsquerda=useRef<HTMLDivElement>(null),refDireita=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{
  const a=refEsquerda.current,b=refDireita.current
  if(!a||!b)return
  let quadro=0
  const medir=()=>{quadro=0;setLado(colunaMaisLivre(alturaBase(a),alturaBase(b)))}
  medir()
  if(typeof ResizeObserver==='undefined')return
  const observer=new ResizeObserver(()=>{if(!quadro)quadro=requestAnimationFrame(medir)})
  observer.observe(a);observer.observe(b)
  return()=>{observer.disconnect();if(quadro)cancelAnimationFrame(quadro)}
 },[])
 return <div className="p6-resumo-colunas-independentes">
  <div ref={refEsquerda} className="p6-resumo-coluna">{esquerda}{lado==='esquerda'&&<div data-p6-resumo-extra="true">{extra}</div>}</div>
  <div ref={refDireita} className="p6-resumo-coluna">{direita}{lado==='direita'&&<div data-p6-resumo-extra="true">{extra}</div>}</div>
 </div>
}
