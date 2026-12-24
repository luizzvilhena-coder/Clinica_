'use client'
import {createContext,useCallback,useContext,useEffect,useId,useRef,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'

type Pedido={titulo:string;confirmar?:string;cancelar?:string;acao:()=>void;validar?:()=>boolean}
type Confirmar=(pedido:Pedido)=>void
const Contexto=createContext<Confirmar|null>(null)
export function useConfirmacaoPrescricaoP6(){return useContext(Contexto)||((pedido:Pedido)=>pedido.acao())}

export function ConfirmacaoPrescricaoP6({identidade,numero,setor,children}:{identidade:string;numero?:number;setor:string;children:ReactNode}){
 const [pedido,setPedido]=useState<(Pedido&{identidade:string})|null>(null),[erro,setErro]=useState('')
 const atual=useRef(identidade),cancelarRef=useRef<HTMLButtonElement>(null),tituloId=useId()
 atual.current=identidade
 const solicitar=useCallback<Confirmar>(p=>{setErro('');setPedido({...p,identidade:atual.current})},[])
 useEffect(()=>{setPedido(null)},[identidade])
 useEffect(()=>{const trocar=(e:Event)=>{const d=(e as CustomEvent<{setor:string;numero:number}>).detail;if(d?.setor===setor&&d.numero!==numero)setPedido(null)};window.addEventListener('uti:trocar-leito-resumo',trocar);return()=>window.removeEventListener('uti:trocar-leito-resumo',trocar)},[numero,setor])
 useEffect(()=>{if(!pedido)return;const antes=document.activeElement;cancelarRef.current?.focus();return()=>{if(atual.current===pedido.identidade&&antes instanceof HTMLElement&&antes.isConnected)antes.focus({preventScroll:true})}},[pedido])
 const confirmar=()=>{
  if(!pedido||pedido.identidade!==atual.current){setPedido(null);return}
  if(pedido.validar&&!pedido.validar()){setErro('O item mudou. Cancele e confira a prescrição antes de repetir a ação.');return}
  pedido.acao();setPedido(null)
 }
 return <Contexto.Provider value={solicitar}>{children}{pedido&&typeof document!=='undefined'&&createPortal(
  <div data-p6-confirmacao-prescricao className="p6-confirmacao-prescricao" onClick={e=>{e.stopPropagation();if(e.target===e.currentTarget)setPedido(null)}}>
   <section role="alertdialog" aria-modal="true" aria-labelledby={tituloId} onKeyDown={e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setPedido(null)}
    if(e.key==='Tab'){const botoes=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));const primeiro=botoes[0],ultimo=botoes.at(-1);if(e.shiftKey&&document.activeElement===primeiro){e.preventDefault();ultimo?.focus()}else if(!e.shiftKey&&document.activeElement===ultimo){e.preventDefault();primeiro?.focus()}}
   }}>
    <strong id={tituloId}>{pedido.titulo}</strong>{erro&&<p role="alert">{erro}</p>}
    <footer data-p6-acoes="linha"><button type="button" ref={cancelarRef} onClick={()=>setPedido(null)} data-p6-acao="cancelar">{pedido.cancelar||'Cancelar'}</button><button type="button" className="p6-confirmacao-prescricao-confirmar" disabled={!!erro} onClick={confirmar} data-p6-acao="principal">{pedido.confirmar||'Confirmar'}</button></footer>
   </section>
  </div>,document.body)}</Contexto.Provider>
}
