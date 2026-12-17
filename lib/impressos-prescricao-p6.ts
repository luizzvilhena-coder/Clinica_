import {ANTIMICROBIANOS, SEDATIVOS, chaveMedicamentoPrescricao, prescricaoVisualAtual, type LeitoState} from './uti'
import {apresentacoesParaMedicamento} from './medication-presentations'
import {unidadeApresentacao} from './seccionar-prescricao'

export const CONTROLADOS_IMPRESSOS=[...SEDATIVOS.slice(0,6).map(x=>x.n),'Haloperidol','Tramadol','Clonazepam']
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim()
const aliases:Record<string,string>={TRAMAL:'TRAMADOL',HALDOL:'HALOPERIDOL',ALOPERIDOL:'HALOPERIDOL',RIVOTRIL:'CLONAZEPAM',DIMORF:'MORFINA',TAZOCIN:'PIPERACILINA TAZOBACTAM',MERONEM:'MEROPENEM',VANCOCIN:'VANCOMICINA',DEXMEDETOMIDINA:'PRECEDEX',KETAMINA:'CETAMINA',FENTANILA:'FENTANIL'}
export function chaveImpresso(texto:string){
 const bruto=norm(texto.replace(/^\s*(?:\d+[.)-]\s*)?ANTIBI[ÓO]TICO\s*:\s*/i,'').replace(/^\s*\d+[.)-]\s*/,''))
 const apelido=Object.keys(aliases).find(k=>bruto===k||bruto.startsWith(k+' '))
 if(apelido)return aliases[apelido]
 const nomes=[...ANTIMICROBIANOS,...CONTROLADOS_IMPRESSOS].map(norm).sort((a,b)=>b.length-a.length)
 return nomes.find(n=>bruto===n||bruto.startsWith(n+' '))||norm(chaveMedicamentoPrescricao(texto))
}
export type OrdemImpresso={nome:string;via:string;dose:string;doseDiaria:string;forma:string}
const rota=(s:string)=>{const n=norm(s);return ({EV:'EV',IV:'EV',ENDOVENOSA:'EV',ENDOVENOSO:'EV',INTRAVENOSA:'EV',INTRAVENOSO:'EV',VO:'VO',ORAL:'VO',IM:'IM',INTRAMUSCULAR:'IM',SC:'SC',SUBCUTANEA:'SC',SNG:'SNG',SNE:'SNE',SL:'SL'} as Record<string,string>)[n]||''}
const formaRegistrada=(s:string)=>unidadeApresentacao(s)||(/\bSOLU[ÇC][ÃA]O ORAL\b/i.test(s)?'Solução oral':'')
function intervalo(s:string){
 const t=s.trim()
 const m=t.match(/^(?:a cada\s*)?(\d{1,2})\s*h(?:oras?)?$/i)||t.match(/^(\d{1,2})\s*(?:\/|em\s*)\s*\1\s*h?$/i)
 const h=m?Number(m[1]):0
 return h>0&&h<=24&&24%h===0?h:0
}
export function doseDiariaImpresso(dose:string,horario:string){
 const m=dose.trim().match(/^(\d+(?:[.,]\d+)?)\s*(mg|g|mcg|µg|UI)$/i),h=intervalo(horario)
 if(!m||!h)return ''
 const total=Number(m[1].replace(',','.'))*24/h
 return Number.isFinite(total)&&total>0?total.toLocaleString('pt-BR',{maximumFractionDigits:6,useGrouping:false})+' '+m[2].toLowerCase().replace(/^ui$/,'UI'):''
}
export function formasImpresso(nome:string):string[]{
 const extras:Record<string,string[]>={TRAMADOL:['Ampola','Cápsula','Comprimido','Gotas'],HALOPERIDOL:['Ampola','Comprimido','Gotas'],MORFINA:['Ampola','Comprimido','Solução oral'],CLONAZEPAM:['Comprimido','Gotas','Frasco']}
 return [...new Set([...(extras[chaveImpresso(nome)]||[]),...(apresentacoesParaMedicamento(nome)?.opcoes||[]).map(formaRegistrada).filter(Boolean)])]
}
export function ordensImpressos(s:LeitoState):OrdemImpresso[]{
 const catalogo=[...ANTIMICROBIANOS,...CONTROLADOS_IMPRESSOS]
 return prescricaoVisualAtual(s).flatMap(item=>{
  const nome=catalogo.find(n=>chaveImpresso(n)===chaveImpresso(item.texto));if(!nome)return []
  const d=item.index!==undefined?s.prescManualDetalhes?.[String(item.index)]:item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:undefined
  const marc=item.index!==undefined?s.prescManualMarcadores?.[String(item.index)]:item.sourceText?s.prescEditadosMarcadores?.[item.sourceText]:undefined
  const texto=item.texto
  const via=d?.via!==undefined?rota(d.via):rota(texto.match(/\b(?:EV|IV|VO|IM|SC|SL|SNG|SNE|ORAL|ENDOVENOSA|INTRAVENOSA)\b/i)?.[0]||'')
  const forma=formaRegistrada(d?.unidade||d?.apresentacao||texto)
  // A dose da embalagem não é a dose administrada; não usar apresentação/quantidade como dose.
  const simples=texto.replace(/^\s*ANTIBI[ÓO]TICO\s*:\s*/i,'').match(/^\D+?\s+(\d+(?:[.,]\d+)?)\s*(mg|g|mcg|µg|UI)\s+(?:EV|IV|VO|IM|SC|SNG|SNE)\b/i)
  const dose=d?.dose!==undefined?d.dose.trim():simples?simples[1]+' '+simples[2]:''
  const horario=d?.aprazamento!==undefined?d.aprazamento:texto.match(/\b\d{1,2}\s*\/\s*\d{1,2}\s*h\b|\b\d{1,2}\s+em\s+\d{1,2}\s*h?\b|\ba cada\s+\d{1,2}\s*h(?:oras?)?\b/i)?.[0]||''
  const variavel=marc?.sos||marc?.acm||!!d?.revisaoImportacao||/\b(?:SOS|SN|S\/N|ACM|CONT[IÍ]NU[OA]|BIC|DOSE\s+[ÚU]NICA)\b|se necess[áa]rio|a crit[ée]rio/i.test([texto,horario,d?.modoAdministracao,d?.textoOriginal].filter(Boolean).join(' '))
  return [{nome,via,dose,doseDiaria:variavel?'':doseDiariaImpresso(dose,horario),forma}]
 })
}
export function sugestaoOrdemImpressos(ordens:OrdemImpresso[],nome:string){
 const itens=ordens.filter(o=>chaveImpresso(o.nome)===chaveImpresso(nome))
 const unico=(k:'via'|'dose'|'doseDiaria'|'forma')=>itens.length&&itens.every(o=>o[k]===itens[0][k])?itens[0][k]:''
 // Multiple distinct active orders must not be summed or silently choose one.
 return {via:unico('via'),dose:unico('dose'),doseDiaria:itens.length===1?unico('doseDiaria'):'',forma:unico('forma')}
}
export function associadosImpressos(ordens:OrdemImpresso[],nome:string){
 return [...new Set(ordens.filter(o=>ANTIMICROBIANOS.some(n=>chaveImpresso(n)===chaveImpresso(o.nome))&&chaveImpresso(o.nome)!==chaveImpresso(nome)).map(o=>o.nome))].join(', ')
}
