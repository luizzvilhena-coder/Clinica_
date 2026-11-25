'use client'

import {useState, type FormEvent} from 'react'
import type {ControleSnapshotP6, LeitoState} from '@/lib/uti'
import type {SectionProps} from './types'

type Campo = 'fc'|'pas'|'pad'|'fr'|'spo2'|'temp'|'glicemia'|'diurese'|'balanco'
type Draft = Record<Campo,string>
const vazio:Draft = {fc:'',pas:'',pad:'',fr:'',spo2:'',temp:'',glicemia:'',diurese:'',balanco:''}
const agora = () => new Date().toLocaleTimeString('pt-BR',{timeZone:'America/Belem',hour:'2-digit',minute:'2-digit',hour12:false})
const numero = (valor:string) => Number(valor.trim().replace(',','.'))
type ChaveLeitura = 'fcAfericoes'|'spo2Afericoes'|'glicemiaAfericoes'
const faixa = (registros:ControleSnapshotP6[],chave:ChaveLeitura) =>
  registros.flatMap(item=>item[chave]).map(item=>item.valor).filter(Number.isFinite)
const extremos = (valores:number[]) => valores.length
  ? [String(Math.min(...valores)),String(Math.max(...valores))] : null
const fmt = (valor:number) => String(valor).replace('.',',')

