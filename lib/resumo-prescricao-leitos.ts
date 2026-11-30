import {prescricaoVisualAtual,nomeProfilaxiaAtual,type LeitoState,type PrescricaoVisualItem} from './uti'
import {itemPrescricaoSOS,ordenarPrescricaoSOS} from './prescricao-padrao'
import {seccionarPrescricao,unidadeApresentacao} from './seccionar-prescricao'

const abreviarUnidade=(v:string)=>{
 const n=v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
 if(/FRASCO|^FR\b/.test(n))return 'FR'
 if(/AMPOLA|^AMP\b/.test(n))return 'AMP'
 if(/COMPRIMIDO|^CP\b|^COMP\b/.test(n))return 'CP'
 if(/CAPSULA|^CAP\b/.test(n))return 'CAP'
 return n
}
const limparPrefixo=(v:string)=>v.replace(/^ANTIBI[ÓO]TICOS?\s*:\s*/i,'').replace(/\s*\(IN[IÍ]CIO:\s*[^)]*\)/ig,'$1').trim()
export function linhaPrescricaoResumoLeitos(s:LeitoState,item:PrescricaoVisualItem){
 const base=limparPrefixo(item.texto)
 const lida=seccionarPrescricao(base)
 const profilaxiaAuto=!!item.sourceText&&((s.lamgSim&&!!s.lamgTxt?.trim()&&item.sourceText===nomeProfilaxiaAtual(s.lamgTxt,'lamg'))||(s.tevSim&&!!s.tevTxt?.trim()&&item.sourceText===nomeProfilaxiaAtual(s.tevTxt,'tev')))
 if((!profilaxiaAuto&&itemPrescricaoSOS(item,s))||lida.marcadores.sos)return ''
 if(/^HIDRATA[ÇC][AÃ]O\b/i.test(base))return base.replace(/^HIDRATA[ÇC][AÃ]O\s*(?:VENOSA|EV|ORAL\s*\/\s*GAVAGEM|ORAL|POR GAVAGEM)?\s*:\s*/i,'').replace(/,?\s*INFUNDIR EM 24H\s*$/i,'').toLocaleUpperCase('pt-BR')
 if(/^DIETA\b|^HEMODI[ÁA]LISE\b/i.test(base))return base.toLocaleUpperCase('pt-BR')
 const salvo=item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:s.prescManualDetalhes?.[String(item.index)]
 const d={...lida.detalhes,...salvo}
 // Presentation strength is displayed only when actually saved; the summary
 // never adds a default dose or assumes one ampoule from the catalogue.
 const forca=/\b\d+(?:[.,]\d+)?\s*(?:MCG|µG|MG|G|UI|U\.?I\.?|MEQ|MMOL|%)(?:\s*\/\s*(?:\d+(?:[.,]\d+)?\s*)?ML)?/i
 const nome=(forca.test(base)||/\b\d+(?:[.,]\d+)?\s*(?:AMP|CP|COMPRIMIDO|FRASCO|ML)\b|\b(?:EV|SC|VO|IM)\b/i.test(base)?lida.nome:base).replace(/\s+[—–].*$/,'').replace(/[,:;]+$/,'').trim()
 const dose=/^HEPARINA\b|^HNF\b/i.test(nome)?'':(d.dose||base.match(forca)?.[0]||salvo?.apresentacao?.match(forca)?.[0]||'').replace(/(\d)\s+(?=(?:MCG|µG|MG|G|UI|MEQ|MMOL)\b)/ig,'$1')
 const quantidade=d.quantidade?.trim().match(/^(?:DISPENSAR\s+)?(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?)/i)?.[1]?.replace(/\s/g,'')||''
 const unidade=abreviarUnidade(d.unidade||unidadeApresentacao(salvo?.apresentacao||''))
 const via=(d.via||'').replace(/^.*\((EV|IV|VO|SC|IM|SL|SNG\/SNE)\).*$/i,'$1')
 const nomeComDose=[nome,dose&&!forca.test(nome)?dose:''].filter(Boolean).join(' ')
 return [nomeComDose,quantidade?[quantidade,unidade].filter(Boolean).join(' '):'',via,d.aprazamento].filter(Boolean).join(' ').toLocaleUpperCase('pt-BR')
}
export function resumoPrescricaoLeitos(s:LeitoState){
 return ordenarPrescricaoSOS(prescricaoVisualAtual(s),s).map(item=>({texto:item.texto,curto:linhaPrescricaoResumoLeitos(s,item)})).filter(item=>item.curto)
}
