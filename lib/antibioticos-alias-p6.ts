import {ANTIBIOTICOS} from './uti'

/** Aliases are explicit, reviewable mappings, never approximate/fuzzy guesses. */
export const ALIASES_ANTIBIOTICOS_P6:ReadonlyArray<readonly [string,string]>=[
 ['Tazosim','Piperacilina/Tazobactam'],['Tazo','Piperacilina/Tazobactam'],['Pipitazo','Piperacilina/Tazobactam'],['Pipetazo','Piperacilina/Tazobactam'],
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
const entradas=[
 ...ANTIBIOTICOS.map(nome=>({termo:normal(nome),nome})),
 ...ALIASES_ANTIBIOTICOS_P6.map(([alias,nome])=>({termo:normal(alias),nome}))
].sort((a,b)=>b.termo.length-a.termo.length)

export type NomeAtbReconhecidoP6={nome:string;termo:string;indice:number;fim:number;abreviaturaAmbigua:boolean}
/** Match whole aliases, so CEF never matches the beginning of cefepime. */
export function encontrarAntibioticosP6(texto:string):NomeAtbReconhecidoP6[]{
 const limpo=String(texto||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase(),achados:NomeAtbReconhecidoP6[]=[]
 for(const item of entradas){
  const re=new RegExp('(^|[^A-Z0-9])('+escapar(item.termo).replace(/ /g,'\\s+')+')(?=$|[^A-Z0-9])','g')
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
 const limpo=normal(texto.replace(/^\s*(?:(?:\d+[.)-]|[-•])\s*)+/,''))
  .replace(/^(?:ATBS?(?: ATUAIS?| EM USO)?|ANTIBIOTICOS?(?: ATUAIS?| EM USO)?|ANTIMICROBIANOS?(?: ATUAIS?| EM USO)?)\s*[:：–—-]\s*/,'')
 const primeiro=encontrarAntibioticosP6(limpo)[0]
 return primeiro?.indice===0?primeiro:null
}
export function somenteNomeAntibioticoP6(texto:string):string|null{
 const limpo=normal(texto.replace(/^\s*(?:(?:\d+[.)-]|[-•])\s*)+/,''))
 const atb=antibioticoNoInicioP6(limpo)
 return atb&&!atb.abreviaturaAmbigua&&limpo===atb.termo?atb.nome:null
}
