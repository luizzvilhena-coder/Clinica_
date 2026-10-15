'use client'
import {useState} from 'react'
import type {SectionProps} from './types'
type Item={nome:string;valor:string}
const number=(v:string)=>Number(v.replace(/\./g,'').replace(',','.'))
export function ImportarControles({s,set}:SectionProps){
 const [texto,setTexto]=useState(''),[open,setOpen]=useState(false),[preview,setPreview]=useState<{patch:Record<string,string>;ganhos:Item[];perdas:Item[];avisos:string[]}|null>(null)
 function analisar(){
 const patch:Record<string,string>={},ganhos:Item[]=[],perdas:Item[]=[],avisos:string[]=[]
 const rows=texto.split(/[\n;|]+/).map(x=>x.trim()).filter(Boolean)
 for(const row of rows){
  const m=row.match(/(?:^|\s)(?:T|TEMP|TEMPERATURA)\s*[:=]?\s*(\d{2}(?:[,.]\d)?)/i);if(m)patch.temp=m[1].replace(',','.')
  const g=row.match(/(?:HGT|GLICEMIA|DEXTRO|GC)\s*[:=]?\s*(\d{2,3})/i);if(g)patch.glicemiaValor=g[1]
  const du=row.match(/(?:DIURESE|DIUR|DU)\s*[:=]?\s*(\d+(?:[,.]\d+)?)\s*(?:ML)?/i);if(du)patch.svdDebito=String(number(du[1]))
  const bh=row.match(/(?:BALAN[CÇ]O(?:\s+H[IÍ]DRICO)?|BH)\s*[:=]?\s*([+-]?\d+(?:[,.]\d+)?)\s*(?:ML)?/i);if(bh)patch.balanco=String(number(bh[1]))
  const vol=row.match(/(\d+(?:[,.]\d+)?)\s*(?:ML)\b/i)
  if(vol&&!/\b(?:TOTAL|SOMA|BALAN[CÇ]O|BH)\b/i.test(row)){
   const nome=row.replace(vol[0],'').replace(/[:=]/g,'').trim()
   if(/\b(?:DIURESE|DIUR|DU|DRENO|ASPIRA[CÇ][AÃ]O|V[OÔ]MITO|PERDA|UF|ULTRAFILTRA[CÇ][AÃ]O)\b/i.test(nome))perdas.push({nome,valor:String(number(vol[1]))})
   else if(/\b(?:DIETA|MEDICA[CÇ][AÃ]O|SORO|HIDRATA[CÇ][AÃ]O|INFUS[AÃ]O|GANHO|ENTRADA|VOLUME INFUNDIDO)\b/i.test(nome))ganhos.push({nome,valor:String(number(vol[1]))})
  }
  if(/\b(?:PA|FC|FR|SPO2|SAT|SATURA[CÇ][AÃ]O)\b/i.test(row))avisos.push('Conferir manualmente: '+row)
 }
 if(ganhos.length&&perdas.length&&!patch.balanco)patch.balanco=String(ganhos.reduce((n,x)=>n+Number(x.valor),0)-perdas.reduce((n,x)=>n+Number(x.valor),0))
 if(!Object.keys(patch).length&&!avisos.length)avisos.push('Não foram reconhecidos valores. Separe os registros por linha e informe unidades.')
 setPreview({patch,ganhos,perdas,avisos});setOpen(true)
 }
 return <div className="mb-2 rounded-md border border-sky-500/40 bg-sky-500/5 p-2 text-xs">
 <button type="button" className="rounded border px-3 py-2 font-semibold" onClick={()=>setOpen(x=>!x)}>Colar controles e balanço hídrico</button>
 {open&&<div className="mt-2 space-y-2"><textarea aria-label="Colar sinais vitais e balanço" className="w-full rounded border bg-background p-2" rows={5} value={texto} onChange={e=>{setTexto(e.target.value);setPreview(null)}} placeholder={'Temperatura 36,7 | HGT 142\nDieta 800 mL | Medicação 350 mL\nDiurese 950 mL | Dreno 100 mL'}/><button type="button" className="rounded border bg-background px-3 py-2" onClick={analisar}>Interpretar e conferir</button>
 {preview&&<div className="space-y-2 rounded border bg-background p-2"><strong>Confira antes de preencher — valores não salvos</strong>
 {Object.entries(preview.patch).map(([k,v])=><label key={k} className="block">{({temp:'Temperatura °C',glicemiaValor:'Glicemia mg/dL',svdDebito:'Diurese mL',balanco:'Balanço hídrico mL'} as Record<string,string>)[k]||k}<input className="mt-1 w-full rounded border bg-background p-2" value={v} onChange={e=>setPreview(old=>old?{...old,patch:{...old.patch,[k]:e.target.value}}:old)}/></label>)}
 {!!preview.ganhos.length&&<p>Ganhos: {preview.ganhos.map(x=>x.nome+' '+x.valor+' mL').join(' + ')}</p>}
 {!!preview.perdas.length&&<p>Perdas: {preview.perdas.map(x=>x.nome+' '+x.valor+' mL').join(' + ')}</p>}
 {preview.avisos.map((a,i)=><p className="text-amber-700 dark:text-amber-300" key={i}>{a}</p>)}
 <p className="text-muted-foreground">Somente campos reconhecidos serão alterados. Revise período, unidade e somatórios.</p>
 <button type="button" className="rounded bg-primary px-3 py-2 text-primary-foreground" onClick={()=>{set(preview.patch as Partial<typeof s>);setPreview(null);setOpen(false);setTexto('')}}>Confirmar preenchimento</button></div>}</div>}</div>
}