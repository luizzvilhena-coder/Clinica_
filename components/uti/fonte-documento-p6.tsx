'use client'
import {useEffect,useState,type CSSProperties} from 'react'
import './fonte-documento-p6.css'

/** A preferência é local ao modelo. Não altera o rascunho nem identifica o paciente. */
export function useFonteDocumentoP6(modelo:string){
 const chave='p6:fonte-documento:'+modelo
 const [preferencia,definir]=useState({chave,percentual:100})
 const percentual=chave===preferencia.chave?preferencia.percentual:100
 useEffect(()=>{
  try{
   const salvo=Number(window.localStorage.getItem(chave))
   definir({chave,percentual:salvo>=70&&salvo<=150&&salvo%10===0?salvo:100})
  }catch{definir({chave,percentual:100})}
 },[chave])
 function mudar(valor:number){
  const percentual=Math.max(70,Math.min(150,valor))
  definir({chave,percentual})
  try{window.localStorage.setItem(chave,String(percentual))}catch{/* Uso sem armazenamento local. */}
 }
 const classe='h-10 min-w-10 rounded-md border border-blue-400 bg-background px-2 font-semibold text-blue-800 disabled:opacity-40 dark:text-blue-200'
 const controleFonte=<div role="group" aria-label="Fonte do documento" className="my-2 flex flex-wrap items-center justify-end gap-1.5 text-sm print:hidden">
  <span className="mr-1 font-semibold">Fonte</span>
  <button type="button" className={classe} aria-label="Diminuir fonte do documento" disabled={percentual<=70} onClick={()=>mudar(percentual-10)}>A−</button>
  <button type="button" className={classe} aria-label="Restaurar fonte para 100%" title="Restaurar 100%" onClick={()=>mudar(100)}><span aria-live="polite">{percentual}%</span></button>
  <button type="button" className={classe} aria-label="Aumentar fonte do documento" disabled={percentual>=150} onClick={()=>mudar(percentual+10)}>A+</button>
  {percentual!==100&&<small className="w-full text-right text-muted-foreground">Ao imprimir, textos longos podem diminuir para caber na ficha.</small>}
 </div>
 const escalaFonte=percentual/100
 const atributosFonte={'data-p6-fonte-documento':modelo,style:{'--p6-escala-documento':escalaFonte} as CSSProperties}
 return {escalaFonte,controleFonte,atributosFonte}
}
