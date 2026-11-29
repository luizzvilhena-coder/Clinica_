'use client'
import {rotuloLeitoP6} from '@/lib/setores-p6'
type Props={area:'resumo'|'bundle';leitos:number[];leito:number|null;setor:string;onLeito:(n:number)=>void;onApp:()=>void;onResumo?:()=>void;onBundle?:()=>void;onPesquisar?:()=>void}
export function NavegacaoResumos({area,leitos,leito,setor,onLeito,onApp,onResumo,onBundle,onPesquisar}:Props){
 const acoes=[{nome:'Retornar ao app',acao:onApp},...(area==='bundle'?[{nome:'Resumo dos leitos',acao:onResumo}]:[{nome:'Bundle',acao:onBundle},{nome:'Pesquisar',acao:onPesquisar}])].filter(x=>x.acao)
 return <footer className="p6-navegacao-resumos"><nav aria-label={'Atalhos do '+area} className="p6-resumos-acoes" data-quantidade={acoes.length}>{acoes.map(a=><button type="button" key={a.nome} onClick={a.acao}>{a.nome}</button>)}</nav><nav aria-label={'Leitos do '+area} className="p6-resumos-leitos" style={{gridTemplateColumns:`repeat(${leitos.length},minmax(0,1fr))`}}>{leitos.map(n=><button key={n} type="button" aria-label={'Abrir leito '+rotuloLeitoP6(setor,n)+' no '+area} aria-pressed={leito===n} onClick={()=>onLeito(n)}>{rotuloLeitoP6(setor,n)}</button>)}</nav></footer>
}
