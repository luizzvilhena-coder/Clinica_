'use client'
import {FuncoesEliminacoesP6} from '../funcoes-eliminacoes-p6'
import {alterarEliminacoesP6,linhasEliminacoesP6} from '@/lib/funcoes-eliminacoes-p6'
import {atualizarDebitoDispositivoP6, dispositivoComDebitoP6, infusoesDvaControleP6, medidaControleP6, rotuloDispositivoControleP6} from '@/lib/controles-dispositivos-p6'
import {previaGlicemiaAtualP6} from '@/lib/revisao-glicemia-p6'
import { useMemo, useState, type ReactNode } from 'react'
import { HeartPulse, Gauge, Thermometer, Activity, Droplets, ChevronRight } from 'lucide-react'
import {ControleGlicemiaIntegrada,RevisaoGlicemiaIntegrada} from '../revisao-glicemia-p6'
import { FotoClinica } from '../foto-clinica'
import { FotosSinaisVitais } from '../fotos-sinais-vitais'
import { alternarControlesSemAlteracoes, controlesSemAlteracoesAtivo } from '@/lib/controles-sem-alteracoes'
import { IntegracoesP6 } from './integracoes-p6'
import { Field, Section, SelectInput, Segmented, SubBox, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'
import type { ControleSnapshotP6, LeituraControleP6, LeituraPressaoP6 } from '@/lib/uti'
import {faixaPediatrica,compararFaixa} from '@/lib/pediatria-vitais'

type VitalKey='diurese'|'fc'|'pa'|'spo2'|'temp'|'glicemia'
const VITAIS:{key:VitalKey;label:string;unit:string;principal?:boolean}[]=[{key:'diurese',label:'Diurese por intervalo',unit:'mL',principal:true},{key:'fc',label:'Frequência cardíaca',unit:'bpm',principal:true},{key:'pa',label:'PAM',unit:'mmHg',principal:true},{key:'spo2',label:'SpO₂',unit:'%'},{key:'temp',label:'Temperatura',unit:'°C'},{key:'glicemia',label:'Glicemia',unit:'mg/dL'}]
const PERIODOS_DEBITO=['6','12','24'].map(value=>({value,label:value+' h'}))
type PontoVital={label:string;valor:number;pas?:number;pad?:number}
function leituras(snapshot:ControleSnapshotP6,key:VitalKey):LeituraControleP6[]|LeituraPressaoP6[]{return key==='diurese'?snapshot.diureseAfericoes||[]:key==='fc'?snapshot.fcAfericoes||[]:key==='spo2'?snapshot.spo2Afericoes||[]:key==='temp'?snapshot.tempAfericoes||[]:key==='glicemia'?snapshot.glicemiaAfericoes||[]:snapshot.paAfericoes||[]}
function serieVital(snapshots:ControleSnapshotP6[],key:VitalKey):PontoVital[]{return snapshots.flatMap(snapshot=>{const readings=leituras(snapshot,key);return readings.map((reading,index)=>{const data=snapshot.data?.slice(5).split('-').reverse().join('/')||'Foto';const hora='hora' in reading?reading.hora:'';const label=hora?`${data} ${hora}`:`${data}${readings.length>1?' · '+(index+1):' · foto'}`;return key==='pa'?{label,valor:(reading as LeituraPressaoP6).pas,pas:(reading as LeituraPressaoP6).pas,pad:(reading as LeituraPressaoP6).pad}:{label,valor:(reading as LeituraControleP6).valor}})}).slice(-48)}
function displayRange(snapshot:ControleSnapshotP6,key:VitalKey){const readings=leituras(snapshot,key);if(!readings.length)return '—';if(key==='pa'){const pa=readings as LeituraPressaoP6[];const pas=pa.map(x=>x.pas),pad=pa.map(x=>x.pad);return `${Math.min(...pas)}–${Math.max(...pas)}/${Math.min(...pad)}–${Math.max(...pad)}`}const values=(readings as LeituraControleP6[]).map(x=>x.valor);return Math.min(...values)===Math.max(...values)?String(values[0]):`${Math.min(...values)}–${Math.max(...values)}`}
function GraficoVital({snapshots,metric}:{snapshots:ControleSnapshotP6[];metric:VitalKey}){const pontos=serieVital(snapshots,metric);if(!pontos.length)return <div className="flex min-h-28 items-center justify-center rounded-lg border border-dashed px-3 text-center text-[11px] text-muted-foreground">Envie e confirme uma foto de controles para preencher este gráfico.</div>;const values=pontos.flatMap(p=>metric==='pa'?[p.pas||0,p.pad||0]:[p.valor]);const min=Math.min(...values),max=Math.max(...values),span=max-min||1;const width=340,height=144,left=24,right=10,top=14,bottom=30,xAt=(i:number)=>left+(pontos.length===1?(width-left-right)/2:i*(width-left-right)/(pontos.length-1)),yAt=(v:number)=>top+(max-v)*(height-top-bottom)/span;const path=(key:'valor'|'pas'|'pad')=>pontos.map((p,i)=>`${i?'L':'M'}${xAt(i)},${yAt((p[key]??0))}`).join(' ');const labelEvery=Math.max(1,Math.ceil(pontos.length/6));return <div className="rounded-lg border bg-background p-1.5"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${VITAIS.find(x=>x.key===metric)?.label} oscilações nas últimas fotos confirmadas`} className="h-32 w-full"><title>{VITAIS.find(x=>x.key===metric)?.label} — cada ponto é uma aferição reconhecida na foto</title>{[0,1,2].map(i=>{const y=top+i*(height-top-bottom)/2;return <line key={i} x1={left} x2={width-right} y1={y} y2={y} stroke="currentColor" opacity=".13" strokeDasharray="3 4"/>})}{metric==='pa'?<><path d={path('pas')} fill="none" stroke="#0e8278" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/><path d={path('pad')} fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>{pontos.map((p,i)=><g key={i}><circle cx={xAt(i)} cy={yAt(p.pas||0)} r="2.5" fill="#0e8278"/><circle cx={xAt(i)} cy={yAt(p.pad||0)} r="2.2" fill="#3b82f6"/></g>)}</>:<><path d={path('valor')} fill="none" stroke="#0e8278" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>{pontos.map((p,i)=><circle key={i} cx={xAt(i)} cy={yAt(p.valor)} r="2.6" fill="#0e8278"/>)}</>}{pontos.map((p,i)=>(i%labelEvery===0||i===pontos.length-1)?<text key={i} x={xAt(i)} y={height-6} textAnchor="middle" fontSize="8" fill="currentColor" opacity=".75">{p.label.slice(-8)}</text>:null)}</svg><div className="flex items-center justify-between gap-2 px-2 pb-1 text-[9px] text-muted-foreground"><span>{min}–{max} {VITAIS.find(x=>x.key===metric)?.unit}</span>{metric==='pa'&&<span className="flex gap-3"><span className="text-teal-700">● PAS</span><span className="text-blue-600">● PAD</span></span>}</div></div>}

function GraficoComparativoP6({snapshots,semAlteracoesAtivo,semAlteracoes}:{snapshots:ControleSnapshotP6[];semAlteracoesAtivo:boolean;semAlteracoes:()=>void}){
 const [aberto,setAberto]=useState(false),[metric,setMetric]=useState<VitalKey>('fc'),[dias,setDias]=useState(3)
 const pontos=useMemo(()=>{
  if(!aberto)return []
  const ordenados=snapshots.slice().sort((a,b)=>(a.criadoEm||0)-(b.criadoEm||0))
  const datas=[...new Set(ordenados.map(s=>s.data).filter(Boolean))].slice(-dias)
  return ordenados.filter(s=>datas.includes(s.data)).flatMap(s=>leituras(s,metric).map((r,i)=>({
   valor:'pas' in r?((Number(r.pas)||0)+2*(Number(r.pad)||0))/3:Number(r.valor)||0,
   label:`${s.data?.slice(5).split('-').reverse().join('/')||'—'} ${r.hora||''}`.trim(),id:`${s.data}-${r.hora||i}`,
  })))
 },[aberto,snapshots,metric,dias])
 const vals=pontos.map(p=>p.valor),lo=vals.length?Math.min(...vals):0,hi=vals.length?Math.max(...vals):1,span=hi-lo||1
 const W=720,H=210,L=42,R=18,T=18,B=38
 const x=(i:number)=>L+(pontos.length<2?(W-L-R)/2:i*(W-L-R)/(pontos.length-1))
 const y=(v:number)=>T+(hi-v)*(H-T-B)/span
 return <div className="mt-3 rounded-lg border border-amber-500/50 bg-amber-500/10 p-3">
   <div className="grid grid-cols-2 gap-2">
     <button type="button" aria-expanded={aberto} onClick={()=>setAberto(v=>!v)} className="min-h-12 w-full rounded-md border bg-card px-2 py-2 text-center text-sm font-semibold"><span>Gráfico comparativo de aferições</span><span aria-hidden="true">{aberto?'▴':'▾'}</span></button>
     <button type="button" aria-pressed={semAlteracoesAtivo} onClick={semAlteracoes} className={'min-h-12 w-full rounded-md border px-2 py-2 text-center text-sm font-semibold '+(semAlteracoesAtivo?'border-emerald-700 bg-emerald-600 text-white':'border-border bg-card text-primary')}>Sem alterações?</button>
   </div>
  {aberto&&<div className="mt-2 space-y-2 border-t border-emerald-700/20 pt-2">
   <div className="flex flex-wrap items-end gap-2"><label className="grid gap-1 text-[10px] font-semibold">Parâmetro<select value={metric} onChange={e=>setMetric(e.target.value as VitalKey)} className="h-8 rounded border bg-card px-2 text-xs">{VITAIS.map(v=><option key={v.key} value={v.key}>{v.label}</option>)}</select></label><label className="grid gap-1 text-[10px] font-semibold">Período<select value={dias} onChange={e=>setDias(Number(e.target.value))} className="h-8 rounded border bg-card px-2 text-xs">{[2,3,4,5,6].map(n=><option key={n} value={n}>{n} dias</option>)}</select></label></div>
   {pontos.length?<><div className="overflow-x-auto rounded border bg-background p-1"><svg viewBox={`0 0 ${W} ${H}`} className="min-w-[560px]"><line x1={L} x2={W-R} y1={H-B} y2={H-B} stroke="currentColor" opacity=".2"/><line x1={L} x2={L} y1={T} y2={H-B} stroke="currentColor" opacity=".2"/><polyline fill="none" stroke="#0e8278" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={pontos.map((p,i)=>`${x(i)},${y(p.valor)}`).join(' ')}/>{pontos.map((p,i)=><g key={p.id}><circle cx={x(i)} cy={y(p.valor)} r="4" fill="white" stroke="#0e8278" strokeWidth="2"/>{(i===0||i===pontos.length-1||i%Math.max(1,Math.ceil(pontos.length/6))===0)&&<text x={x(i)} y={H-10} textAnchor="middle" fontSize="9" fill="currentColor" opacity=".7">{p.label}</text>}</g>)}</svg></div><p className="text-[10px] text-muted-foreground">{pontos.length} aferições · {VITAIS.find(v=>v.key===metric)?.label} ({VITAIS.find(v=>v.key===metric)?.unit}) · PAM calculada por (PAS + 2 × PAD) / 3 quando o parâmetro PAM é selecionado.</p></>:<p className="py-6 text-center text-xs text-muted-foreground">Nenhuma aferição encontrada nos últimos {dias} dias.</p>}
  </div>}
 </div>
}

function HistoricoControlesP6({snapshots,tipo='fotos'}:{snapshots:ControleSnapshotP6[];tipo?:'fotos'|'plantoes'}){const stamp=(s:ControleSnapshotP6)=>s.criadoEm??(new Date(`${s.data}T${s.hora||'00:00'}:00`).getTime()||0);const ordenados=snapshots.slice().sort((a,b)=>stamp(a)-stamp(b));const recentes=ordenados.slice(-8);const card=(metric:VitalKey)=>{const comDado=recentes.filter(snapshot=>leituras(snapshot,metric).length>0);const anterior=comDado.at(-2),ultima=comDado.at(-1);return <article key={metric} className="min-w-0 space-y-2 rounded-lg border border-emerald-700/20 bg-card p-2"><div className="flex items-start justify-between gap-2"><h3 className="text-xs font-bold">{VITAIS.find(x=>x.key===metric)?.label}</h3><span className="text-[9px] text-muted-foreground">{comDado.length} {tipo==='fotos'?'fotos':'registros'}</span></div><GraficoVital snapshots={recentes} metric={metric}/><div className="rounded bg-muted/40 px-2 py-1.5 text-[10px]">{anterior&&ultima?<>Registro anterior ({anterior.data.slice(5).split('-').reverse().join('/')}{anterior.hora?` ${anterior.hora}`:''}): <b>{displayRange(anterior,metric)} {VITAIS.find(x=>x.key===metric)?.unit}</b> → último registro ({ultima.data.slice(5).split('-').reverse().join('/')}{ultima.hora?` ${ultima.hora}`:''}): <b>{displayRange(ultima,metric)} {VITAIS.find(x=>x.key===metric)?.unit}</b></>:ultima?<>Último registro ({ultima.data.slice(5).split('-').reverse().join('/')}{ultima.hora?` ${ultima.hora}`:''}): <b>{displayRange(ultima,metric)} {VITAIS.find(x=>x.key===metric)?.unit}</b>. Confirme outra foto com este dado para comparar.</>:<>Envie e confirme uma foto com {VITAIS.find(x=>x.key===metric)?.label.toLowerCase()} para iniciar.</>}</div></article>};return <div className="mt-3 space-y-2 rounded-lg border border-emerald-700/30 bg-emerald-50/30 p-2 dark:bg-emerald-950/10"><div><h3 className="text-sm font-bold">{tipo==='fotos'?'Controles reconhecidos nas fotos':'Controles de outros plantões'}</h3><p className="text-[10px] text-muted-foreground">{tipo==='fotos'?'Oscilações lidas nas fotos confirmadas, com horário quando legível.':'Aferições guardadas nos plantões arquivados, em ordem cronológica.'}</p></div><div className="grid grid-cols-1 gap-2 lg:grid-cols-3">{VITAIS.filter(v=>v.principal).map(v=>card(v.key))}</div><details className="rounded-md border bg-card p-2"><summary className="cursor-pointer text-xs font-semibold">Outros sinais e glicemia (FR, SpO₂, temperatura e glicemia)</summary><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">{VITAIS.filter(v=>!v.principal).map(v=>card(v.key))}</div></details><p className="text-[9px] text-muted-foreground">{tipo==='fotos'?'Comparação baseada nas até 8 fotos confirmadas mais recentes deste leito.':'Comparação baseada nos registros de controles incluídos nos plantões arquivados.'} Diurese é exibida por aferição/intervalo, sem somar medidas.</p></div>}

function ControleCard({titulo,icone,tom,resumo,children,className=''}:{titulo:string;icone:ReactNode;tom:'azul'|'lilas'|'ambar'|'turquesa'|'verde';resumo:ReactNode;children:ReactNode;className?:string}){
 const [aberto,setAberto]=useState(true)
 return <details open={aberto} onToggle={e=>{if(e.target===e.currentTarget)setAberto(e.currentTarget.open)}} className={'p6-vital-card p6-vital-'+tom+' '+className}>
  <summary><span className="p6-vital-icon" aria-hidden="true">{icone}</span><span className="p6-vital-title">{titulo}</span><span className="p6-vital-value">{resumo||'Não informado'}</span><ChevronRight className="p6-vital-chevron" size={16} aria-hidden="true"/></summary>
  <div className="p6-vital-content">{children}</div>
 </details>
}
function faixaVital(min:string|undefined,max:string|undefined,unidade:string){
 const classe="font-normal"
 if(min&&max)return min===max?<span className={classe}>{min} {unidade}</span>:<><span className={'p6-vital-min '+classe} aria-label="valor mínimo">↓ {min}</span><span className={classe}> · </span><span className={'p6-vital-max '+classe} aria-label="valor máximo">↑ {max}</span><span className={classe}> {unidade}</span></>
 if(min)return <span className={'p6-vital-min '+classe} aria-label="valor mínimo">↓ {min} {unidade}</span>
 return max?<span className={'p6-vital-max '+classe} aria-label="valor máximo">↑ {max} {unidade}</span>:''
}
function faixaPressao(pasMin?:string,padMin?:string,pasMax?:string,padMax?:string){
 const menor=pasMin&&padMin?<span className="p6-vital-min font-normal" aria-label="pressão mínima">↓ {pasMin}/{padMin}</span>:null
 const maior=pasMax&&padMax?<span className="p6-vital-max font-normal" aria-label="pressão máxima">↑ {pasMax}/{padMax}</span>:null
 return menor||maior?<>{menor}{menor&&maior?<span className="font-normal"> · </span>:null}{maior}<span className="font-normal"> mmHg</span></>:''
}

export function Controles({ s, set, update, confirmarSalvamento, hoje, numero, setor='UTI', enfermariaLegada=false, pediatria=false }: SectionProps & {pediatria?:boolean;enfermariaLegada?:boolean}) {
  const fem=s.sexo==='Feminino'
  const gendered=(v:string)=>fem?v.replace(/Normocárdico/g,'Normocárdica').replace(/Taquicárdico/g,'Taquicárdica').replace(/Bradicárdico/g,'Bradicárdica').replace(/Normotenso/g,'Normotensa').replace(/Hipotenso/g,'Hipotensa').replace(/Hipertenso/g,'Hipertensa').replace(/Euglicêmico/g,'Euglicêmica').replace(/Hiperglicêmico/g,'Hiperglicêmica').replace(/Hipoglicêmico/g,'Hipoglicêmica'):v.replace(/Normocárdica/g,'Normocárdico').replace(/Taquicárdica/g,'Taquicárdico').replace(/Bradicárdica/g,'Bradicárdico').replace(/Normotensa/g,'Normotenso').replace(/Hipotensa/g,'Hipotenso').replace(/Hipertensa/g,'Hipertenso').replace(/Euglicêmica/g,'Euglicêmico').replace(/Hiperglicêmica/g,'Hiperglicêmico').replace(/Hipoglicêmica/g,'Hipoglicêmico')
  const glicOptions=fem?['Euglicêmica','Hiperglicêmica','Hipoglicêmica','Sem registro de glicemias']:['Euglicêmico','Hiperglicêmico','Hipoglicêmico','Sem registro de glicemias']
  const vitaisNumericos=s as typeof s & {fcMin?:string;fcMax?:string;pamMin?:string;pamMax?:string;pasMin?:string;padMin?:string;pasMax?:string;padMax?:string;spo2Min?:string;spo2Max?:string;glicemiaMin?:string;glicemiaMax?:string}
  const faixa=pediatria?faixaPediatrica(s):null
  const dispositivos=(s.p6Integracoes?.dispositivos??[]).filter(d=>!d.retirado)
  const infusoesDva=infusoesDvaControleP6(s)
  const glicemiaAtual=previaGlicemiaAtualP6(s)
  return (
    <Section index={2} title="Controles Clínicos"><FotosSinaisVitais s={s} update={update} confirmarSalvamento={confirmarSalvamento} hoje={hoje} numero={numero} setor={setor} enfermariaLegada={enfermariaLegada}/><FotoClinica tipo="controles" s={s} set={set} update={update} hoje={hoje}/>
      {pediatria&&<div className="mt-2 rounded-lg border border-sky-300 bg-sky-50/60 p-3 text-xs dark:bg-sky-950/20"><strong>Referências pediátricas por idade {faixa?`· ${faixa.rotulo}`:''}</strong>{faixa?<div className="mt-2 grid gap-2 sm:grid-cols-2"><div>FC {faixa.fc.join('–')} bpm · mín.: {compararFaixa(vitaisNumericos.fcMin,faixa.fc)} · máx.: {compararFaixa(vitaisNumericos.fcMax,faixa.fc)}</div><div>PAS {faixa.pas.join('–')} mmHg · menor: {compararFaixa(vitaisNumericos.pasMin,faixa.pas)} · maior: {compararFaixa(vitaisNumericos.pasMax,faixa.pas)}</div></div>:<p>Informe data de nascimento ou idade na identificação.</p>}<p className="mt-2 text-[10px] text-muted-foreground">Faixas aceitáveis em crianças doentes (RCH), não diagnóstico automático. <a className="underline" href="https://www.rch.org.au/clinicalguide/guideline_index/Normal_Ranges_for_Physiological_Variables/" target="_blank" rel="noreferrer">Fonte</a></p></div>}
       <GraficoComparativoP6 snapshots={s.p6ControlesHistorico||[]}
         semAlteracoesAtivo={controlesSemAlteracoesAtivo(s,hoje)}
         semAlteracoes={()=>update(atual=>alternarControlesSemAlteracoes(atual,hoje))} />
      <div className="p6-controles-grade-area"><div className="p6-grade-sinais p6-vitals-form grid gap-2">
        <ControleCard titulo="Frequência cardíaca" icone={<HeartPulse size={18}/>} tom="azul" resumo={faixaVital(vitaisNumericos.fcMin,vitaisNumericos.fcMax,'bpm')||s.fc}>
          <div className="mt-2 space-y-1">
            <Field label="Classificação">
              <SelectInput value={gendered(s.fc)} onChange={fc=>set({fc,fcManual:true})} placeholder="Selecione..." options={['Normocárdico','Taquicárdico','Bradicárdico','Picos taquicárdicos','Picos bradicárdicos'].map(gendered)} />
            </Field>
            <div className="grid grid-cols-2 gap-1">
              <TextInput type="number" value={vitaisNumericos.fcMin||''} onChange={fcMin=>set({fcMin} as any)} placeholder="FC mín." aria-label="Frequência cardíaca mínima" />
              <TextInput type="number" value={vitaisNumericos.fcMax||''} onChange={fcMax=>set({fcMax} as any)} placeholder="FC máx." aria-label="Frequência cardíaca máxima" />
            </div>
          </div>
        </ControleCard>

        <ControleCard titulo="Pressão arterial" icone={<Gauge size={18}/>} tom="azul" resumo={faixaPressao(vitaisNumericos.pasMin,vitaisNumericos.padMin,vitaisNumericos.pasMax,vitaisNumericos.padMax)||s.pa}>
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
        </ControleCard>

        <ControleCard titulo="Temperatura" icone={<Thermometer size={18}/>} tom="azul" resumo={[(s as typeof s & {tempStatus?:string}).tempStatus?.replace(/^Normotermia$/, "Afebril"),s.temp && s.temp+' °C'].filter(Boolean).join(' · ')}><div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] gap-1"><SelectInput value={(s as typeof s & {tempStatus?:string}).tempStatus==='Subfebril'?'Subfebril':s.febreSim?'Febre':s.hipotermiaSim?'Hipotermia':(s as any).temperaturaConfirmada?'Afebril':''} onChange={v=>set({tempStatus:v,febreSim:v==='Febre',hipotermiaSim:v==='Hipotermia',temperaturaConfirmada:!!v} as any)} placeholder="Selecione..." options={['Afebril','Subfebril','Febre','Hipotermia']} /><TextInput type="number" step="0.1" aria-label="Temperatura em graus Celsius" value={s.temp} onChange={temp=>set({temp})} placeholder="°C" /></div></ControleCard>

        <ControleCard titulo="Saturação de O₂" icone={<Activity size={18}/>} tom="azul" resumo={faixaVital(vitaisNumericos.spo2Min,vitaisNumericos.spo2Max,'%')||(s.spo2?s.spo2+' %':s.spo2Status||'')}>
          <div className="mt-2 space-y-1">
            <Field label="Classificação">
              <SelectInput value={(s as any).spo2Status||''} onChange={spo2Status=>set({spo2Status} as any)} placeholder="Selecione..." options={['Adequada','Hipoxemia leve','Hipoxemia moderada','Hipoxemia grave']} />
            </Field>
            <div className="grid grid-cols-2 gap-1">
              <TextInput type="number" min={0} max={100} value={vitaisNumericos.spo2Min||''} onChange={spo2Min=>set({spo2Min} as any)} placeholder="Mín. %" aria-label="Saturação mínima" />
              <TextInput type="number" min={0} max={100} value={vitaisNumericos.spo2Max||''} onChange={spo2Max=>set({spo2Max,spo2:spo2Max} as any)} placeholder="Máx. %" aria-label="Saturação máxima" />
            </div>
          </div>
        </ControleCard>

        <ControleCard titulo="Glicemia" icone={<Droplets size={18}/>} tom="azul" resumo={pediatria?(faixaVital(vitaisNumericos.glicemiaMin,vitaisNumericos.glicemiaMax,'mg/dL')||(s.glicemiaValor?s.glicemiaValor+' mg/dL':s.confirmacoes?.glicemia?s.glicemia:'')):glicemiaAtual.label}>
          <div className="mt-2 space-y-1">
            {pediatria&&<Field label="Classificação">
              <SelectInput
                value={s.glicemia && (s.confirmacoes?.glicemia || s.glicemia !== 'Euglicêmico' && s.glicemia !== 'Euglicêmica' || !!s.glicemiaValor) ? gendered(s.glicemia) : ''}
                onChange={(glicemia) => set({ glicemia,confirmacoes:{...s.confirmacoes,glicemia:true} } as any)}
                placeholder="Selecione..."
                options={glicOptions.filter(x=>x!=='Sem registro de glicemias')}
              />
            </Field>}
            {pediatria?<div className="grid grid-cols-2 gap-1">
              <TextInput type="number" value={vitaisNumericos.glicemiaMin||''} onChange={glicemiaMin=>set({glicemiaMin} as any)} placeholder="Mín. mg/dL" aria-label="Glicemia mínima" />
              <TextInput type="number" value={vitaisNumericos.glicemiaMax||s.glicemiaValor||''} onChange={glicemiaMax=>set({glicemiaMax,glicemiaValor:glicemiaMax} as any)} placeholder="Máx. mg/dL" aria-label="Glicemia máxima" />
            </div>:<ControleGlicemiaIntegrada s={s} update={update} setor={setor} numero={numero} hoje={hoje} foto={<FotosSinaisVitais s={s} update={update} confirmarSalvamento={confirmarSalvamento} hoje={hoje} numero={numero} setor={setor} tipo="glicemia" enfermariaLegada={enfermariaLegada} compacto/>}/>}
            {!pediatria&&setor==='Enfermaria'&&<details className="rounded border bg-card p-2"><summary className="cursor-pointer font-semibold">Revisão glicêmica</summary><RevisaoGlicemiaIntegrada s={s} update={update} setor={setor} numero={numero} turno="enfermaria" hoje={hoje} enfermariaLegada={enfermariaLegada}/></details>}
          </div>
        </ControleCard>

        {setor==='Enfermaria'?<><ControleCard titulo="Funções de eliminações" icone={<Droplets size={18}/>} tom="azul" resumo={linhasEliminacoesP6(s).join(' · ')}><FuncoesEliminacoesP6 s={s} onChange={v=>update(st=>alterarEliminacoesP6(st,v))} onDetalhe={set}/></ControleCard><ControleCard titulo="Balanço hídrico" icone={<Droplets size={18}/>} tom="azul" resumo={s.balanco?s.balanco+' mL':''}><Field label="Balanço hídrico (mL)"><TextInput value={s.balanco} onChange={balanco=>set({balanco})}/></Field></ControleCard></>:<ControleCard titulo="Diurese e balanço hídrico" icone={<Droplets size={18}/>} tom="azul" resumo={[s.svdDebito?'Diurese: '+s.svdDebito+' mL':'',s.balanco?'BH: '+s.balanco+' mL':''].filter(Boolean).join(' · ')}><IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="diurese" /></ControleCard>}

        {infusoesDva.length>0&&<div className="rounded border border-border p-2 text-xs"><strong>Infusões de DVA</strong>
          <ul className="mt-1">{infusoesDva.map(d=><li key={d.id}>{d.nome}: {d.vazao} mL/h</li>)}</ul>
        </div>}
        <ControleCard titulo="Hemodiálise" icone={<Droplets size={18}/>} tom="azul" resumo={s.hdSim ? (s.hdTxt || "Sim") : ""}><div className="p6-hd-control"><YesNo label="Hemodiálise" semResposta={!s.hdSim&&!s.confirmacoes?.hd} onClear={()=>set({hdSim:false,confirmacoes:{...s.confirmacoes,hd:false}})} pending={!s.confirmacoes?.hd} value={s.hdSim} onChange={(hdSim)=>set({hdSim,confirmacoes:{...s.confirmacoes,hd:true}} as any)}><div className="grid grid-cols-2 gap-2"><Field label="Perdas / UF (mL)"><TextInput aria-label="Hemodiálise" value={s.hdTxt} onChange={(hdTxt)=>set({hdTxt})} placeholder="Valor em mL" /></Field><Field label="Data da hemodiálise"><TextInput type="date" value={s.p6Integracoes?.hdData||""} onChange={hdData=>update(atual=>({...atual,p6Integracoes:{...atual.p6Integracoes,hdData}}))} /></Field></div><Field label="Situação da sessão de hemodiálise"><SelectInput value={s.p6Integracoes?.hdStatus||""} options={["Programada","Realizando","Realizada"]} placeholder="Selecione..." onChange={hdStatus=>update(atual=>({...atual,p6Integracoes:{...atual.p6Integracoes,hdStatus}}))} /></Field></YesNo></div></ControleCard>
        {setor!=='Enfermaria'&&(<ControleCard titulo="Evacuações" icone={<Activity size={18}/>} tom="azul" resumo={s.evac === "sim" ? "Sim" : s.evac === "nao" ? "Não" : ""}>
        <Segmented
          label="Evacuações"
          pending={!s.confirmacoes?.evac}
          value={s.evac}
          onChange={(evac) => set({ evac,confirmacoes:{...s.confirmacoes,evac:!!evac}} as any)}
          options={[
            { value: '', label: '—' },
            { value: 'sim', label: 'Sim' },
            { value: 'nao', label: 'Não' },
          ]}
        />
        {s.evac === 'sim' && (
          <SubBox className="p6-evacuacao-linha">
            <Field label="Aspecto">
              <SelectInput
                value={s.evacAspecto}
                onChange={(evacAspecto) => set({ evacAspecto })}
                options={['Normais', 'Diarreicas', 'Sanguinolentas']}
              />
            </Field>
            <Field label="Data da evacuação">
              <TextInput type="date" value={s.p6Integracoes?.evacData||''} onChange={evacData=>set({p6Integracoes:{...s.p6Integracoes,evacData}})} />
            </Field>
          </SubBox>
        )}
        {s.evac === 'nao' && (
          <SubBox className="p6-evacuacao-linha p6-evacuacao-sem">
            <Field label="Último registro">
              <TextInput type="date" value={s.evacUltima} onChange={(evacUltima) => set({ evacUltima })} />
            </Field>
          </SubBox>
        )}
        </ControleCard>)}
        <ControleCard titulo="Dispositivos" icone={<Droplets size={18}/>} tom="azul" className="p6-controle-dispositivos"
          resumo={dispositivos.length ? `${dispositivos.length} ${dispositivos.length===1?'ativo':'ativos'}` : 'Nenhum dispositivo ativo'}>
          <div className="p6-controle-dispositivos-grade">
            {dispositivos.map(d=>{
              const titulo=rotuloDispositivoControleP6(d.nome,d.local)
              const comDebito=dispositivoComDebitoP6(d.nome)
              const volume=medidaControleP6(d.debito)
              const intervalo=d.debitoHoras?.trim()??''
              const horas=medidaControleP6(intervalo,Number.MIN_VALUE)
              const periodos=horas&&!PERIODOS_DEBITO.some(p=>p.value===intervalo)
                ? [...PERIODOS_DEBITO,{value:intervalo,label:horas+' h (registrado)'}]
                : PERIODOS_DEBITO
              return <article key={d.id} className="min-w-0 space-y-2 rounded-lg border border-border bg-card p-2">
                <h3 className="text-sm font-semibold text-foreground">{titulo}</h3>
                {comDebito&&<>
                  <p className="text-xs text-muted-foreground">
                    {volume ? volume+' mL'+(horas?' em '+horas+' h':'') : 'Débito não informado'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Débito (mL)" optional>
                      <TextInput aria-label={titulo+' — débito (mL)'} type="number" min={0} step="any"
                        value={d.debito??''} onChange={debito=>update(atual=>atualizarDebitoDispositivoP6(atual,d.id,{debito}))}/>
                    </Field>
                    <Field label="Intervalo (h)" optional>
                      <SelectInput aria-label={titulo+' — intervalo (h)'} value={horas?intervalo:''} placeholder="Selecionar"
                        options={periodos} onChange={debitoHoras=>update(atual=>atualizarDebitoDispositivoP6(atual,d.id,{debitoHoras}))}/>
                    </Field>
                  </div>
                </>}
              </article>
            })}
          </div>
        </ControleCard>
       </div></div>
    </Section>
  )
}




