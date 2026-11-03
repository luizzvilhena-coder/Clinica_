'use client'
import {useEffect,useRef,useState} from 'react'
import type {Inputs} from './engine'

const tempo=(s:number)=>Math.floor(s/60).toString().padStart(2,'0')+':'+Math.floor(s%60).toString().padStart(2,'0')
const lista=(v:string|undefined):number[]=>{try{const x=JSON.parse(v||'[]');return Array.isArray(x)?x.filter(n=>Number.isFinite(n)):[]}catch{return []}}

export function PainelPCR({valores,change,record,readOnly}:{valores:Inputs;change:(k:string,v:string)=>void;record:(t:string)=>void;readOnly:boolean}){
 const [agora,setAgora]=useState(0),[som,setSom]=useState(false)
 const audio=useRef<AudioContext|null>(null)
 const ativo=valores.pcr_running==='1',rce=valores.pcr_rosc==='1'
 const base=Number(valores.pcr_elapsed||0),inicio=Number(valores.pcr_started||0)
 const segundos=Math.max(0,base+(ativo&&agora&&inicio?Math.floor((agora-inicio)/1000):0))
 const ciclo=Math.max(0,segundos-Number(valores.pcr_cycle_start||0))
 const ritmo=valores.pcr_rhythm||'',chocavel=ritmo==='FV'||ritmo==='TV sem pulso'
 const epi=lista(valores.pcr_epi),ultima=epi.at(-1),intervalo=ultima===undefined?null:segundos-ultima
 const choques=Number(valores.pcr_shocks||0),anti=Number(valores.pcr_anti||0)
 useEffect(()=>{if(!ativo)return;setAgora(Date.now());const id=window.setInterval(()=>setAgora(Date.now()),250);return()=>window.clearInterval(id)},[ativo])
 useEffect(()=>{if(!ativo||!som||rce)return;const id=window.setInterval(()=>{try{const ctx=audio.current??new window.AudioContext();audio.current=ctx;const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=880;g.gain.value=.025;o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.04)}catch{}},60000/110);return()=>window.clearInterval(id)},[ativo,som,rce])
 useEffect(()=>()=>{void audio.current?.close()},[])
 const iniciar=()=>{const t=Date.now();change('pcr_started',String(t));change('pcr_running','1');setAgora(t);record('RCP iniciada/retomada')}
 const pausar=()=>{change('pcr_elapsed',String(segundos));change('pcr_running','0');setSom(false);record('Relógio de RCP pausado em '+tempo(segundos))}
 const marcar=(descricao:string)=>record(descricao+' · RCP '+tempo(segundos))
 return <div className="space-y-2 rounded border p-2 text-xs">
  <div className="grid grid-cols-3 gap-1 text-center"><div className="rounded bg-muted p-2">RCP<div className="font-mono text-lg font-bold">{tempo(segundos)}</div></div><div className="rounded bg-muted p-2">Ciclo<div className="font-mono text-lg font-bold">{tempo(ciclo)}</div></div><div className="rounded bg-muted p-2">Compressões<div className="text-lg font-bold">110/min</div></div></div>
  {ativo&&ciclo>=110&&<p className="rounded border border-amber-400 p-2 font-bold">Preparar avaliação do ritmo e troca do compressor; ciclo de cerca de 2 minutos.</p>}
  <div className="flex flex-wrap gap-1"><button type="button" disabled={readOnly||ativo||rce} onClick={iniciar} className="rounded border p-2 disabled:opacity-40">Iniciar/retomar RCP</button><button type="button" disabled={readOnly||!ativo} onClick={pausar} className="rounded border p-2 disabled:opacity-40">Pausar</button><button type="button" disabled={readOnly||!ativo} onClick={()=>{change('pcr_cycle_start',String(segundos));marcar('Ritmo verificado: '+(ritmo||'não informado')+'; novo ciclo')}} className="rounded border p-2 disabled:opacity-40">Novo ciclo</button><button type="button" disabled={readOnly||!ativo} onClick={()=>setSom(x=>!x)} className="rounded border p-2 disabled:opacity-40">{som?'Silenciar':'Metrônomo opcional'}</button></div>
  <div className="grid gap-2 sm:grid-cols-2"><label>Ritmo<select disabled={readOnly||rce} value={ritmo} onChange={e=>{change('pcr_rhythm',e.target.value);marcar('Ritmo: '+e.target.value)}} className="mt-1 block w-full rounded border bg-background p-2"><option value="">Selecione após verificar</option>{['FV','TV sem pulso','AESP','Assistolia'].map(x=><option key={x}>{x}</option>)}</select></label><label>Via aérea<select disabled={readOnly||rce} value={valores.pcr_airway||''} onChange={e=>change('pcr_airway',e.target.value)} className="mt-1 block w-full rounded border bg-background p-2"><option value="">Não informado</option><option value="não">Sem via avançada</option><option value="sim">Via avançada</option></select></label></div>
  {valores.pcr_airway&&<p className="rounded border p-2 font-semibold">{valores.pcr_airway==='sim'?'Compressões contínuas; 1 ventilação a cada 6 s.':'30 compressões : 2 ventilações.'}</p>}
  {ritmo&&<p className="rounded border p-2">{chocavel?'Ritmo chocável: avaliar desfibrilação e retomar RCP imediatamente.':'Ritmo não chocável: não desfibrilar; RCP, adrenalina conforme algoritmo e causas reversíveis.'}</p>}
  <div className="flex flex-wrap gap-1"><button type="button" disabled={readOnly||rce||!ativo||!chocavel} onClick={()=>{change('pcr_shocks',String(choques+1));marcar('Choque '+(choques+1)+' confirmado')}} className="rounded border p-2 disabled:opacity-40">Confirmar choque ({choques})</button><button type="button" disabled={readOnly||rce||!ativo||!ritmo} onClick={()=>{change('pcr_epi',JSON.stringify([...epi,segundos]));marcar('Adrenalina 1 mg IV/IO administrada')}} className="rounded border p-2 disabled:opacity-40">Registrar adrenalina ({epi.length})</button><button type="button" disabled={readOnly||rce||!ativo||!chocavel} onClick={()=>{change('pcr_anti',String(anti+1));marcar((valores.pcr_anti_agent||'Antiarrítmico não especificado')+' administrado; conferir dose')}} className="rounded border p-2 disabled:opacity-40">Registrar antiarrítmico ({anti})</button></div>
  {chocavel&&<label className="block">Antiarrítmico<select value={valores.pcr_anti_agent||''} disabled={readOnly||rce} onChange={e=>change('pcr_anti_agent',e.target.value)} className="mt-1 w-full rounded border bg-background p-2"><option value="">Selecione</option><option>Amiodarona</option><option>Lidocaína</option></select></label>}
  {intervalo!==null&&<p className={'rounded border p-2 '+(intervalo>=180?'font-semibold text-amber-700':'')}>Última adrenalina há {tempo(intervalo)}. {intervalo>=180?'Avaliar próxima dose conforme ritmo e intervalo de 3–5 minutos.':''}</p>}
  <details className="rounded border p-2"><summary className="cursor-pointer font-semibold">Causas reversíveis · Hs e Ts</summary><div className="mt-2 grid grid-cols-2 gap-1">{['Hipovolemia','Hipóxia','Hidrogênio (acidose)','Hipo/hipercalemia','Hipotermia','Pneumotórax hipertensivo','Tamponamento','Toxinas','Trombose pulmonar','Trombose coronária'].map((x,i)=><label key={x} className="flex items-center gap-1"><input type="checkbox" checked={valores['pcr_causa_'+i]==='1'} disabled={readOnly} onChange={e=>change('pcr_causa_'+i,e.target.checked?'1':'0')}/>{x}</label>)}</div></details>
  <button type="button" disabled={readOnly||rce||!ativo} className="rounded border p-2 disabled:opacity-40" onClick={()=>{change('pcr_elapsed',String(segundos));change('pcr_running','0');change('pcr_rosc','1');setSom(false);marcar('RCE confirmada')}}>Registrar RCE e parar relógio</button>
  {rce&&<p className="rounded border p-2 font-semibold">RCE registrado: iniciar avaliação pós-parada e documentar destino.</p>}
  <p className="text-muted-foreground">Horários calculados pelo relógio do dispositivo. O som pode ser suspenso pelo navegador; use monitorização independente na assistência.</p>
 </div>
}
