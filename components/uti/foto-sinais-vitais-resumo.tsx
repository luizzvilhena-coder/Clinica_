'use client'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Image as ImageIcon,X} from 'lucide-react'
import type {LeitoState} from '@/lib/uti'

const dataBR=(data:string)=>/^\d{4}-\d{2}-\d{2}$/.test(data)?data.split('-').reverse().join('/'):data

/** Consulta as fotos já vinculadas ao paciente, sem alterar o prontuário. */
export function FotoSinaisVitaisResumo({s,numero,setor='UTI'}:{s:LeitoState;numero:number;setor?:string}){
 const [selecionada,setSelecionada]=useState<string|null>(null)
 const [rotacao,setRotacao]=useState(0)
 const [erro,setErro]=useState(false)
 const dialogRef=useRef<HTMLDialogElement>(null)
 const fotos=(Array.isArray(s.fotosSinaisVitais)?s.fotosSinaisVitais:[])
  .filter(f=>f&&typeof f.id==='string'&&typeof f.data==='string')
  .slice().sort((a,b)=>b.data.localeCompare(a.data)||(b.criadoEm||0)-(a.criadoEm||0))
 const aberta=fotos.find(f=>f.id===selecionada)
 useEffect(()=>{setSelecionada(null);setErro(false)},[numero,setor,s.nomeCompleto,s.dataNascimento,s.prontuario])
 useEffect(()=>{
  if(!aberta)return
  const dialog=dialogRef.current
  // Caixa não modal: a evolução continua clicável ao redor da foto.
  if(dialog&&!dialog.open)dialog.show()
  return()=>{if(dialog?.open)dialog.close()}
 },[aberta?.id])
 if(!fotos.length)return null
 const abrir=(id:string)=>{setRotacao(0);setErro(false);setSelecionada(id)}
 const fechar=()=>setSelecionada(null)
 const parametros=aberta?new URLSearchParams({numero:String(numero),id:aberta.id,setor}):null
 return <>
  <button type="button" onClick={()=>abrir(fotos[0].id)} aria-haspopup="dialog" className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-md border border-primary/40 bg-card px-2 py-1 text-xs font-bold text-primary hover:bg-primary/10"><ImageIcon size={15} aria-hidden="true"/>Ver foto · {dataBR(fotos[0].data)}</button>
  {aberta&&typeof document!=='undefined'&&createPortal(<dialog ref={dialogRef} data-p6-foto-sinais-vitais-aberta aria-label="Foto salva dos sinais vitais" onCancel={event=>{event.preventDefault();fechar()}} onClick={event=>{if(event.target===event.currentTarget)fechar()}} className="fixed right-3 top-3 m-0 flex h-[50dvh] max-h-[50dvh] min-w-[320px] w-[min(40vw,680px)] max-w-none flex-col overflow-hidden rounded-xl border bg-card p-3 text-foreground shadow-2xl max-md:left-2 max-md:right-2 max-md:top-2 max-md:h-[50dvh] max-md:max-h-[50dvh] max-md:min-w-0 max-md:w-auto">
   <div className="flex min-h-0 flex-1 flex-col gap-2">
    <header className="flex flex-wrap items-center justify-between gap-2">
     <strong className="text-sm">Sinais vitais · {dataBR(aberta.data)}</strong>
     <div className="flex flex-wrap gap-2"><button type="button" aria-label="Girar foto para a esquerda" className="rounded border px-3 py-1.5 text-xs" onClick={()=>setRotacao(r=>(r+270)%360)}>↶ 90°</button><button type="button" aria-label="Girar foto para a direita" className="rounded border px-3 py-1.5 text-xs" onClick={()=>setRotacao(r=>(r+90)%360)}>↷ 90°</button></div>
     <button type="button" onClick={fechar} aria-label="Fechar foto dos sinais vitais" autoFocus className="inline-flex min-h-9 items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-bold"><X size={16} aria-hidden="true"/>Fechar</button>
    </header>
    {fotos.length>1&&<label className="flex flex-wrap items-center gap-2 text-xs font-semibold">Fotos salvas<select aria-label="Selecionar foto dos sinais vitais" value={aberta.id} onChange={event=>abrir(event.target.value)} className="min-h-9 rounded-md border bg-background px-2">{fotos.map((foto,i)=><option key={foto.id} value={foto.id}>{dataBR(foto.data)} · Foto {i+1}</option>)}</select></label>}
    {erro?<p role="alert" className="rounded border border-destructive/40 p-3 text-sm text-destructive">Não foi possível abrir esta foto. Feche e tente novamente.</p>:<div className="flex min-h-0 flex-1 items-center justify-center overflow-auto rounded-md bg-background/40 p-1"><img key={aberta.id} src={'/api/foto-sinais-vitais?'+parametros} alt={'Foto dos sinais vitais de '+dataBR(aberta.data)} onError={()=>setErro(true)} style={{transform:`rotate(${rotacao}deg)`,maxWidth:'100%',maxHeight:'100%'}} className="mx-auto object-contain"/></div>}
   </div>
  </dialog>,document.body)}
 </>
}

