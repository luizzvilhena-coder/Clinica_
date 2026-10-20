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
const VITAIS:{key:VitalKey;label:string;unit:string;principal?:boolean}[]=[{key:'diurese',label:'Diurese por intervalo',unit:'mL',principal:true},{key:'fc',label:'Frequência cardíaca',unit:'bpm',principal:true},{key:'pa',label:'Pressão arterial',unit:'mmHg',principal:true},{key:'fr',label:'Frequência respiratória',unit:'irpm'},{key:'spo2',label:'SpO₂',unit:'%'},{key:'temp',label:'Temperatura',unit:'°C'},{key:'glicemia',label:'Glicemia',unit:'mg/dL'}]
type PontoVital={label:string;valor:number;pas?:number;pad?:number}
function leituras(snapshot:ControleSnapshotP6,key:VitalKey):LeituraControleP6[]|LeituraPressaoP6[]{return key==='diurese'?snapshot.diureseAfericoes||[]:key==='fc'?snapshot.fcAfericoes||[]:key==='fr'?snapshot.frAfericoes||[]:key==='spo2'?snapshot.spo2Afericoes||[]:key==='temp'?snapshot.tempAfericoes||[]:key==='glicemia'?snapshot.glicemiaAfericoes||[]:snapshot.paAfericoes||[]}
function serieVital(snapshots:ControleSnapshotP6[],key:VitalKey):PontoVital[]{return snapshots.flatMap(snapshot=>{const readings=leituras(snapshot,key);return readings.map((reading,index)=>{const data=snapshot.data?.slice(5).split('-').reverse().join('/')||'Foto';const hora='hora' in reading?reading.hora:'';const label=hora?`${data} ${hora}`:`${data}${readings.length>1?' · '+(index+1):' · foto'}`;return key==='pa'?{label,valor:(reading as LeituraPressaoP6).pas,pas:(reading as LeituraPressaoP6).pas,pad:(reading as LeituraPressaoP6).pad}:{label,valor:(reading as LeituraControleP6).valor}})}).slice(-48)}
function displayRange(snapshot:ControleSnapshotP6,key:VitalKey){const readings=leituras(snapshot,key);if(!readings.length)return '—';if(key==='pa'){const pa=readings as LeituraPressaoP6[];const pas=pa.map(x=>x.pas),pad=pa.map(x=>x.pad);return `${Math.min(...pas)}–${Math.max(...pas)}/${Math.min(...pad)}–${Math.max(...pad)}`}const values=(readings as LeituraControleP6[]).map(x=>x.valor);return Math.min(...values)===Math.max(...values)?String(values[0]):`${Math.min(...values)}–${Math.max(...values)}`}
function GraficoVital({snapshots,metric}:{snapshots:ControleSnapshotP6[];metric:VitalKey}){const pontos=serieVital(snapshots,metric);if(!pontos.length)return <div className="flex min-h-28 items-center justify-center rounded-lg border border-dashed px-3 text-center text-[11px] text-muted-foreground">Envie e confirme uma foto de controles para preencher este gráfico.</div>;const values=pontos.flatMap(p=>metric==='pa'?[p.pas||0,p.pad||0]:[p.valor]);const min=Math.min(...values),max=Math.max(...values),span=max-min||1;const width=340,height=144,left=24,right=10,top=14,bottom=30,xAt=(i:number)=>left+(pontos.length===1?(width-left-right)/2:i*(width-left-right)/(pontos.length-1)),yAt=(v:number)=>top+(max-v)*(height-top-bottom)/span;const path=(key:'valor'|'pas'|'pad')=>pontos.map((p,i)=>`${i?'L':'M'}${xAt(i)},${yAt((p[key]??0))}`).join(' ');const labelEvery=Math.max(1,Math.ceil(pontos.length/6));return <div className="rounded-lg border bg-background p-1.5"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${VITAIS.find(x=>x.key===metric)?.label} oscilações nas últimas fotos confirmadas`} className="h-32 w-full"><title>{VITAIS.find(x=>x.key===metric)?.label} — cada ponto é uma aferição reconhecida na foto</title>{[0,1,2].map(i=>{const y=top+i*(height-top-bottom)/2;return <line key={i} x1={left} x2={width-right} y1={y} y2={y} stroke="currentColor" opacity=".13" strokeDasharray="3 4"/>})}{metric==='pa'?<><path d={path('pas')} fill="none" stroke="#0e8278" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/><path d={path('pad')} fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>{pontos.map((p,i)=><g key={i}><circle cx={xAt(i)} cy={yAt(p.pas||0)} r="2.5" fill="#0e8278"/><circle cx={xAt(i)} cy={yAt(p.pad||0)} r="2.2" fill="#3b82f6"/></g>)}</>:<><path d={path('valor')} fill="none" stroke="#0e8278" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>{pontos.map((p,i)=><circle key={i} cx={xAt(i)} cy={yAt(p.valor)} r="2.6" fill="#0e8278"/>)}</>}{pontos.map((p,i)=>(i%labelEvery===0||i===pontos.length-1)?<text key={i} x={xAt(i)} y={height-6} textAnchor="middle" fontSize="8" fill="currentColor" opacity=".75">{p.label.slice(-8)}</text>:null)}</svg><div className="flex items-center justify-between gap-2 px-2 pb-1 text-[9px] text-muted-foreground"><span>{min}–{max} {VITAIS.find(x=>x.key===metric)?.unit}</span>{metric==='pa'&&<span className="flex gap-3"><span className="text-teal-700">● PAS</span><span className="text-blue-600">● PAD</span></span>}</div></div>}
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
  return (
    <Section index={2} title="Controles Clínicos"><FotoClinica tipo="controles" s={s} set={set} update={update} hoje={hoje}/>
      {(premium||previewBuild)&&<div className="mt-3 flex flex-wrap items-center gap-2"><label className="text-xs font-semibold" htmlFor={`origem-controles-${numero}`}>Comparar controles:</label><select id={`origem-controles-${numero}`} value={origem} onChange={e=>setOrigem(e.target.value as 'fotos'|'plantoes')} className="h-8 rounded-md border border-emerald-600/50 bg-emerald-600/10 px-2 text-xs font-semibold"><option value="fotos">Fotos dos controles</option><option value="plantoes">Outros plantões salvos</option></select></div>}
      {!(premium||previewBuild)&&<HistoricoControlesP6 snapshots={s.p6ControlesHistorico||[]} tipo="fotos"/>}
      {(premium||previewBuild)&&origem==='fotos'&&<HistoricoControlesP6 snapshots={s.p6ControlesHistorico||[]} tipo="fotos"/>}
      {(premium||previewBuild)&&origem==='plantoes'&&(carregandoPlantoes?<p className="mt-2 text-xs text-muted-foreground">Carregando controles dos outros plantões…</p>:erroPlantoes?<p role="alert" className="mt-2 text-xs text-destructive">{erroPlantoes}</p>:<HistoricoControlesP6 snapshots={controlesPlantoes} tipo="plantoes"/>)}
      <div className="p6-vitals-form grid grid-cols-2 gap-1.5 items-start sm:grid-cols-3 lg:grid-cols-5 [&>*]:min-w-0">
        <Field label="Freq. cardíaca">
          <SelectInput
            value={gendered(s.fc)}
            onChange={(fc) => set({ fc,fcManual:true })}
            options={['Normocárdico', 'Taquicárdico', 'Bradicárdico', 'Picos taquicárdicos', 'Picos bradicárdicos'].map(gendered)}
          />
        </Field>
        <Field label="Pressão arterial">
          <SelectInput
            value={gendered(s.pa)}
            onChange={(pa) => set({ pa,paManual:true })}
            options={['Normotenso', 'Hipotenso', 'Hipertenso', 'Picos hipotensivos', 'Picos hipertensivos', 'Oscilante'].map(gendered)}
          />
        </Field>
        <Field label="Temperatura"><div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] gap-1"><SelectInput value={s.febreSim?'Febre':s.hipotermiaSim?'Hipotermia':'Normotermia'} onChange={v=>set({febreSim:v==='Febre',hipotermiaSim:v==='Hipotermia'})} options={['Normotermia','Febre','Hipotermia']} /><TextInput type="number" step="0.1" aria-label="Temperatura em graus Celsius" value={s.temp} onChange={temp=>set({temp})} placeholder="°C" /></div></Field>
        <Field label="Frequência respiratória"><TextInput type="number" value={s.fr} onChange={fr=>set({fr})} placeholder="irpm" /></Field>
        <Field label="SpO₂"><TextInput type="number" value={s.spo2} onChange={spo2=>set({spo2})} placeholder="%" /></Field>
      </div>

      {(s.fcManual||s.paManual)&&<button type="button" className="text-xs underline" onClick={()=>set({fcManual:false,paManual:false})}>Permitir atualização automática na próxima foto</button>}
      <IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="diurese" />
      <YesNo label="Hemodiálise" value={s.hdSim} onChange={(hdSim)=>set({hdSim})}><div className="grid grid-cols-2 gap-2"><Field label="Perdas / UF (mL)"><TextInput aria-label="Hemodiálise" value={s.hdTxt} onChange={(hdTxt)=>set({hdTxt})} placeholder="Valor em mL" /></Field><Field label="Data da hemodiálise"><TextInput type="date" value={s.p6Integracoes?.hdData||""} onChange={hdData=>set({p6Integracoes:{...s.p6Integracoes,hdData}})} /></Field></div>{s.p6Integracoes?.hdData===hoje&&<Field label="Situação da hemodiálise hoje"><SelectInput value={s.p6Integracoes?.hdStatus||""} options={["Programada","Realizando","Realizada"]} placeholder="Selecione..." onChange={hdStatus=>set({p6Integracoes:{...s.p6Integracoes,hdStatus}})} /></Field>}</YesNo>

      <div className="grid grid-cols-3 items-start gap-1.5 [&>*]:min-w-0">
        <Field label="Glicemia">
          <SelectInput
            value={gendered(s.glicemia)}
            onChange={(glicemia) => set({ glicemia })}
            options={glicOptions}
          />
        </Field>
        <Field label="Valor máx (mg/dL)">
          <TextInput value={s.glicemiaValor} onChange={(glicemiaValor) => set({ glicemiaValor })} placeholder="Ex: 180" />
        </Field>
        <div className="min-w-0">
        <Segmented
          label="Evacuações"
          value={s.evac}
          onChange={(evac) => set({ evac })}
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

