import {detalhesOrdemHospitalar} from './prescricao-hospitalar-colada'
import {apresentacoesParaMedicamento} from './medication-presentations'
import type {LeitoState} from './uti'
const formas:[RegExp,string][]=[[/\bfrasco[ -]?ampola\b/i,'Frasco-ampola'],[/\b(?:ampolas?|amp\.?)\b/i,'Ampola'],[/\b(?:comprimidos?|comp\.?|cpr?\.?)\b/i,'Comprimido'],[/\bc[áa]psulas?\b/i,'Cápsula'],[/\bfrascos?\b/i,'Frasco'],[/\bseringas?\b/i,'Seringa'],[/\bbolsas?\b/i,'Bolsa'],[/\bgotas?\b/i,'Gotas'],[/\bsach[eê]s?\b/i,'Sachê'],[/\bbisnagas?\b/i,'Bisnaga']]
export const unidadeApresentacao=(s:string)=>formas.find(([re])=>re.test(s))?.[1]||''
export function seccionarPrescricao(original:string){
 const hospitalar=detalhesOrdemHospitalar(original);if(hospitalar)return hospitalar
 let resto=original.trim().replace(/^\s*\d+[.)]\s*/,'')
 const viaMatch=resto.match(/\b(?:EV|IV|VO|IM|SC|SL|SNG|SNE|INAL|INTRAVENOSA|ENDOVENOSA|SUBCUT[ÂA]NEA|ORAL)\b/i)
 const viaRaw=viaMatch?.[0].toUpperCase()||'',via=({IV:'EV',INTRAVENOSA:'EV',ENDOVENOSA:'EV','SUBCUTÂNEA':'SC',SUBCUTANEA:'SC',ORAL:'VO'} as Record<string,string>)[viaRaw]||viaRaw
 const horario=resto.match(/\b(\d{1,2})\s*\/\s*(\d{1,2})\s*h\b/i)
 const continuo=/\bcont[ií]nu[oa]\b/i.test(resto),unica=/\bdose\s+[uú]nica\b/i.test(resto)
 const aprazamento=continuo?'Contínuo':unica?'Dose única':horario?horario[0].replace(/\s/g,'').toLowerCase():''
 const revisar=horario&&horario[1]!==horario[2]?'Intervalo importado não padronizado: '+horario[0]+'. Confira antes de prescrever.':''
 const cond={sos:/\b(?:SOS|S\/N|SN)\b|se necess[áa]rio/i.test(resto),acm:/\bACM\b|a crit[ée]rio m[ée]dico/i.test(resto)}
 const quantidadeMatch=resto.match(/\b(\d+\s*\/\s*[24]|\d+(?:[.,]\d+)?)\s*(ampolas?|amp\.?|comprimidos?|comp\.?|cp\.?|c[áa]psulas?|frascos?(?:[ -]ampola)?|seringas?|bolsas?|gotas?|sach[eê]s?)\b/i)
 const unidadeExplicita=unidadeApresentacao(resto)
 let doseMatch=resto.match(/\b\d+(?:[.,]\d+)?\s*(?:UI|U\.?I\.?|mcg|µg|mg|g|mEq|mmol|%)\b(?:\s*\/\s*(?:mL|kg|min|h))?/i)
 if(doseMatch){const limite=[viaMatch?.index,resto.search(/[+;]/)].filter((v):v is number=>typeof v==='number'&&v>=0);if(limite.some(i=>i<(doseMatch?.index??0)))doseMatch=null}
 const inicio=resto.search(/\b\d|\b(?:EV|IV|VO|IM|SC|SL|SNG|SNE|ampola|comprimido|cápsula|frasco|SOS|ACM|cont[ií]nu[oa])\b/i)
 const nome=(inicio>0?resto.slice(0,inicio):resto).replace(/[\s,;:—–-]+$/,'').trim()
 for(const trecho of [viaMatch?.[0],horario?.[0],quantidadeMatch?.[0],doseMatch?.[0]])if(trecho)resto=resto.replace(trecho,' ')
 resto=resto.replace(nome,'').replace(/\b(?:SOS|S\/N|SN|ACM|cont[ií]nu[oa])\b|se necess[áa]rio|a crit[ée]rio m[ée]dico|dose [uú]nica/gi,' ')
 if(unidadeExplicita)for(const [re,forma] of formas)if(forma===unidadeExplicita)resto=resto.replace(re,' ')
 const catalogo=apresentacoesParaMedicamento(original)||(/^heparina\b/i.test(original)?apresentacoesParaMedicamento('Heparina não fracionada'):undefined),apresentacao=catalogo?.opcoes.length===1?catalogo.opcoes[0]:''
 const unidadesCatalogo=[...new Set(catalogo?.opcoes.map(unidadeApresentacao).filter(Boolean)||[])]
 const unidade=unidadeExplicita||(unidadesCatalogo.length===1?unidadesCatalogo[0]:'')
 return {nome:nome||original.trim(),detalhes:{via:via||(/Comprimido|Cápsula/.test(unidade)?'VO':''),aprazamento,apresentacao,unidade,quantidade:quantidadeMatch?.[1].replace(/\s/g,'')||'',dose:doseMatch?.[0]||'',diluicao:resto.replace(/^[\s,;:—–-]+|[\s,;:—–-]+$/g,'').replace(/\s+/g,' ').trim(),textoOriginal:original,revisaoImportacao:revisar},marcadores:cond}
}
export function estruturarPrescricaoImportada(s:LeitoState,textos:string[]):LeitoState{
 const detalhes={...(s.prescManualDetalhes||{})},marcadores={...(s.prescManualMarcadores||{})}
 const lista=s.prescManual.map((texto,i)=>{
  if(!texto.trim()||!textos.includes(texto))return texto
  const extraido=seccionarPrescricao(texto)
  detalhes[String(i)]={...extraido.detalhes}
  marcadores[String(i)]={...extraido.marcadores}
  return extraido.nome
 })
 return {...s,prescManual:lista,prescManualDetalhes:detalhes,prescManualMarcadores:marcadores}
}
