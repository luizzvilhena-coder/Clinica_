'use client'
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react'
let ordem=12200
export function JanelaClinicaP6({topico,titulo,escala,onClose,onSave,children,embutida=false}:{embutida?:boolean;topico:string;titulo:string;escala:number;onClose:()=>void;onSave:()=>Promise<boolean>;children:ReactNode}){
 const [pos,setPos]=useState<{left:number;top:number}|null>(null),[z,setZ]=useState(()=>Math.min(++ordem,12500)),[salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 const painel=useRef<HTMLDivElement>(null),gesto=useRef<{x:number;y:number;left:number;top:number}|null>(null)
 const limitar=(left:number,top:number)=>{const r=painel.current?.getBoundingClientRect();return {left:Math.max(0,Math.min(window.innerWidth-Math.min(120,r?.width||120),left)),top:Math.max(0,Math.min(window.innerHeight-70,top))}}
 useEffect(()=>{const resize=()=>setPos(v=>v?limitar(v.left,v.top):null);window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[])
 const salvar=async()=>{setSalvando(true);setAviso('');try{setAviso(await onSave()?'Salvo no banco.':'Não foi possível confirmar. Tente novamente.')}catch{setAviso('Não foi possível confirmar.')}finally{setSalvando(false)}}
 return <div ref={painel} role={embutida?"region":"dialog"} aria-modal={embutida?undefined:false} aria-label={titulo} data-p6-janela-clinica={topico} data-p6-editor-embutido={embutida||undefined} onPointerDown={e=>{e.stopPropagation();setZ(Math.min(++ordem,12500))}} onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape'&&!salvando){e.stopPropagation();onClose()}}} className={(embutida?"relative w-full":"fixed shadow-2xl")+" flex min-h-0 flex-col rounded-lg border border-primary/60 bg-card text-foreground"} style={embutida?undefined:{zIndex:z,width:'min('+900*escala+'px,94vw)',height:'calc(100dvh - 8px)',maxHeight:'calc(100dvh - 8px)',...(pos??{top:4,right:4})}}>
   <div className="p6-editor-card-painel flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg" data-p6-editor-topico={topico} style={{zoom:embutida?1:escala,'--p6-editor-fonte':embutida?'14px':Math.max(8,Math.round(14*escala))/escala+'px'} as CSSProperties}>
    <header className={"flex shrink-0 items-center justify-between gap-2 border-b p-2"+(embutida?"":" cursor-move touch-none select-none")} onPointerDown={e=>{if(embutida||(e.target as HTMLElement).closest('button')||!e.isPrimary||e.button!==0)return;const r=painel.current?.getBoundingClientRect();if(!r)return;gesto.current={x:e.clientX,y:e.clientY,left:r.left,top:r.top};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{const g=gesto.current;if(g&&e.currentTarget.hasPointerCapture(e.pointerId))setPos(limitar(g.left+e.clientX-g.x,g.top+e.clientY-g.y))}} onLostPointerCapture={()=>{gesto.current=null}}>
     <strong className="min-w-0 flex-1 truncate" title={titulo}>{titulo}</strong><div className="flex shrink-0 gap-1"><button type="button" disabled={salvando} onClick={()=>void salvar()} className="rounded border bg-primary px-2 py-1 text-primary-foreground">{salvando?'Salvando…':'Salvar'}</button><button type="button" disabled={salvando} onClick={onClose} aria-label="Fechar janela" className="rounded border px-2 py-1">×</button></div>
    </header>
    <div className="min-h-0 flex-1 overflow-auto p-2">{children}</div>{aviso&&<p role="status" className="shrink-0 border-t p-2 text-xs">{aviso}</p>}
   </div>
 </div>
}
