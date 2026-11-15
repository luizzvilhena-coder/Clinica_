import type { LeitoState } from '@/lib/uti'

export const LAB_FIELDS = [
  ['hb','HB',/\b(?:hemoglobina|hgb|hb)\b/i],
  ['ht','HT',/\b(?:hemat[oó]crito|hct|ht)\b/i],
  ['leuco','LEUCO',/\b(?:leuc[oó]citos?|leuco|leuc|wbc|gb)\b/i],
  ['plaquetas','PLAQ',/\b(?:plaquetas?|plaquetometria|plaq|plq|plt)\b/i],
  ['creat','CR',/\b(?:creatinina|creat|crea|cra|cre|cr)\b/i],
  // O resumo clínico costuma abreviar ureia como "U". O limite de palavra
  // e a leitura do número seguinte evitam confundir a letra com unidades.
  ['ureia','UR',/\b(?:ureia|ur[eé]ia|ure|ur|u)\b/i],
  ['sodio','NA',/\b(?:s[oó]dio|na)(?:\s*\+)?\b/i],
  ['potassio','K',/\b(?:pot[aá]ssio|k)(?:\s*\+)?\b/i],
  ['magnesio','MG',/\b(?:magn[eé]sio|mg)(?=2\s*\+|\b)/i],
  ['calcio','CA',/\b(?:c[aá]lcio(?:\s+(?:i[oô]nico|total))?|ca)(?=2\s*\+|\b)/i],
  ['fosforo','P',/\b(?:f[oó]sforo|fosfato|po4|p)(?:\s*(?:3\s*)?[−-])?\b/i],
  ['cloro','CL',/\b(?:cloro|cloreto|cl)(?:\s*[−-])?\b/i],
  ['bicarbonato','HCO3',/\b(?:bicarbonato|bic|hco\s*3)(?:\s*[−-])?\b/i],
  ['glicose','GLIC',/\b(?:glicose|glicemia|glic|gc)\b/i],
  ['lactato','LAC',/\b(?:lactato|[aá]cido\s+l[aá]ctico|lac)\b/i],
  ['albumina','ALB',/\b(?:albumina|alb)\b/i],
  ['bilirrubinaTotal','BT',/\b(?:bilirrubina\s+total|bt)\b/i],
  ['bilirrubinaDireta','BD',/\b(?:bilirrubina\s+direta|bd)\b/i],
  ['bilirrubinaIndireta','BI',/\b(?:bilirrubina\s+indireta|bi)\b/i],
  ['dhl','DHL',/\b(?:dhl|ldh|desidrogenase\s+l[aá]ctica)\b/i],
  ['fosfataseAlcalina','FA',/\b(?:fosfatase\s+alcalina|alk\s*phos|alp|fa)\b/i],
  ['gamaGt','GGT',/\b(?:gama[ -]?gt|gama\s+glutamil\s+transferase|ggt)\b/i],
  ['amilase','AMILASE',/\bamilase\b/i],
  ['lipase','LIPASE',/\blipase\b/i],
  ['pcr','PCR',/\b(?:pcr|crp|prote[ií]na\s+c\s+reativa)\b/i],
  ['eas','EAS',/\b(?:eas|urina\s*(?:tipo\s*)?1|sum[aá]rio\s+de\s+urina)\b/i],
  ['sorologias','SOROLOGIAS',/\b(?:hiv|hbsag|anti[- ]?hbs|anti[- ]?hbc|anti[- ]?hcv|vdrl|fta[- ]?abs|toxoplasmose|cmv|chagas)\b/i],
  ['inr','INR',/\binr\b/i],
  ['tp','TP',/\btp\b/i],
  ['ttpa','TTPA',/\bttpa\b/i],
  ['tgo','TGO',/\b(?:tgo|ast)\b/i],
  ['tgp','TGP',/\b(?:tgp|alt)\b/i],
  ['pas','PAS',/\bpas\b/i],
  ['hemacias','HEMÁCIAS',/\b(?:hem[aá]cias|eritr[oó]citos|rbc)\b/i],
  ['neutrofilos','NEUTRÓFILOS',/\b(?:neutr[oó]filos|neut)\b/i],
  ['linfocitos','LINFÓCITOS',/\b(?:linf[oó]citos|linf)\b/i],
  ['monocitos','MONÓCITOS',/\b(?:mon[oó]citos|mono)\b/i],
  ['eosinofilos','EOSINÓFILOS',/\b(?:eosin[oó]filos|eos)\b/i],
  ['basofilos','BASÓFILOS',/\b(?:bas[oó]filos|baso)\b/i],
  ['bastonetes','BASTONETES',/\b(?:bastonetes|bast)\b/i],
  ['reticulocitos','RETICULÓCITOS',/\b(?:reticul[oó]citos|retic)\b/i],
  ['haptoglobina','HAPTOGLOBINA',/\bhaptoglobina\b/i],
  ['c3','C3',/\bc3\b/i],
  ['c4','C4',/\bc4\b/i],
  ['ph','pH',/\bph\b/i],
  ['pco2','pCO2',/\bpco2\b/i],
  ['po2','pO2',/\bpo2\b/i],
  ['baseExcess','BE',/\b(?:base\s+excess|excesso\s+de\s+base|be)\b/i],
  ['troponina','TROP',/\b(?:(?:troponina|trop)(?:\s*[it])?)\b/i],
  ['dDimero','D-DÍMERO',/\b(?:d[íi]-?d[íi]mero|d[ií]mero\s*d)\b/i],
  ['procalcitonina','PCT',/\b(?:procalcitonina|pct)\b/i],
  ['ferritina','FERRITINA',/\b(?:ferritina|ferritin)\b/i],
  ['fibrinogenio','FIBRINOGÊNIO',/\b(?:fibrinog[eê]nio|fibrinogen)\b/i],
  ['ckmb','CK-MB',/\b(?:ck[- ]?mb|c[kp]mb)\b/i],
  ['ck','CK',/\b(?:ck|cpk|creatin[ao]?\s+fosfoquinase)\b/i],
  ['tsh','TSH',/\btsh\b/i],
  ['t4Livre','T4L',/\b(?:t4\s*(?:livre|l)|free\s*t4|ft4)\b/i],
  ['hba1c','HBA1C',/\b(?:hba1c|hemoglobina\s+glicada)\b/i],
  ['acidoUrico','ÁCIDO ÚRICO',/\b(?:[aá]cido\s+[uú]rico|uric\s+acid)\b/i],
  ['vcm','VCM',/\bvcm\b/i],
  ['hcm','HCM',/\bhcm\b/i],
  ['chcm','CHCM',/\bchcm\b/i],
  ['rdw','RDW',/\brdw\b/i],
  ['vpm','VPM',/\bvpm\b/i],
  ['pdw','PDW',/\bpdw\b/i],
  ['tfg','TFG|TAXA\s+DE\s+FILTRA[CÇ][AÃ]O\s+GLOMERULAR/i',/\b(?:tfg|taxa\s+de\s+filtra[cç][aã]o\s+glomerular)\b/i],
] as const

