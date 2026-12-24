'use client'
import {useState} from 'react'
import {Field} from '../form'
import type {SectionProps} from '../types'
export function CamIcu({s,update,hoje,turnoInicial='Diurno'}:SectionProps&{turnoInicial?:string}){
 const [step,setStep]=useState(0)
 const [rass,setRass]=useState('')
 const [f1,setF1]=useState('')
 const [f2,setF2]=useState('')
 const [f3,setF3]=useState('')
 const [f4,setF4]=useState('')
 const [turno,setTurno]=useState(turnoInicial)
 const resultado=rass==='-4'||rass==='-5'?'Não avaliável':f1==='nao'||f2==='nao'||(f3==='nao'&&f4==='nao')?'Negativo':f1==='sim'&&f2==='sim'&&(f3==='sim'||f4==='sim')?'Positivo':'Pendente'
 const finished=resultado!=='Pendente'
 const radio=(value:string,change:(x:string)=>void)=><div className="flex flex-wrap gap-3">{[['sim','Sim'],['nao','Não']].map(([v,label])=><label key={v} className="flex min-h-11 min-w-24 items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm font-semibold"><input className="size-4 accent-blue-700" type="radio" checked={value===v} onClick={()=>change(value===v?'':v)} onChange={()=>{}}/>{label}</label>)}</div>
 const save=()=>{if(!finished||!['Diurno','Noturno'].includes(turno))return;update(st=>({...st,camIcu:[...(st.camIcu||[]),{id:String(Date.now()),data:hoje,turno,rass,f1:f1==='sim',f2:f2==='sim',f3:f3==='sim',f4:f4?f4==='sim':undefined,resultado}]}));setStep(0);setF1('');setF2('');setF3('');setF4('')}
 return <details className="p6-cam-icu rounded-xl border border-blue-400/50 bg-blue-50/40 p-3 text-sm shadow-sm dark:bg-blue-950/20"><summary className="cursor-pointer rounded-md py-1 text-base font-extrabold text-blue-950 dark:text-blue-100"><span className="p6-bundle-alerta" aria-hidden="true">!</span>CAM-ICU — Avaliação de delirium</summary><div className="mt-3 space-y-4">
 <div className="p6-bundle-acao-direita p6-cam-turno"><Field label="Turno" optional><select aria-label="Turno" value={turno} onChange={e=>setTurno(e.target.value)} className="min-h-10 rounded-md border bg-background px-3 py-2"><option>Diurno</option><option>Noturno</option></select></Field></div>
 {step===0&&<div className="space-y-2 rounded-lg border bg-card p-3"><b className="text-base">Etapa inicial — RASS</b><p>RASS -4 ou -5: não avaliável; RASS -3 ou maior: prosseguir.</p><select aria-label="RASS CAM-ICU" value={rass} onChange={e=>setRass(e.target.value)} className="min-h-11 w-full rounded-md border bg-background px-3 py-2 text-base"><option value="">Selecionar RASS</option>{['-5','-4','-3','-2','-1','0','+1','+2','+3','+4'].map(x=><option key={x}>{x}</option>)}</select></div>}
 {step===1&&<div className="space-y-2 rounded-lg border bg-card p-3"><b className="text-base">1. Alteração aguda ou flutuação</b><p>Mudança do estado mental basal ou flutuação nas últimas 24 horas?</p>{radio(f1,setF1)}</div>}
 {step===2&&<div className="space-y-2 rounded-lg border bg-card p-3"><b className="text-base">2. Desatenção</b><p>Aplicar teste padronizado SAVEAHAART. Mais de dois erros indicam desatenção.</p>{radio(f2,setF2)}</div>}
 {step===3&&<div className="space-y-2 rounded-lg border bg-card p-3"><b className="text-base">3. Nível de consciência alterado</b><p>O RASS é diferente de zero?</p>{radio(f3,setF3)}</div>}
 {step===4&&<div className="space-y-2 rounded-lg border bg-card p-3"><b className="text-base">4. Pensamento desorganizado</b><p>Aplicar quatro perguntas e comando padronizado. Mais de um erro indica característica presente.</p>{radio(f4,setF4)}</div>}
 {finished&&<p role="status" className="rounded-lg border-2 border-blue-500 bg-blue-100 p-3 text-base font-extrabold dark:bg-blue-900/50">CAM-ICU: {resultado}</p>}
 <div className="flex flex-wrap gap-2" data-p6-acoes="linha"><button type="button" disabled={step===0} onClick={()=>setStep(x=>x-1)} className="min-h-11 rounded-md border px-4 py-2 font-semibold disabled:opacity-40" data-p6-acao="secundaria">Anterior</button><button type="button" disabled={finished||step===4||step===0&&!rass||step===1&&!f1||step===2&&!f2||step===3&&!f3} onClick={()=>setStep(x=>x+1)} className="min-h-11 rounded-md border px-4 py-2 font-semibold disabled:opacity-40" data-p6-acao="secundaria">Próximo</button><button type="button" disabled={!finished||!turno} onClick={save} className="min-h-11 rounded-md bg-blue-700 px-4 py-2 font-bold text-white disabled:opacity-40" data-p6-acao="principal">Salvar avaliação</button></div>
 {(s.camIcu||[]).slice().reverse().map(x=><div key={x.id} className="rounded-lg border bg-card p-3 text-sm">{x.data} · {x.turno} · RASS {x.rass} · <b>{x.resultado}</b></div>)}
 </div></details>
}

