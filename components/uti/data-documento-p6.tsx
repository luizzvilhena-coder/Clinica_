'use client'
import {useRef,type CSSProperties} from 'react'
import {CalendarDays} from 'lucide-react'
import {dataColadaP6,dataValidaP6,fonteDataP6,gravarDataDocumentoP6,layoutDataP6,lerDataDocumentoP6,nomesDataP6,type PartesDataP6,type RetanguloDataP6} from '@/lib/data-documento-p6'
import './data-documento-p6.css'

type Folha={modelo:string;chave:string;campo:RetanguloDataP6;fonte:number;escala?:number;pagina?:{w:number;h:number};blocos?:RetanguloDataP6[]}
type Props={rotulo:string;valor:string;onChange:(v:string)=>void;formato?:'br'|'iso'|'digitos';onBlur?:()=>void;onSelect?:()=>void;somenteLeitura?:boolean;folha?:Folha;anoCurto?:boolean}
export function DataDocumentoP6({rotulo,valor,onChange,onBlur,onSelect,somenteLeitura,formato='br',folha,anoCurto}:Props){
 const refs=useRef<(HTMLInputElement|null)[]>([]),calendario=useRef<HTMLInputElement>(null)
 const {partes,resto}=lerDataDocumentoP6(valor)
 const layout=folha&&layoutDataP6(folha.modelo,folha.chave,folha.campo)
 const blocos=folha?.blocos||layout?.blocos
 const focar=(i:number)=>{const el=refs.current[i];if(el){el.focus();el.select()}}
 const emitir=(p:PartesDataP6)=>onChange(gravarDataDocumentoP6(p,formato)+resto)
 const limites=[2,2,anoCurto?2:4],dicas=['DD','MM',anoCurto?'AA':'AAAA']
 const atualizar=(i:number,n:string,passar:boolean)=>{
  if(somenteLeitura)return
  const inteira=dataColadaP6(n)
  if(inteira){
   if(anoCurto)inteira[2]=inteira[2].slice(-2)
   emitir(inteira)
   focar(2)
   return
  }
  if(anoCurto&&i===2&&/^\d{4}$/.test(n))n=n.slice(-2)
  if(/\D/.test(n)||n.length>(i===2?4:2))return
  const p:PartesDataP6=[...partes]
  p[i]=n
  emitir(p)
  if(passar&&n.length===limites[i])focar(i+1)
 }
 const invalida=partes.every(Boolean)&&(!dataValidaP6(partes)||partes[2].length!==limites[2])
 const escala=folha?.escala??1
 const pagina=folha?.pagina
 const tamanho=(n:number)=>pagina?100*n/pagina.w+'cqw':n*escala+'px'
 const posicao=(r:RetanguloDataP6):CSSProperties=>({
  position:'absolute',left:pagina?r.x/pagina.w*100+'%':r.x*escala,top:pagina?r.y/pagina.h*100+'%':r.y*escala,
  width:pagina?r.w/pagina.w*100+'%':r.w*escala,height:pagina?r.h/pagina.h*100+'%':r.h*escala
 })
 const fonte=folha&&blocos?tamanho(fonteDataP6(blocos,folha.fonte)):undefined
 // O tamanho dos campos sobre o impresso deve acompanhar o zoom da folha,
 // inclusive quando o app amplia os controles de toque no celular.
 const ajustarFolha=(el:HTMLElement|null,r?:RetanguloDataP6)=>{
  if(!el||!r||!fonte)return
  const estilos={...posicao(r),'font-size':fonte,'min-width':0,'min-height':0,'max-width':'none','max-height':'none',
   'box-sizing':'border-box','font-family':'Arial, sans-serif','font-weight':'400','line-height':'1','letter-spacing':'0',
   'text-align':'center',padding:0,margin:0,border:0,'border-radius':0,color:'#000'}
  for(const [k,v] of Object.entries(estilos))el.style.setProperty(k,typeof v==='number'?v+'px':String(v),'important')
 }
 // Rascunhos antigos podem conter texto livre ou um horário após a data.
 if(resto&&!partes.some(Boolean))return <input aria-label={rotulo} value={valor} className="rounded border w-full" style={layout?posicao(layout):undefined} readOnly={somenteLeitura} onChange={e=>onChange(e.target.value)} onBlur={onBlur}/>
 return <span className={folha?'p6-data-folha':'p6-data-blocos'} role="group" aria-label={rotulo}
  onClick={e=>{e.stopPropagation();onSelect?.()}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))onBlur?.()}}>
  {nomesDataP6.map((nome,i)=><input key={nome} ref={el=>{refs.current[i]=el;ajustarFolha(el,blocos?.[i])}}
    type="text" inputMode="numeric" autoComplete="off" aria-label={rotulo+' — '+nome} title={rotulo+' — '+nome}
    placeholder={folha?undefined:dicas[i]} value={partes[i]} readOnly={somenteLeitura} aria-invalid={invalida||undefined}
    style={blocos?posicao(blocos[i]):undefined} onFocus={e=>e.currentTarget.select()} onClick={e=>e.currentTarget.select()}
    onPaste={e=>{e.preventDefault();atualizar(i,e.clipboardData.getData('text').trim(),true)}}
    onChange={e=>atualizar(i,e.target.value,true)}
    onBlur={e=>{const s=e.target.value;if(i<2&&s.length===1)atualizar(i,'0'+s,false)}}
    onKeyDown={e=>{
     if(e.key==='Backspace'&&!partes[i]&&i){e.preventDefault();focar(i-1)}
     if(i<2&&['/','-','.','ArrowRight'].includes(e.key)){e.preventDefault();focar(i+1)}
     if(i>0&&e.key==='ArrowLeft'){e.preventDefault();focar(i-1)}
    }}/>)}
  {layout&&!folha?.blocos&&partes.some(Boolean)&&layout.separadores.map(x=>{
   const r={...layout,x:layout.x+x-layout.w*.04,w:layout.w*.08}
   return <span aria-hidden="true" key={x} ref={el=>ajustarFolha(el,r)} style={{...posicao(r),fontSize:fonte}}>/</span>
  })}
  {!folha&&formato==='iso'&&!somenteLeitura&&<span className="p6-data-calendario"><CalendarDays aria-hidden="true" size={18}/><input type="date" ref={calendario} aria-label={'Calendário — '+rotulo} value={/^\d{4}-\d{2}-\d{2}$/.test(valor)?valor:''} onClick={()=>{try{calendario.current?.showPicker?.()}catch{/* O seletor nativo continua disponível. */}}} onChange={e=>onChange(e.target.value)}/></span>}
  {!folha&&resto&&<small>{resto}</small>}
 </span>
}
