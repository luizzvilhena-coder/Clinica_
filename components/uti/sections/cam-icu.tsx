'use client'
import {useState} from 'react'
import type {SectionProps} from '../types'
export function CamIcu({s,update,hoje}:SectionProps){
 const [step,setStep]=useState(0)
 const [rass,setRass]=useState('')
 const [f1,setF1]=useState('')
 const [f2,setF2]=useState('')
 const [f3,setF3]=useState('')
 const [f4,setF4]=useState('')
 const [turno,setTurno]=useState('Diurno')
 const resultado=rass==='-4'||rass==='-5'?'Não avaliável':f1==='nao'||f2==='nao'||(f3==='nao'&&f4==='nao')?'Negativo':f1==='sim'&&f2==='sim'&&(f3==='sim'||f4==='sim')?'Positivo':'Pendente'
 const finished=resultado!=='Pendente'
 const radio=(value:string,change:(x:string)=>void)=><div className="flex gap-3">{[['sim','Sim'],['nao','Não']].map(([v,label])=><label key={v} className="flex gap-1"><input type="radio" checked={value===v} onChange={()=>change(v)}/>{label}</label>)}</div>
 const save=()=>{if(!finished)return;update(st=>({...st,camIcu:[...(st.camIcu||[]),{id:String(Date.now()),data:hoje,turno,rass,f1:f1==='sim',f2:f2==='sim',f3:f3==='sim',f4:f4?f4==='sim':undefined,resultado}]}));setStep(0);setF1('');setF2('');setF3('');setF4('')}
 return <details className="rounded border p-2 text-xs"><summary className="cursor-pointer font-bold">CAM-ICU — Avaliação de delirium</summary><div className="mt-2 space-y-3">
 <label>Turno <select value={turno} onChange={e=>setTurno(e.target.value)} className="rounded border bg-background p-1"><option>Diurno</option><option>Noturno</option></select></label>
 {step===0&&<div><b>Etapa inicial — RASS</b><p>RASS -4 ou -5: não avaliável; RASS -3 ou maior: prosseguir.</p><select aria-label="RASS CAM-ICU" value={rass} onChange={e=>setRass(e.target.value)} className="w-full rounded border bg-background p-2"><option value="">Selecionar RASS</option>{['-5','-4','-3','-2','-1','0','+1','+2','+3','+4'].map(x=><option key={x}>{x}</option>)}</select></div>}
 {step===1&&<div><b>1. Alteração aguda ou flutuação</b><p>Mudança do estado mental basal ou flutuação nas últimas 24 horas?</p>{radio(f1,setF1)}</div>}
 {step===2&&<div><b>2. Desatenção</b><p>Aplicar teste padronizado SAVEAHAART. Mais de dois erros indicam desatenção.</p>{radio(f2,setF2)}</div>}
 {step===3&&<div><b>3. Nível de consciência alterado</b><p>O RASS é diferente de zero?</p>{radio(f3,setF3)}</div>}
 {step===4&&<div><b>4. Pensamento desorganizado</b><p>Aplicar quatro perguntas e comando padronizado. Mais de um erro indica característica presente.</p>{radio(f4,setF4)}</div>}
 {finished&&<p role="status" className="rounded border p-2 font-bold">CAM-ICU: {resultado}</p>}
 <div className="flex gap-2"><button type="button" disabled={step===0} onClick={()=>setStep(x=>x-1)} className="rounded border px-3 py-2">Anterior</button><button type="button" disabled={finished||step===4||step===0&&!rass||step===1&&!f1||step===2&&!f2||step===3&&!f3} onClick={()=>setStep(x=>x+1)} className="rounded border px-3 py-2">Próximo</button><button type="button" disabled={!finished} onClick={save} className="rounded bg-primary px-3 py-2 text-primary-foreground disabled:opacity-40">Salvar</button></div>
 {(s.camIcu||[]).slice().reverse().map(x=><div key={x.id} className="rounded border p-2">{x.data} · {x.turno} · RASS {x.rass} · <b>{x.resultado}</b></div>)}
 </div></details>
}