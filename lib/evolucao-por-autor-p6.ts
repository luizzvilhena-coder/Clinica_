import type {LeitoState} from './uti'
export const chaveAutorEvolucaoP6=(nome:string)=>(nome||'Profissional não informado').trim().toLocaleLowerCase('pt-BR')
/** A narrativa de outro profissional permanece no histórico, sem preencher o editor atual. */
export function rascunhoDoAutorP6(s:LeitoState,profissional:string,data:string){
 const chave=chaveAutorEvolucaoP6(profissional),recente=s.evolucoesRecentesP6?.[chave]
 if(recente?.data===data)return recente.texto
 const registros=(s as LeitoState&{evolucoesEstruturadasP6?:{data:string;profissional?:string;salvoEm?:string;evolucao:string;textoCompleto?:string}[]}).evolucoesEstruturadasP6||[]
 const propria=registros.filter(r=>r.data===data&&chaveAutorEvolucaoP6(r.profissional||'')===chave).sort((a,b)=>(a.salvoEm||a.data).localeCompare(b.salvoEm||b.data)).at(-1)
 return propria?.textoCompleto||propria?.evolucao||''
}
