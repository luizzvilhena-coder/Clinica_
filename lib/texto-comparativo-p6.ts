import type {LeitoState} from './uti'
export type TextoComparativoP6={id:string;tipo:'admissao'|'evolucao';titulo:string;texto:string;data:string}
export function pacienteCadastradoP6(s:LeitoState){return Boolean(s.nomeCompleto?.trim()||s.iniciais?.trim()||s.prontuario?.trim())}
export function textosComparativosP6(s:LeitoState):TextoComparativoP6[]{
 const originais=[...(s.importacoesOriginaisP6||[])].filter(x=>x?.texto?.trim()).reverse()
 const admissoes:TextoComparativoP6[]=originais.map((x,i)=>({id:x.id,tipo:'admissao',titulo:'Admissão salva'+(originais.length>1?' '+(originais.length-i):''),texto:x.texto,data:x.importadoEm}))
 if(!admissoes.length){
  const historico=(s as LeitoState&{admissoesP6?:{id:string;local:string;data:string;texto:string}[]}).admissoesP6||[]
  for(const a of [...historico].reverse())if(a.texto?.trim())admissoes.push({id:'admissao:'+a.id,tipo:'admissao',titulo:'Admissão · '+a.local,texto:a.texto,data:a.data})
 }
 const atual=s.evolucaoAtualComparativaP6
 return [...admissoes,...(atual?.texto?.trim()?[{id:'evolucao-atual',tipo:'evolucao' as const,titulo:'Última evolução salva',texto:atual.texto,data:atual.salvoEm}]:[])]
}
