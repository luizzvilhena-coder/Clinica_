'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {curvaEstatura,percentilAproximado,zEstaturaIdade} from '@/lib/pediatria-crescimento'

type Props={s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;readonly?:boolean}
function mesesNaData(nascimento:string,medicao:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(nascimento)||!/^\d{4}-\d{2}-\d{2}$/.test(medicao))return null
 const a=new Date(nascimento+'T12:00:00'),b=new Date(medicao+'T12:00:00')
 if(!Number.isFinite(+a)||!Number.isFinite(+b)||b<a)return null
 return (b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth()-(b.getDate()<a.getDate()?1:0)
}
const x=(meses:number)=>36+meses*8.7
const y=(cm:number)=>218-(cm-35)*1.9
const f=(n:number)=>n.toFixed(1).replace('.',',')
export function PediatriaCrescimento({s,update,readonly=false}:Props){
 const [data,setData]=useState(new Date().toLocaleDateString('en-CA'))
 const [anos,setAnos]=useState('')
 const [meses,setMeses]=useState('')
 const [altura,setAltura]=useState('')
 const idade=mesesNaData(s.dataNascimento,data)
 const idadeInformada=anos!==''||meses!==''?Number(anos||0)*12+Number(meses||0):null
 const idadeUsada=idadeInformada??idade
 const cm=Number(altura.replace(',','.'))
 const z=idadeUsada!==null?zEstaturaIdade(s.sexo,idadeUsada,cm):null
 const registros=(s.pediatricGrowth||[]).filter(r=>r.sexo===s.sexo&&r.meses>=0&&r.meses<=60).sort((a,b)=>a.meses-b.meses)
 const tracos=[-3,-2,-1,0,1,2,3].map(desvio=>({desvio,points:Array.from({length:61},(_,i)=>{const ref=curvaEstatura(s.sexo,i)!;return x(i)+','+y(ref.mediana+desvio*ref.dp)}).join(' ')}))
 return <div className="space-y-3 rounded border p-3" data-p6-acoes="bloco">
  <h3 className="font-bold">Comprimento / estatura por idade · OMS</h3>
  <p className="text-xs text-muted-foreground">Referência de 0 a 60 meses, por sexo. Até 23 meses, medir comprimento deitado; a partir de 24, estatura em pé. Se o método de medida não corresponder à idade, confira a correção antes de interpretar.</p>
  <div className="grid gap-2 sm:grid-cols-4">
   <label className="grid gap-1 text-xs">Data da medida<input disabled={readonly} type="date" value={data} onChange={e=>setData(e.target.value)} className="rounded border bg-background p-2"/></label>
   <label className="grid gap-1 text-xs">Idade (anos, opcional)<input disabled={readonly} type="number" min="0" max="5" value={anos} onChange={e=>setAnos(e.target.value)} className="rounded border bg-background p-2"/></label>
   <label className="grid gap-1 text-xs">Meses adicionais<input disabled={readonly} type="number" min="0" max="11" value={meses} onChange={e=>setMeses(e.target.value)} className="rounded border bg-background p-2"/></label>
   <label className="grid gap-1 text-xs">Comprimento / altura (cm)<input disabled={readonly} inputMode="decimal" value={altura} onChange={e=>setAltura(e.target.value)} className="rounded border bg-background p-2"/></label>
  </div>
  <p className="text-xs">Sexo na identificação: <b>{s.sexo}</b> · Idade para esta medida: <b>{idadeUsada===null?'informar nascimento ou idade':idadeUsada+' meses'}</b>.</p>
  {z!==null&&<p className="rounded bg-primary/10 p-2 font-bold">Escore Z {z>=0?'+':''}{f(z)} · Percentil aproximado P{percentilAproximado(z).toFixed(1).replace('.',',')} · referência {z< -3?'abaixo de −3':z>3?'acima de +3':'entre −3 e +3'}</p>}
  <button type="button" disabled={readonly||z===null||!data} className="rounded bg-primary px-3 py-2 text-xs font-bold text-primary-foreground disabled:opacity-50" onClick={()=>{if(idade!==null&&idadeInformada!==null&&Math.abs(idade-idadeInformada)>1&&!window.confirm('Idade informada difere da data de nascimento. Registrar mesmo assim?'))return;update(old=>({...old,pediatricGrowth:[...(old.pediatricGrowth||[]),{id:crypto.randomUUID(),data,meses:idadeUsada!,alturaCm:cm,sexo:old.sexo}]}));setAltura('')}} data-p6-acao="principal">Registrar medida no leito</button>
  <div className="overflow-x-auto rounded border bg-background"><svg role="img" aria-label="Curvas OMS de estatura por idade e medidas registradas" width="600" height="250" viewBox="0 0 600 250"><line x1="36" y1="218" x2="560" y2="218" stroke="currentColor"/>{tracos.map(({desvio,points})=><g key={desvio}><polyline points={points} fill="none" stroke={desvio===0?'#059669':Math.abs(desvio)===2?'#e11d48':'#94a3b8'} strokeWidth={desvio===0?2.5:1.2}/><text x="565" y={y(curvaEstatura(s.sexo,60)!.mediana+desvio*curvaEstatura(s.sexo,60)!.dp)+3} fontSize="10">{desvio>0?'+':''}{desvio}</text></g>)}{[0,12,24,36,48,60].map(m=><text key={m} x={x(m)-8} y="238" fontSize="10">{m}</text>)}{registros.map(r=><circle key={r.id} cx={x(r.meses)} cy={y(r.alturaCm)} r="4" fill="#2563eb"><title>{r.data}: {r.alturaCm} cm</title></circle>)}</svg></div>
  <p className="text-xs text-muted-foreground">Eixo horizontal: meses; linhas: Z −3 a +3; pontos: medidas registradas. O percentil deriva do escore Z da tabela OMS.</p>
  {registros.map(r=><div key={r.id} className="flex items-center justify-between gap-2 rounded border p-2 text-xs" data-p6-acoes="campo"><span>{r.data.split('-').reverse().join('/')} · {r.meses} meses · {f(r.alturaCm)} cm · Z {f(zEstaturaIdade(r.sexo,r.meses,r.alturaCm)||0)}</span><button type="button" disabled={readonly} className="rounded border px-2 py-1 text-red-700" onClick={()=>update(old=>({...old,pediatricGrowth:(old.pediatricGrowth||[]).filter(a=>a.id!==r.id)}))} data-p6-acao="perigo">Excluir</button></div>)}
  <a className="text-xs underline" target="_blank" rel="noreferrer" href="https://www.who.int/toolkits/child-growth-standards/standards/length-height-for-age">Tabelas OMS usadas</a>
 </div>
}
