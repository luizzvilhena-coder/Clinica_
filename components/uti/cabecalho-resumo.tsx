'use client'
import type {ReactNode} from 'react'
import {ControleZoom} from './controle-zoom'
type Props={identidade:string;diagnostico?:string;zoom:number;onZoom:(n:number)=>void;padrao:number;area:'bundle'|'resumo';onClose:()=>void;alerta?:boolean;acoes?:ReactNode;zoomSeparado?:boolean}
export function CabecalhoResumo({identidade,diagnostico,zoom,onZoom,padrao,area,onClose,alerta,acoes,zoomSeparado=false}:Props){
 const fechar=<button className="p6-cabecalho-fechar" type="button" aria-label={'Fechar '+(area==='bundle'?'revisão do bundle':'resumo do paciente')} onClick={onClose}>×</button>
 return <header className="p6-cabecalho-resumo-unico" data-area={area}><div className="p6-cabecalho-identidade"><b title={identidade}>{identidade}{alerta?' *':''}</b>{diagnostico&&<span title={diagnostico}>{diagnostico}</span>}{area!=='bundle'&&fechar}</div><div className="p6-cabecalho-acoes">{acoes}<div className={zoomSeparado?'md:hidden':''}><ControleZoom valor={zoom} onChange={onZoom} padrao={padrao} rotulo={'Zoom do '+area} emLinha/></div></div>{area==='bundle'&&fechar}</header>
}
