import type {LeitoState} from './uti'
import {HOSPITAIS_DOCUMENTOS} from './hospitais-documentos-p6'

export type UnidadeImagem='2694778'|'2337339'
export type PacientePortal=Pick<LeitoState,'nomeCompleto'|'dataNascimento'|'admissaoHospital'|'prontuario'>
export type Estudo={id:string;linhaId?:string;referencia?:string;data:string;hora:string;tipo:string;estado:'pendente'|'liberado'|'conferir';conclusao?:string;leitura?:string;motivo?:string}
// Uma leitura concluída substitui a pendência da mesma linha, mesmo quando
// o identificador final também leva em conta o texto do documento.
export function mesclarEstudosMobilemed(anteriores:Estudo[],novos:Estudo[]){
 const conjunto=new Map<string,Estudo>()
 for(const e of [...anteriores,...novos]){
  const chave=e.linhaId||e.id,anterior=conjunto.get(chave)
  if(!anterior||e.estado==='liberado'||anterior.estado!=='liberado')conjunto.set(chave,e)
 }
 return [...conjunto.values()]
}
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
 return texto.replace(/[\u200B\uFEFF]/g,'').split(/\r\n?|\n|\u2028|\u2029/).map(l=>l.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n')
}
export function laudoProvisorio(texto:string){
 return /\b(?:PRE[ -]?LAUDO|PRELIMINAR|RASCUNHO|NAO (?:ASSINAD[OA]|LIBERAD[OA]|FINALIZAD[OA])|AGUARDANDO (?:A )?(?:ASSINATURA|LIBERACAO|REVISAO)|(?:LAUDO|DOCUMENTO|RESULTADO) PROVISORIO|EM ELABORACAO|PENDENTE DE ASSINATURA|SEM ASSINATURA)\b/.test(normalizar(texto))
}
export function extrairConclusao(documento:string){
 const texto=documento.replace(/\r/g,'').replace(/\u00a0/g,' ').trim()
 if(laudoProvisorio(texto))return ''
 const marcadores=Array.from(texto.matchAll(/(?:^|\n)[ \t]*(?:conclus[aã]o(?: diagn[oó]stica)?|impress[aã]o(?: diagn[oó]stica| radiol[oó]gica)?|opini[aã]o|hip[oó]tese diagn[oó]stica)[ \t]*(?:[:\-–]|\n)/gi))
 if(marcadores.length!==1)return ''
 const m=marcadores[0]
 const conteudo=texto.slice((m.index||0)+m[0].length).trim().split(/\n\s*(?:assina(?:tura|do)|m[eé]dico|dr[a]?\.|crm\b|respons[aá]vel t[eé]cnico|data de (?:assinatura|libera[cç][aã]o)|p[aá]gina \d|paciente\s*:|emitido em|impresso em)/i)[0].trim()
 return conteudo.length>=3&&conteudo.length<=6000?compactarLaudo(conteudo):''
}
export function textoParaAdicionar(e:Estudo){
 if(e.estado!=='liberado'||e.motivo||!e.leitura&&!e.conclusao)return ''
 const original=compactarLaudo(e.leitura||'')
 if(laudoProvisorio(original)||laudoProvisorio(e.conclusao||''))return ''
 if(e.estado==='liberado'&&e.conclusao)return compactarLaudo(e.conclusao)
 const linhas=original.split('\n')
 const inicio=linhas.findIndex(l=>/^(?:achados|análise|descrição|relatório|laudo|técnica)(?:\s*[:–-]|$)/i.test(l))
 const corpo=linhas.slice(Math.max(inicio,0)).filter(l=>! /^(?:paciente|nome(?: do paciente)?|data de nascimento|nascimento|d\.?n\.?|idade|sexo|registro|convênio|prontuário|solicitante|cpf|data (?:do exame|de emissão)|unidade|atendimento)\s*:/i.test(l))
 const fim=corpo.findIndex(l=>/^(?:assina(?:tura|do)|médico responsável|dr[a]?\.|crm\b|responsável técnico|data de (?:assinatura|liberação)|emitido em|impresso em)/i.test(l))
 const texto=corpo.slice(0,fim<0?undefined:fim).filter(l=>! /^(?:laudo|relatório|fechar|imprimir|voltar|cancelar|baixar pdf)\s*:?$/i.test(l)).join('\n')
 return texto.length>=3&&!/^(?:laudo (?:final|assinado|liberado)|carregando\.{0,3}|aguarde\.{0,3}|indisponível|sem laudo|nenhum laudo disponível)$/i.test(texto)?compactarLaudo(texto):''
}
export function jaAdicionado(exames:LeitoState['examesImagem'],e:Estudo){
 const texto=textoParaAdicionar(e)
 return exames?.some(x=>{
  if(e.id.startsWith('mm-p-'))return x.id===e.id
  if(!x.hora||!e.hora||x.hora!==e.hora||x.data!==e.data||!texto)return false
  if(x.id===e.id&&e.id.startsWith('mm-r-'))return true
  return x.id===e.id&&normalizar(x.tipo)===normalizar(e.tipo)&&normalizar(x.laudo||'')===normalizar(texto)
 })
}
export function incorporarEstudos(st:LeitoState,identidade:string,estudos:Estudo[]){
 if(identidadePortal(st)!==identidade)return st
 const exames=[...(st.examesImagem||[])]
 for(const e of estudos){
  const laudo=textoParaAdicionar(e)
  if(!laudo||!e.id.startsWith('mm-')||!dataValida(e.data)||exames.some(x=>x.id===e.id)||jaAdicionado(exames,e))continue
  exames.push({id:e.id,tipo:e.tipo,data:e.data,hora:e.hora,laudo,solicitado:false})
 }
 return exames.length===(st.examesImagem||[]).length?st:{...st,examesImagem:exames}
}

// Só oferecer gravação conjunta quando o texto integral coincidir nas duas regiões.
export function parAbdomePelve(e:Estudo,itens:Estudo[]){
 const regiao=(x:Estudo)=>{
  const nome=normalizar(x.tipo)
  if(!/^(?:TC|CT|TOMOGRAFIA)\b/.test(nome)||/CONFERIR MODALIDADE/.test(nome))return ''
  if(/\b(?:PELVE|PELVIS|PELVIC[AO]|ABDOMEN? INFERIOR|BACIA)\b/.test(nome))return 'pelve'
  return /\bABDOMEN?\b/.test(nome)?'abdome':''
 }
 const a=regiao(e)
 const texto=compactarLaudo(e.leitura||'')
 if(!a||!texto||!textoParaAdicionar(e))return
 const iguais=itens.filter(x=>x.data===e.data&&x.hora===e.hora&&regiao(x)&&textoParaAdicionar(x)&&compactarLaudo(x.leitura||'')===texto)
 if(iguais.length===2)return iguais.find(x=>regiao(x)!==a)
}
