import {sinonimosAntiP6,catalogoAntiP6} from './catalogo-antimicrobianos-p6'
import {ANTIMICROBIANOS} from './uti'

/** Aliases are explicit, reviewable mappings, never approximate/fuzzy guesses. */
export const ALIASES_ANTIBIOTICOS_P6:ReadonlyArray<readonly [string,string]>=[
 ...sinonimosAntiP6,
 ...[...catalogoAntiP6.map(n=>[n,n] as const),...sinonimosAntiP6]
  .filter(([n])=>n.includes('/')).map(([n,nome])=>[n.replace(/\//g,' + '),nome] as const),
 ['Tazocim','Piperacilina/Tazobactam'],['Tazosim','Piperacilina/Tazobactam'],['Tazo','Piperacilina/Tazobactam'],['Pipitazo','Piperacilina/Tazobactam'],['Pipetazo','Piperacilina/Tazobactam'],
 ['Metro','Metronidazol'],['Metroni','Metronidazol'],['Met','Metronidazol'],['CF','Ceftriaxona'],['CFT','Ceftriaxona'],['Ceftria','Ceftriaxona'],['Cefep','Cefepime'],['Ceftaz','Ceftazidima'],['Clinda','Clindamicina'],['Amica','Amicacina'],['Genta','Gentamicina'],['Poli B','Polimixina B'],['Polimixina','Polimixina B'],['Line','Linezolida'],['Teico','Teicoplanina'],['Dapto','Daptomicina'],['Ertap','Ertapenem'],['Imip','Imipenem/Cilastatina'],['Oxa','Oxacilina'],['Ampi','Ampicilina'],['Azitro','Azitromicina'],['Claritro','Claritromicina'],['Fluco','Fluconazol'],['Anfo B','Anfotericina B'],['SMX/TMP','Sulfametoxazol/Trimetoprim'],['TMP/SMX','Sulfametoxazol/Trimetoprim'],
 ['Tazocin','Piperacilina/Tazobactam'],['Pipertazo','Piperacilina/Tazobactam'],
 ['Piper Tazo','Piperacilina/Tazobactam'],['Piper-Tazo','Piperacilina/Tazobactam'],
 ['Pip Tazo','Piperacilina/Tazobactam'],['Pip/Tazo','Piperacilina/Tazobactam'],
 ['Piper/Tazo','Piperacilina/Tazobactam'],['Pip-Tazo','Piperacilina/Tazobactam'],
 ['Pip Taz','Piperacilina/Tazobactam'],['Piptazo','Piperacilina/Tazobactam'],
 ['Piperacilina + Tazobactam','Piperacilina/Tazobactam'],
 ['Piperacilina Tazobactam','Piperacilina/Tazobactam'],
 ['Mero','Meropenem'],['Meronem','Meropenem'],['Meropen','Meropenem'],
 ['Vanco','Vancomicina'],['Vancocina','Vancomicina'],
 ['Cef','Ceftriaxona'],['Ceftriax','Ceftriaxona'],['Rocefin','Ceftriaxona'],['Rocephin','Ceftriaxona'],
 ['Cefepi','Cefepime'],['Maxipime','Cefepime'],
 ['Tienam','Imipenem/Cilastatina'],['Invanz','Ertapenem'],
 ['Zyvox','Linezolida'],['Targocid','Teicoplanina'],['Tygacil','Tigeciclina'],
 ['Amikin','Amicacina'],['Ampi Sulb','Ampicilina/Sulbactam'],['Unasyn','Ampicilina/Sulbactam'],
 ['Clavulin','Amoxicilina/Clavulanato'],['Augmentin','Amoxicilina/Clavulanato'],
 ['Bactrim','Sulfametoxazol/Trimetoprim'],['Flagyl','Metronidazol'],
 ['Cipro','Ciprofloxacino'],['Tavanic','Levofloxacino'],['Levo','Levofloxacino'],
 ['Zitromax','Azitromicina'],['Zithromax','Azitromicina'],
 ['Dalacin','Clindamicina'],['Zinacef','Cefuroxima'],
 ['Fortaz','Ceftazidima'],['Zerbaxa','Ceftolozano/Tazobactam'],
 ['Avycaz','Ceftazidima/Avibactam'],['Zavicefta','Ceftazidima/Avibactam'],
 ['Zoltec','Fluconazol'],['Zovirax','Aciclovir'],
]
const normal=(s:string)=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
const escapar=(s:string)=>s.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&')
const semNumeracao=(texto:string)=>normal(texto.replace(/^\s*(?:(?:\d+[.)]|\d+-(?!FC\b)|[-•])\s*)+/i,''))
const entradas=[
 ...ANTIMICROBIANOS.map(nome=>({termo:normal(nome),nome})),
 ...ALIASES_ANTIBIOTICOS_P6.map(([alias,nome])=>({termo:normal(alias),nome}))
].sort((a,b)=>b.termo.length-a.termo.length)
 .map(item=>({...item,re:new RegExp('(^|[^A-Z0-9])('+escapar(item.termo).replace(/ /g,'\\s+').replace(/\//g,'\\s*/\\s*')+')(?=$|[^A-Z0-9])','g')}))

export type NomeAtbReconhecidoP6={nome:string;termo:string;indice:number;fim:number;abreviaturaAmbigua:boolean}
/** Match whole aliases, so CEF never matches the beginning of cefepime. */
export function encontrarAntibioticosP6(texto:string):NomeAtbReconhecidoP6[]{
 const limpo=String(texto||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase(),achados:NomeAtbReconhecidoP6[]=[]
 for(const item of entradas){
  const re=item.re
  re.lastIndex=0
  let match:RegExpExecArray|null
  while((match=re.exec(limpo))){
   const indice=match.index+match[1].length, fim=indice+match[2].length
   if(!achados.some(x=>indice<x.fim&&fim>x.indice))
    achados.push({nome:item.nome,termo:item.termo,indice,fim,abreviaturaAmbigua:['CEF','CF','CFT','MET','POLIMIXINA','AMPI','LINE'].includes(item.termo)})
   if(re.lastIndex===match.index)re.lastIndex++
  }
 }
 return achados.sort((a,b)=>a.indice-b.indice||b.fim-a.fim)
}
export function antibioticoNoInicioP6(texto:string):NomeAtbReconhecidoP6|null{
 const limpo=semNumeracao(texto)
  .replace(/^(?:ATBS?(?: ATUAIS?| EM USO)?|ANTIBIOTICOS?(?: ATUAIS?| EM USO)?|ANTIMICROBIANOS?(?: ATUAIS?| EM USO)?)\s*[:：–—-]\s*/,'')
 const primeiro=encontrarAntibioticosP6(limpo)[0]
 return primeiro?.indice===0?primeiro:null
}
export function somenteNomeAntibioticoP6(texto:string):string|null{
 const limpo=semNumeracao(texto)
 const atb=antibioticoNoInicioP6(limpo)
 return atb&&!atb.abreviaturaAmbigua&&limpo===atb.termo?atb.nome:null
}

/** Show only the antibiotic name in clinical cards, not the order or dates. */
export function nomeAntibioticoCardP6(valor:string){
 const texto=String(valor||'').trim().replace(/^(?:ANTIBI[ÓO]TICOS?|ANTIMICROBIANOS?)\s*:\s*/i,'')
 const hit=antibioticoNoInicioP6(texto)
 if(hit&&!hit.abreviaturaAmbigua){
  // Nunca reduzir uma associação não reconhecida ao primeiro componente.
  const restante=semNumeracao(texto).slice(hit.fim)
  // Conservar qualificadores de apresentação para não abrir um esquema IV ao reabrir o card.
  if(hit.nome.startsWith('Anfotericina B')&&/\b(?:LIPOSS?OM\w*|LIPIDIC\w*|DES?OXICOLATO|CONVENCIONAL|ABELCET|AMBISOME|FUNGIZONE)\b/.test(restante))return texto
  if(/^(?:Aciclovir|Voriconazol|Ganciclovir|Posaconazol|Valganciclovir|Nistatina|Letermovir|Itraconazol|Rendesivir|Fanciclovir|Valaciclovir|Oseltamivir)$/.test(hit.nome)&&/\b(?:VO|ORAL|SNE|SNG|COMPRIMIDOS?|CAPSULAS?|POMADA|CREME|GEL|TOPIC[AO]|COLIRIO|VAGINAL|SUSPENSAO|SOLUCAO|EV|IV)\b/.test(restante))return texto.split(/\s+[—–]\s+/)[0]
  if(/^\s*(?:[+/]|com\b)/i.test(restante)||encontrarAntibioticosP6(texto).length>1)return texto
  return hit.nome
 }
 return texto.split(/\s+[—–]\s+|\s*\(\s*(?:D[01]|IN[IÍ]CIO|FIM)\b|\s+\b(?:D[01]|IN[IÍ]CIO|FIM)\s*:|\s+\d+(?:[.,]\d+)?\s*(?:mg|g|mcg|µg|ui)\b/i)[0].trim()
}
