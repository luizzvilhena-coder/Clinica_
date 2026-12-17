'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {useEffect,useRef,useState} from 'react'
import {REFERENCIA_W as W,REFERENCIA_H as H,CAIXAS_REFERENCIA_BELEM,TEXTOS_REFERENCIA_BELEM,CAMPOS_REFERENCIA_BELEM,MARCAS_REFERENCIA_BELEM,LINHAS_REFERENCIA_BELEM} from '@/lib/referencia-belem-modelo-p6'
import type {CamposReferenciaP6} from '@/lib/referencia-contrarreferencia-p6'
import {ControleZoom} from './controle-zoom'
type Props={escalaFonte?:number;campos:CamposReferenciaP6;somenteLeitura:boolean;alterar:(k:string,v:string)=>void}
/** Same geometry drives the on-screen editor and the editable two-page PDF. */
export function ReferenciaBelemImagemP6({escalaFonte=1,campos,somenteLeitura,alterar}:Props){
 const [pagina,setPagina]=useState(0),[zoom,setZoom]=useState(100),[largura,setLargura]=useState(595),viewport=useRef<HTMLDivElement>(null)
 useEffect(()=>{const el=viewport.current;if(!el)return;const medir=()=>setLargura(Math.max(160,el.clientWidth-18));medir();const ro=new ResizeObserver(medir);ro.observe(el);return()=>ro.disconnect()},[])
 const escala=largura/W*zoom/100
 return <details className="p6-documento-modo"><summary>Preencher na imagem / visualizar as duas faces</summary>
  <div className="my-2 flex flex-wrap items-center gap-2">{['Frente','Segunda face'].map((label,p)=><button key={p} type="button" aria-pressed={pagina===p} onClick={()=>setPagina(p)} className={'rounded border px-3 py-2 '+(pagina===p?'bg-primary text-primary-foreground':'')}>{label}</button>)}<div className="ml-auto"><ControleZoom valor={zoom} onChange={setZoom} padrao={100} rotulo="Zoom da ficha"/></div></div>
  <div ref={viewport} className="mx-auto max-h-[80vh] w-full max-w-[760px] overflow-auto rounded border bg-muted p-2">
   <div className="relative bg-white text-black" style={{width:W*escala,height:H*escala}} data-testid="referencia-belem-pagina">
    <svg viewBox={'0 0 '+W+' '+H} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" xmlns="http://www.w3.org/2000/svg">
     {CAIXAS_REFERENCIA_BELEM[pagina].map((r,i)=><rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke="#000" strokeWidth={.8} strokeDasharray={r.dashed?'5 3':undefined}/>)}
     {TEXTOS_REFERENCIA_BELEM[pagina].map((t,i)=><g key={i} transform={t.vertical?'rotate(-90 '+t.x+' '+t.y+')':undefined}>
      {!t.vertical&&<rect x={t.center?t.x:t.x-2} y={t.y-t.size-1} width={t.center?t.w:Math.min(t.w,t.text.length*t.size*.52)+4} height={t.size+3} fill="#fff"/>}
      <text x={t.center?t.x+t.w/2:t.x} y={t.y} textAnchor={t.center?'middle':undefined} fill="#000" ref={el=>{if(el)for(const [k,v] of Object.entries({'text-transform':'none','font-family':'Arial,Helvetica,sans-serif','font-size':t.size+'px','font-weight':t.bold?'700':'400','letter-spacing':'0','word-spacing':'0'}))el.style.setProperty(k,v,'important')}}>{t.text}</text>
     </g>)}
     {LINHAS_REFERENCIA_BELEM.filter(l=>l.page===pagina).map((l,i)=><line key={i} x1={l.x} x2={l.x+l.w} y1={l.y} y2={l.y} stroke="#000" strokeWidth={.6}/>)}
    </svg>
    {CAMPOS_REFERENCIA_BELEM.filter(f=>f.page===pagina).map(f=>{if(f.data)return <DataDocumentoP6 key={f.key} rotulo={f.label+' no formulário'} formato="iso" valor={campos[f.key]||''} somenteLeitura={somenteLeitura} onChange={v=>alterar(f.key,v)} folha={{modelo:'referencia',chave:f.key,campo:f,escala,fonte:Math.min(9,f.h*.72)*escalaFonte}}/>
    const value=campos[f.key]||'',props={'aria-label':f.label+' no formulário',title:f.label,value,readOnly:somenteLeitura,onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>alterar(f.key,e.target.value),className:'absolute text-black',ref:(el:HTMLInputElement|HTMLTextAreaElement|null)=>{if(el)for(const [k,v] of Object.entries({left:f.x*escala+'px',top:f.y*escala+'px',width:f.w*escala+'px',height:f.h*escala+'px','font-size':Math.min(9,f.h*.72)*escalaFonte*escala+'px','font-family':'Arial,Helvetica,sans-serif','line-height':'1.2','font-weight':'400','text-transform':'none','letter-spacing':'0','box-sizing':'border-box',padding:'0 1px',margin:'0','min-height':'0','min-width':'0',border:'0','border-radius':'1px',background:'#dbeafe','box-shadow':'inset 0 0 0 1px #93c5fd',color:'#000',resize:'none'}))el.style.setProperty(k,v,'important')}};return f.multi?<textarea key={f.key} {...props}/>:<input key={f.key} {...props}/>})}
    {MARCAS_REFERENCIA_BELEM.filter(m=>m.page===pagina).map(m=><button key={m.key+m.value} type="button" disabled={somenteLeitura} aria-label={m.label+' no formulário'} aria-pressed={campos[m.key]===m.value} onClick={()=>alterar(m.key,campos[m.key]===m.value?'':m.value)} ref={el=>{if(el)for(const [k,v] of Object.entries({left:m.x*escala+'px',top:m.y*escala+'px',width:m.w*escala+'px',height:m.h*escala+'px','font-size':8*escala+'px','min-height':'0','min-width':'0',padding:'0',margin:'0',border:'0',background:'#dbeafe',color:'#000','line-height':'1'}))el.style.setProperty(k,v,'important')}} className="absolute">{campos[m.key]===m.value?'X':''}</button>)}
   </div>
  </div>
 </details>
}