export function ControlesRapidos({s,update,hoje}:Pick<SectionProps,'s'|'update'|'hoje'>){
  const [draft,setDraft]=useState<Draft>(vazio)
  const [periodo,setPeriodo]=useState('')
  const [aviso,setAviso]=useState('')
  const alterar=(campo:Campo,valor:string)=>setDraft(anterior=>({...anterior,[campo]:valor}))
  const ultimos=(s.p6ControlesHistorico||[]).filter(item=>item.data===hoje).slice().sort((a,b)=>(b.criadoEm||0)-(a.criadoEm||0))
  const ultimo=ultimos[0]
  const ler=(campo:Campo,label:string,unidade:string)=><label className="min-w-0 text-xs font-semibold">{label}
    <span className="ml-1 text-[10px] font-normal text-muted-foreground">{unidade}</span>
    <input inputMode="decimal" value={draft[campo]} onChange={e=>alterar(campo,e.target.value)}
      aria-label={label} placeholder="—" className="mt-1 block h-11 w-full rounded-md border bg-background px-2 text-base tabular-nums" />
  </label>
  const salvar=(evento:FormEvent)=>{
    evento.preventDefault()
    const preenchidos=(Object.keys(draft) as Campo[]).filter(chave=>draft[chave].trim())
    if(!preenchidos.length){setAviso('Informe ao menos uma medida antes de registrar.');return}
    if((draft.pas.trim()&&!draft.pad.trim())||(!draft.pas.trim()&&draft.pad.trim())){
      setAviso('Para registrar PA, informe PAS e PAD.');return
    }
    if(preenchidos.some(chave=>!Number.isFinite(numero(draft[chave]))||(chave!=='balanco'&&numero(draft[chave])<0))
      ||(draft.spo2.trim()&&numero(draft.spo2)>100)
      ||(draft.diurese.trim()&&!periodo)){
      setAviso('Confira os valores e informe o período da diurese.');return
    }
    const hora=agora(),stamp=Date.now()
    const leitura=(chave:Campo)=>draft[chave].trim()?[{valor:numero(draft[chave]),hora}]:[]
    const item:ControleSnapshotP6={
      id:'manual-'+stamp,data:hoje,hora,criadoEm:stamp,
      fcAfericoes:leitura('fc'),
      paAfericoes:draft.pas.trim()?[{pas:numero(draft.pas),pad:numero(draft.pad),hora}]:[],
      frAfericoes:leitura('fr'),spo2Afericoes:leitura('spo2'),tempAfericoes:leitura('temp'),
      glicemiaAfericoes:leitura('glicemia'),diureseAfericoes:leitura('diurese'),
    }
    update(atual=>{
      const historico=[...(atual.p6ControlesHistorico||[]),item].slice(-120)
      const hojeRegistros=historico.filter(registro=>registro.data===hoje)
      const fc=extremos(faixa(hojeRegistros,'fcAfericoes'))
      const spo2=extremos(faixa(hojeRegistros,'spo2Afericoes'))
      const glicemia=extremos(faixa(hojeRegistros,'glicemiaAfericoes'))
      const pressao=hojeRegistros.flatMap(registro=>registro.paAfericoes).sort((a,b)=>a.pas-b.pas)
      const menorPa=pressao[0],maiorPa=pressao.at(-1)
      return {
        ...atual,p6ControlesHistorico:historico,
        ...(draft.fc.trim()&&fc?{fcMin:fc[0],fcMax:fc[1]}:{}),
        ...(draft.pas.trim()&&menorPa&&maiorPa?{pasMin:String(menorPa.pas),pasMax:String(maiorPa.pas),padMin:String(menorPa.pad),padMax:String(maiorPa.pad)}:{}),
        ...(draft.fr.trim()?{fr:fmt(numero(draft.fr))}:{}),
        ...(draft.spo2.trim()&&spo2?{spo2Min:spo2[0],spo2Max:spo2[1],spo2:fmt(numero(draft.spo2))}:{}),
        ...(draft.temp.trim()?{temp:fmt(numero(draft.temp))}:{}),
        ...(draft.glicemia.trim()&&glicemia?{glicemiaMin:glicemia[0],glicemiaMax:glicemia[1],glicemiaValor:fmt(numero(draft.glicemia))}:{}),
        ...(draft.diurese.trim()?{svdDebito:fmt(numero(draft.diurese)),p6Integracoes:{...atual.p6Integracoes,diureseHoras:periodo}}:{}),
        ...(draft.balanco.trim()?{balanco:fmt(numero(draft.balanco))}:{}),
      } satisfies LeitoState
    })
    setDraft({...vazio});setPeriodo('');setAviso('Aferição registrada às '+hora+'.')
  }
  return <section aria-label="Registro rápido de sinais vitais" className="rounded-xl border-2 border-sky-500/45 bg-sky-50/40 p-3 dark:bg-sky-950/20">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="text-sm font-extrabold">Registro rápido · controles e sinais vitais</h3>
        <p className="text-[11px] text-muted-foreground">Registre apenas o que foi medido. Cada registro recebe data e hora.</p></div>
      {ultimo&&<span className="rounded border bg-background px-2 py-1 text-[11px] font-semibold">Última aferição: {ultimo.hora}</span>}
    </div>
    <form onSubmit={salvar}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {ler('fc','FC','bpm')}
        <div className="col-span-2 grid grid-cols-2 gap-1 sm:col-span-1">{ler('pas','PAS','mmHg')}{ler('pad','PAD','mmHg')}</div>
        {ler('fr','FR','irpm')}{ler('spo2','SpO₂','%')}{ler('temp','Temperatura','°C')}{ler('glicemia','Glicemia','mg/dL')}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_120px_1fr]">
        {ler('diurese','Diurese','mL')}
        <label className="text-xs font-semibold">Período da DU<select value={periodo} onChange={e=>setPeriodo(e.target.value)}
          className="mt-1 block h-11 w-full rounded-md border bg-background px-2 text-sm"><option value="">—</option>{['6','12','24'].map(h=><option key={h} value={h}>{h} h</option>)}</select></label>
        <div className="col-span-2 sm:col-span-1">{ler('balanco','Balanço hídrico','mL (+/−)')}</div>
      </div>
      {aviso&&<p role="status" className="mt-2 text-xs font-semibold">{aviso}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="submit" className="rounded-md bg-sky-700 px-4 py-2 text-sm font-bold text-white">Registrar aferição</button>
        <button type="button" onClick={()=>{
          const hora=agora();update(atual=>({...atual,controlesRevisadosP6:{data:hoje,hora}}))
          setAviso('Revisão confirmada às '+hora+'; nenhuma medida foi criada.')
        }} className="rounded-md border bg-background px-3 py-2 text-xs font-semibold">Conferi sem nova aferição</button>
      </div>
    </form>
    {s.controlesRevisadosP6?.data===hoje&&<p className="mt-2 text-[11px] text-muted-foreground">Revisado hoje às {s.controlesRevisadosP6.hora}, sem criar medidas.</p>}
    {ultimo&&<p className="mt-2 text-[11px] text-muted-foreground">Último registro: {[
      ultimo.fcAfericoes.at(-1)&&'FC '+ultimo.fcAfericoes.at(-1)?.valor,
      ultimo.paAfericoes.at(-1)&&'PA '+ultimo.paAfericoes.at(-1)?.pas+'/'+ultimo.paAfericoes.at(-1)?.pad,
      ultimo.spo2Afericoes.at(-1)&&'SpO₂ '+ultimo.spo2Afericoes.at(-1)?.valor+'%',
      ultimo.tempAfericoes.at(-1)&&'T '+ultimo.tempAfericoes.at(-1)?.valor+'°C'
    ].filter(Boolean).join(' · ')||'DU/BH ou outros controles'}</p>}
  </section>
}
