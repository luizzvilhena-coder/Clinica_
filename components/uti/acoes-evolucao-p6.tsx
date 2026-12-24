'use client'
import {useEffect,useState} from 'react'

type Acao={id:string;nome:string;executar:()=>void;desabilitada?:boolean;permiteDuranteSalvamento?:boolean;desktop?:boolean;grupo?:string}
type Props={onComparacao?:()=>void;acoes:Acao[];onVoltar:()=>void;mostrarVoltar?:boolean;salvando:boolean;tecladoAberto:boolean}

export function RetornosEvolucaoP6({onTexto,onResumo,texto='Retornar ao texto'}:{onTexto:()=>void;onResumo:()=>void;texto?:string}){
 return <div className="p6-evolucao-retornos p6-retornos-padronizados"><button type="button" className="p6-evolucao-voltar" onClick={onTexto} data-p6-acao="secundaria">{texto}</button><button type="button" className="p6-evolucao-voltar" onClick={onResumo} data-p6-acao="secundaria">Resumo dos leitos</button></div>
}

export function AcoesEvolucaoP6({onComparacao,acoes,onVoltar,mostrarVoltar=true,salvando,tecladoAberto}:Props){
 const [selecao,setSelecao]=useState(''),[desktop,setDesktop]=useState(false)
 useEffect(()=>{const media=window.matchMedia('(min-width:768px)'),atualizar=()=>setDesktop(media.matches);atualizar();media.addEventListener('change',atualizar);return()=>media.removeEventListener('change',atualizar)},[])
 const disponiveis=acoes.filter(a=>!a.desktop||desktop)
 const escolhida=disponiveis.find(a=>a.id===selecao)
 const bloqueada=salvando&&!escolhida?.permiteDuranteSalvamento
 const indisponivel=!disponiveis.some(a=>!a.desabilitada&&(!salvando||a.permiteDuranteSalvamento))
 const confirmar=()=>{if(!escolhida||escolhida.desabilitada||bloqueada)return;setSelecao('');escolhida.executar()}
 return <footer className="p6-evolucao-acoes" data-p6-oculto-teclado={tecladoAberto?'true':undefined} aria-label="Ações da evolução">
  <div className="p6-evolucao-acoes-titulo"><span>Ações da evolução</span><div className="p6-evolucao-retornos p6-retornos-padronizados">{onComparacao&&<button type="button" className="p6-evolucao-voltar" onClick={onComparacao} data-p6-acao="secundaria">Voltar à comparação</button>}{mostrarVoltar&&<button type="button" data-p6-sair-evolucao className="p6-evolucao-voltar" onClick={onVoltar} data-p6-acao="secundaria">← Voltar ao resumo</button>}</div></div>
  <div className="p6-evolucao-selecao">
   <label><span className="sr-only">Ações da evolução</span><select aria-label="Selecionar ação da evolução" disabled={indisponivel} title={escolhida?.nome} value={escolhida?selecao:''} onChange={e=>setSelecao(e.target.value)}>
    <option value="">Selecione uma ação…</option>
    {[...new Set(disponiveis.map(a=>a.grupo||'Gerar e consultar'))].map(grupo=><optgroup key={grupo} label={grupo}>{disponiveis.filter(a=>(a.grupo||'Gerar e consultar')===grupo).map(a=><option key={a.id} value={a.id} disabled={a.desabilitada||salvando&&!a.permiteDuranteSalvamento}>{a.nome}</option>)}</optgroup>)}
   </select></label>
   <button type="button" className="p6-evolucao-confirmar" aria-description={escolhida?.nome} title={escolhida?.nome} disabled={!escolhida||escolhida.desabilitada||bloqueada} onClick={confirmar} data-p6-acao="principal">{bloqueada?'Salvando…':'Confirmar'}</button>
  </div>

 </footer>
}
