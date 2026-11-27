'use client'
import {useEffect,useState} from 'react'
import './controle-zoom.css'
type Props={valor:number;onChange:(n:number)=>void;padrao:number;rotulo:string;compacto?:boolean;emLinha?:boolean}
export function ControleZoom({valor,onChange,padrao,rotulo,compacto=false,emLinha=false}:Props){
 const [texto,setTexto]=useState(String(valor))
 useEffect(()=>setTexto(String(valor)),[valor])
 const confirmar=()=>{const n=Number(texto);if(texto!==''&&Number.isFinite(n))onChange(Math.max(30,Math.min(150,Math.round(n))));else setTexto(String(valor))}
 return <div className={'p6-zoom-controle'+(compacto?' p6-zoom-compacto':'')+(emLinha?' p6-zoom-em-linha':'')} role="group" aria-label={rotulo}>
  {!compacto&&<><span className="p6-zoom-rotulo">{rotulo}</span><button type="button" aria-label={'Diminuir '+rotulo.toLowerCase()+' em 1%'} disabled={valor<=30} onClick={()=>onChange(valor-1)}>−</button></>}
  <label><span className="sr-only">{rotulo} em porcentagem</span><input type="number" inputMode="numeric" min={30} max={150} step={1} aria-label={rotulo+' em porcentagem'} value={texto} onChange={e=>{const t=e.target.value;setTexto(t);if(t!==''&&Number.isInteger(Number(t))&&Number(t)>=30&&Number(t)<=150)onChange(Number(t))}} onBlur={confirmar} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();confirmar();e.currentTarget.blur()}}}/><span>%</span></label>
  {!compacto&&<><button type="button" aria-label={'Aumentar '+rotulo.toLowerCase()+' em 1%'} disabled={valor>=150} onClick={()=>onChange(valor+1)}>+</button><button type="button" aria-label={'Restaurar '+rotulo.toLowerCase()+' para '+padrao+'%'} onClick={()=>onChange(padrao)}>Padrão</button></>}
 </div>
}
