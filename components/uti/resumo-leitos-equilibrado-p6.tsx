'use client'
import {Children,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {equilibrarResumoLeitosP6} from '@/lib/equilibrar-resumo-leitos-p6'
type Posicao={lado:number;top:number}
export function ResumoLeitosEquilibradoP6({fixosEsquerda,moveis,fixosDireita}:{fixosEsquerda:ReactNode[];moveis:ReactNode[];fixosDireita:ReactNode[]}){
 const a=Children.toArray(fixosEsquerda),m=Children.toArray(moveis),b=Children.toArray(fixosDireita)
 const itens=[...a,...m,...b],root=useRef<HTMLDivElement>(null)
 const [layout,setLayout]=useState<{posicoes:Posicao[];altura:number}|null>(null)
 const ladosAnteriores=useRef<number[]>([])
 useLayoutEffect(()=>{
  const el=root.current;if(!el)return
  let frame=0
  const medir=()=>{
   frame=0
   const cards=Array.from(el.children) as HTMLElement[],h=cards.map(c=>c.offsetHeight),gap=8
   // A ampliação altera a altura, mas conserva a coluna e a sequência dos cards.
   const ampliado=!!el.querySelector('[data-p6-registro-ampliado="true"]')
   const lados=ampliado&&ladosAnteriores.current.length===m.length?ladosAnteriores.current:equilibrarResumoLeitosP6(h.slice(0,a.length),h.slice(a.length+m.length),h.slice(a.length,a.length+m.length),gap)
   ladosAnteriores.current=lados
   const esquerda=[...a.map((_,i)=>i),...m.flatMap((_,i)=>lados[i]===0?[a.length+i]:[])],direita=[...m.flatMap((_,i)=>lados[i]===1?[a.length+i]:[]),...b.map((_,i)=>a.length+m.length+i)]
   const posicoes:Posicao[]=[],alturas=[0,0]
   for(const [lado,indices] of [esquerda,direita].entries())for(const i of indices){posicoes[i]={lado,top:alturas[lado]};alturas[lado]+=h[i]+gap}
   const next={posicoes,altura:Math.max(0,...alturas.map(h=>h-gap))}
   setLayout(prev=>JSON.stringify(prev)===JSON.stringify(next)?prev:next)
  }
  medir()
  const agendar=()=>{if(!frame)frame=requestAnimationFrame(medir)}
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(agendar)
  const expansao=new MutationObserver(agendar)
  expansao.observe(el,{subtree:true,attributes:true,attributeFilter:['data-p6-registro-ampliado']})
  observer?.observe(el);for(const c of Array.from(el.children))observer?.observe(c)
  window.addEventListener('resize',agendar)
  return()=>{observer?.disconnect();expansao.disconnect();window.removeEventListener('resize',agendar);if(frame)cancelAnimationFrame(frame)}
 },[a.length,m.length,b.length])
 return <div ref={root} data-p6-resumo-equilibrado className="relative w-full" style={{height:layout?.altura}}>{itens.map((item,i)=>{
  const p=layout?.posicoes[i]
  return <div key={i<a.length?'fixo-esq-'+i:i<a.length+m.length?'movel-'+(i-a.length):'fixo-dir-'+(i-a.length-m.length)} className="p6-resumo-coluna" data-p6-resumo-lado={p?.lado===1?'direita':'esquerda'} style={{position:p?'absolute':'relative',width:'calc((100% - 8px) / 2)',left:p?.lado===1?'calc((100% + 8px) / 2)':0,top:p?.top}}>{item}</div>
 })}</div>
}
