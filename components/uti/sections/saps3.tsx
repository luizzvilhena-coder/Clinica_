'use client'
import { ChevronDown } from 'lucide-react'
import type {LeitoState} from '@/lib/uti'
import {currentLab} from '@/lib/lab-history'
type Props={s:LeitoState;set:(patch:Partial<LeitoState>)=>void}
type Opt=[string,string,number]
const choose=(key:string,label:string,options:Opt[])=>({key,label,options})
const groups=[
{title:'I — Antes da UTI',items:[
choose('age','Idade (anos)',[['lt40','<40',0],['40','40–59',5],['60','60–69',9],['70','70–74',13],['75','75–79',15],['80','≥80',18]]),
choose('hospitalDays','Dias internado antes da UTI',[['lt14','<14',0],['14','14–27',6],['28','≥28',7]]),
choose('origin','Procedência',[['or','Centro cirúrgico / recuperação',0],['er','Emergência',5],['icu','Outra UTI',7],['ward','Enfermaria / outros',8]]),
choose('vasoactive','Drogas vasoativas antes da UTI',[['no','Não',0],['yes','Sim',3]])]},
{title:'II — Circunstâncias da admissão',items:[
choose('planned','Admissão na UTI',[['yes','Planejada',0],['no','Não planejada',3]]),
choose('surgery','Status cirúrgico',[['scheduled','Cirurgia programada',0],['none','Sem cirurgia',5],['emergency','Cirurgia de emergência',6]]),
choose('site','Local / tipo de cirurgia',[['none','Não se aplica / outras',0],['transplant','Transplante',-11],['trauma','Trauma isolado/múltiplo',-8],['cabg','Revascularização sem valva',-6],['neuro','Neurocirurgia por AVC',5]])]},
{title:'III — Fisiologia na admissão (±1 hora)',items:[
choose('gcs','Glasgow mínimo',[['3','3–4',15],['5','5',10],['6','6',7],['7','7–12',2],['13','≥13',0]]),
choose('sbp','PAS mínima (mmHg)',[['lt40','<40',11],['40','40–69',8],['70','70–119',3],['120','≥120',0]]),
choose('heartRate','FC máxima (bpm)',[['lt120','<120',0],['120','120–159',5],['160','≥160',7]]),
choose('temperature','Temperatura máxima (°C)',[['lt35','<35',7],['35','≥35',0]]),
choose('oxygenation','Oxigenação e ventilação',[['mvlt100','VM e PaO₂/FiO₂ <100',11],['mv100','VM e PaO₂/FiO₂ ≥100',7],['nomvlt60','Sem VM, PaO₂ <60',5],['nomv60','Sem VM, PaO₂ ≥60',0]]),
choose('bilirubin','Bilirrubina total máxima (mg/dL)',[['lt2','<2',0],['2','2–5,99',4],['6','≥6',5]]),
choose('wbc','Leucócitos mínimos (/mm³)',[['lt15','<15.000',0],['15','≥15.000',2]]),
choose('platelets','Plaquetas mínimas (/mm³)',[['lt20','<20.000',13],['20','20.000–49.999',8],['50','50.000–99.999',5],['100','≥100.000',0]]),
choose('creatinine','Creatinina máxima (mg/dL)',[['lt12','<1,2',0],['12','1,2–1,99',2],['2','2–3,49',7],['35','≥3,5',8]]),
choose('ph','pH mínimo',[['low','≤7,25',3],['normal','>7,25',0]])]}]
const flags:{key:string;label:string;points:number;group:number}[]=[
{key:'cancerTherapy',label:'Terapia oncológica / imunossupressão',points:3,group:0},
{key:'nyha',label:'Insuficiência cardíaca NYHA IV',points:6,group:0},
{key:'hematologic',label:'Neoplasia hematológica',points:6,group:0},
{key:'cirrhosis',label:'Cirrose',points:8,group:0},
{key:'aids',label:'AIDS',points:8,group:0},
{key:'metastatic',label:'Neoplasia metastática',points:11,group:0},
{key:'rhythm',label:'Distúrbio do ritmo',points:-5,group:1},
{key:'seizures',label:'Convulsões',points:-4,group:1},
{key:'hypovolemic',label:'Choque hipovolêmico',points:3,group:1},
{key:'acuteAbdomen',label:'Abdome agudo',points:3,group:1},
{key:'coma',label:'Coma / estupor / agitação / delirium',points:4,group:1},
{key:'septic',label:'Choque séptico',points:5,group:1},
{key:'anaphylactic',label:'Choque anafilático / misto',points:5,group:1},
{key:'liverFailure',label:'Insuficiência hepática',points:6,group:1},
{key:'focal',label:'Déficit neurológico focal',points:7,group:1},
{key:'pancreatitis',label:'Pancreatite grave',points:9,group:1},
{key:'mass',label:'Efeito de massa intracraniano',points:10,group:1},
{key:'nosocomial',label:'Infecção hospitalar',points:4,group:1},
{key:'respiratory',label:'Infecção respiratória',points:5,group:1}]
const num=(x:string)=>Number(x.replace(',','.').replace(/\s/g,''))
function suggested(key:string,raw:string):string {
 const n=num(raw);if(!raw||!Number.isFinite(n)||n<0)return ''
 switch(key){
 case 'wbc':{const k=n>100?n/1000:n;return k<15?'lt15':'15'}
 case 'platelets':{const k=n>1000?n/1000:n;return k<20?'lt20':k<50?'20':k<100?'50':'100'}
 case 'creatinine':return n<1.2?'lt12':n<2?'12':n<3.5?'2':'35'
 default:return ''
 }}