export type LabField = typeof LAB_FIELDS[number][0]
export type LabValues = Partial<Record<LabField,string>>
export type LabSnapshot = { date:string; values:LabValues; text:string }

export type LabImportBlock = { id:string; date:string; text:string; values:LabValues }

/** Divide um laboratório corrido em blocos por data, sem usar IA. */
export function separarLaboratoriosPorData(text:string,ano=new Date().getFullYear()):LabImportBlock[] {
  const raw=text.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').trim()
  if(!raw)return []
  // A data pode aparecer em qualquer ponto do texto corrido, não apenas no início de uma linha.
  const dateRe=/(^|[\s;|])(?:EXAME\s*)?(\d{1,2})\s*(?:[\/.\-]|DO|DE)\s*(\d{1,2})(?:\s*(?:[\/.\-])\s*(\d{2,4}))?\s*(?=[:\-–—]|\b)/gim
  const encontrados=[...raw.matchAll(dateRe)]
  const iso=(m:RegExpMatchArray)=>{const y=m[4]?(m[4].length===2?2000+Number(m[4]):Number(m[4])):ano;const d=String(Number(m[2])).padStart(2,'0'),mo=String(Number(m[3])).padStart(2,'0');const dt=new Date(Date.UTC(y,Number(m[3])-1,Number(m[2])));return dt.getUTCFullYear()===y&&dt.getUTCMonth()===Number(m[3])-1&&dt.getUTCDate()===Number(m[2])?`${y}-${mo}-${d}`:''}
  if(!encontrados.length)return [{id:crypto.randomUUID(),date:'',text:raw,values:parseLabText(raw)}]
  return encontrados.map((m,i)=>{const inicio=(m.index||0),fim=encontrados[i+1]?.index??raw.length;const trecho=raw.slice(inicio,fim).trim();return {id:crypto.randomUUID(),date:iso(m),text:trecho,values:parseLabText(trecho)}}).filter(x=>x.text)
}

