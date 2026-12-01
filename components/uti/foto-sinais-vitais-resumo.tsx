'use client'
import {ControleZoom} from './controle-zoom'
import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {createPortal} from 'react-dom'
import {Image as ImageIcon,X} from 'lucide-react'
import type {LeitoState} from '@/lib/uti'

const dataBR=(data:string)=>/^\d{4}-\d{2}-\d{2}$/.test(data)?data.split('-').reverse().join('/'):data

/** Consulta as fotos já vinculadas ao paciente, sem alterar o prontuário. */
export function FotoSinaisVitaisResumo({s,numero,setor='UTI',fotosAnexadas,avaliacaoId,titulo='Sinais vitais',urlsLocais,rotulo,tipoFoto,enfermariaLegada=false}:{s:LeitoState;numero:number;setor?:string;fotosAnexadas?:NonNullable<LeitoState['fotosSinaisVitais']>;avaliacaoId?:string;titulo?:string;urlsLocais?:Record<string,string>;rotulo?:string;tipoFoto?:'glicemia';enfermariaLegada?:boolean}){
 const [selecionada,setSelecionada]=useState<string|null>(null)
 const [rotacao,setRotacao]=useState(0)
 const [erro,setErro]=useState(false)
 const [posicao,setPosicao]=useState<CSSProperties>({right:8,top:8,width:'40vw',height:'50dvh'})
 const [zoom,setZoom]=useState(1)
 const [manual,setManual]=useState<{left:number;top:number}|null>(null)
 const gesto=useRef<{x:number;y:number;left:number;top:number}|null>(null)
 const imagemRef=useRef<HTMLDivElement>(null)
 const [areaImagem,setAreaImagem]=useState({width:0,height:0})
 const [tamanhoFoto,setTamanhoFoto]=useState({width:0,height:0})
 const fotos=(fotosAnexadas??(Array.isArray(s.fotosSinaisVitais)?s.fotosSinaisVitais:[]))
  .filter(f=>f&&typeof f.id==='string'&&typeof f.data==='string')
  .slice().sort((a,b)=>b.data.localeCompare(a.data)||(b.criadoEm||0)-(a.criadoEm||0))
 const aberta=fotos.find(f=>f.id===selecionada)
 useEffect(()=>{setSelecionada(null);setErro(false)},[numero,setor,s.nomeCompleto,s.dataNascimento,s.prontuario,avaliacaoId])
 useEffect(()=>{
  if(!aberta)return
  const alinhar=()=>{
   const evolucao=Array.from(document.querySelectorAll<HTMLElement>('.p6-resumo-evolucao-coluna .p6-evolucao-completa-resumo,.p6-evolucao-mobile .p6-evolucao-completa-resumo'))
    .find(elemento=>elemento.getBoundingClientRect().width>0&&elemento.getBoundingClientRect().height>0)
   const caixa=evolucao?.getBoundingClientRect()
   if(window.innerWidth>=768&&caixa){
    setPosicao({left:caixa.left,top:caixa.top,width:caixa.width,height:Math.min(caixa.height,window.innerHeight*.5)})
   }else{
    setPosicao({right:8,top:8,width:window.innerWidth>=768?'40vw':'calc(100vw - 16px)',height:'50dvh'})
   }
  }
  alinhar()
  const observer=new ResizeObserver(alinhar)
  document.querySelectorAll('.p6-resumo-evolucao-coluna,.p6-evolucao-mobile').forEach(elemento=>observer.observe(elemento))
  const fecharComEsc=(event:KeyboardEvent)=>{if(event.key==='Escape')setSelecionada(null)}
  window.addEventListener('keydown',fecharComEsc)
  window.addEventListener('resize',alinhar)
  window.addEventListener('scroll',alinhar,true)
  return()=>{observer.disconnect();window.removeEventListener('keydown',fecharComEsc);window.removeEventListener('resize',alinhar);window.removeEventListener('scroll',alinhar,true)}
 },[aberta?.id])
 useEffect(()=>{
  const area=imagemRef.current
  if(!area)return
  const observer=new ResizeObserver(([entry])=>setAreaImagem({width:entry.contentRect.width,height:entry.contentRect.height}))
  observer.observe(area)
  return()=>observer.disconnect()
 },[aberta?.id,erro])
 if(!fotos.length)return null
 const abrir=(id:string)=>{setZoom(1);setManual(null);setRotacao(0);setErro(false);setTamanhoFoto({width:0,height:0});setSelecionada(id)}
 const fechar=()=>setSelecionada(null)
 const parametros=aberta?new URLSearchParams({numero:String(numero),id:aberta.id,setor,...(enfermariaLegada&&setor==='Enfermaria'?{origem:'enfermaria-legada'}:{}),...(tipoFoto?{tipo:tipoFoto}:{}),...(avaliacaoId?{avaliacaoId}:{})}):null
 const girada=rotacao%180!==0
 const ajuste=tamanhoFoto.width&&tamanhoFoto.height?Math.min(areaImagem.width/(girada?tamanhoFoto.height:tamanhoFoto.width),areaImagem.height/(girada?tamanhoFoto.width:tamanhoFoto.height)):0
 return <>
  <button type="button" onClick={()=>abrir(fotos[0].id)} aria-haspopup="dialog" className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-md border border-primary/40 bg-card px-2 py-1 text-xs font-bold text-primary hover:bg-primary/10"><ImageIcon size={15} aria-hidden="true"/>{rotulo||('Ver foto · '+dataBR(fotos[0].data))}</button>
  {aberta&&typeof document!=='undefined'&&createPortal(<div role="dialog" aria-modal="false" data-p6-foto-sinais-vitais-aberta aria-label={"Foto salva · "+titulo} onClick={event=>event.stopPropagation()} style={manual?{...posicao,...manual,right:'auto'}:posicao} className={(avaliacaoId?'fixed z-[12600]':'fixed z-[12550]')+' m-0 flex min-h-0 max-w-none flex-col overflow-hidden rounded-lg border-2 border-primary bg-card p-1 text-foreground shadow-2xl'}>
   <div className="flex min-h-0 flex-1 flex-col gap-2">
    <header className="flex shrink-0 cursor-move touch-none select-none flex-wrap items-center justify-between gap-1"
      onPointerDown={e=>{
       if((e.target as HTMLElement).closest('button')||!e.isPrimary||e.button!==0)return
       const rect=e.currentTarget.closest('[role="dialog"]')!.getBoundingClientRect()
       gesto.current={x:e.clientX,y:e.clientY,left:rect.left,top:rect.top}
       e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={e=>{
       const g=gesto.current
       if(!g||!e.currentTarget.hasPointerCapture(e.pointerId))return
       setManual({left:Math.max(0,Math.min(window.innerWidth-e.currentTarget.offsetWidth,g.left+e.clientX-g.x)),top:Math.max(0,Math.min(window.innerHeight-e.currentTarget.offsetHeight-8,g.top+e.clientY-g.y))})
      }}
      onLostPointerCapture={()=>{gesto.current=null}}>
     <strong className="min-w-0 text-xs">{dataBR(aberta.data)}</strong>
     <div className="flex shrink-0 gap-1"><ControleZoom valor={Math.round(zoom*100)} onChange={valor=>setZoom(valor/100)} padrao={100} rotulo="Zoom da foto" emLinha/><button type="button" aria-label="Girar foto para a esquerda" className="rounded border px-2 py-1 text-xs" onClick={()=>setRotacao(r=>(r+270)%360)}>↶</button><button type="button" aria-label="Girar foto para a direita" className="rounded border px-2 py-1 text-xs" onClick={()=>setRotacao(r=>(r+90)%360)}>↷</button>
     <button type="button" onClick={fechar} aria-label={"Fechar foto · "+titulo} className="inline-flex items-center justify-center rounded-md border p-1 text-xs font-bold"><X size={16} aria-hidden="true"/></button></div>
    </header>
    {fotos.length>1&&<label className="flex flex-wrap items-center gap-2 text-xs font-semibold">Fotos salvas<select aria-label={"Selecionar foto · "+titulo} value={aberta.id} onChange={event=>abrir(event.target.value)} className="min-h-9 rounded-md border bg-background px-2">{fotos.map((foto,i)=><option key={foto.id} value={foto.id}>{dataBR(foto.data)} · Foto {i+1}</option>)}</select></label>}
    {erro?<p role="alert" className="rounded border border-destructive/40 p-3 text-sm text-destructive">Não foi possível abrir esta foto. Feche e tente novamente.</p>:<div ref={imagemRef} className="relative min-h-0 flex-1 overflow-auto rounded bg-background/40"><div style={{position:"relative",width:`${zoom*100}%`,height:`${zoom*100}%`}}><img key={aberta.id} src={urlsLocais?.[aberta.id]||((avaliacaoId?'/api/foto-especialista?':'/api/foto-sinais-vitais?')+parametros)} alt={'Foto · '+titulo+' · '+dataBR(aberta.data)} onLoad={event=>setTamanhoFoto({width:event.currentTarget.naturalWidth,height:event.currentTarget.naturalHeight})} onError={()=>setErro(true)} style={{position:'absolute',left:'50%',top:'50%',transform:`translate(-50%,-50%) rotate(${rotacao}deg)`,width:ajuste?tamanhoFoto.width*ajuste*zoom:'100%',height:ajuste?tamanhoFoto.height*ajuste*zoom:'100%',maxWidth:'none',objectFit:'contain'}}/></div></div>}
   </div>
  </div>,document.body)}
 </>
}

