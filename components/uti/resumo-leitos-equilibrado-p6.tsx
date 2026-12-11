'use client'
import {Children,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {equilibrarResumoLeitosP6} from '@/lib/equilibrar-resumo-leitos-p6'
type Posicao={lado:number;top:number}
export function ResumoLeitosEquilibradoP6({fixosEsquerda,moveis,fixosDireita,chaveLayout}:{fixosEsquerda:ReactNode[];moveis:ReactNode[];fixosDireita:ReactNode[];chaveLayout?:string}){
 const a=Children.toArray(fixosEsquerda),m=Children.toArray(moveis),b=Children.toArray(fixosDireita)
 const itens=[...a,...m,...b],root=useRef<HTMLDivElement>(null)
 const [layout,setLayout]=useState<{posicoes:Posicao[];altura:number}|null>(null)
 useLayoutEffect(()=>{
  const el=root.current;if(!el)return
  let frame=0
  let lados:number[]|null=null
  const medir=()=>{
   frame=0
   const cards=Array.from(el.children) as HTMLElement[],h=cards.map(c=>c.offsetHeight),gap=8
   // Distribua uma vez por leito. Zoom e expansões só recalculam as
   // alturas, sem fazer os cartões saltarem de uma coluna para a outra.
   if(!lados){
    const abertas=cards.map((card,i)=>{
     const cabecalho=card.querySelector<HTMLElement>('.p6-card-resumo-cabecalho'),corpo=card.querySelector<HTMLElement>('.p6-card-resumo-corpo')
     return cabecalho&&corpo?cabecalho.offsetHeight+corpo.offsetHeight+2:h[i]
    })
    lados=equilibrarResumoLeitosP6(abertas.slice(0,a.length),abertas.slice(a.length+m.length),abertas.slice(a.length,a.length+m.length),gap)
   }
   const distribuicao=lados
   const esquerda=[...a.map((_,i)=>i),...m.flatMap((_,i)=>distribuicao[i]===0?[a.length+i]:[])],direita=[...m.flatMap((_,i)=>distribuicao[i]===1?[a.length+i]:[]),...b.map((_,i)=>a.length+m.length+i)]
   const posicoes:Posicao[]=[],alturas=[0,0]
   for(const [lado,indices] of [esquerda,direita].entries())for(const i of indices){posicoes[i]={lado,top:alturas[lado]};alturas[lado]+=h[i]+gap}
   const next={posicoes,altura:Math.max(0,...alturas.map(h=>h-gap))}
   setLayout(prev=>JSON.stringify(prev)===JSON.stringify(next)?prev:next)
  }
  medir()
  const agendar=()=>{if(!frame)frame=requestAnimationFrame(medir)}
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(agendar)
  const expansao=new MutationObserver(agendar)
  expansao.observe(el,{subtree:true,attributes:true,attributeFilter:['data-p6-resumo-fechado','open']})
  observer?.observe(el);for(const c of Array.from(el.children)){observer?.observe(c);const corpo=c.querySelector('.p6-card-resumo-corpo');if(corpo)observer?.observe(corpo)}
  window.addEventListener('resize',agendar)
  return()=>{observer?.disconnect();expansao.disconnect();window.removeEventListener('resize',agendar);if(frame)cancelAnimationFrame(frame)}
 },[chaveLayout,a.length,m.length,b.length])
 return <div ref={root} data-p6-resumo-equilibrado className="relative w-full" style={{height:layout?.altura}}>{itens.map((item,i)=>{
  const p=layout?.posicoes[i]
  return <div key={i<a.length?'fixo-esq-'+i:i<a.length+m.length?'movel-'+(i-a.length):'fixo-dir-'+(i-a.length-m.length)} className="p6-resumo-coluna" data-p6-resumo-lado={p?.lado===1?'direita':'esquerda'} style={{position:p?'absolute':'relative',width:'calc((100% - 8px) / 2)',left:p?.lado===1?'calc((100% + 8px) / 2)':0,top:p?.top}}>{item}</div>
 })}</div>
}
