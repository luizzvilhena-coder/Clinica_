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

  return (
    <Section index={3} title="Laboratório e Imagem">
      <div className="flex flex-col gap-2 rounded-md border border-border bg-background p-3">
        <strong className="text-sm">Culturas</strong>
        <div className="grid grid-cols-2 gap-1 items-start">
        {CULTURAS.map((tipo) => {
          const cultura = s.culturas[tipo] ?? { on: false, detalhe: '', data: '' }
          const patch = (p: Partial<typeof cultura>) => update((st) => ({ ...st, culturas: { ...st.culturas, [tipo]: { ...cultura, ...p } } }))
          return <div key={tipo} className="flex min-w-0 flex-col gap-1 rounded border border-border/60 p-1">
            <Checkbox checked={cultura.on} onChange={(on) => patch({ on })}>{tipo}</Checkbox>
            {cultura.on && <Grid>
              <Field label="Data da coleta"><TextInput type="date" value={cultura.data} onChange={(data) => patch({ data })} /></Field>
              <Field label="Resultado / patógeno"><AutoCompleteInput value={cultura.detalhe} onChange={(detalhe) => patch({ detalhe })} options={PATOGENOS} placeholder="Digite o patógeno ou escreva livremente..." /></Field>
            </Grid>}
          </div>
        })}
        </div><div className="mt-2 border-t border-border pt-2">
          <div className="flex items-center gap-2 text-xs"><span>Outras culturas</span><button type="button" className="rounded border px-2 py-1" onClick={()=>update(p=>({...p,outrasCulturas:resize(p.outrasCulturas||[{texto:'',data:''}],Math.max(1,(p.outrasCulturas?.length||1)-1),()=>({texto:'',data:''}))}))}>−</button><span>{s.outrasCulturas?.length||1}</span><button type="button" className="rounded border px-2 py-1" onClick={()=>update(p=>({...p,outrasCulturas:resize(p.outrasCulturas||[{texto:'',data:''}],Math.min(10,(p.outrasCulturas?.length||1)+1),()=>({texto:'',data:''}))}))}>+</button></div>
          {(s.outrasCulturas||[{texto:'',data:''}]).map((item,j)=><Grid key={j}><Field label={`Outra cultura ${j+1} / patógeno`}><AutoCompleteInput value={item.texto} onChange={(texto)=>update(p=>({...p,outrasCulturas:(p.outrasCulturas||[{texto:'',data:''}]).map((x,i)=>i===j?{...x,texto}:x)}))} options={PATOGENOS} placeholder="Digite livremente ou selecione sugestão..."/></Field><Field label="Data de solicitação/coleta"><TextInput type="date" value={item.data} onChange={(data)=>update(p=>({...p,outrasCulturas:(p.outrasCulturas||[{texto:'',data:''}]).map((x,i)=>i===j?{...x,data}:x)}))}/></Field></Grid>)}
        </div>
      </div>


      <div className="grid grid-cols-3 gap-1.5 items-start">
        <div className="min-w-0"><Field label="Hb">
          <TextInput type="number" step="0.1" value={s.hb} onChange={(hb) => set({ hb })} />
        </Field>
        {hbBaixa(s.hb) && (
          <Field label="Hematócrito (Ht)">
            <TextInput type="number" step="0.1" value={s.ht} onChange={(ht) => set({ ht })} />
          </Field>
        )}</div>
        <div className="min-w-0"><Field label="Leucócitos">
          <TextInput type="number" value={s.leuco} onChange={(leuco) => set({ leuco })} />
        </Field>
        <Field label="Padrão leucocitário">
          <SelectInput
            value={s.padraoLeuco}
            onChange={(padraoLeuco) => set({ padraoLeuco })}
            placeholder="Selecione..."
            options={['Ascensão', 'Descendência', 'Manutenção']}
          />
        </Field>
        </div>
      <div className="flex min-w-0 flex-col gap-1 rounded-md border border-border bg-background p-1">
        <Field label="Creatinina">
          <TextInput type="number" step="0.01" value={s.creat} onChange={(creat) => set({ creat })} />
        </Field>
        <Result tone="success">
          {tfg === null ? 'TFG: aguardando dados' : `TFG (Cockcroft-Gault): ${tfg.toFixed(1)} mL/min`}
        </Result>
      </div></div>

      <div className="grid grid-cols-5 gap-1 min-w-0 [&>*]:min-w-0">
        {LABS.map((l) => (
          <Field key={l.k} label={l.label}>
            <TextInput type="number" step="0.01" value={s[l.k]} onChange={(v) => set({ [l.k]: v } as Partial<LeitoState>)} />
          </Field>
        ))}
      </div>

      <Field label="Outros laboratórios (texto livre)">
        <TextArea value={s.outrosLaboratorios ?? ''} onChange={(outrosLaboratorios) => set({ outrosLaboratorios })} placeholder="Ex.: PCR 120; Procalcitonina 2,4; Bilirrubina total 1,8..." />
      </Field>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">Gasometria</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {GASO.map((g) => (
            <TextInput
              key={g.k}
              aria-label={g.label}
              type="number"
              step="0.01"
              placeholder={g.label}
              value={s.gaso[g.k]}
              onChange={(v) => update((p) => ({ ...p, gaso: { ...p.gaso, [g.k]: v } }))}
            />
          ))}
        </div>
      </fieldset>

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
