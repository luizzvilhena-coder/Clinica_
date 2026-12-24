'use client'
import type {ReactNode} from 'react'
import {Settings} from 'lucide-react'
import {ControleZoom} from './controle-zoom'
type Props={identidade:string;diagnostico?:string;zoom:number;onZoom:(n:number)=>void;padrao:number;area:'bundle'|'resumo';onClose:()=>void;alerta?:boolean;acoes?:ReactNode;zoomSeparado?:boolean;onEditarIdentificacao?:()=>void}
export function CabecalhoResumo({identidade,diagnostico,zoom,onZoom,padrao,area,onClose,alerta,acoes,zoomSeparado=false,onEditarIdentificacao}:Props){
 const fechar=<button data-p6-x data-p6-sair-evolucao={area==='resumo'||undefined} className="p6-cabecalho-fechar p6-fechar-clinico" type="button" aria-label={'Fechar '+(area==='bundle'?'revisão do bundle':'resumo do paciente')} onClick={onClose} data-p6-acao="fechar">×</button>
 return <header className="p6-cabecalho-resumo-unico" data-area={area}><div className="p6-cabecalho-identidade"><b title={identidade}>{identidade}{alerta?' *':''}</b>{diagnostico&&<span title={diagnostico}>{diagnostico}</span>}{onEditarIdentificacao&&area==='resumo'&&<button type="button" className="p6-cabecalho-editar-id" aria-label="Editar identificação" onClick={onEditarIdentificacao} data-p6-engrenagem title="Editar identificação" data-p6-acao="editar-icone"><Settings aria-hidden="true" strokeWidth={2}/></button>}</div><div className="p6-cabecalho-acoes">{acoes}<div className={area==='bundle'&&zoomSeparado?'md:hidden':''}><ControleZoom valor={zoom} onChange={onZoom} padrao={padrao} rotulo={'Zoom do '+area} emLinha/></div></div>{area==='bundle'?fechar:<span className="p6-cabecalho-fechar-direita p6-fechar-resumo-topo">{fechar}</span>}</header>
}
