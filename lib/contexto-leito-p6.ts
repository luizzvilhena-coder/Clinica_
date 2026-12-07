export type ContextoLeitoP6={evolucao?:boolean;comparacaoId?:string;origem?:'opcoes'|'resumo';origemEvolucao?:'opcoes'|'resumo'}
type Armazenamento=Pick<Storage,'getItem'|'setItem'>
export function lerContextoLeitoP6(identidade:string,storage?:Armazenamento):ContextoLeitoP6{
 try{const s=storage||localStorage,v=JSON.parse(s.getItem('p6-contexto-evolucao:'+identidade)||'null');return v&&typeof v==='object'?{evolucao:v.evolucao===true,comparacaoId:typeof v.comparacaoId==='string'?v.comparacaoId:undefined,origem:v.origem==='opcoes'?'opcoes':'resumo',origemEvolucao:v.origemEvolucao==='opcoes'?'opcoes':'resumo'}:{}}catch{return {}}
}
export function guardarContextoLeitoP6(identidade:string,patch:ContextoLeitoP6,storage?:Armazenamento){
 const contexto={...lerContextoLeitoP6(identidade,storage),...patch}
 try{(storage||localStorage).setItem('p6-contexto-evolucao:'+identidade,JSON.stringify(contexto));if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('uti:contexto-evolucao',{detail:{identidade,contexto}}))}catch{}
 return contexto
}
