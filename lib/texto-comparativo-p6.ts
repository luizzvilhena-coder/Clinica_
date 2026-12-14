import {plantaoAtual} from './plantao-atual'
import type {LeitoState} from './uti'
export type TextoComparativoP6={id:string;tipo:'admissao'|'evolucao';titulo:string;texto:string;data:string;salvoEm?:string;profissional?:string;turno?:string}
export function pacienteCadastradoP6(s:LeitoState){return Boolean(s.nomeCompleto?.trim()||s.iniciais?.trim()||s.prontuario?.trim())}
export function textosComparativosP6(s:LeitoState):TextoComparativoP6[]{
 // Registros antigos sem origem só entram quando têm conteúdo clínico de admissão.
 // Fichas de identificação continuam arquivadas no cadastro, fora desta seleção.
 const originais=[...(s.importacoesOriginaisP6||[])].filter(x=>x?.texto?.trim()&&(x.origem==='admissao'||!x.origem&&/^[ \t]*[#*]*[ \t]*(?:HDA|HMA|HIST[ÓO]RIA (?:DA|DE) DOEN[ÇC]A|ADMISS[ÃA]O|EVOLU[ÇC][ÃA]O|EXAME F[ÍI]SICO)\b/im.test(x.texto))).reverse()
 const admissoes:TextoComparativoP6[]=originais.map((x,i)=>({id:x.id,tipo:'admissao',titulo:'Admissão salva'+(originais.length>1?' '+(originais.length-i):''),texto:x.texto,data:x.importadoEm}))
 const estado=s as LeitoState&{admissoesP6?:{id:string;local:string;data:string;texto:string}[];evolucoesEstruturadasP6?:{id?:string;data:string;salvoEm?:string;textoCompleto?:string;evolucao:string;hda?:string;exameFisico?:string;profissional?:string;turno?:string}[];evolucoesClinicasP6?:{data:string;texto:string}[]}
 const evolucoes:TextoComparativoP6[]=[]
 for(const [i,e] of (estado.evolucoesEstruturadasP6||[]).entries()){
  const texto=e.textoCompleto?.trim()?e.textoCompleto:[e.hda?'# HDA\n'+e.hda:'',e.evolucao?'# EVOLUÇÃO\n'+e.evolucao:'',e.exameFisico?'# EXAME FÍSICO\n'+e.exameFisico:''].filter(Boolean).join('\n\n')
  if(texto.trim())evolucoes.push({id:'evolucao-salva:'+(e.id||e.salvoEm||e.data+':'+i),tipo:'evolucao',titulo:'Evolução salva',texto,data:e.data,salvoEm:e.salvoEm||e.data,profissional:e.profissional,turno:e.turno})
 }
 for(const [i,e] of (estado.evolucoesClinicasP6||[]).entries())if(e.texto?.trim())evolucoes.push({id:'evolucao-legada:'+i,tipo:'evolucao',titulo:'Evolução salva',texto:e.texto,data:e.data})
 for(const e of s.evolucoesComparativasP6||[])if(e.texto?.trim())evolucoes.push({id:'evolucao-colada:'+e.id,tipo:'evolucao',titulo:'Evolução adicionada',texto:e.texto,data:e.data||e.salvoEm,salvoEm:e.salvoEm,profissional:e.profissional})
 for(const e of Object.values(s.evolucoesRecentesP6||{}))if(e.texto.trim())evolucoes.push({id:'evolucao-recente:'+e.id,tipo:'evolucao',titulo:'Evolução salva',texto:e.texto,data:e.data,salvoEm:e.salvoEm,profissional:e.profissional})
 const atual=s.evolucaoAtualComparativaP6
 if(atual?.texto?.trim()&&!s.evolucoesComparativasP6?.some(e=>e.id===atual.id))evolucoes.push({id:'evolucao-atual',tipo:'evolucao',titulo:'Evolução adicionada',texto:atual.texto,data:atual.salvoEm,salvoEm:atual.salvoEm})
 evolucoes.sort((a,b)=>(b.salvoEm||b.data).localeCompare(a.salvoEm||a.data))
 return [...admissoes,...evolucoes]
}

export function modoInicialComparativoP6(s:LeitoState):'escolher'|'listar'|'admissoes'{
 const registros=textosComparativosP6(s),admissao=registros.some(r=>r.tipo==='admissao'),evolucao=registros.some(r=>r.tipo==='evolucao')
 return admissao?(evolucao?'escolher':'admissoes'):'listar'
}

/** Substitui somente o corpo de # EVOLUÇÃO; preserva os outros tópicos e o bundle. */
export function substituirNarrativaEvolucaoP6(texto:string,narrativa:string){
 const titulo=/^[ \t]*#[ \t]*EVOLU[CÇ][AÃ]O[ \t]*:?[ \t]*$/im.exec(texto)
 const bloco='# EVOLUÇÃO\n'+narrativa.trim()
 if(!titulo)return /^[ \t]*#[ \t]*\S/m.test(texto)?texto.trimEnd()+'\n\n'+bloco:bloco
 const inicio=titulo.index,fimTitulo=inicio+titulo[0].length
 const proximo=/^[ \t]*#[ \t]*\S/m.exec(texto.slice(fimTitulo))
 const fim=proximo?fimTitulo+proximo.index:texto.length
 return texto.slice(0,inicio)+bloco+'\n\n'+texto.slice(fim)
}

export function ultimasEvolucoesPorProfissionalP6(s:LeitoState){
 const ultimas=new Map<string,TextoComparativoP6>()
 for(const e of textosComparativosP6(s).filter(e=>e.tipo==='evolucao')){const autor=(e.profissional||'Profissional não informado').trim().toLocaleLowerCase('pt-BR');if(!ultimas.has(autor))ultimas.set(autor,e)}
 return [...ultimas.values()]
}

/** Usa a data explícita do cabeçalho, sem confundir datas de exames/admissão. */
export function dataEvolucaoColadaP6(texto:string,hoje=plantaoAtual().data){
 for(const linha of texto.replace(/\r\n?/g,'\n').split('\n').slice(0,30)){
  const normal=linha.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/^[#*\s]+/,'')
  if(!/^(?:EVOLUCAO\b|DATA(?:\s+DA\s+EVOLUCAO)?\s*[:—-])/i.test(normal))continue
  const iso=normal.match(/\b(\d{4})-(\d{2})-(\d{2})\b/),br=normal.match(/\b(\d{2})[/.](\d{2})[/.](\d{4})\b/)
  const data=iso?iso[1]+'-'+iso[2]+'-'+iso[3]:br?br[3]+'-'+br[2]+'-'+br[1]:''
  if(data&&!Number.isNaN(Date.parse(data))&&new Date(data).toISOString().slice(0,10)===data)return data
 }
 return hoje
}

/** A data clínica explícita prevalece sobre a hora em que a evolução foi salva. */
export function dataRegistroComparativoP6(registro: Pick<TextoComparativoP6,'data'|'salvoEm'>) {
 const valor=registro.data||registro.salvoEm||''
 if(/^\d{4}-\d{2}-\d{2}$/.test(valor))return valor
 const instante=new Date(valor)
 return Number.isNaN(instante.getTime())?'':plantaoAtual(instante).data
}
export function evolucoesComparativasDaDataP6(s:LeitoState,data:string){
 const ultimas=new Map<string,TextoComparativoP6>()
 for(const e of textosComparativosP6(s).filter(e=>e.tipo==='evolucao'&&dataRegistroComparativoP6(e)===data)){
  const autor=(e.profissional||'Profissional não informado').trim().toLocaleLowerCase('pt-BR')
  if(!ultimas.has(autor))ultimas.set(autor,e)
 }
 return [...ultimas.values()]
}
export function datasEvolucoesComparativasP6(s:LeitoState){
 return [...new Set(textosComparativosP6(s).filter(e=>e.tipo==='evolucao').map(dataRegistroComparativoP6).filter(Boolean))].sort().reverse()
}


