import type { LeitoState } from '@/lib/uti'

export const LAB_FIELDS = [
  ['hb','HB',/\b(?:hemoglobina|hb)\b/i],
  ['ht','HT',/\b(?:hemat[oó]crito|ht)\b/i],
  ['leuco','LEUCO',/\b(?:leuc[oó]citos?|leuco)\b/i],
  ['plaquetas','PLAQ',/\b(?:plaquetas?|plaq)\b/i],
  ['creat','CR',/\b(?:creatinina|creat|cr)\b/i],
  ['ureia','UR',/\b(?:ureia|ur[eé]ia|ur|u)\b/i],
  ['sodio','NA',/\b(?:s[oó]dio|na)\b/i],
  ['potassio','K',/\b(?:pot[aá]ssio|k)\b/i],
  ['magnesio','MG',/\b(?:magn[eé]sio|mg)\b/i],
  ['inr','INR',/\binr\b/i],
  ['tp','TP',/\btp\b/i],
  ['ttpa','TTPA',/\bttpa\b/i],
  ['tgo','TGO',/\b(?:tgo|ast)\b/i],
  ['tgp','TGP',/\b(?:tgp|alt)\b/i],
] as const

export type LabField = typeof LAB_FIELDS[number][0]
export type LabValues = Partial<Record<LabField,string>>
export type LabSnapshot = { date:string; values:LabValues; text:string }

export function parseLabText(text:string):LabValues {
  const result:LabValues={}
  // Read each labeled value independently, including multiple exams on a single line.
  // Require a full alias followed by a numeric result to avoid partial-word matches.
  for(const [key,,alias] of LAB_FIELDS){
    const matcher=new RegExp(
      alias.source + String.raw`\s*(?:[:=–—-]\s*)?([+-]?\d{1,3}(?:\.\d{3})+(?:,\d+)?|[+-]?\d+(?:[.,]\d+)?)`,
      'gi'
    )
    for(const match of text.matchAll(matcher))result[key]=match[1]
  }
  return result
}
export function currentLab(s:LeitoState):LabValues {
  const parsed=parseLabText(s.outrosLaboratorios||'')
  for(const [key] of LAB_FIELDS)if(!parsed[key] && s[key])parsed[key]=s[key]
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
