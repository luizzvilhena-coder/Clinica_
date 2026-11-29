'use client'
import {ControleZoom} from './controle-zoom'
type Props={identidade:string;diagnostico?:string;zoom:number;onZoom:(n:number)=>void;padrao:number;area:'bundle'|'resumo';onClose:()=>void;alerta?:boolean}
export function CabecalhoResumo({identidade,diagnostico,zoom,onZoom,padrao,area,onClose,alerta}:Props){return <header className="p6-cabecalho-resumo-unico"><div className="p6-cabecalho-identidade"><b title={identidade}>{identidade}{alerta?' *':''}</b>{diagnostico&&<span title={diagnostico}>{diagnostico}</span>}</div><ControleZoom valor={zoom} onChange={onZoom} padrao={padrao} rotulo={'Zoom do '+area} emLinha/><button type="button" aria-label={'Fechar '+(area==='bundle'?'revisão do bundle':'resumo do paciente')} onClick={onClose}>×</button></header>}
