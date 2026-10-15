'use client'
import { useState } from 'react'
import { currentLab, LAB_FIELDS, labTrend, previousLab } from '@/lib/lab-history'
import { calcTfg, hbBaixa, CULTURAS, PATOGENOS, resize, type LeitoState } from '@/lib/uti'
import { AutoCompleteInput, Checkbox, Field, Grid, Result, Section, SelectInput, TextArea, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'

type LabKey = 'plaquetas' | 'magnesio' | 'tp' | 'ttpa' | 'inr' | 'tgo' | 'tgp' | 'ureia' | 'sodio' | 'potassio'

const LABS: { k: LabKey; label: string }[] = [
  { k: 'plaquetas', label: 'Plaquetas' },
  { k: 'magnesio', label: 'Magnésio' },
  { k: 'tp', label: 'TP' },
  { k: 'ttpa', label: 'TTPA' },
  { k: 'inr', label: 'INR' },
  { k: 'tgo', label: 'TGO' },
  { k: 'tgp', label: 'TGP' },
  { k: 'ureia', label: 'Ureia' },
  { k: 'sodio', label: 'Sódio' },
  { k: 'potassio', label: 'Potássio' },
]

const GASO: { k: keyof LeitoState['gaso']; label: string }[] = [
  { k: 'ph', label: 'pH' },
  { k: 'pco2', label: 'pCO2' },
  { k: 'po2', label: 'pO2' },
  { k: 'hco3', label: 'HCO3' },
  { k: 'be', label: 'BE' },
]

const TC: { k: keyof LeitoState['tc']; label: string }[] = [
  { k: 'cranio', label: 'Crânio' },
  { k: 'torax', label: 'Tórax' },
  { k: 'abdomen', label: 'Abdômen' },
]

export function Laboratorio({ s, set, update }: SectionProps) {
  const tfg = calcTfg(s)
  const [dataColeta,setDataColeta] = useState(()=>new Date().toISOString().slice(0,10))
  const [mostrarHistorico,setMostrarHistorico] = useState(false)
  const [culturaSelecionada,setCulturaSelecionada] = useState<string>(CULTURAS[0])
  const [culturaAberta,setCulturaAberta] = useState(false)
  const valores=currentLab(s)
  const historico=s.labHistory||[]

  return (
    <Section index={3} title="Laboratório e imagens">
      <div className="space-y-2 rounded-md border border-border bg-card/50 p-2">
        <strong className="text-xs">Culturas · cadastro compacto</strong>
        <div className="flex items-center gap-2">
          <select aria-label="Selecionar cultura" className="min-w-0 flex-1 rounded border border-border bg-background p-2 text-xs" value={culturaSelecionada} onChange={e=>{setCulturaSelecionada(e.target.value);setCulturaAberta(true)}}>{CULTURAS.map(tipo=><option key={tipo} value={tipo}>{tipo}</option>)}</select>
          <button type="button" className="rounded bg-primary px-2 py-1.5 text-xs text-primary-foreground" onClick={()=>setCulturaAberta(true)}>+ Adicionar</button>
        </div>
        {culturaAberta&&(()=>{
          const cultura=s.culturas[culturaSelecionada]??{on:false,detalhe:'',data:'',sensibilidade:''}
          const patch=(p:Partial<typeof cultura>)=>update(st=>({...st,culturas:{...st.culturas,[culturaSelecionada]:{...cultura,...p}}}))
          return <div className="space-y-2 rounded border border-border bg-background p-2">
            <Field label="Data da coleta"><TextInput type="date" value={cultura.data} onChange={data=>patch({data})}/></Field>
            <Field label="Patógeno / resultado"><AutoCompleteInput value={cultura.detalhe} onChange={detalhe=>patch({detalhe})} options={PATOGENOS} placeholder="Patógeno / resultado"/></Field>
            <Field label="Sensibilidade"><TextInput value={cultura.sensibilidade||''} onChange={sensibilidade=>patch({sensibilidade})} placeholder="Antibiograma / sensibilidade"/></Field>
            <button type="button" className="rounded bg-primary px-3 py-1.5 text-xs text-primary-foreground" onClick={()=>{patch({on:true});setCulturaAberta(false)}}>Salvar cultura</button>
          </div>
        })()}
        <div className="space-y-1">
          {CULTURAS.filter(tipo=>s.culturas[tipo]?.on).map(tipo=>{const c=s.culturas[tipo];return <div key={tipo} className="flex items-start justify-between gap-2 rounded border border-border/60 bg-background p-1.5 text-xs">
            <div className="min-w-0 break-words"><b>{tipo}</b> · {c.data||'sem data'} · {c.detalhe||'resultado pendente'}{c.sensibilidade?' · Sensibilidade: '+c.sensibilidade:''}</div>
            <div className="flex shrink-0 gap-1"><button type="button" className="rounded border px-1.5" onClick={()=>{setCulturaSelecionada(tipo);setCulturaAberta(true)}}>Editar</button><button type="button" className="rounded border px-1.5" onClick={()=>update(st=>({...st,culturas:{...st.culturas,[tipo]:{...st.culturas[tipo],on:false}}}))}>Excluir</button></div>
          </div>})}
        </div>
        <details className="rounded border border-border/60 p-1.5 text-xs"><summary className="cursor-pointer">Outras culturas cadastradas</summary>
          <div className="mt-2 flex items-center gap-2"><button type="button" className="rounded border px-2" onClick={()=>update(st=>({...st,outrasCulturas:resize(st.outrasCulturas||[{texto:'',data:''}],Math.max(1,(st.outrasCulturas?.length||1)-1),()=>({texto:'',data:''}))}))}>−</button><span>{s.outrasCulturas?.length||1}</span><button type="button" className="rounded border px-2" onClick={()=>update(st=>({...st,outrasCulturas:resize(st.outrasCulturas||[{texto:'',data:''}],Math.min(10,(st.outrasCulturas?.length||1)+1),()=>({texto:'',data:''}))}))}>+</button></div>
          {(s.outrasCulturas||[{texto:'',data:''}]).map((item,j)=><Grid key={j}><Field label={'Outra cultura '+(j+1)+' / patógeno'}><AutoCompleteInput value={item.texto} onChange={texto=>update(st=>({...st,outrasCulturas:(st.outrasCulturas||[{texto:'',data:''}]).map((x,i)=>i===j?{...x,texto}:x)}))} options={PATOGENOS} placeholder="Patógeno / resultado"/></Field><Field label="Data"><TextInput type="date" value={item.data} onChange={data=>update(st=>({...st,outrasCulturas:(st.outrasCulturas||[{texto:'',data:''}]).map((x,i)=>i===j?{...x,data}:x)}))}/></Field></Grid>)}
        </details>
      </div>


      <div className="rounded-lg border p-3 space-y-3">
        <Field label="Laboratório corrido — digite apenas uma vez">
          <TextArea value={s.outrosLaboratorios||''} onChange={outrosLaboratorios=>set({outrosLaboratorios})} placeholder="Na 131, K 3,1, Hb 7,4, Leuco 15000, Cr 1,8..." />
        </Field>
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-2 text-xs font-semibold text-foreground" role="status">ClCr Cockcroft-Gault: {tfg===null?"Aguardando idade, peso e creatinina no laboratório corrido":`${tfg.toFixed(1)} mL/min (estimativa)`}</div>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Data da coleta"><TextInput type="date" value={dataColeta} onChange={setDataColeta}/></Field>
          <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-bold text-primary-foreground" onClick={()=>{
            if(!dataColeta||!Object.keys(valores).length)return
            if(!window.confirm('Confirmar os exames reconhecidos para '+dataColeta+'?'))return
            update(p=>({...p,labHistory:[...(p.labHistory||[]).filter(x=>x.date!==dataColeta),{date:dataColeta,values:currentLab(p),text:p.outrosLaboratorios||''}].sort((a,b)=>a.date.localeCompare(b.date))}))
          }}>Salvar laboratório desta data</button>
          <button type="button" className="rounded-md border px-3 py-2 text-xs font-semibold" onClick={()=>setMostrarHistorico(v=>!v)}>{mostrarHistorico?'Fechar histórico':'Últimos laboratórios'}</button>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">{LAB_FIELDS.filter(([key])=>valores[key]).map(([key,label])=>{
          const datas=historico.slice().sort((a,b)=>b.date.localeCompare(a.date));const referencia=datas.find(x=>x.date<dataColeta);const trend=labTrend(valores[key]!,referencia?.values[key])
          return <span key={key} className="rounded border px-2 py-1">{label} {valores[key]} <b className={trend==='up'?'ml-1 inline-flex rounded bg-emerald-100 px-1 font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300':trend==='down'?'ml-1 inline-flex rounded bg-red-100 px-1 font-extrabold text-red-800 dark:bg-red-950 dark:text-red-300':'ml-1 font-bold text-muted-foreground'} aria-label={trend==='up'?'Aumentou':trend==='down'?'Diminuiu':'Sem alteração sinalizada'}>{trend==='up'?'▲':trend==='down'?'▼':''}</b></span>
        })}</div>
        {mostrarHistorico&&<div className="max-h-64 overflow-auto rounded border p-2 text-xs">{historico.length?<table className="w-max min-w-full border-collapse text-left text-[11px]"><thead><tr className="sticky top-0 bg-card"><th className="sticky left-0 z-10 border-b bg-card px-2 py-1">Data</th>{LAB_FIELDS.filter(([key])=>Boolean(valores[key])||historico.some(item=>Boolean(item.values[key]))).map(([key,label])=><th key={key} className="border-b px-2 py-1 whitespace-nowrap">{label}</th>)}</tr></thead><tbody>{historico.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(item=><tr key={item.date} className="border-b"><th className="sticky left-0 bg-card px-2 py-1 whitespace-nowrap">{item.date.split('-').reverse().join('/')}</th>{LAB_FIELDS.filter(([key])=>Boolean(valores[key])||historico.some(row=>Boolean(row.values[key]))).map(([key])=><td key={key} className="px-2 py-1 whitespace-nowrap">{item.values[key]||'—'}</td>)}</tr>)}</tbody></table>:'Nenhum laboratório salvo neste leito.'}</div>}
        <p className="text-[11px] text-muted-foreground">Confira os valores identificados antes de salvar. As setas aparecem somente quando há aumento ou redução em relação ao resultado anterior; não indicam necessariamente valores fora da referência.</p>
      </div>



      <div className="grid grid-cols-2 gap-2 items-start"><YesNo label="Raio-X" value={s.rxSim} onChange={(rxSim) => set({ rxSim })}>
        <Field label="Data">
          <TextInput type="date" value={s.rxData} onChange={(rxData) => set({ rxData })} />
        </Field>
        <Field label="Achados da radiografia">
          <TextArea
            value={s.rxAchados}
            onChange={(rxAchados) => set({ rxAchados })}
            placeholder="Descreva os achados da radiografia..."
          />
        </Field>
      </YesNo>

      <YesNo label="Tomografia" value={s.tcSim} onChange={(tcSim) => set({ tcSim })}>
        {TC.map((t) => {
          const reg = s.tc[t.k]
          const setReg = (patch: Partial<typeof reg>) =>
            update((p) => ({ ...p, tc: { ...p.tc, [t.k]: { ...p.tc[t.k], ...patch } } }))
          return (
            <div key={t.k} className="flex items-center gap-3">
              <div className="w-28 shrink-0">
                <Checkbox checked={reg.on} onChange={(on) => setReg({ on })}>
                  {t.label}
                </Checkbox>
              </div>
              <TextInput
                type="date"
                aria-label={`Data tomografia ${t.label}`}
                value={reg.data}
                onChange={(data) => setReg({ data })}
              />
            </div>
          )
        })}
        <div className="flex flex-col gap-2 rounded-md border border-border p-3">
          <strong className="text-sm">Outras tomografias</strong>
          {(s.tcOutros ?? [{ texto:'', data:'' }]).map((item, i, arr) => <div key={i} className="grid gap-2 sm:grid-cols-2">
            <TextInput value={item.texto} onChange={(texto)=>update(p=>{const list=[...(p.tcOutros??[{texto:'',data:''}])];list[i]={...list[i],texto};if(i===list.length-1&&texto.trim())list.push({texto:'',data:''});return {...p,tcOutros:list}})} placeholder={`Outro exame ${i+1}`} />
            <TextInput type="date" value={item.data} onChange={(data)=>update(p=>{const list=[...(p.tcOutros??[{texto:'',data:''}])];list[i]={...list[i],data};return {...p,tcOutros:list}})} />
          </div>)}
        </div>
        <TextArea
          aria-label="Laudo das tomografias"
          value={s.tcLaudo}
          onChange={(tcLaudo) => set({ tcLaudo })}
          placeholder="Laudo / descrição das tomografias"
        />
      </YesNo></div>
    </Section>
  )
}
