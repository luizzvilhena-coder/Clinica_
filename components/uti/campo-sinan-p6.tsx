'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {dataHospitalarP6,dataColadaP6} from '@/lib/data-documento-p6'
import {Fragment,useRef} from 'react'
import {dataSinanP6,celulasCampoSinanP6,editarCelulaSinanP6,valorCampoSinanP6,type CampoSinanP6,type ModeloSinanP6} from '@/lib/sinan-p6'

type Props={modelo?:string;escalaFonte?:number;campo:CampoSinanP6;valor:string;onChange:(v:string)=>void;onBlur:()=>void;pagina?:ModeloSinanP6['pages'][number];onSelect?:()=>void}

/** The form list and the original page edit the same individual digits. */
export function CampoSinanP6Editor({modelo="",escalaFonte=1,campo:f,valor,onChange,onBlur,pagina,onSelect}:Props){
 const refs=useRef<(HTMLInputElement|null)[]>([]),cells=celulasCampoSinanP6(f),texto=valorCampoSinanP6(f,valor)
 const focar=(i:number)=>{refs.current[i]?.focus();refs.current[i]?.select()}
 const aplicar=(el:HTMLInputElement|HTMLButtonElement|null,c:{x:number;y:number;w:number;h:number},centrado=false)=>{
  if(!el)return
  if(!pagina){if(centrado&&!f.square)for(const[k,v]of Object.entries({width:'1.65rem',height:'2rem','min-width':'1.65rem','max-width':'1.65rem','min-height':'2rem','max-height':'2rem',padding:'0','text-align':'center','box-sizing':'border-box','flex-shrink':'0'}))el.style.setProperty(k,v,'important');return}
  const css:Record<string,string>={position:'absolute',left:100*c.x/pagina.w+'%',top:100*c.y/pagina.h+'%',width:100*c.w/pagina.w+'%',height:100*c.h/pagina.h+'%',padding:centrado?'0':'0 1px',margin:'0',border:'0',background:'#dbeafe',color:'#000','font-family':'Arial, sans-serif','font-size':(Math.min(10,c.h*.8,centrado?c.w*.85:10)*escalaFonte/pagina.w*100)+'cqw','line-height':'1','min-height':'0','max-height':'none','border-radius':'0','box-shadow':'inset 0 0 0 0.5px #93c5fd','box-sizing':'border-box','text-transform':'none','text-align':centrado?'center':'left'}
  for(const[k,v]of Object.entries(css))el.style.setProperty(k,v,'important')
 }
 const comum='min-w-0 rounded-md border bg-background text-foreground'
 if(f.mark)return <button type="button" role="checkbox" aria-label={f.label+(pagina?' na imagem':'')} aria-checked={texto==='X'} title={f.label} onClick={e=>{e.stopPropagation();onSelect?.();onChange(texto==='X'?'':'X');onBlur()}} className={pagina?'absolute min-w-0 text-black':comum+' h-8 w-8 p-0 text-center'} ref={el=>aplicar(el,f,true)}>{texto==='X'?'X':''}</button>
 if((!pagina&&dataSinanP6(f))||(!cells.length&&dataHospitalarP6(f.key))){
  return <DataDocumentoP6 rotulo={f.label+(pagina?' na imagem':'')} valor={valor} formato={cells.length?'digitos':'br'}
   onChange={onChange} onSelect={onSelect} onBlur={onBlur}
   folha={pagina?{modelo,chave:f.key,campo:f,pagina,fonte:Math.min(10,f.h*.8)*escalaFonte}:undefined}/>
 }
 if(!cells.length){
  const input=<input aria-label={f.label+(pagina?' na imagem':'')} title={f.label} inputMode={f.numeric?'numeric':'text'} value={texto.replace(/_/g,' ')} maxLength={f.maxLength} onClick={e=>{e.stopPropagation();onSelect?.()}} onChange={e=>onChange(e.target.value)} onBlur={onBlur} className={pagina?'absolute min-w-0 text-black':comum+(f.square?' w-12 px-1 py-2 text-center':' w-full px-2 py-2 text-sm')} ref={el=>aplicar(el,f,!!f.square)}/>
  if(pagina||!f.square)return input
  return <span className="flex flex-wrap items-center gap-2">{input}<button type="button" className="rounded-md border px-2 py-2 text-xs font-semibold" aria-label={'Marcar X: '+f.label} aria-pressed={texto==='X'} onClick={()=>{onChange(texto==='X'?'':'X');onBlur()}}>Marcar X</button><span className="text-xs font-normal text-muted-foreground">Ou digite o código indicado na ficha.</span></span>
 }
 const editar=(i:number,entrada:string,el:HTMLInputElement)=>{
  const data=dataSinanP6(f)&&dataColadaP6(entrada)
  if(data){el.setCustomValidity('');onChange(data.join(''));focar(cells.length-1);return}
  const novo=valorCampoSinanP6(f,entrada)
  if(novo.length>cells.length-i){el.setCustomValidity('Este campo tem '+cells.length+' quadrinhos. Confira o número informado.');el.reportValidity();return}
  el.setCustomValidity('');onChange(editarCelulaSinanP6(f,valor,i,novo));if(novo)focar(Math.min(cells.length-1,i+novo.length))
 }
 const inputs=cells.map((c,i)=><input key={i} data-sinan-celula={f.id+':'+i} aria-label={f.label+(pagina?' na imagem':'')+' — dígito '+(i+1)+' de '+cells.length} title={f.label+' — quadrinho '+(i+1)} inputMode={f.numeric?'numeric':'text'} autoComplete="off" spellCheck={false} value={texto[i]==='_'?'':texto[i]||''} onFocus={e=>e.currentTarget.select()} onClick={e=>{e.stopPropagation();onSelect?.();e.currentTarget.select()}} onChange={e=>editar(i,e.target.value,e.currentTarget)} onPaste={e=>{e.preventDefault();editar(i,e.clipboardData.getData('text'),e.currentTarget)}} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();focar(Math.max(0,Math.min(cells.length-1,i+(e.key==='ArrowRight'?1:-1))))}else if(e.key==='Backspace'&&!e.currentTarget.value&&i>0){e.preventDefault();onChange(editarCelulaSinanP6(f,valor,i-1,''));focar(i-1)}}} onBlur={onBlur} className={pagina?'absolute min-w-0 text-black':comum+' shrink-0 text-center text-sm'} style={pagina?undefined:{width:'1.65rem',height:'2rem',padding:0}} ref={el=>{refs.current[i]=el;aplicar(el,c,true)}}/>)
 return pagina?<Fragment>{inputs}</Fragment>:<span role="group" aria-label={f.label+' em quadrinhos'} className="flex max-w-full flex-nowrap gap-1 overflow-x-auto pb-1">{inputs}</span>
}
