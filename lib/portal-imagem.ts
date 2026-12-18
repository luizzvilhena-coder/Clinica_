import type {LeitoState} from './uti'
import {HOSPITAIS_DOCUMENTOS} from './hospitais-documentos-p6'

export type UnidadeImagem='2694778'|'2337339'
export type PacientePortal=Pick<LeitoState,'nomeCompleto'|'dataNascimento'|'admissaoHospital'|'prontuario'>
export type Estudo={id:string;data:string;hora:string;tipo:string;estado:'pendente'|'liberado'|'conferir';conclusao?:string;leitura?:string;motivo?:string}
export const normalizar=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim().replace(/\s+/g,' ')
export function unidadePlantao(nome:string){
 const n=normalizar(nome)
 return HOSPITAIS_DOCUMENTOS.find(h=>[h.nome,h.rotulo,h.cnes,...(h.cnes==='2694778'?['PS do Guamá','PS Guamá','PSM Guamá','HPSM Guamá','Guamá','Humberto Maradei Pereira (Guamá)']:['Mário Pinotti','HPSM Mário Pinotti','PS da 14','PS 14','PSM 14','HPSM 14','PS da 14 de Março','PSM da 14','HPSM da 14','PS Mário Pinotti'])].some(v=>normalizar(v)===n))?.cnes
}
export function dataValida(data:string){
 return /^\d{4}-\d{2}-\d{2}$/.test(data)&&Number.isFinite(Date.parse(data))&&new Date(data).toISOString().slice(0,10)===data
}
export function identidadePortal(s:PacientePortal){
 return JSON.stringify([normalizar(s.nomeCompleto||''),s.dataNascimento,s.prontuario||'',s.admissaoHospital||''])
}
export function pacienteValido(s:PacientePortal){
 const nome=normalizar(s.nomeCompleto||'')
 return nome.length<=150&&/^[A-Z][A-Z .'-]+ [A-Z][A-Z .'-]*$/.test(nome)&&!/\b(IGNORADO|DESCONHECIDO|NAO IDENTIFICAD[AO])\b/.test(nome)&&dataValida(s.dataNascimento)&&s.dataNascimento<new Date().toISOString().slice(0,10)
}
export function compactarLaudo(texto:string){
 return texto.split(/\r\n?|\n|\u2028|\u2029/).map(l=>l.trim()).filter(Boolean).join('\n')
}
export function extrairConclusao(documento:string){
 const texto=documento.replace(/\r/g,'').replace(/\u00a0/g,' ').trim()
 if(/(?:pré[- ]?laudo|rascunho|não assinado|aguardando assinatura|laudo provisório)/i.test(texto))return ''
 const marcadores=Array.from(texto.matchAll(/(?:^|\n)[ \t]*(?:conclus[aã]o(?: diagn[oó]stica)?|impress[aã]o(?: diagn[oó]stica| radiol[oó]gica)?|opini[aã]o|hip[oó]tese diagn[oó]stica)[ \t]*(?:[:\-–]|\n)/gi))
 if(marcadores.length!==1)return ''
 const m=marcadores[0]
 const conteudo=texto.slice((m.index||0)+m[0].length).trim().split(/\n\s*(?:assina(?:tura|do)|m[eé]dico|dr[a]?\.|crm\b|respons[aá]vel t[eé]cnico|data de (?:assinatura|libera[cç][aã]o)|p[aá]gina \d|paciente\s*:|emitido em|impresso em)/i)[0].trim()
 return conteudo.length>=3&&conteudo.length<=6000?compactarLaudo(conteudo):''
}
export function incorporarEstudos(st:LeitoState,identidade:string,estudos:Estudo[]){
 if(identidadePortal(st)!==identidade)return st
 const exames=[...(st.examesImagem||[])]
 for(const e of estudos){
  if(e.estado!=='liberado'||!e.conclusao||!e.id.startsWith('mm-')||!dataValida(e.data))continue
  if(exames.some(x=>x.id===e.id||(x.data===e.data&&normalizar(x.tipo)===normalizar(e.tipo)&&normalizar(x.laudo||'')===normalizar(e.conclusao!))))continue
  exames.push({id:e.id,tipo:e.tipo,data:e.data,laudo:compactarLaudo(e.conclusao),solicitado:false})
 }
 return exames.length===(st.examesImagem||[]).length?st:{...st,examesImagem:exames}
}