export function parseLabText(text:string):LabValues {
  const result:LabValues={}
  const bruto=text.replace(/\u00a0/g,' ')
  const easMatch=/\b(?:eas|urina\s*(?:tipo\s*)?1|sum[aá]rio\s+de\s+urina)\b/i.exec(bruto)
  const proximoExame=/(?:\n\s*|[;|]\s*)(?=(?:eas|urina\s*(?:tipo\s*)?1|hiv|vdrl|hbsag|anti[- ]?hbs|anti[- ]?hbc|anti[- ]?hcv|hb|hgb|ht|hct|leuco|leuc|wbc|gb|plaq|plq|plt|na\+?|k\+?|mg|ca|creatinina|ureia|pcr|crp|trop(?:onina)?|d[íi]-?d[íi]mero|ggt|fa|alp)(?=\s*[:=]|\s+\d))/i
  const trechoUrina=easMatch?bruto.slice(easMatch.index).split(/\r?\n\s*\r?\n/)[0].split(proximoExame)[0].trim():''
  const brutoNumerico=easMatch?bruto.slice(0,easMatch.index)+bruto.slice(easMatch.index+trechoUrina.length):bruto
  const numero=/[+-]?\d+(?:[.,]\d+)?(?:\.\d{3})?/
  const nomesLongos:Partial<Record<LabField,RegExp>>={
    hb:/\b(?:hemoglobina|hgb|hb)\b/i,ht:/\b(?:hemat[oó]crito|hct|ht)\b/i,leuco:/\b(?:leuc[oó]citos?|leuco|leuc|wbc|gb)\b/i,plaquetas:/\b(?:plaquetas?|plaquetometria|plaq|plq|plt)\b/i,
    creat:/\b(?:creatinina|creat|crea|cra|cre|cr)\b/i,ureia:/\b(?:ureia|ur[eé]ia|ure|ur|u)\b/i,sodio:/s[oó]dio/i,potassio:/pot[aá]ssio/i,magnesio:/magn[eé]sio/i,
    pcr:/\b(?:prote[ií]na\s+c\s+reativa|pcr|crp)\b/i,tfg:/taxa\s+de\s+filtra[cç][aã]o\s+glomerular/i,
  }
  // Laudos completos costumam colocar o resultado várias linhas abaixo do nome.
  // Primeiro tentamos o par "nome do exame -> primeiro número seguinte".
  for(const [key,,alias] of LAB_FIELDS){
    if(key==='eas'||key==='sorologias')continue
    const fonte=(nomesLongos[key]||alias).source
    const direto=new RegExp(`${fonte}\\s*(?:[:=.]\\s*)?(${numero.source})`,'i').exec(brutoNumerico)
    const porResultado=new RegExp(`${fonte}[\\s\\S]{0,300}?Resultado\\s*[:=.]?\\s*(${numero.source})`,'i').exec(brutoNumerico)
    const match=direto||porResultado
    if(match)result[key]=match[1]
  }
  const tokens=brutoNumerico.split(/[;\n/|]+|,(?=\s*[A-Za-zÀ-ÿ])/)
  const sorologias:Array<[RegExp,string]>=[
    [/\bhiv(?:\s*1\s*[/+&]?\s*2)?\b/i,'HIV'],
    [/\bhbs?ag\b/i,'HBsAg'],[/\banti[- ]?hbs\b/i,'Anti-HBs'],[/\banti[- ]?hbc\b/i,'Anti-HBc'],
    [/\banti[- ]?hcv\b/i,'Anti-HCV'],[/\bvdrl\b/i,'VDRL'],[/\bfta[- ]?abs\b/i,'FTA-ABS'],
    [/\btoxoplasmose\b/i,'Toxoplasmose'],[/\bc(?:itomegalov[ií]rus|mv)\b/i,'CMV'],[/\bchagas\b/i,'Chagas']
  ]
  const sorologiaValores=sorologias.flatMap(([re,nome])=>{
    const m=new RegExp(re.source,'i').exec(brutoNumerico); if(!m)return []
    const fim=brutoNumerico.indexOf('\n',m.index)<0?brutoNumerico.length:brutoNumerico.indexOf('\n',m.index)
    const trecho=brutoNumerico.slice(m.index,fim).split(proximoExame)[0].replace(/[;|\s]+$/,'').trim()
    return trecho?[nome+': '+trecho.slice(m[0].length).replace(/^\s*[:=\-]?\s*/,'').trim()||trecho]:[]
  })
  if(sorologiaValores.length)result.sorologias=[...new Set(sorologiaValores)].join(' · ')
  for(const token of tokens){
    if(/\b(?:eas|urina\s*(?:tipo\s*)?1|sum[aá]rio\s+de\s+urina)\b/i.test(token))continue
    for(const [key,,alias] of LAB_FIELDS){
      if(result[key]||key==='eas'||key==='sorologias')continue
      const match=alias.exec(token)
      if(!match)continue
      const after=token.slice(match.index+match[0].length)
      const number=/^\s*(?:(?:\d\s*)?[+−-]+\s*)?(?:[:=]\s*)?([+-]?\d+(?:[.,]\d+)?(?:\.\d{3})?)/.exec(after)
      if(number)result[key]=number[1]
    }
  }
  if(trechoUrina)result.eas=trechoUrina.slice(0,2000)
  return result
}
export function currentLab(s:LeitoState):LabValues {
  const parsed=parseLabText(s.outrosLaboratorios||'')
  // Sem rascunho, a tela continua mostrando somente a última coleta salva;
  // o texto bruto pode ser limpo após a confirmação sem apagar o histórico.
  const ultimo=(s.labHistory||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0]
  if(!Object.keys(parsed).length&&ultimo)Object.assign(parsed,ultimo.values)
  for(const [key] of LAB_FIELDS){const valor=(s as unknown as Record<string,unknown>)[key];if(!parsed[key]&&typeof valor==='string'&&valor)parsed[key]=valor}
  return parsed
}
export function labNumber(v:string):number {
  const t=v.trim()
  return Number(t.includes(',')?t.replace(/\./g,'').replace(',','.'):t)
}
export function labTrend(current:string,previous?:string):'up'|'down'|'same'|null {
  if(!previous)return null
  const a=labNumber(current),b=labNumber(previous)
  if(!Number.isFinite(a)||!Number.isFinite(b))return null
  return a>b?'up':a<b?'down':'same'
}
export function previousLab(history:LabSnapshot[],date:string,key:LabField):string|undefined {
  return [...history].filter(x=>x.date<date&&x.values[key]).sort((a,b)=>b.date.localeCompare(a.date))[0]?.values[key]
}

