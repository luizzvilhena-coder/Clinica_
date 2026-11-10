'use client'
import { useEffect, useState } from 'react'
import { usePremium } from '../premium-access'
import { FotoClinica } from '../foto-clinica'
import { IntegracoesP6 } from './integracoes-p6'
import { Terapias } from './terapias'
import { Field, Grid, Section, SelectInput, Segmented, SubBox, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'
import type { ControleSnapshotP6, LeituraControleP6, LeituraPressaoP6 } from '@/lib/uti'

type VitalKey='diurese'|'fc'|'pa'|'fr'|'spo2'|'temp'|'glicemia'
const VITAIS:{key:VitalKey;label:string;unit:string;principal?:boolean}[]=[{key:'diurese',label:'Diurese por intervalo',unit:'mL',principal:true},{key:'fc',label:'Frequência cardíaca',unit:'bpm',principal:true},{key:'pa',label:'PAM',unit:'mmHg',principal:true},{key:'fr',label:'Frequência respiratória',unit:'irpm'},{key:'spo2',label:'SpO₂',unit:'%'},{key:'temp',label:'Temperatura',unit:'°C'},{key:'glicemia',label:'Glicemia',unit:'mg/dL'}]
type PontoVital={label:string;valor:number;pas?:number;pad?:number}
function leituras(snapshot:ControleSnapshotP6,key:VitalKey):LeituraControleP6[]|LeituraPressaoP6[]{return key==='diurese'?snapshot.diureseAfericoes||[]:key==='fc'?snapshot.fcAfericoes||[]:key==='fr'?snapshot.frAfericoes||[]:key==='spo2'?snapshot.spo2Afericoes||[]:key==='temp'?snapshot.tempAfericoes||[]:key==='glicemia'?snapshot.glicemiaAfericoes||[]:snapshot.paAfericoes||[]}
function serieVital(snapshots:ControleSnapshotP6[],key:VitalKey):PontoVital[]{return snapshots.flatMap(snapshot=>{const readings=leituras(snapshot,key);return readings.map((reading,index)=>{const data=snapshot.data?.slice(5).split('-').reverse().join('/')||'Foto';const hora='hora' in reading?reading.hora:'';const label=hora?`${data} ${hora}`:`${data}${readings.length>1?' · '+(index+1):' · foto'}`;return key==='pa'?{label,valor:(reading as LeituraPressaoP6).pas,pas:(reading as LeituraPressaoP6).pas,pad:(reading as LeituraPressaoP6).pad}:{label,valor:(reading as LeituraControleP6).valor}})}).slice(-48)}
function displayRange(snapshot:ControleSnapshotP6,key:VitalKey){const readings=leituras(snapshot,key);if(!readings.length)return '—';if(key==='pa'){const pa=readings as LeituraPressaoP6[];const pas=pa.map(x=>x.pas),pad=pa.map(x=>x.pad);return `${Math.min(...pas)}–${Math.max(...pas)}/${Math.min(...pad)}–${Math.max(...pad)}`}const values=(readings as LeituraControleP6[]).map(x=>x.valor);return Math.min(...values)===Math.max(...values)?String(values[0]):`${Math.min(...values)}–${Math.max(...values)}`}
function GraficoVital({snapshots,metric}:{snapshots:ControleSnapshotP6[];metric:VitalKey}){const pontos=serieVital(snapshots,metric);if(!pontos.length)return <div className="flex min-h-28 items-center justify-center rounded-lg border border-dashed px-3 text-center text-[11px] text-muted-foreground">Envie e confirme uma foto de controles para preencher este gráfico.</div>;const values=pontos.flatMap(p=>metric==='pa'?[p.pas||0,p.pad||0]:[p.valor]);const min=Math.min(...values),max=Math.max(...values),span=max-min||1;const width=340,height=144,left=24,right=10,top=14,bottom=30,xAt=(i:number)=>left+(pontos.length===1?(width-left-right)/2:i*(width-left-right)/(pontos.length-1)),yAt=(v:number)=>top+(max-v)*(height-top-bottom)/span;const path=(key:'valor'|'pas'|'pad')=>pontos.map((p,i)=>`${i?'L':'M'}${xAt(i)},${yAt((p[key]??0))}`).join(' ');const labelEvery=Math.max(1,Math.ceil(pontos.length/6));return <div className="rounded-lg border bg-background p-1.5"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${VITAIS.find(x=>x.key===metric)?.label} oscilações nas últimas fotos confirmadas`} className="h-32 w-full"><title>{VITAIS.find(x=>x.key===metric)?.label} — cada ponto é uma aferição reconhecida na foto</title>{[0,1,2].map(i=>{const y=top+i*(height-top-bottom)/2;return <line key={i} x1={left} x2={width-right} y1={y} y2={y} stroke="currentColor" opacity=".13" strokeDasharray="3 4"/>})}{metric==='pa'?<><path d={path('pas')} fill="none" stroke="#0e8278" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/><path d={path('pad')} fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>{pontos.map((p,i)=><g key={i}><circle cx={xAt(i)} cy={yAt(p.pas||0)} r="2.5" fill="#0e8278"/><circle cx={xAt(i)} cy={yAt(p.pad||0)} r="2.2" fill="#3b82f6"/></g>)}</>:<><path d={path('valor')} fill="none" stroke="#0e8278" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>{pontos.map((p,i)=><circle key={i} cx={xAt(i)} cy={yAt(p.valor)} r="2.6" fill="#0e8278"/>)}</>}{pontos.map((p,i)=>(i%labelEvery===0||i===pontos.length-1)?<text key={i} x={xAt(i)} y={height-6} textAnchor="middle" fontSize="8" fill="currentColor" opacity=".75">{p.label.slice(-8)}</text>:null)}</svg><div className="flex items-center justify-between gap-2 px-2 pb-1 text-[9px] text-muted-foreground"><span>{min}–{max} {VITAIS.find(x=>x.key===metric)?.unit}</span>{metric==='pa'&&<span className="flex gap-3"><span className="text-teal-700">● PAS</span><span className="text-blue-600">● PAD</span></span>}</div></div>}

function GraficoComparativoP6({snapshots}:{snapshots:ControleSnapshotP6[]}){
 const [aberto,setAberto]=useState(false),[metric,setMetric]=useState<VitalKey>('fc'),[dias,setDias]=useState(3)
 const ordenados=snapshots.slice().sort((a,b)=>(a.criadoEm||0)-(b.criadoEm||0))
 const datas=[...new Set(ordenados.map(s=>s.data).filter(Boolean))].slice(-dias)
 const pontos=ordenados.filter(s=>datas.includes(s.data)).flatMap(s=>leituras(s,metric).map((r:any,i)=>({valor:metric==='pa'?((Number(r.pas)||0)+2*(Number(r.pad)||0))/3:Number(r.valor)||0,label:`${s.data?.slice(5).split('-').reverse().join('/')||'—'} ${r.hora||''}`.trim(),id:`${s.data}-${r.hora||i}`})))
 const vals=pontos.map(p=>p.valor),lo=vals.length?Math.min(...vals):0,hi=vals.length?Math.max(...vals):1,span=hi-lo||1
 const W=720,H=210,L=42,R=18,T=18,B=38
 const x=(i:number)=>L+(pontos.length<2?(W-L-R)/2:i*(W-L-R)/(pontos.length-1))
 const y=(v:number)=>T+(hi-v)*(H-T-B)/span
 return <div className="mt-3 rounded-lg border border-emerald-700/30 bg-emerald-50/30 p-2 dark:bg-emerald-950/10">
  <button type="button" onClick={()=>setAberto(v=>!v)} className="flex w-full items-center justify-between text-left text-sm font-bold"><span>Gráfico comparativo de aferições</span><span aria-hidden="true">{aberto?'▴':'▾'}</span></button>
  {aberto&&<div className="mt-2 space-y-2 border-t border-emerald-700/20 pt-2">
   <div className="flex flex-wrap items-end gap-2"><label className="grid gap-1 text-[10px] font-semibold">Parâmetro<select value={metric} onChange={e=>setMetric(e.target.value as VitalKey)} className="h-8 rounded border bg-card px-2 text-xs">{VITAIS.map(v=><option key={v.key} value={v.key}>{v.label}</option>)}</select></label><label className="grid gap-1 text-[10px] font-semibold">Período<select value={dias} onChange={e=>setDias(Number(e.target.value))} className="h-8 rounded border bg-card px-2 text-xs">{[2,3,4,5,6].map(n=><option key={n} value={n}>{n} dias</option>)}</select></label></div>
   {pontos.length?<><div className="overflow-x-auto rounded border bg-background p-1"><svg viewBox={`0 0 ${W} ${H}`} className="min-w-[560px]"><line x1={L} x2={W-R} y1={H-B} y2={H-B} stroke="currentColor" opacity=".2"/><line x1={L} x2={L} y1={T} y2={H-B} stroke="currentColor" opacity=".2"/><polyline fill="none" stroke="#0e8278" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={pontos.map((p,i)=>`${x(i)},${y(p.valor)}`).join(' ')}/>{pontos.map((p,i)=><g key={p.id}><circle cx={x(i)} cy={y(p.valor)} r="4" fill="white" stroke="#0e8278" strokeWidth="2"/>{(i===0||i===pontos.length-1||i%Math.max(1,Math.ceil(pontos.length/6))===0)&&<text x={x(i)} y={H-10} textAnchor="middle" fontSize="9" fill="currentColor" opacity=".7">{p.label}</text>}</g>)}</svg></div><p className="text-[10px] text-muted-foreground">{pontos.length} aferições · {VITAIS.find(v=>v.key===metric)?.label} ({VITAIS.find(v=>v.key===metric)?.unit}) · PAM calculada por (PAS + 2 × PAD) / 3 quando o parâmetro PAM é selecionado.</p></>:<p className="py-6 text-center text-xs text-muted-foreground">Nenhuma aferição encontrada nos últimos {dias} dias.</p>}
  </div>}
 </div>
}

function HistoricoControlesP6({snapshots,tipo='fotos'}:{snapshots:ControleSnapshotP6[];tipo?:'fotos'|'plantoes'}){const stamp=(s:ControleSnapshotP6)=>s.criadoEm??(new Date(`${s.data}T${s.hora||'00:00'}:00`).getTime()||0);const ordenados=snapshots.slice().sort((a,b)=>stamp(a)-stamp(b));const recentes=ordenados.slice(-8);const card=(metric:VitalKey)=>{const comDado=recentes.filter(snapshot=>leituras(snapshot,metric).length>0);const anterior=comDado.at(-2),ultima=comDado.at(-1);return <article key={metric} className="min-w-0 space-y-2 rounded-lg border border-emerald-700/20 bg-card p-2"><div className="flex items-start justify-between gap-2"><h3 className="text-xs font-bold">{VITAIS.find(x=>x.key===metric)?.label}</h3><span className="text-[9px] text-muted-foreground">{comDado.length} {tipo==='fotos'?'fotos':'registros'}</span></div><GraficoVital snapshots={recentes} metric={metric}/><div className="rounded bg-muted/40 px-2 py-1.5 text-[10px]">{anterior&&ultima?<>Registro anterior ({anterior.data.slice(5).split('-').reverse().join('/')}{anterior.hora?` ${anterior.hora}`:''}): <b>{displayRange(anterior,metric)} {VITAIS.find(x=>x.key===metric)?.unit}</b> → último registro ({ultima.data.slice(5).split('-').reverse().join('/')}{ultima.hora?` ${ultima.hora}`:''}): <b>{displayRange(ultima,metric)} {VITAIS.find(x=>x.key===metric)?.unit}</b></>:ultima?<>Último registro ({ultima.data.slice(5).split('-').reverse().join('/')}{ultima.hora?` ${ultima.hora}`:''}): <b>{displayRange(ultima,metric)} {VITAIS.find(x=>x.key===metric)?.unit}</b>. Confirme outra foto com este dado para comparar.</>:<>Envie e confirme uma foto com {VITAIS.find(x=>x.key===metric)?.label.toLowerCase()} para iniciar.</>}</div></article>};return <div className="mt-3 space-y-2 rounded-lg border border-emerald-700/30 bg-emerald-50/30 p-2 dark:bg-emerald-950/10"><div><h3 className="text-sm font-bold">{tipo==='fotos'?'Controles reconhecidos nas fotos':'Controles de outros plantões'}</h3><p className="text-[10px] text-muted-foreground">{tipo==='fotos'?'Oscilações lidas nas fotos confirmadas, com horário quando legível.':'Aferições guardadas nos plantões arquivados, em ordem cronológica.'}</p></div><div className="grid grid-cols-1 gap-2 lg:grid-cols-3">{VITAIS.filter(v=>v.principal).map(v=>card(v.key))}</div><details className="rounded-md border bg-card p-2"><summary className="cursor-pointer text-xs font-semibold">Outros sinais e glicemia (FR, SpO₂, temperatura e glicemia)</summary><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">{VITAIS.filter(v=>!v.principal).map(v=>card(v.key))}</div></details><p className="text-[9px] text-muted-foreground">{tipo==='fotos'?'Comparação baseada nas até 8 fotos confirmadas mais recentes deste leito.':'Comparação baseada nos registros de controles incluídos nos plantões arquivados.'} Diurese é exibida por aferição/intervalo, sem somar medidas.</p></div>}

export function Controles({ s, set, update, hoje, numero }: SectionProps) {
  const premium=usePremium()
  const previewBuild=process.env.NEXT_PUBLIC_VERCEL_ENV==='preview'
  const [origem,setOrigem]=useState<'fotos'|'plantoes'>('fotos')
  const [controlesPlantoes,setControlesPlantoes]=useState<ControleSnapshotP6[]>([])
  const [carregandoPlantoes,setCarregandoPlantoes]=useState(false)
  const [erroPlantoes,setErroPlantoes]=useState('')
  useEffect(()=>{if(!(premium||previewBuild)||origem!=='plantoes'||!numero)return;let cancelado=false;setCarregandoPlantoes(true);setErroPlantoes('');fetch(`/api/historico?numero=${numero}&controles=1`,{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error('Histórico de plantões indisponível');return r.json()}).then((items:any[])=>{if(cancelado)return;const snapshots=items.flatMap(item=>(item.controles||[]).map((c:ControleSnapshotP6)=>({...c,data:c.data||item.data_plantao||'',criadoEm:c.criadoEm||new Date(item.salvo_em||item.data_plantao).getTime()}))).sort((a,b)=>(a.criadoEm||0)-(b.criadoEm||0));setControlesPlantoes(snapshots)}).catch(e=>{if(!cancelado)setErroPlantoes(e instanceof Error?e.message:'Falha ao carregar histórico')}).finally(()=>{if(!cancelado)setCarregandoPlantoes(false)});return()=>{cancelado=true}},[premium,previewBuild,origem,numero])
  const fem=s.sexo==='Feminino'
  const gendered=(v:string)=>fem?v.replace(/Normocárdico/g,'Normocárdica').replace(/Taquicárdico/g,'Taquicárdica').replace(/Bradicárdico/g,'Bradicárdica').replace(/Normotenso/g,'Normotensa').replace(/Hipotenso/g,'Hipotensa').replace(/Hipertenso/g,'Hipertensa').replace(/Euglicêmico/g,'Euglicêmica').replace(/Hiperglicêmico/g,'Hiperglicêmica').replace(/Hipoglicêmico/g,'Hipoglicêmica'):v.replace(/Normocárdica/g,'Normocárdico').replace(/Taquicárdica/g,'Taquicárdico').replace(/Bradicárdica/g,'Bradicárdico').replace(/Normotensa/g,'Normotenso').replace(/Hipotensa/g,'Hipotenso').replace(/Hipertensa/g,'Hipertenso').replace(/Euglicêmica/g,'Euglicêmico').replace(/Hiperglicêmica/g,'Hiperglicêmico').replace(/Hipoglicêmica/g,'Hipoglicêmico')
  const glicOptions=fem?['Euglicêmica','Hiperglicêmica','Hipoglicêmica','Sem registro de glicemias']:['Euglicêmico','Hiperglicêmico','Hipoglicêmico','Sem registro de glicemias']
  const vitaisNumericos=s as typeof s & {fcMin?:string;fcMax?:string;pamMin?:string;pamMax?:string;pasMin?:string;padMin?:string;pasMax?:string;padMax?:string;spo2Min?:string;spo2Max?:string;glicemiaMin?:string;glicemiaMax?:string}
  return (
    <Section index={2} title="Controles Clínicos"><FotoClinica tipo="controles" s={s} set={set} update={update} hoje={hoje}/>
      {(premium||previewBuild)&&<div className="mt-3 flex flex-wrap items-center gap-2"><label className="text-xs font-semibold" htmlFor={`origem-controles-${numero}`}>Comparar controles:</label><select id={`origem-controles-${numero}`} value={origem} onChange={e=>setOrigem(e.target.value as 'fotos'|'plantoes')} className="h-8 rounded-md border border-emerald-600/50 bg-emerald-600/10 px-2 text-xs font-semibold"><option value="fotos">Fotos dos controles</option><option value="plantoes">Outros plantões salvos</option></select></div>}
      {!(premium||previewBuild)&&<GraficoComparativoP6 snapshots={s.p6ControlesHistorico||[]} />}
      {(premium||previewBuild)&&origem==='fotos'&&<GraficoComparativoP6 snapshots={s.p6ControlesHistorico||[]} />}
      {(premium||previewBuild)&&origem==='plantoes'&&(carregandoPlantoes?<p className="mt-2 text-xs text-muted-foreground">Carregando controles dos outros plantões…</p>:erroPlantoes?<p role="alert" className="mt-2 text-xs text-destructive">{erroPlantoes}</p>:<GraficoComparativoP6 snapshots={controlesPlantoes} />)}
      <div className="p6-vitals-form grid gap-2 items-start [&>*]:min-w-0" style={{gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,360px),1fr))"}}>
        <details className="min-w-0 rounded-md border bg-background p-2">
          <summary className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold"><span>Frequência cardíaca <span className="font-normal text-muted-foreground">{s.fc||'·'}</span></span>{(!s.fc||(!vitaisNumericos.fcMin&&!vitaisNumericos.fcMax))&&<span role="alert" className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-red-700">Faltam dados: FC</span>}</summary>
          <div className="mt-2 space-y-1">
            <Field label="Classificação">
              <SelectInput value={gendered(s.fc)} onChange={fc=>set({fc,fcManual:true})} placeholder="Selecione..." options={['Normocárdico','Taquicárdico','Bradicárdico','Picos taquicárdicos','Picos bradicárdicos'].map(gendered)} />
            </Field>
            <div className="grid grid-cols-2 gap-1">
              <TextInput type="number" value={vitaisNumericos.fcMin||''} onChange={fcMin=>set({fcMin} as any)} placeholder="FC mín." aria-label="Frequência cardíaca mínima" />
              <TextInput type="number" value={vitaisNumericos.fcMax||''} onChange={fcMax=>set({fcMax} as any)} placeholder="FC máx." aria-label="Frequência cardíaca máxima" />
            </div>
          </div>
        </details>

        <details className="min-w-0 rounded-md border bg-background p-2">
          <summary className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold"><span>Pressão arterial <span className="font-normal text-muted-foreground">{s.pa||'·'}</span></span>{(!s.pa||(!vitaisNumericos.pasMin&&!vitaisNumericos.padMin&&!vitaisNumericos.pasMax&&!vitaisNumericos.padMax))&&<span role="alert" className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-red-700">Faltam dados: PA</span>}</summary>
          <div className="mt-2 space-y-1">
            <Field label="Classificação">
              <SelectInput value={gendered(s.pa)} onChange={pa=>set({pa,paManual:true})} placeholder="Selecione..." options={['Normotenso','Hipotenso','Hipertenso','Picos hipotensivos','Picos hipertensivos','PA oscilante'].map(gendered)} />
            </Field>
            <div className="grid grid-cols-2 gap-1">
              <TextInput type="number" value={vitaisNumericos.pasMin||''} onChange={pasMin=>set({pasMin} as any)} placeholder="PAS menor" aria-label="PAS menor" />
              <TextInput type="number" value={vitaisNumericos.padMin||''} onChange={padMin=>set({padMin} as any)} placeholder="PAD menor" aria-label="PAD menor" />
              <TextInput type="number" value={vitaisNumericos.pasMax||''} onChange={pasMax=>set({pasMax} as any)} placeholder="PAS maior" aria-label="PAS maior" />
              <TextInput type="number" value={vitaisNumericos.padMax||''} onChange={padMax=>set({padMax} as any)} placeholder="PAD maior" aria-label="PAD maior" />
            </div>
            <p className="text-[10px] text-muted-foreground">{vitaisNumericos.pasMin&&vitaisNumericos.padMin?'PAM menor: '+Math.round((Number(vitaisNumericos.pasMin)+2*Number(vitaisNumericos.padMin))/3)+' mmHg':''}{vitaisNumericos.pasMax&&vitaisNumericos.padMax?' · PAM maior: '+Math.round((Number(vitaisNumericos.pasMax)+2*Number(vitaisNumericos.padMax))/3)+' mmHg':''}</p>
          </div>
        </details>

        <div className="min-w-0 rounded-md border bg-background p-2"><div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold"><span>Temperatura</span>{!s.temp?.trim()&&<span role="alert" className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-red-700">Faltam dados: temperatura</span>}</div><div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] gap-1"><SelectInput value={s.febreSim?'Febre':s.hipotermiaSim?'Hipotermia':(s as any).temperaturaConfirmada?'Normotermia':''} onChange={v=>set({febreSim:v==='Febre',hipotermiaSim:v==='Hipotermia',temperaturaConfirmada:!!v} as any)} placeholder="Selecione..." options={['Normotermia','Febre','Hipotermia']} /><TextInput type="number" step="0.1" aria-label="Temperatura em graus Celsius" value={s.temp} onChange={temp=>set({temp})} placeholder="°C" /></div></div>

        <details className="min-w-0 rounded-md border bg-background p-2">
          <summary className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold"><span>Frequência respiratória <span className="font-normal text-muted-foreground">{s.fr||'·'}</span></span>{(!s.fr||!(s as any).frStatus)&&<span role="alert" className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-red-700">Faltam dados: FR</span>}</summary>
          <div className="mt-2 space-y-1">
            <Field label="Classificação">
              <SelectInput value={(s as any).frStatus||''} onChange={frStatus=>set({frStatus} as any)} placeholder="Selecione..." options={['Eupneico','Taquipneico','Bradipneico','Respiração irregular']} />
            </Field>
            <TextInput type="number" value={s.fr} onChange={fr=>set({fr})} placeholder="Frequência (irpm)" aria-label="Frequência respiratória" />
          </div>
        </details>

        <details className="min-w-0 rounded-md border bg-background p-2">
          <summary className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold"><span>Saturação de O₂ <span className="font-normal text-muted-foreground">{vitaisNumericos.spo2Max||vitaisNumericos.spo2Min||'·'}</span></span>{(!(vitaisNumericos.spo2Min||vitaisNumericos.spo2Max)||!(s as any).spo2Status)&&<span role="alert" className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-red-700">Faltam dados: SpO₂</span>}</summary>
          <div className="mt-2 space-y-1">
            <Field label="Classificação">
              <SelectInput value={(s as any).spo2Status||''} onChange={spo2Status=>set({spo2Status} as any)} placeholder="Selecione..." options={['Adequada','Hipoxemia leve','Hipoxemia moderada','Hipoxemia grave']} />
            </Field>
            <div className="grid grid-cols-2 gap-1">
              <TextInput type="number" min={0} max={100} value={vitaisNumericos.spo2Min||''} onChange={spo2Min=>set({spo2Min} as any)} placeholder="Mín. %" aria-label="Saturação mínima" />
              <TextInput type="number" min={0} max={100} value={vitaisNumericos.spo2Max||''} onChange={spo2Max=>set({spo2Max,spo2:spo2Max} as any)} placeholder="Máx. %" aria-label="Saturação máxima" />
            </div>
          </div>
        </details>

        <details className="min-w-0 rounded-md border bg-background p-2">
          <summary className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold"><span>Glicemia <span className="font-normal text-muted-foreground">{vitaisNumericos.glicemiaMax||vitaisNumericos.glicemiaMin||'·'}</span></span>{(!(vitaisNumericos.glicemiaMin||vitaisNumericos.glicemiaMax||s.glicemiaValor)||!s.glicemia||s.glicemia==='Sem registro de glicemias')&&<span role="alert" className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-red-700">Faltam dados: glicemia</span>}</summary>
          <div className="mt-2 space-y-1">
            <Field label="Classificação">
              <SelectInput
                value={s.glicemia && (s.glicemia !== 'Euglicêmico' && s.glicemia !== 'Euglicêmica' || !!s.glicemiaValor) ? gendered(s.glicemia) : ''}
                onChange={(glicemia) => set({ glicemia,confirmacoes:{...s.confirmacoes,glicemia:true} } as any)}
                placeholder="Selecione..."
                options={glicOptions.filter(x=>x!=='Sem registro de glicemias')}
              />
            </Field>
            <div className="grid grid-cols-2 gap-1">
              <TextInput type="number" value={vitaisNumericos.glicemiaMin||''} onChange={glicemiaMin=>set({glicemiaMin} as any)} placeholder="Mín. mg/dL" aria-label="Glicemia mínima" />
              <TextInput type="number" value={vitaisNumericos.glicemiaMax||s.glicemiaValor||''} onChange={glicemiaMax=>set({glicemiaMax,glicemiaValor:glicemiaMax} as any)} placeholder="Máx. mg/dL" aria-label="Glicemia máxima" />
            </div>
          </div>
        </details>
      </div>

      {(s.fcManual||s.paManual)&&<button type="button" className="text-xs underline" onClick={()=>set({fcManual:false,paManual:false})}>Permitir atualização automática na próxima foto</button>}
      <IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="diurese" />

      <div className="p6-lower-controls grid grid-cols-2 items-start gap-2 [&>*]:min-w-0">
      <div className="p6-hd-control"><YesNo label="Hemodiálise" pending={!s.confirmacoes?.hd} value={s.hdSim} onChange={(hdSim)=>set({hdSim,confirmacoes:{...s.confirmacoes,hd:true}} as any)}><div className="grid grid-cols-2 gap-2"><Field label="Perdas / UF (mL)"><TextInput aria-label="Hemodiálise" value={s.hdTxt} onChange={(hdTxt)=>set({hdTxt})} placeholder="Valor em mL" /></Field><Field label="Data da hemodiálise"><TextInput type="date" value={s.p6Integracoes?.hdData||""} onChange={hdData=>set({p6Integracoes:{...s.p6Integracoes,hdData}})} /></Field></div>{s.p6Integracoes?.hdData===hoje&&<Field label="Situação da hemodiálise hoje"><SelectInput value={s.p6Integracoes?.hdStatus||""} options={["Programada","Realizando","Realizada"]} placeholder="Selecione..." onChange={hdStatus=>set({p6Integracoes:{...s.p6Integracoes,hdStatus}})} /></Field>}</YesNo></div>
        <div className="min-w-0">
        <Segmented
          label="Evacuações"
          pending={!s.confirmacoes?.evac}
          value={s.evac}
          onChange={(evac) => set({ evac,confirmacoes:{...s.confirmacoes,evac:true}} as any)}
          options={[
            { value: '', label: '—' },
            { value: 'sim', label: 'Sim' },
            { value: 'nao', label: 'Não' },
          ]}
        />
        {s.evac === 'sim' && (
          <SubBox>
            <Field label="Aspecto">
              <SelectInput
                value={s.evacAspecto}
                onChange={(evacAspecto) => set({ evacAspecto })}
                options={['Normais', 'Diarreicas', 'Sanguinolentas']}
              />
            </Field>
          </SubBox>
        )}
        {s.evac === 'nao' && (
          <SubBox>
            <Field label="Último registro">
              <TextInput type="date" value={s.evacUltima} onChange={(evacUltima) => set({ evacUltima })} />
            </Field>
          </SubBox>
        )}
        </div>
      </div>
    </Section>
  )
}

