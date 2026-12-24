'use client'

import { useState } from 'react'
import {camposPrincipaisVmP6} from '@/lib/campos-principais-vm-p6'
import { Activity, Clock, Plus, RotateCcw, Save } from 'lucide-react'
import {CAMPOS_PARAMETROS_VM,PARAMETROS_VM_VAZIOS,sincroniaAtualVm,textoSincroniaVm} from '@/lib/revisao-ventilatoria'
import { MODOS_VM_P6 } from '@/lib/uti'
import type { SectionProps } from '../types'
import './ventilador-p6-desktop.css'

type Params = NonNullable<SectionProps['s']['vmParametrosP6']>
type ParamKey = keyof Params
type Snapshot = NonNullable<SectionProps['s']['vmHistoricoP6']>[number]

const EMPTY=PARAMETROS_VM_VAZIOS
const FIELDS=CAMPOS_PARAMETROS_VM
const dateTime = () => {const now=new Date();return {data:[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-'),hora:now.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),criadoEm:now.getTime()}}
const numeric = (value:string) => {const parsed=Number(value.trim().replace(',','.'));return Number.isFinite(parsed)&&value.trim()?parsed:null}
const ordenar = (items:Snapshot[]) => items.slice().sort((a,b)=>(a.criadoEm??Date.parse(`${a.data}T${a.hora||'00:00'}:00`))-(b.criadoEm??Date.parse(`${b.data}T${b.hora||'00:00'}:00`)))
const dataHora = (item:Snapshot) => `${item.data.split('-').reverse().join('/')} ${item.hora}`

function MiniVentilator({mode,params}:{mode:string;params:Params}) {
  const ps=params.pressaoSuporte||params.pressaoInspiratoria
  const values=[['FiO₂',params.fio2,'%'],['PEEP',params.peep,'cmH₂O'],['PS / Pinsp',ps,'cmH₂O'],['FR total',params.frequencia,'irpm'],['Volume corrente',params.volumeCorrente,'mL'],['Volume minuto',params.volumeMinuto,'L/min']]
  return <div className="rounded-xl border border-emerald-900/50 bg-[#081c1b] p-3 text-emerald-50 shadow-inner">
    <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-widest text-emerald-300"><span className="flex items-center gap-1.5"><Activity size={13}/> Ventilador · monitor</span><span className="rounded-full bg-emerald-900/70 px-2.5 py-1 text-xs tracking-normal text-emerald-200">{mode||'—'}</span></div>
    <div className="grid grid-cols-[1.05fr_1fr] gap-2">
      <div className="rounded-lg border border-emerald-300/20 bg-[#0b2724] p-2"><div className="mb-1 text-[9px] font-semibold uppercase text-emerald-200/80">Curva · respiração</div><svg viewBox="0 0 220 72" role="img" aria-label="Curva respiratória ilustrativa" className="h-[92px] w-full"><path d="M8 56H212M8 36H212M8 16H212" stroke="#244446" strokeWidth="1" strokeDasharray="3 4"/><path d="M8 49h20l9-2 5-29 7 4 6 27 15 0 8-2 4-26 7 5 5 23 14 0 9-2 5-28 7 6 5 24h14l10-2 5-24 7 4 5 22h18" fill="none" stroke="#45ddb0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
      <div className="grid grid-cols-2 gap-1.5">{values.map(([label,value,unit])=><div key={label} className="min-w-0 rounded-lg bg-[#10322e] px-2 py-1.5"><div className="truncate text-[9px] text-emerald-200/75">{label}</div><div className="truncate text-sm font-bold tabular-nums">{value||'—'}{value?<span className="ml-1 text-[10px] font-medium text-emerald-200/70">{unit}</span>:''}</div></div>)}</div>
    </div>
    <p className="mt-2 text-[10px] leading-relaxed text-emerald-100/65">Tela demonstrativa para registro; não recebe dados diretamente do equipamento.</p>
  </div>
}

function TrendChart({snapshots,metric}:{snapshots:Snapshot[];metric:ParamKey}) {
  const entries=snapshots.map(s=>({label:`${s.data.slice(5).split('-').reverse().join('/')} ${s.hora}`,value:numeric(s.parametros[metric]||'')})).filter(x=>x.value!==null) as {label:string;value:number}[]
  if(entries.length<2)return <div className="flex h-36 items-center justify-center rounded-lg border border-dashed px-4 text-center text-xs text-muted-foreground">Salve mais um registro com {FIELDS.find(f=>f.key===metric)?.label} preenchida para comparar.</div>
  const values=entries.map(x=>x.value),min=Math.min(...values),max=Math.max(...values),span=max-min||1
  const points=entries.map((x,i)=>({x:18+i*(284/(entries.length-1)),y:102-((x.value-min)/span)*72,...x})),line=points.map(p=>`${p.x},${p.y}`).join(' ')
  return <div className="rounded-lg border bg-background p-2"><svg viewBox="0 0 320 132" role="img" aria-label={`Gráfico de ${FIELDS.find(f=>f.key===metric)?.label} nos últimos registros`} className="h-36 w-full">{[25,61,97].map(y=><line key={y} x1="18" x2="302" y1={y} y2={y} stroke="currentColor" opacity=".13" strokeDasharray="3 4"/>)}<polyline points={line} fill="none" stroke="#0e8278" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>{points.map((p,i)=><g key={i}><circle cx={p.x} cy={p.y} r="4" fill="#0e8278" stroke="white" strokeWidth="2"/><text x={p.x} y="122" textAnchor="middle" fontSize="8" fill="currentColor" opacity=".7">{p.label.slice(-5)}</text><text x={p.x} y={p.y-9} textAnchor="middle" fontSize="9" fill="currentColor">{p.value}</text></g>)}</svg></div>
}


// Tendências a partir dos registros reais; não preenche datas ou parâmetros ausentes.
export function GraficoVentilacaoP6({historico}:{historico:Snapshot[]}) {
  const [metrica,setMetrica]=useState<ParamKey>('fio2')
  const itens=ordenar(historico)
  const metadados=FIELDS.find(f=>f.key===metrica)
  return <div className="space-y-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong className="text-xs">Evolução ventilatória por data e horário</strong>
      <select aria-label="Selecionar parâmetro ventilatório" value={metrica} onChange={e=>setMetrica(e.target.value as ParamKey)} className="max-w-full rounded border bg-background p-1.5 text-xs">{FIELDS.filter(f=>f.graph).map(f=><option key={f.key} value={f.key}>{f.label} ({f.unit})</option>)}</select>
    </div>
    <TrendChart snapshots={itens} metric={metrica}/>
    <p className="text-[10px] text-muted-foreground">Parâmetro: {metadados?.label} ({metadados?.unit}). Cada ponto representa um registro salvo; as datas e os modos constam abaixo.</p>
    <div className="max-h-52 overflow-auto rounded border">
      <table className="w-full min-w-[460px] text-left text-[11px]"><thead className="sticky top-0 bg-muted"><tr><th className="p-1.5">Data / hora</th><th className="p-1.5">Modo</th><th className="p-1.5">FiO₂ %</th><th className="p-1.5">PS</th><th className="p-1.5">PEEP</th><th className="p-1.5">PIP</th><th className="p-1.5">Pinsp</th></tr></thead><tbody>{itens.map((x,i)=><tr key={x.id+'-'+i} className="border-t"><td className="p-1.5 whitespace-nowrap">{dataHora(x)}</td><td className="p-1.5">{x.modo||'—'}</td><td className="p-1.5">{x.parametros.fio2||'—'}</td><td className="p-1.5">{x.parametros.pressaoSuporte||'—'}</td><td className="p-1.5">{x.parametros.peep||'—'}</td><td className="p-1.5">{x.parametros.pressaoPico||'—'}</td><td className="p-1.5">{x.parametros.pressaoInspiratoria||'—'}</td></tr>)}</tbody></table>
    </div>
    {!itens.length&&<p className="text-xs text-muted-foreground">Nenhum registro ventilatório salvo ainda.</p>}
  </div>
}

export function VentiladorP6({s,set,update,hoje}:SectionProps) {
  const [aba,setAba]=useState<'ajuste'|'historico'|'comparacao'>('ajuste')
  const [outros,setOutros]=useState(false),[aviso,setAviso]=useState('')
  const [seletorParametros,setSeletorParametros]=useState(false)
  const [adicionais,setAdicionais]=useState<ParamKey[]>([])
  const principais=camposPrincipaisVmP6(s.vmModo)
  const [grafico,setGrafico]=useState<ParamKey>('fio2')
  const params={...EMPTY,...(s.vmParametrosP6||{})}
  const camposAdicionais=FIELDS.filter(f=>!principais.includes(f.key))
  const visiveis=camposAdicionais.filter(f=>adicionais.includes(f.key)||!!params[f.key]?.trim())
  function campoParametro(f:(typeof FIELDS)[number],principal=false){
    return <label key={f.key} className={principal?'p6-vm-parametro-principal text-xs font-semibold':'text-xs font-semibold'}>
      {principal&&f.key==='frequencia'
        ?<><span className="p6-vm-esconder-no-pc">{f.label} ({f.unit})</span><span className="p6-vm-so-pc">FR total (rpm)</span></>
        :<span>{f.label}{f.unit?` (${f.unit})`:''}</span>}
      <input aria-label={f.label} inputMode={!principal&&f.texto?'text':'decimal'} value={params[f.key]||''}
        onChange={e=>set({vmParametrosP6:{...params,[f.key]:e.target.value}})} className="mt-1 h-10 w-full rounded border bg-background px-2"/>
    </label>
  }
  const observacoes=<label className="col-span-2 text-xs font-semibold sm:col-span-3">Observações livres<textarea rows={2} value={s.vmParams} onChange={e=>set({vmParams:e.target.value})} className="mt-1 w-full rounded border bg-background p-2"/></label>
  const snapshots=ordenar(s.vmHistoricoP6||[]),latest=snapshots.at(-1),previous=snapshots.at(-2)
  const sincronia=sincroniaAtualVm(s)
  const temDados=!!(s.vmModo.trim()||s.vmParams?.trim()||sincronia.estado!=='nao-informado'||FIELDS.some(f=>params[f.key]?.trim()))
  const saveSnapshot=()=>{
    if(!temDados){
      setAviso('Preencha pelo menos um campo para salvar a configuração.')
      return
    }
    setAviso('')
    const stamp=dateTime()
    const item:Snapshot={
      id:String(stamp.criadoEm),data:stamp.data||hoje,hora:stamp.hora,criadoEm:stamp.criadoEm,
      origem:'manual',modo:s.vmModo,parametros:params,observacoes:s.vmParams||'',sincronia
    }
    update(st=>({...st,vmHistoricoP6:[...(st.vmHistoricoP6||[]),item].slice(-30)}))
    setAba('historico')
  }
  const recoverLatest=()=>{if(!latest)return;set({vmModo:latest.modo,vmParametrosP6:{...EMPTY,...latest.parametros},vmParams:latest.observacoes});setAba('ajuste')}
  const changes=latest&&previous?FIELDS.flatMap(f=>{const oldValue=previous.parametros[f.key]||'',newValue=latest.parametros[f.key]||'';return oldValue!==newValue&&newValue?[[f.label,oldValue||'—',newValue,f.unit] as const]:[]}):[]
  const modeChanged=!!latest?.modo&&!!previous?.modo&&latest.modo!==previous.modo

  return <div className="rounded-xl border border-emerald-700/20 bg-emerald-50/50 p-2.5 dark:bg-emerald-950/15 sm:p-3">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex gap-1 rounded-lg border bg-card p-1" role="tablist" aria-label="Áreas do ventilador">{([{id:'ajuste',label:'Ajustes'},{id:'historico',label:`Salvos (${snapshots.length})`},{id:'comparacao',label:'Comparar'}] as const).map(tab=><button key={tab.id} type="button" role="tab" aria-selected={aba===tab.id} onClick={()=>setAba(tab.id)} className={`rounded-md px-2 py-1.5 text-[11px] font-semibold sm:px-2.5 sm:text-xs ${aba===tab.id?'bg-primary text-primary-foreground':'text-muted-foreground hover:bg-muted'}`}>{tab.id==='historico'&&<Clock aria-hidden="true" className="p6-historico-icone"/>}{tab.label}</button>)}</div></div>

    {aba==='ajuste'&&<div className="p6-vm-ajuste space-y-2.5">
      <div className="p6-vm-modo-parametros grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:items-start">
        <label className="p6-vm-modo flex min-w-0 flex-col gap-1 text-xs font-semibold">Modo<select value={s.vmModo} onChange={e=>{set({vmModo:e.target.value});setOutros(false);setSeletorParametros(false);setAviso('')}} className="h-10 min-w-0 rounded-md border bg-background px-2 text-sm"><option value="">Não informado</option>{MODOS_VM_P6.map(mode=><option key={mode}>{mode}</option>)}</select></label>
        <div className="p6-vm-campos min-w-0">
          <div className="p6-vm-parametros-rolagem">
            <div className="p6-vm-parametros-linha grid grid-cols-2 gap-3 sm:grid-cols-3">{FIELDS.filter(f=>principais.includes(f.key)).map(f=>campoParametro(f,true))}</div>
          </div>
          <div className="p6-vm-esconder-no-pc">
            <button type="button" aria-expanded={outros} className="mt-3 rounded border px-3 py-2 text-xs font-semibold" onClick={()=>setOutros(v=>!v)}>{outros?'Ocultar outros':'Adicionar outros'}</button>
            {outros&&<div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{camposAdicionais.map(f=>campoParametro(f))}{observacoes}</div>}
          </div>
        </div>
      </div>
      {(seletorParametros||visiveis.length>0)&&<div className="p6-vm-so-pc">
        <div className="space-y-3 rounded-md border bg-card p-3">
          {seletorParametros&&<label className="flex flex-col gap-1 text-xs font-semibold">
            Escolher parâmetro ventilatório
            <select value="" onChange={e=>{const campo=camposAdicionais.find(f=>f.key===e.target.value);if(campo)setAdicionais(atual=>[...atual,campo.key])}} className="h-10 rounded border bg-background px-2">
              <option value="">Selecione um parâmetro</option>
              {camposAdicionais.filter(f=>!visiveis.includes(f)).map(f=><option key={f.key} value={f.key}>{f.label}{f.unit?` (${f.unit})`:''}</option>)}
            </select>
          </label>}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {visiveis.map(f=>campoParametro(f))}
            {seletorParametros&&observacoes}
          </div>
        </div>
      </div>}
      <p className="text-[10px] text-muted-foreground">Ventilador compartilhado: os mesmos parâmetros aparecem para medicina e fisioterapia.</p>
      <div className="p6-vm-salvar-config flex flex-wrap items-center justify-end gap-2" data-p6-acoes="campo">
        <span className="p6-vm-so-pc"><button type="button" aria-expanded={seletorParametros} onClick={()=>setSeletorParametros(v=>!v)} className="p6-vm-acao inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold" data-p6-acao="incluir"><Plus size={14}/> Adicionar parâmetros</button></span>
        <button type="button" onClick={saveSnapshot} className="p6-vm-acao inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground" data-p6-acao="principal"><Save size={14}/> Salvar configuração</button>
        <span className="order-first mr-auto text-[11px] text-muted-foreground">{snapshots.length} registros · até 30 configurações</span>
      </div>
      {aviso&&!temDados&&<p role="alert" className="text-xs">{aviso}</p>}
    </div>}

    {aba==='historico'&&<div className="space-y-2">{latest&&<div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-card px-3 py-2 text-xs"><span><b>Último registro:</b> {dataHora(latest)} · {latest.modo||'Modo não informado'}{latest.origem==='foto'?' · foto':''}</span><button type="button" onClick={recoverLatest} className="inline-flex items-center gap-1 rounded-md border px-2 py-1.5 font-semibold" data-p6-acao="principal"><RotateCcw size={13}/> Usar estes parâmetros</button></div>}{snapshots.length===0?<p className="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">Ainda não há parâmetros salvos. Preencha ou importe a foto e confirme.</p>:<ol className="space-y-2">{snapshots.slice().reverse().map((item,i)=><li key={item.id} className="rounded-lg border bg-card p-3"><div className="mb-2 flex items-center justify-between gap-2 text-xs"><b>{i===0?'Mais recente':'Registro '+(snapshots.length-i)}</b><span>{dataHora(item)} · {item.modo||'Modo não informado'}{item.origem==='foto'?' · foto':''}</span></div><div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">{FIELDS.filter(f=>item.parametros[f.key]).map(f=><span key={f.key}>{f.label}: <b>{item.parametros[f.key]} {f.unit}</b></span>)}</div>{item.sincronia&&<p className="mt-1 text-xs font-semibold">{textoSincroniaVm(item.sincronia)}</p>}{item.observacoes&&<p className="mt-1 text-xs text-muted-foreground">{item.observacoes}</p>}</li>)}</ol>}</div>}

    {aba==='comparacao'&&<div className="space-y-3">{!latest||!previous?<p className="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">Salve dois registros para gerar relatório e gráfico comparativo.</p>:<><div className="rounded-lg border bg-card p-3"><h3 className="mb-2 text-xs font-bold">Mudanças desde o registro anterior</h3><p className="mb-2 text-[11px] text-muted-foreground">{dataHora(previous)} → {dataHora(latest)}</p>{modeChanged&&<p className="mb-1 text-xs"><b>Modo:</b> {previous.modo} → <span className="font-bold text-primary">{latest.modo}</span></p>}{changes.length?<ul className="space-y-1 text-xs">{changes.map(([label,oldValue,newValue,unit])=><li key={label}><b>{label}:</b> {oldValue}{unit?` ${unit}`:''} → <span className="font-bold text-primary">{newValue}{unit?` ${unit}`:''}</span></li>)}</ul>:!modeChanged&&<p className="text-xs text-muted-foreground">Nenhum parâmetro preenchido mudou entre estes registros.</p>}{latest.observacoes!==previous.observacoes&&latest.observacoes&&<p className="mt-2 text-xs"><b>Observações:</b> {previous.observacoes||'—'} → {latest.observacoes}</p>}</div><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-bold">Tendência dos registros salvos</h3><select aria-label="Parâmetro do gráfico" value={grafico} onChange={e=>setGrafico(e.target.value as ParamKey)} className="h-8 rounded-md border bg-background px-2 text-xs">{FIELDS.filter(f=>f.graph).map(f=><option value={f.key} key={f.key}>{f.label} {f.unit?`(${f.unit})`:''}</option>)}</select></div><TrendChart snapshots={snapshots} metric={grafico}/><GraficoVentilacaoP6 historico={snapshots}/></>}</div>}
  </div>
}


