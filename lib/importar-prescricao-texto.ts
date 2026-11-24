import {MEDICAMENTOS} from './uti'
import {ALIASES_ANTIBIOTICOS_P6,antibioticoNoInicioP6} from './antibioticos-alias-p6'
import type {IdentidadeProntuario} from './identidade-prontuario'

export type ItemPrescricaoTexto={id:string;texto:string;original:string;nome:string;via:string;frequencia:string;quantidade:string;diluicao:string;observacoes:string;duplicada:boolean;revisar:boolean}
export type LeituraPrescricaoTexto={itens:ItemPrescricaoTexto[];naoClassificados:string[];identificacao:IdentidadeProntuario}
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
const nomes=[...MEDICAMENTOS,...ALIASES_ANTIBIOTICOS_P6.map(([alias])=>alias),'Escopolamina','Butilbrometo de escopolamina','Cloreto de sódio','Soro fisiológico','SF 0,9%','SF 0.9%','Ringer','Glicose','Insulina humana regular','Insulina humana NPH','Bromoprida','Água filtrada','Água livre','Água por gavagem','Dieta','Hidratação EV','Hidratação venosa','Oxigenoterapia','Sinais vitais','Glicemia capilar'].map(normal).sort((a,b)=>b.length-a.length)
const limparInicio=(s:string)=>s.replace(/^\s*(?:\d+[.)-]\s*|[-•]\s*)/,'').replace(/^\(MAV\)\s*/i,'').trim()
const continuacao=/^(?:[-•]\s*)?(?:OBS\.?|OBSERVA[CÇ][AÃ]O|DILUI[CÇ][AÃ]O|FREQU[EÊ]NCIA|POSOLOGIA|VIA|APRAZAMENTO|HOR[AÁ]RIO|DOSE|QUANTIDADE)\s*[:：]/i
function inicio(linha:string){
 const limpa=limparInicio(linha),n=normal(limpa)
 if(continuacao.test(linha))return false
 // Ordens de hidratação podem iniciar pelo VOLUME, não necessariamente pelo
 // nome da solução. A posição da dieta ou do ATB não determina o tipo de item.
 const solucaoPorVolume=/^\d+(?:[.,]\d+)?\s*(?:ML|L)\s+(?:(?:DE|DO|DA)\s+)?(?:SORO\s+(?:FISIOLOGICO|GLICOSADO)|SF\s*\d|SG\s*\d|RINGER\b|CLORETO\s+DE\s+SODIO\b)/.test(n)
 return solucaoPorVolume||!!antibioticoNoInicioP6(limpa)||
   nomes.some(nome=>n===nome||n.startsWith(nome)&&!/[A-Z]/.test(n[nome.length]||''))||
   /^[A-Z][A-Z ,/()-]{2,70}\s+\d+(?:[.,]\d+)?\s*(?:MG|MCG|UI|G|%)(?:\b|\/)/.test(n)
}
function metadata(linha:string){
 const n=normal(linha)
 return /^(?:PREFEITURA|SECRETARIA|SISTEMA SAUDE|SAUDE BELEM|BELEM$|HPSM?\b|PRESCRICAO MEDICA\b|CLASSIFICACAO\s*:|PACIENTE\s*:|CARTAO SUS\s*:|CPF\s*:|CNS\s*:|PRONTUARIO\s*[/.:]|DATA NASC\s*:|ENFERMARIA\s*:|LEITO\s*:|HIPOTESE\s*[/.:]|COMORBIDADES\s*:|ALERGIA\s*:|MEDICAMENTOS$|DISPENSACAO POR|QTD\b|DIA\s+NOITE|NOME\s+(?:POSOLOGIA|VIA)|POSOLOGIA\s+VIA|PAGINA\s*:|DR[A.]?\b|.*\bCRM\s*[-:/])/.test(n)||/^EM\s+\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}/.test(n)||/^DATA\s*:\s*\d/.test(n)||/^(?:NOME|POSOLOGIA|VIA|APRAZAMENTO|DIA|NOITE)$/.test(n)||/^OBSERVACAO DA PRESCRICAO\s*:\s*$/.test(n)
}
export function lerPrescricaoTexto(original:string):LeituraPrescricaoTexto{
 const texto=original.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' '),linhas=texto.split('\n').map(x=>x.trim()).filter(Boolean)
 const identificacao:IdentidadeProntuario={}
 const paciente=texto.match(/(?:^|\n)\s*Paciente\s*:\s*([^\n]+)/i)?.[1]
 if(paciente)identificacao.nomeCompleto=paciente.split(/\s*[-–—]\s*Idade\s*:|\s+Idade\s*:/i)[0].trim()
 const pront=texto.match(/Prontu[aá]rio(?:\s*\/\s*B\.?\s*E\.?)?\s*:\s*([\d.\/-]+)/i)?.[1]
 if(pront)identificacao.prontuario=pront
 const blocos:string[][]=[],naoClassificados:string[]=[]
 let atual:string[]|null=null
 for(const linha of linhas){
  if(metadata(linha))continue
  if(inicio(linha)){atual=[linha];blocos.push(atual);continue}
  // Uma ordem numerada desconhecida não pode ser anexada à dose ou descrição
  // da medicação anterior; mantenha-a separada para revisão manual.
  if(/^\d+[.)]\s+\S/.test(linha)){atual=null;naoClassificados.push(linha);continue}
  // Pharmacy dispensing counts are not the prescribed dose or quantity.
  if(/^\d+(?:\s+\d+)*$/.test(linha)){naoClassificados.push(linha);continue}
  if(atual)atual.push(linha)
  else naoClassificados.push(linha)
 }
 const vistos=new Set<string>()
 const itens=blocos.map((bloco,index)=>{
  const original=bloco.join('\n'),texto=bloco.join(' ').replace(/\t+/g,' — ').replace(/ {2,}/g,' ').trim(),n=normal(texto)
  const quantidade=texto.match(/\b(\d+(?:[.,]\d+)?)\s*(Ampola\(?s?\)?|Frasco\(?s?\)?|Comprimido\(?s?\)?|C[aá]psula\(?s?\)?|Gota\(?s?\)?)/i)?.[0]||''
  const via=/\b(?:ENDOVENOSA|INTRAVENOSA|EV)\b/.test(n)?'EV':/\b(?:SUBCUTANEA|SC)\b/.test(n)?'SC':/\b(?:INTRAMUSCULAR|IM)\b/.test(n)?'IM':/\b(?:ORAL|VO)\b/.test(n)?'VO':''
  const frequencia=texto.match(/\b\d+\s*\/\s*\d+\s*h\b|\b\d+\s*x\s*\/\s*dia\b|\b(?:ACM|SOS|S\/N)\b/i)?.[0]||''
  const diluicao=bloco.find(x=>/DILUI[CÇ][AÃ]O\s*:/i.test(x))?.replace(/^.*?DILUI[CÇ][AÃ]O\s*:\s*/i,'')||''
  const observacoes=bloco.filter(x=>/(?:OBS\.?|OBSERVA[CÇ][AÃ]O)\s*:/i.test(x)).join('\n')
  const chave=normal(texto),duplicada=vistos.has(chave);vistos.add(chave)
  const alternativas=/\bOU\s+(?:\d+\s*(?:AMP|ML)|GLICOSE)\b/.test(n)
  const alias=antibioticoNoInicioP6(bloco[0])
  return {id:'prescricao-texto-'+index,texto,original,nome:limparInicio(bloco[0]),via,frequencia,quantidade,diluicao,observacoes,duplicada,revisar:duplicada||alternativas||!!alias?.abreviaturaAmbigua}
 })
 return {itens,naoClassificados,identificacao}
}