const valid=(key:string,value:string)=>groups.flatMap(g=>g.items).find(x=>x.key===key)?.options.find(o=>o[0]===value)
export function pontuacaoSaps3(s:LeitoState):number|null {
 const v=s.saps3||{}
 const all=groups.flatMap(g=>g.items)
 if(all.some(item=>!valid(item.key,v[item.key]||'')))return null
 if(v.comorbidityReviewed!=='yes'||v.reasonReviewed!=='yes'||v.infectionReviewed!=='yes')return null
 if(v.surgery!=='none'&&!valid('site',v.site||''))return null
 const subtotal=(index:number)=>groups[index].items.reduce((sum,item)=>sum+(item.key==='site'&&v.surgery==='none'?0:(valid(item.key,v[item.key]||'')?.[2]||0)),0)+flags.filter(f=>f.group===index&&v[f.key]==='yes').reduce((sum,f)=>sum+f.points,0)
 return 16+subtotal(0)+subtotal(1)+subtotal(2)+(v.rhythm==='yes'&&v.seizures==='yes'?5:0)
}
export function Saps3({s,set}:Props){
 const v=s.saps3||{}
 const first=[...(s.labHistory||[])].filter(x=>x.date).sort((a,b)=>a.date.localeCompare(b.date))[0]
 const labs=first?.values||currentLab(s)
 const auto:Record<string,string>={wbc:suggested('wbc',labs.leuco||''),platelets:suggested('platelets',labs.plaquetas||''),creatinine:suggested('creatinine',labs.creat||'')}
 const update=(key:string,value:string)=>set({saps3:{...v,[key]:value}})
 const effective=(key:string)=>v[key]||''
 const all=groups.flatMap(g=>g.items)
 const missing=all.filter(x=>!valid(x.key,effective(x.key)))
 const checkDone=v.comorbidityReviewed==='yes'&&v.reasonReviewed==='yes'&&v.infectionReviewed==='yes'
 const siteValid=v.surgery==='none'||Boolean(valid('site',effective('site')))
 const complete=missing.length===0&&checkDone&&siteValid
 const subtotal=(index:number)=>groups[index].items.reduce((sum,item)=>sum+(item.key==='site'&&v.surgery==='none'?0:(valid(item.key,effective(item.key))?.[2]||0)),0)+flags.filter(f=>f.group===index&&v[f.key]==='yes').reduce((sum,f)=>sum+f.points,0)
 const reasonAdjustment=v.rhythm==='yes'&&v.seizures==='yes'?5:0
 const score=16+subtotal(0)+subtotal(1)+subtotal(2)+reasonAdjustment
 const logit=-32.6659+Math.log(score+20.5958)*7.3068
 const brazilLogit=-20.9447434+Math.log(score+1)*4.894223
 const probability=(x:number)=>(100/(1+Math.exp(-x))).toFixed(1).replace('.',',')
 return <div className="space-y-4 text-sm">
 <p className="text-sm leading-relaxed text-muted-foreground">SAPS 3 de admissão (janela ±1 hora). Confira cada dado; valores do laboratório são apenas sugestões, nunca confirmados automaticamente. Primeiro laboratório salvo: {first?.date||'não disponível'}.</p>
 {groups.map((group,index)=>{const preenchidos=group.items.filter(item=>valid(item.key,effective(item.key))).length;return <details key={group.title} className="rounded-lg border bg-card p-3 sm:p-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-bold"><span>{group.title}</span><span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-muted-foreground">{preenchidos}/{group.items.length} confirmados<ChevronDown aria-hidden="true" size={18}/></span></summary><div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">{group.items.map(item=><label key={item.key} className="flex flex-col gap-1.5 text-sm"><span className="font-semibold leading-snug">{item.label}</span><select className="h-11 min-w-0 rounded-md border bg-background px-3 text-sm" value={valid(item.key,effective(item.key))?effective(item.key):''} onChange={e=>update(item.key,e.target.value)}><option value="">Selecionar / confirmar</option>{item.options.map(o=><option key={o[0]} value={o[0]}>{o[1]} ({o[2]>=0?'+':''}{o[2]} pontos)</option>)}</select>{auto[item.key]&&!effective(item.key)&&<span className="text-xs leading-snug text-muted-foreground">Laboratório sugere: {item.options.find(o=>o[0]===auto[item.key])?.[1]||'—'} — selecione para confirmar</span>}</label>)}</div>
 {index<2&&<div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">{flags.filter(f=>f.group===index).map(f=><label key={f.key} className="flex items-center gap-2 rounded-md border p-2.5 text-sm leading-snug"><input type="checkbox" className="size-4 shrink-0" checked={v[f.key]==='yes'} onChange={e=>update(f.key,e.target.checked?'yes':'no')}/><span>{f.label} ({f.points>=0?'+':''}{f.points})</span></label>)}</div>}
 {index===0&&<label className="mt-4 flex items-center gap-2 text-sm leading-snug"><input type="checkbox" className="size-4 shrink-0" checked={v.comorbidityReviewed==='yes'} onChange={e=>update('comorbidityReviewed',e.target.checked?'yes':'no')}/>Conferi todas as comorbidades (inclusive ausências)</label>}
 {index===1&&<div className="mt-4 space-y-3 text-sm"><label className="flex items-center gap-2 leading-snug"><input type="checkbox" className="size-4 shrink-0" checked={v.reasonReviewed==='yes'} onChange={e=>update('reasonReviewed',e.target.checked?'yes':'no')}/>Conferi todos os motivos de admissão (inclusive ausências)</label><label className="flex items-center gap-2 leading-snug"><input type="checkbox" className="size-4 shrink-0" checked={v.infectionReviewed==='yes'} onChange={e=>update('infectionReviewed',e.target.checked?'yes':'no')}/>Conferi infecção na admissão (inclusive ausência)</label></div>}
 </details>})}
 {complete?<div className="rounded-lg border border-primary/40 bg-primary/5 p-4"><p className="text-base font-bold">SAPS 3: {score} pontos (Box I {subtotal(0)} · Box II {16+subtotal(1)+reasonAdjustment} · Box III {subtotal(2)})</p><p className="mt-2 text-sm font-semibold">Mortalidade hospitalar estimada: global {probability(logit)}% · equação customizada Brasil {probability(brazilLogit)}%</p><p className="mt-2 text-xs leading-relaxed">Estimativa prognóstica populacional, não previsão individual. Conferir critérios e calibração institucional.</p></div>:<div className="rounded-lg border border-amber-500/40 p-3 text-sm leading-relaxed text-amber-700 dark:text-amber-300">Cálculo bloqueado: {missing.length} campo(s) sem confirmação{!checkDone?', falta revisar comorbidades, motivos de admissão e/ou infecção':''}{!siteValid?', falta confirmar tipo de cirurgia':''}. Nenhuma mortalidade é apresentada enquanto incompleto.</div>}
 <p className="text-xs leading-relaxed text-muted-foreground">Fonte: Moreno et al., Intensive Care Medicine 2005, DOI 10.1007/s00134-005-2763-5. Equação brasileira customizada: validação Brasil/Uruguai. Conferir definições do escore na admissão.</p>
 </div>
}



