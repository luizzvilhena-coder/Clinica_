import {somenteNomeAntibioticoP6} from './antibioticos-alias-p6'
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim()
// Explicit synonyms only. Different insulin types, combinations and amphotericin formulations remain separate.
const aliases:Record<string,string>={
 NORA:'NORADRENALINA',NOREPINEFRINA:'NORADRENALINA',EPINEFRINA:'ADRENALINA',NIPRIDE:'NITROPRUSSIATO DE SODIO',TRIDIL:'NITROGLICERINA',FENTANILA:'FENTANIL',PRECEDEX:'DEXMEDETOMIDINA',DORMONID:'MIDAZOLAM',NOVALGINA:'DIPIRONA',PLASIL:'METOCLOPRAMIDA',BUSCOPAN:'BUTILBROMETO DE ESCOPOLAMINA',PHENERGAN:'PROMETAZINA',LASIX:'FUROSEMIDA',CLEXANE:'ENOXAPARINA',HNF:'HEPARINA NAO FRACIONADA','HEPARINA SODICA':'HEPARINA NAO FRACIONADA',AAS:'ACIDO ACETILSALICILICO','INSULINA HUMANA REGULAR':'INSULINA REGULAR',CEFEPIMA:'CEFEPIME','GLUCONATO DE CALCIO 10':'GLUCONATO DE CALCIO','SULFAMETOXAZOL TRIMETOPRIMA':'SULFAMETOXAZOL TRIMETOPRIM','VALPROATO SODICO':'ACIDO VALPROICO','VITAMINA K1 FITOMENADIONA':'FITOMENADIONA','METILPREDNISOLONA SUCCINATO':'METILPREDNISOLONA','HIDROCORTISONA SUCCINATO':'HIDROCORTISONA'
}
export function chaveIndicacaoP6(texto:string){
 let s=String(texto||'').trim().replace(/^\s*(?:\d+[.)]\s*|[-•]\s*)/,'').replace(/^(?:ANTIBI[ÓO]TICO|PROFILAXIA(?: DE TEV| DE LAMG)?)\s*:\s*/i,'')
 // The catalogue separates indications from drug names with an em dash.
 s=s.split(/\s+[—–]\s+/)[0].trim()
 s=s.replace(/\s*\(In[ií]cio:\s*[^)]*\)\s*$/i,'').replace(/\s*\(SMX\/TMP\)\s*$/i,'')
 // Strip packaging and strength only after the name; keep clinically distinct formulations.
 if(/\d\s*(?:mg|mcg|g|ui|ml)\s*\+\s*[A-Za-zÀ-ÿ]/i.test(s))return ''
 s=s.replace(/\s+(?:frasco-ampola|ampola|frasco|seringa|bolsa|comprimido|c[áa]psula|solu[çc][ãa]o)\b.*$/i,'')
  .replace(/\s+\d+(?:[.,]\d+)?(?:\s*\/\s*\d+(?:[.,]\d+)?)*\s*(?:mg|mcg|µg|g|ui|u\.i\.|meq|mmol|ml)\b.*$/i,'')
  .replace(/\s+(?:EV|IV|VO|IM|SC|SL|SNG|SNE|enteral|retal|inalat[óo]rio|nebulizado)\s*$/i,'').trim()
 const k=norm(s)
 if(!k)return ''
 // Exact antibiotics, including commercial aliases; never resolve ambiguous abbreviations.
 const a=somenteNomeAntibioticoP6(s)
 return aliases[k]||norm(a||s)
}
export function mesmaMedicacaoIndicacaoP6(a:string,b:string){
 const x=chaveIndicacaoP6(a),y=chaveIndicacaoP6(b)
 return !!x&&x===y
}
