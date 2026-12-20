import {painelPrivado} from './painel-privado'
import type {LeitoState} from './uti'
import {atualizarIdentificacaoPediatrica} from './evolucao-pediatrica'
import {rotuloLeitoP6} from './setores-p6'

export function iniciaisIdentificacaoP6(nome?:string){
 const palavras=(nome||'').trim().split(/\s+/).filter(Boolean)
 return palavras.map(palavra=>{
  const letra=palavra.match(/[\p{L}\p{N}]/u)?.[0]||''
  return letra.toLocaleUpperCase('pt-BR')
 }).filter(Boolean).join('.')+(palavras.length?'.':'')
}
export function nomeUtiEvolucaoP6(setor:string,hospital=''):string{
 const unidade=(setor||'').trim(),local=(hospital||'').trim()
 const privado=painelPrivado(unidade);if(privado)return privado.nome.toLocaleUpperCase('pt-BR')
 if(/^UTI 2\s*-\s*(301|321)\b/i.test(unidade))return 'UTI ÍMPAR'
 if(/^UTI 2\s*-\s*(302|322)\b/i.test(unidade))return 'UTI PAR'
 if(/^UTI\b/i.test(unidade)){
  if(/GUAM[AÁ]|GUAMAR/i.test(local))return 'UTI GUAMÁ'
  if(/ABELARDO\s+SANTOS|\bHRAS\b/i.test(local))return 'UTI ABELARDO SANTOS'
  if(local&&/UTI\s*(?:GUAM[AÁ]|ABELARDO)/i.test(local))return local.toLocaleUpperCase('pt-BR')
  return unidade.toLocaleUpperCase('pt-BR')
 }
 return unidade.toLocaleUpperCase('pt-BR')
}
export function montarCabecalhoEvolucaoMedicaP6(s:LeitoState,data:string,setor:string,numero:number,turno:string,hospital=''){
 const iniciais=iniciaisIdentificacaoP6(s.nomeCompleto||s.iniciais)||'NÃO IDENTIFICADO'
 const nome=nomeUtiEvolucaoP6(setor,hospital)
 const d=/^\d{4}-\d{2}-\d{2}$/.test(data)?data.split('-').reverse().join('/'):data
 const fmt=(v?:string)=>v&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-').reverse().join('/'):v||'NÃO INFORMADA'
 const idade=s.idade?.trim()?s.idade+' ANOS':'IDADE NÃO INFORMADA'
 return ['# EVOLUÇÃO MÉDICA: '+nome+' ('+d+')','PLANTÃO '+(turno||'').toLocaleUpperCase('pt-BR'),'','# ID: '+iniciais+' ('+idade+') · LEITO '+rotuloLeitoP6(setor,numero),'# DIH: '+fmt(s.admissaoHospital),...(/^UTI\b/i.test(setor)?['# DIU: '+fmt(s.admissaoSetor)]:[])].join('\n')
}
export function atualizarCabecalhoEvolucaoMedicaP6(texto:string,s:LeitoState,data:string,setor:string,numero:number,turno:string,hospital=''):string{
 if(setor==='Pediatria')return atualizarIdentificacaoPediatrica(texto,s,data)
 const partes=texto.trim().split(/(?=^#\s+\S)/gm)
 const clinico=partes.filter(parte=>
  !/^\s*#\s*(?:NOME COMPLETO|IDADE|ID|DIH|DIU)\s*(?::|—|\n|$)/i.test(parte)&&
  !/^\s*#\s*EVOLUÇÃO MÉDICA\b/i.test(parte)&&
  !(setor==='Enfermaria'&&/^\s*#\s*ADMISS(?:ÕES|OES|ÃO|AO)\s*(?::|\n|$)/i.test(parte))).map(parte=>parte.trim()).filter(Boolean)
 return [montarCabecalhoEvolucaoMedicaP6(s,data,setor,numero,turno,hospital),...clinico].join('\n\n')
}
