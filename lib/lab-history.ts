import type { LeitoState } from '@/lib/uti'

export const LAB_FIELDS = [
  ['hb','HB',/\b(?:hemoglobina|hb)\b/i],
  ['ht','HT',/\b(?:hemat[oó]crito|ht)\b/i],
  ['leuco','LEUCO',/\b(?:leuc[oó]citos?|leuco)\b/i],
  ['plaquetas','PLAQ',/\b(?:plaquetas?|plaq)\b/i],
  ['creat','CR',/\b(?:creatinina|creat|cr)\b/i],
  ['ureia','UR',/\b(?:ureia|ur[eé]ia|ur)\b/i],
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
  const tokens=text.split(/[;\n/|]+|,(?=\s*[A-Za-zÀ-ÿ])/)
  for(const token of tokens){
    for(const [key,,alias] of LAB_FIELDS){
      const match=alias.exec(token)
      if(!match)continue
      const after=token.slice(match.index+match[0].length)
      const number=/^\s*(?:[:=\-]\s*)?([+-]?\d+(?:[.,]\d+)?(?:\.\d{3})?)/.exec(after)
      if(number)result[key]=number[1]
    }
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
