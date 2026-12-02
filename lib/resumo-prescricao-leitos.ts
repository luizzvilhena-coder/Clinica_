import {diaAntibioticoP6,doseAntibioticoP6} from './antibiotico-resumo-p6'
import {textoDietaCompacto} from './dieta-hidratacao'
import {SEDATIVOS,DVAS,prescricaoVisualAtual,nomeProfilaxiaAtual,type LeitoState,type PrescricaoVisualItem} from './uti'
import {itemPrescricaoSOS,ordenarPrescricaoSOS} from './prescricao-padrao'
import {seccionarPrescricao,unidadeApresentacao} from './seccionar-prescricao'
import {antibioticoNoInicioP6,nomeAntibioticoCardP6} from './antibioticos-alias-p6'

const abreviarUnidade=(v:string)=>{
 const n=v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
 if(/FRASCO|^FR\b/.test(n))return 'FR'
 if(/AMPOLA|^AMP\b/.test(n))return 'AMP'
 if(/COMPRIMIDO|^CP\b|^COMP\b/.test(n))return 'CP'
 if(/CAPSULA|^CAP\b/.test(n))return 'CAP'
 return n
}
const limparPrefixo=(v:string)=>v.replace(/^ANTIBI[ÓO]TICOS?\s*:\s*/i,'').replace(/\s*\(\s*(?:IN[IÍ]CIO|D[01]|FIM)\s*:\s*[^)]*\)/ig,'').replace(/\$1/g,'').trim()
export function linhaPrescricaoResumoLeitos(s:LeitoState,item:PrescricaoVisualItem,hoje?:string){
 const base=limparPrefixo(item.texto)
 const lida=seccionarPrescricao(base)
 const profilaxiaAuto=!!item.sourceText&&((s.lamgSim&&!!s.lamgTxt?.trim()&&item.sourceText===nomeProfilaxiaAtual(s.lamgTxt,'lamg'))||(s.tevSim&&!!s.tevTxt?.trim()&&item.sourceText===nomeProfilaxiaAtual(s.tevTxt,'tev')))
 if((!profilaxiaAuto&&itemPrescricaoSOS(item,s))||lida.marcadores.sos)return ''
 if(/^HIDRATA[ÇC][AÃ]O\b/i.test(base))return base.replace(/^HIDRATA[ÇC][AÃ]O\s*(?:VENOSA|EV|ORAL\s*\/\s*GAVAGEM|ORAL|POR GAVAGEM)?\s*:\s*/i,'').replace(/,?\s*INFUNDIR EM 24H\s*$/i,'').toLocaleUpperCase('pt-BR')
 if(/^DIETA\b/i.test(base))return textoDietaCompacto(base).toLocaleUpperCase('pt-BR')
 if(/^HEMODI[ÁA]LISE\b/i.test(base))return base.toLocaleUpperCase('pt-BR')
 const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
 const infusao=[...SEDATIVOS,...DVAS,{n:'Dexmedetomidina'},{n:'Ketamina'}].find(f=>{const nome=normal(f.n),texto=normal(base);return texto.startsWith(nome)&&(!texto[nome.length]||/[^A-Z]/.test(texto[nome.length]))})
 if(infusao)return infusao.n.toLocaleUpperCase('pt-BR')
 const salvo=item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:s.prescManualDetalhes?.[String(item.index)]
 const d={...lida.detalhes,...salvo}
 const atb=antibioticoNoInicioP6(base)
 if(atb&&!atb.abreviaturaAmbigua){
  // Do not infer a dose from the catalogue presentation.
  const dose=String(d.dose||'').trim().replace(/\$1/g,'').replace(/(\d)\s+(?=(?:MCG|µG|MG|G|UI)\b)/ig,'$1')
  const aprazamento=String(d.aprazamento||'').trim().replace(/\b(\d{1,2})\s*\/\s*\1\s*h\b/ig,'$1/$1h')
  const cadastro=s.atbSim?s.atbs.find(a=>nomeAntibioticoCardP6(a.nome)===atb.nome):undefined
  const dados=cadastro?doseAntibioticoP6(s,cadastro):undefined,dia=cadastro?diaAntibioticoP6(cadastro.data,hoje):null
  return [nomeAntibioticoCardP6(base),dose||dados?.dose,aprazamento||dados?.aprazamento,dia===null?'':'D'+dia].filter(Boolean).join(' ').toLocaleUpperCase('pt-BR')
 }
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
export function resumoPrescricaoLeitos(s:LeitoState,hoje?:string){
 return ordenarPrescricaoSOS(prescricaoVisualAtual(s),s).map(item=>({texto:item.texto,curto:linhaPrescricaoResumoLeitos(s,item,hoje)})).filter(item=>item.curto)
}
