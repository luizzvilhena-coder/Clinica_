'use client'
import {useEffect,useState} from 'react'
import {limitarZoom} from '@/lib/zoom-sessao'
import './controle-zoom.css'
type Props={valor:number;onChange:(n:number)=>void;padrao:number;rotulo:string;compacto?:boolean;emLinha?:boolean}
export function ControleZoom({valor,onChange,padrao,rotulo,compacto=false,emLinha=false}:Props){
 const [texto,setTexto]=useState(String(valor))
 useEffect(()=>setTexto(String(valor)),[valor])
 const confirmar=()=>{const n=Number(texto);if(texto!==''&&Number.isFinite(n)){const proximo=limitarZoom(n);setTexto(String(proximo));onChange(proximo)}else setTexto(String(valor))}
 return <div className={'p6-zoom-controle'+(compacto?' p6-zoom-compacto':'')+(emLinha?' p6-zoom-em-linha':'')} role="group" aria-label={rotulo} title={'De 1% a 150% · Padrão: '+padrao+'%'}>
  {!compacto&&<span className="p6-zoom-rotulo">{rotulo}</span>}
  <label><span className="sr-only">{rotulo} em porcentagem</span><input type="number" inputMode="numeric" min={1} max={150} step={1} aria-label={rotulo+' em porcentagem'} value={texto} onFocus={e=>e.currentTarget.select()} onChange={e=>setTexto(e.target.value)} onBlur={confirmar} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}}}/><span>%</span></label>
 </div>
}
