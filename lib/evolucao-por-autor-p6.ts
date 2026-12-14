import type {LeitoState} from './uti'
export function chaveAutorEvolucaoP6(nome:string){
 const crm=/\bCRM\s+([A-Z]{2})\s+(\d+)\s*$/i.exec(nome||'')
 return crm?'crm:'+crm[1].toUpperCase()+':'+crm[2].replace(/^0+(?=\d)/,''):(nome||'Profissional não informado').trim().toLocaleLowerCase('pt-BR')
}
/** Somente registros explicitamente salvos, do autor e da data solicitados. */
export function evolucaoSalvaDoAutorP6(s:LeitoState,profissional:string,data:string){
 const chave=chaveAutorEvolucaoP6(profissional)
 const registros=(s as LeitoState&{evolucoesEstruturadasP6?:{data:string;profissional?:string;salvoEm?:string;evolucao:string;textoCompleto?:string}[]}).evolucoesEstruturadasP6||[]
 const propria=registros.filter(r=>r.data===data&&chaveAutorEvolucaoP6(r.profissional||'')===chave).sort((a,b)=>(a.salvoEm||a.data).localeCompare(b.salvoEm||b.data)).at(-1)
 if(typeof propria?.textoCompleto==='string')return {texto:propria.textoCompleto,completo:true}
 return {texto:propria?.evolucao||'',completo:false}
}
/** A narrativa de outro profissional permanece no histórico, sem preencher o editor atual. */
export function evolucaoDoAutorP6(s:LeitoState,profissional:string,data:string){
 const chave=chaveAutorEvolucaoP6(profissional),recente=s.evolucoesRecentesP6?.[chave]
 if(recente?.data===data)return {texto:recente.texto,completo:true}
 return evolucaoSalvaDoAutorP6(s,profissional,data)
}

export function rascunhoDoAutorP6(s:LeitoState,profissional:string,data:string){
 return evolucaoDoAutorP6(s,profissional,data).texto
}
