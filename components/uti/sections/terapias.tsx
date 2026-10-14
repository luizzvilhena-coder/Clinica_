import { IntegracoesP6 } from './integracoes-p6'
import { useState } from 'react'
import { MEDICATION_DOSES } from '@/lib/medication-options'
import {
  DIETAS,
  ANTIBIOTICOS,
  PROFILAXIAS,
  CVC_LOCAIS,
  DVAS,
  SEDATIVOS,
  atbsFinalizando,
  diffDays,
  calcTfg,
  doseDva,
  doseMcgKgMin,
  emptyAtb,
  hidroMlKg,
  glasgowTotal,
  resize,
  type Atb,
  type LeitoState,
} from '@/lib/uti'
import { Alert, AutoCompleteInput, Checkbox, Field, Grid, Result, Section, SelectInput, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'

const RASS = [
  '+4 Combativo',
  '+3 Muito Agitado',
  '+2 Agitado',
  '+1 Inquieto',
  '0 Alerta e Calmo',
  '-1 Sonolento',
  '-2 Sedação Leve',
  '-3 Sedação Moderada',
  '-4 Sedação Profunda',
  '-5 Não Desperta',
]

function DoseLabel({ conc, vazao, peso }: { conc: string; vazao: string; peso: string }) {
  const dose = doseMcgKgMin(conc, vazao, peso)
  return <Result>Dose: {dose === null ? '--' : dose.toFixed(2)} mcg/kg/min</Result>
}

function clampInt(v: string, min: number, max: number) {
  const n = parseInt(v, 10)
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

function QuantityStepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (n: number) => void
}) {
  const btn =
    'flex size-11 shrink-0 items-center justify-center rounded-md border border-border bg-card text-xl font-semibold text-foreground active:bg-muted disabled:opacity-40'
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-2" role="group" aria-label={label}>
        <button
          type="button"
          className={btn}
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label="Diminuir quantidade"
        >
          {'−'}
        </button>
        <select
          className="h-11 flex-1 rounded-md border border-border bg-card px-3 text-center text-base font-semibold"
          value={value}
          onChange={(e) => onChange(clampInt(e.target.value, min, max))}
          aria-label={`${label} (quantidade)`}
        >
          {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={btn}
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label="Aumentar quantidade"
        >
          {'+'}
        </button>
      </div>
    </div>
  )
}

const RENAL_ATB: Record<string,{tipo:'ajuste'|'monitorar'|'sem'; hd:string}> = {
 'Meropenem':{tipo:'ajuste',hd:'HD intermitente: 500 mg IV após HD ou à noite (esquema padrão UCSF); ajustar conforme foco e gravidade.'},
 'Cefepime':{tipo:'ajuste',hd:'HD intermitente: 2 g IV após HD em esquema estável; alternativa 1 g IV diariamente. Atenção à neurotoxicidade.'},
 'Piperacilina/Tazobactam':{tipo:'ajuste',hd:'HD intermitente: 2,25 g IV a cada 8 h (infusão curta, protocolo UCSF).'},
 'Ceftazidima':{tipo:'ajuste',hd:'HD intermitente: 1 g IV após HD (protocolo UCSF).'},
 'Ceftazidima/Avibactam':{tipo:'ajuste',hd:'HD intermitente: 0,94 g IV diariamente, infusão de 3 h (protocolo UCSF).'},
 'Ceftolozano/Tazobactam':{tipo:'ajuste',hd:'HD intermitente: esquema depende do foco; diferenciar ITU de pneumonia/infecção grave.'},
 'Ertapenem':{tipo:'ajuste',hd:'HD intermitente: 500 mg IV diariamente; avaliar alternativa pós-HD conforme protocolo.'},
 'Levofloxacino':{tipo:'ajuste',hd:'HD intermitente: dose de ataque e manutenção a cada 48 h, conforme indicação.'},
 'Ciprofloxacino':{tipo:'ajuste',hd:'HD intermitente: 400 mg IV ou 500 mg VO à noite (protocolo UCSF).'},
 'Sulfametoxazol/Trimetoprim':{tipo:'ajuste',hd:'HD intermitente: ajustar por indicação e dose do componente trimetoprim.'},
 'Ampicilina':{tipo:'ajuste',hd:'HD intermitente: esquema depende do foco infeccioso.'},
 'Ampicilina/Sulbactam':{tipo:'ajuste',hd:'HD intermitente: consultar tabela por indicação e modalidade.'},
 'Amoxicilina/Clavulanato':{tipo:'ajuste',hd:'HD intermitente: dose diária, conforme indicação.'},
 'Cefazolina':{tipo:'ajuste',hd:'HD intermitente: considerar administração após a sessão.'},
 'Cefuroxima':{tipo:'ajuste',hd:'HD intermitente: requer revisão do intervalo.'},
 'Cefotaxima':{tipo:'ajuste',hd:'HD intermitente: consultar protocolo por foco e modalidade.'},
 'Gentamicina':{tipo:'monitorar',hd:'HD intermitente: individualizar com níveis séricos e programação dialítica.'},
 'Amicacina':{tipo:'monitorar',hd:'HD intermitente: individualizar com níveis séricos e programação dialítica.'},
 'Tobramicina':{tipo:'monitorar',hd:'HD intermitente: individualizar com níveis séricos e programação dialítica.'},
 'Vancomicina':{tipo:'monitorar',hd:'HD intermitente: individualizar por níveis séricos/AUC e sessão de HD.'},
 'Teicoplanina':{tipo:'monitorar',hd:'HD intermitente: avaliar dose de manutenção e monitorização.'},
 'Daptomicina':{tipo:'ajuste',hd:'HD intermitente: ajustar intervalo e horário pós-HD conforme indicação.'},
 'Imipenem/Cilastatina':{tipo:'ajuste',hd:'HD intermitente: ajustar dose/intervalo; atenção à neurotoxicidade.'},
 'Colistina':{tipo:'monitorar',hd:'HD intermitente: consultar infectologia/farmácia clínica; alto risco de toxicidade.'},
 'Aciclovir':{tipo:'ajuste',hd:'HD intermitente: dose reduzida e administração após HD, conforme indicação.'},
 'Ganciclovir':{tipo:'ajuste',hd:'HD intermitente: dose conforme indicação, peso e sessões de HD.'},
 'Fluconazol':{tipo:'ajuste',hd:'HD intermitente: administrar após HD; dose depende da infecção.'},
 'Oseltamivir':{tipo:'ajuste',hd:'HD intermitente: dose e intervalo específicos conforme modalidade.'},
 'Ceftriaxona':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
 'Linezolida':{tipo:'sem',hd:'Em geral não requer ajuste em HD; monitorar hemograma.'},
 'Clindamicina':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
 'Doxiciclina':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
 'Moxifloxacino':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
 'Micafungina':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
 'Tigeciclina':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
}
const RENAL_FONTE = 'https://idmp.ucsf.edu/antimicrobial-dosing-intermittent-continuous-hemodialysis'

function AtbList({
  titulo,
  atbs,
  peso,
  hoje,
  clearance,
  comFim,
  onChange,
}: {
  titulo: string
  atbs: Atb[]
  peso: string
  hoje: string
  clearance: number | null
  comFim?: boolean
  onChange: (atbs: Atb[]) => void
}) {
  return (
    <>
      <QuantityStepper
        label={`Quantidade de ${titulo.toLowerCase()} (1 a 10)`}
        value={atbs.length}
        min={1}
        max={10}
        onChange={(n) => onChange(resize(atbs, n, emptyAtb))}
      />
      {atbs.map((atb, j) => {
        const setAtb = (patch: Partial<Atb>) => onChange(atbs.map((a, i) => (i === j ? { ...a, ...patch } : a)))
        const dias = !comFim && atb.data ? diffDays(atb.data, hoje) : null
        const nomeNormalizado = atb.nome.split(' — ')[0].trim().toLocaleLowerCase('pt-BR')
        const renal = Object.entries(RENAL_ATB).find(([nome])=>nome.toLocaleLowerCase('pt-BR')===nomeNormalizado)?.[1]
        return (
          <div key={j} className="flex flex-col gap-3 rounded-md border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm">Antibiótico {j + 1}</strong>
              {dias !== null && dias >= 0 && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary">
                  {dias} {dias === 1 ? 'dia' : 'dias'} de uso
                </span>
              )}
            </div>
            <Field label="Nome">
              <AutoCompleteInput ariaLabel={`Nome do antibiótico ${j + 1}`} value={atb.nome} onChange={(nome) => setAtb({ nome })} options={ANTIBIOTICOS} placeholder="Ex: Meropenem" />
            </Field>
            {!!atb.nome && !!MEDICATION_DOSES[ANTIBIOTICOS.find(x=>x.toLocaleUpperCase('pt-BR')===atb.nome.trim().toLocaleUpperCase('pt-BR'))||''] && (
              <Field label="Apresentações / doses disponíveis (seleção informativa)">
                <div className="flex flex-wrap gap-1">
                  {MEDICATION_DOSES[ANTIBIOTICOS.find(x=>x.toLocaleUpperCase('pt-BR')===atb.nome.trim().toLocaleUpperCase('pt-BR'))||''].map(dose=>(
                    <button type="button" key={dose} className="rounded border border-border px-2 py-1 text-xs hover:bg-muted" onClick={()=>setAtb({nome:atb.nome.split(' — ')[0]+' — '+dose})}>{dose}</button>
                  ))}
                </div>
              </Field>
            )}
            {renal && <div className="rounded-md border border-amber-500/50 bg-amber-500/10 p-2 text-xs" role="status">
              <strong>{renal.tipo==='ajuste'?'⚠️ Antibiótico com ajuste renal':renal.tipo==='monitorar'?'⚠️ Requer monitorização e individualização':'Sem ajuste renal habitual'}</strong>
              <p>{clearance===null?'Cockcroft-Gault aguardando idade, peso e creatinina.':`Clearance Cockcroft-Gault: ${clearance.toFixed(1)} mL/min. ${renal.tipo==='ajuste'?'Revisar dose e intervalo para esta função renal.':'Reavaliar dose e monitorização conforme indicação.'}`}</p>
              <p className="mt-1">Hemodiálise intermitente: {renal.hd}</p>
              <p className="mt-1">TRS contínua (CRRT): esquema diferente; avaliar modalidade e efluente. Não aplicar esquema de HD intermitente à CRRT.</p>
              <a href={RENAL_FONTE} target="_blank" rel="noopener noreferrer" className="underline">Consultar referência UCSF</a>
            </div>}
            <Grid>
              <Field label="Data de início">
                <TextInput type="date" value={atb.data} onChange={(data) => setAtb({ data })} />
              </Field>
              {comFim && (
                <Field label="Data de finalização">
                  <TextInput type="date" value={atb.fim ?? ''} onChange={(fim) => setAtb({ fim })} />
                </Field>
              )}
            </Grid>
          </div>
        )
      })}
    </>
  )
}

export function Terapias({ s, set, update, hoje }: SectionProps) {
  const [sedConcs,setSedConcs]=useState<Record<string,string>>({})
  const [sedTargets,setSedTargets]=useState<Record<string,string>>({})
  const mlKg = hidroMlKg(s)
  const finalizando = atbsFinalizando(s, hoje)

  return (
    <Section index={1} title="Terapias e Suportes">
      <div className="grid grid-cols-2 gap-1.5 items-end">
        <Field label="Dieta"><SelectInput value={s.dietaVia} onChange={(dietaVia) => set({ dietaVia })} placeholder="Selecione..." options={DIETAS} /></Field>
        {s.dietaVia && s.dietaVia !== 'Zero' && <Field label="Tipo de dieta"><SelectInput value={s.dietaTipo ?? ''} onChange={(dietaTipo) => set({ dietaTipo })} placeholder="Selecione..." options={['Hipossódica','Branda','Hipoglicídica','Constipante','Laxativa','Hipercalórica','Hiperproteica','Hipolipídica','Pastosa','Líquida','Diabética','Renal','Hipoproteica','Normocalórica','Normoproteica','Polimérica','Oligomérica','Imunomoduladora']} /></Field>}
      </div>
      {['Enteral','Mista','Parenteral Total'].includes(s.dietaVia) && <Field label="Vazão da dieta (ml/h)"><TextInput type="number" min={0} value={s.dietaVazao ?? ''} onChange={(dietaVazao)=>set({dietaVazao})} placeholder="Ex: 40" /></Field>}

      <div className="grid grid-cols-4 gap-1.5 items-start rounded-md border border-border bg-background p-1.5 [&>*]:min-w-0">
        <Field label="Hidratação">
          <SelectInput
            value={s.hidroVia}
            onChange={(v) => set({ hidroVia: v as typeof s.hidroVia })}
            placeholder="Selecione..."
            options={[
              { value: 'venosa', label: 'Venosa' },
              { value: 'oral_gavagem', label: 'Oral / Gavagem' },
            ]}
          />
        </Field>
        {s.hidroVia === 'venosa' ? (
          <Field label="Solução">
            <SelectInput
              value={s.hidroSol}
              onChange={(hidroSol) => set({ hidroSol })}
              options={['RL / RS', 'SF 0,9%', 'Solução Salina', 'Água Livre']}
            />
          </Field>
        ) : <Field label="Solução"><div className="flex h-8 items-center rounded-md border border-border px-2 text-[9px] text-muted-foreground">—</div></Field>}
        <Field label="Volume 24h (ml)">
          <TextInput type="number" value={s.hidroVol} onChange={(hidroVol) => set({ hidroVol })} placeholder="Ex: 2000" />
        </Field>
        <Field label="Vazão (ml/h)">
          <TextInput type="number" value={s.hidroMlH ?? ''} onChange={(hidroMlH) => set({ hidroMlH })} placeholder="Ex: 83" />
        </Field>
        <div className="col-span-4 flex flex-wrap items-center gap-1.5">
        {mlKg !== null && mlKg > 30 && (
          <Alert tone="danger">Volume {'>'} 30 ml/kg ({mlKg.toFixed(1)} ml/kg em 24h)!</Alert>
        )}
        <Alert tone="info">Avaliar diurese</Alert>
        </div>
      </div>

      <div className="grid grid-cols-2 items-start gap-2 [&>*]:min-w-0">
        <YesNo label="Drogas Vasoativas (DVA)" value={s.dvaSim} onChange={(dvaSim) => set({ dvaSim })} />
        {!s.dvaSim ? <div className="rounded-md border border-border p-2"><Checkbox checked={s.dvaStop ?? false} onChange={(dvaStop) => set({ dvaStop, dvaStopData: dvaStop ? s.dvaStopData : '' })}>STOP DVA?</Checkbox>{s.dvaStop && <Field label="Data do STOP DVA"><TextInput type="date" value={s.dvaStopData ?? ''} onChange={(dvaStopData) => set({ dvaStopData })} /></Field>}</div> : <IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="choque" />}
        {s.dvaSim && <details open className="col-span-2 min-w-0 rounded-md border border-border p-2">
          <summary className="cursor-pointer text-xs font-semibold">DVA · drogas, doses e perfusão</summary>
          <div className="mt-2 flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-1.5 [&>*]:min-w-0">{DVAS.map((d) => {
          const inf = s.dva?.[d.k] ?? { conc: '', vazao: '' }
          const setInf = (patch: Partial<typeof inf>) =>
            update((p) => ({ ...p, dva: { ...p.dva, [d.k]: { ...p.dva[d.k], ...patch } } }))
          const vaso = d.k === 'vasopressina'
          const dose = doseDva(d.k, inf.conc, inf.vazao, s.peso)
          const unidadeDose = vaso ? 'UI/min' : 'mcg/kg/min'
          return (
            <div key={d.k} className="flex min-w-0 flex-col gap-1 rounded-md border border-border bg-card p-2">
              <strong className="text-sm">{d.n}</strong>
              <Grid>
                <Field label={`Conc. (${d.unidade})`}>
                  <TextInput
                    type="number"
                    value={inf.conc}
                    onChange={(conc) => setInf({ conc })}
                    placeholder={d.unidade}
                  />
                </Field>
                <Field label="Vazão (ml/h)">
                  <TextInput type="number" value={inf.vazao} onChange={(vazao) => setInf({ vazao })} placeholder="ml/h" />
                </Field>
              </Grid>
              <Result>
                Dose: {dose === null ? '--' : dose.toFixed(vaso ? 3 : 2)} {unidadeDose}
                {!vaso && dose === null && inf.conc && inf.vazao && !s.peso ? ' (informe o peso)' : ''}
              </Result>
              {dose!==null&&((d.k==='vasopressina'&&dose>0.04)||(d.k==='nipride'&&dose>10))&&<Alert tone="danger">Dose acima da referência de segurança para {d.n}. Conferir unidade, preparo, monitorização e protocolo institucional.</Alert>}
              <span className="text-[10px] text-muted-foreground">A dose depende da concentração final informada. Sem limite universal de concentração ou dose para todas as DVA.</span>
            </div>
          )
        })}
        </div><Grid>
          <Field label="TEC (seg)">
            <TextInput value={s.tec} onChange={(tec) => set({ tec })} placeholder="Ex: 3s" />
          </Field>
          <Field label="Lactato">
            <TextInput value={s.lactato} onChange={(lactato) => set({ lactato })} placeholder="Valor" />
          </Field>
        </Grid>

          </div>
        </details>}
        <YesNo label="Sedoanalgesia" value={s.sedoSim} onChange={(sedoSim) => set({ sedoSim })} />
        {!s.sedoSim ? <div className="rounded-md border border-border p-2"><Checkbox checked={s.sedoStop ?? false} onChange={(sedoStop) => set({ sedoStop, sedoStopData: sedoStop ? s.sedoStopData : '' })}>STOP sedação?</Checkbox>{s.sedoStop && <Field label="Data do STOP sedação"><TextInput type="date" value={s.sedoStopData ?? ''} onChange={(sedoStopData) => set({ sedoStopData })} /></Field>}</div> : <IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="sedacao" />}
        {s.sedoSim && <details open className="col-span-2 min-w-0 rounded-md border border-border p-2">
          <summary className="cursor-pointer text-xs font-semibold">Sedoanalgesia · fármacos e vazões</summary>
          <div className="mt-2 flex flex-col gap-2">
        <span className="text-sm font-medium">Fármacos e vazões</span>
        <div className="grid grid-cols-2 gap-1.5 [&>*]:min-w-0">
          {SEDATIVOS.map((f) => {
            const sed = s.sedo[f.k]
            const setSed = (patch: Partial<typeof sed>) =>
              update((p) => ({ ...p, sedo: { ...p.sedo, [f.k]: { ...p.sedo[f.k], ...patch } } }))
            const limits:Record<string,{unit:string,max:number,factor:number}> = {propofol:{unit:'mcg/kg/min',max:50,factor:60},midazolam:{unit:'mg/kg/h',max:0.1,factor:1},fentanil:{unit:'mcg/kg/h',max:5,factor:1},precedex:{unit:'mcg/kg/h',max:0.7,factor:1}}
            const cfg=limits[f.k]
            const conc=Number((sedConcs[f.k]||'').replace(',','.'))
            const target=Number((sedTargets[f.k]||'').replace(',','.'))
            const weight=Number(String(s.peso||'').replace(',','.'))
            const rate=cfg&&conc>0&&weight>0&&target>0?target*weight*cfg.factor/conc:null
            const actual=cfg&&conc>0&&weight>0&&Number(sed.vazao)>0?conc*Number(sed.vazao)/(weight*cfg.factor):null
            return (
              <div key={f.k} className="flex min-w-0 flex-col gap-1 rounded-md border border-border/50 p-1.5">
                <div className="w-32 shrink-0">
                  <Checkbox checked={sed.on} onChange={(on) => setSed({ on })}>
                    {f.n}
                  </Checkbox>
                </div>
                {sed.on && (
                  <TextInput
                    type="number"
                    aria-label={`Vazão ${f.n} (ml/h)`}
                    value={sed.vazao}
                    onChange={(vazao) => setSed({ vazao })}
                    placeholder="Vazão (ml/h)"
                  />
                )}
                {sed.on&&cfg&&<div className="ml-2 grid grid-cols-2 gap-1 text-xs">
                  <Field label="Concentração final (mcg/mL; midazolam mg/mL)"><TextInput type="number" value={sedConcs[f.k]||''} onChange={v=>setSedConcs(p=>({...p,[f.k]:v}))}/></Field>
                  <Field label={'Dose-alvo ('+cfg.unit+')'}><TextInput type="number" value={sedTargets[f.k]||''} onChange={v=>setSedTargets(p=>({...p,[f.k]:v}))}/></Field>
                  <div className="col-span-2">
                    {rate!==null&&<Result>Vazão calculada: {rate.toFixed(2)} mL/h</Result>}
                    {actual!==null&&<Result>Dose na vazão informada: {actual.toFixed(3)} {cfg.unit}</Result>}
                    {(target>cfg.max||(actual!==null&&actual>cfg.max))&&<Alert tone="danger">Dose acima da faixa de referência ({cfg.max} {cfg.unit}). Conferir indicação, diluição e protocolo institucional.</Alert>}
                    <span className="text-[10px] text-muted-foreground">Faixa de referência adulta, não limite universal nem concentração máxima de preparo. Conferir unidade e protocolo local.</span>
                  </div>
                </div>}
              </div>
            )
          })}
        </div>

          </div>
        </details>}
      </div>

      <div className="flex flex-col gap-3 rounded-md border border-border bg-background p-3">
        <strong className="text-sm">Avaliação neurológica</strong>
        {s.sedoSim ? <Grid>
          <Field label="RASS"><SelectInput value={s.rass} onChange={(rass)=>set({rass})} placeholder="Selecione..." options={RASS}/></Field>
          <Field label="BPS"><SelectInput value={s.bps} onChange={(bps)=>set({bps})} placeholder="Selecione..." options={['3','4','5','6','7','8','9','10']}/></Field>
        </Grid> : <>
          <Grid cols={3}>
            <Field label="Glasgow ocular"><SelectInput value={s.glasgowOcular} onChange={(glasgowOcular)=>set({glasgowOcular})} placeholder="O" options={[{value:'4',label:'4 — Espontânea'},{value:'3',label:'3 — À voz'},{value:'2',label:'2 — À pressão'},{value:'1',label:'1 — Ausente'}]}/></Field>
            <Field label="Glasgow verbal"><SelectInput value={s.glasgowVerbal} onChange={(glasgowVerbal)=>set({glasgowVerbal})} placeholder="V" options={[{value:'5',label:'5 — Orientado'},{value:'4',label:'4 — Confuso'},{value:'3',label:'3 — Palavras'},{value:'2',label:'2 — Sons'},{value:'1',label:'1 — Ausente'},{value:'T',label:'T — Intubado'}]}/></Field>
            <Field label="Glasgow motora"><SelectInput value={s.glasgowMotora} onChange={(glasgowMotora)=>set({glasgowMotora})} placeholder="M" options={[{value:'6',label:'6 — Obedece comandos'},{value:'5',label:'5 — Localiza'},{value:'4',label:'4 — Flexão normal'},{value:'3',label:'3 — Flexão anormal'},{value:'2',label:'2 — Extensão'},{value:'1',label:'1 — Ausente'}]}/></Field>
          </Grid>
          <div className="grid grid-cols-2 gap-1.5 items-end"><Result>Glasgow total: {s.glasgowVerbal === 'T' ? (s.glasgowOcular && s.glasgowMotora ? `${Number(s.glasgowOcular)+Number(s.glasgowMotora)}T (O${s.glasgowOcular}+M${s.glasgowMotora})` : '--T') : glasgowTotal(s) ?? '--'}</Result>
          <Field label="Pupilas"><SelectInput value={s.pupilas} onChange={(pupilas)=>set({pupilas})} placeholder="Selecione..." options={['Isocóricas e fotorreagentes','Isocóricas e não fotorreagentes','Anisocóricas e fotorreagentes','Anisocóricas e não fotorreagentes','Mióticas','Midriáticas']}/></Field></div>
          <Field label="Descrição neurológica"><TextInput value={s.neuroDescricao} onChange={(neuroDescricao)=>set({neuroDescricao})} placeholder="Ex: consciente e orientado, desorientado, afásico, arresponsivo..." /></Field>
        </>}
        {s.sedoSim && <Field label="Pupilas"><SelectInput value={s.pupilas} onChange={(pupilas)=>set({pupilas})} placeholder="Selecione..." options={['Isocóricas e fotorreagentes','Isocóricas e não fotorreagentes','Anisocóricas e fotorreagentes','Anisocóricas e não fotorreagentes','Mióticas','Midriáticas']}/></Field>}
      </div>

      <div className="grid grid-cols-2 gap-2 items-start [&>*]:min-w-0"><div className="min-w-0"><YesNo label="Suporte de O2" value={s.o2Sim} onChange={(o2Sim) => set({ o2Sim })}>
        <div className="grid grid-cols-2 gap-1.5 items-end [&>*]:min-w-0">
        <Field label="Interface">
          <SelectInput
            value={s.o2Interface}
            onChange={(o2Interface) => set({ o2Interface })}
            options={[
              'Cateter Nasal',
              'MNR',
              { value: 'iot', label: 'IOT' },
              { value: 'tqt', label: 'TQT' },
            ]}
          />
        </Field>
        {(s.o2Interface === 'MNR' || s.o2Interface === 'Cateter Nasal') && <Field label="Fluxo O2 (L/min)"><TextInput type="number" step="0.5" min={0} value={s.o2Litros ?? ''} onChange={(o2Litros)=>set({o2Litros})} placeholder="Ex: 5" /></Field>}
        </div>
      </YesNo></div>
      <div className="min-w-0 rounded-md border border-border p-2">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] items-end gap-1">
          <YesNo label="Cabeceira elevada" value={s.cabeceiraElevada ?? false} onChange={(cabeceiraElevada) => set({ cabeceiraElevada, cabeceiraGraus: cabeceiraElevada ? s.cabeceiraGraus : '' })} />
          {s.cabeceiraElevada && <Field label="Inclinação"><SelectInput value={s.cabeceiraGraus ?? ''} onChange={(cabeceiraGraus) => set({ cabeceiraGraus })} options={['15','30','45'].map(v=>({value:v,label:v+'°'}))} /></Field>}
        </div>
      </div>
      {s.o2Sim && (s.o2Interface === 'iot' || s.o2Interface === 'tqt') && <details open className="col-span-2 min-w-0 rounded-md border border-border p-2">
        <summary className="cursor-pointer text-xs font-semibold">Ventilação mecânica · parâmetros</summary>
        <div className="mt-2">
<div className="flex flex-col gap-3 border-t border-dashed border-border pt-3">
            <Grid>
              <Field label="Data de implementação"><TextInput type="date" value={s.viaAereaImplante} onChange={(viaAereaImplante) => set({ viaAereaImplante })} /></Field>
              <Field label="Data de troca"><TextInput type="date" value={s.viaAereaTroca} onChange={(viaAereaTroca) => set({ viaAereaTroca })} /></Field>
            </Grid>
            <div className="grid grid-cols-3 gap-1 items-start [&_label]:min-w-0">
              <Checkbox checked={s.vmAcoplado} onChange={(vmAcoplado) => set({ vmAcoplado })}>Acoplado</Checkbox>
              <Checkbox checked={s.vmSincronico} onChange={(vmSincronico) => set({ vmSincronico, vmAssincronico: vmSincronico ? false : s.vmAssincronico })}>Sincrônico</Checkbox>
              <Checkbox checked={!!s.vmAssincronico} onChange={(vmAssincronico) => set({ vmAssincronico, vmSincronico: vmAssincronico ? false : s.vmSincronico })}>Assincrônico</Checkbox>
            </div>
            <Field label="Modo VM">
              <SelectInput value={s.vmModo} onChange={(vmModo) => set({ vmModo })} options={['PSV', 'VCV', 'PCV']} />
            </Field>
            <TextInput
              aria-label="Parâmetros VM"
              value={s.vmParams}
              onChange={(vmParams) => set({ vmParams })}
              placeholder="Parâmetros atuais / Ajustes"
            />
          </div>
        </div>
      </details>}
      </div>

      <div className="grid grid-cols-1 gap-2">
        <YesNo label="SNG/SNE" value={s.sngSim} onChange={(sngSim) => set({ sngSim })}>
          <TextInput
            aria-label="Débito SNG/SNE"
            value={s.sngDebito}
            onChange={(sngDebito) => set({ sngDebito })}
            placeholder="Débito (ml)"
          />
          <Field label="Data de implementação"><TextInput type="date" value={s.sngImplante} onChange={(sngImplante) => set({ sngImplante })} /></Field>
          <Field label="Data de troca"><TextInput type="date" value={s.sngTroca} onChange={(sngTroca) => set({ sngTroca })} /></Field>
          <Field label="Aspecto SNG/SNE"><TextInput value={s.sngAspecto||''} onChange={(sngAspecto)=>set({sngAspecto})} placeholder="Descreva livremente o aspecto..." /></Field>
        </YesNo>
        <div className="flex flex-col gap-2">
          <YesNo label="SVD" value={s.svdSim} onChange={(svdSim) => set({ svdSim })}>
            <Field label="Data de implementação"><TextInput type="date" value={s.svdImplante} onChange={(svdImplante) => set({ svdImplante })} /></Field>
            <Field label="Aspecto SVD"><TextInput value={s.svdAspecto||''} onChange={(svdAspecto)=>set({svdAspecto})} placeholder="Descreva livremente o aspecto..." /></Field>
          </YesNo>
          {!s.svdSim && (
            <Field label="Diurese sem SVD">
              <SelectInput value={s.diureseSemSvd} onChange={(diureseSemSvd) => set({ diureseSemSvd: diureseSemSvd as '' | 'anurico' | 'fralda' })} options={['', 'anurico', 'fralda']} />
            </Field>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 items-start"><YesNo label="Acesso Venoso Central (CVC)" value={s.cvcSim} onChange={(cvcSim) => set({ cvcSim })}>
        <AutoCompleteInput
          ariaLabel="CVC"
          value={s.cvcTxt}
          onChange={(cvcTxt) => set({ cvcTxt })}
          options={CVC_LOCAIS}
          placeholder="VJID, VJIE, VSCD, VSCE, VFCD ou VFCE"
        />
        <Grid>
          <Field label="Data de implementação"><TextInput type="date" value={s.cvcImplante} onChange={(cvcImplante) => set({ cvcImplante })} /></Field>
          <Field label="Data de troca"><TextInput type="date" value={s.cvcTroca} onChange={(cvcTroca) => set({ cvcTroca })} /></Field>
        </Grid>
      </YesNo>

      <YesNo label="Outros dispositivos" value={s.outrosDispositivosSim} onChange={(outrosDispositivosSim) => set({ outrosDispositivosSim })}>
        <QuantityStepper label="Quantidade (1 a 5)" value={s.outrosDispositivos.length} min={1} max={5} onChange={(n) => update((p) => ({ ...p, outrosDispositivos: resize(p.outrosDispositivos, n, () => '') }))} />
        {s.outrosDispositivos.map((dispositivo, j) => <Grid key={j}><TextInput aria-label={`Outro dispositivo ${j + 1}`} value={dispositivo} onChange={(v) => update((p) => ({ ...p, outrosDispositivos: p.outrosDispositivos.map((x, i) => i === j ? v : x) }))} placeholder={`Dispositivo ${j + 1}`} /><TextInput type="date" aria-label={`Data do dispositivo ${j + 1}`} value={s.outrosDispositivosDatas?.[j] ?? ''} onChange={(v)=>update(p=>{const datas=[...(p.outrosDispositivosDatas??[])];datas[j]=v;return {...p,outrosDispositivosDatas:datas}})}/></Grid>)}
      </YesNo>

      </div><div className="grid grid-cols-2 gap-2 items-start"><YesNo label="Drenos" value={s.drenoSim} onChange={(drenoSim) => set({ drenoSim })}>
        <QuantityStepper
          label="Quantidade de drenos (1 a 5)"
          value={s.drenos.length}
          min={1}
          max={5}
          onChange={(n) => update((p) => ({ ...p, drenos: resize(p.drenos, n, () => '') }))}
        />
        {s.drenos.map((d, j) => (
          <TextInput
            key={j}
            aria-label={`Dreno ${j + 1} débito`}
            value={d}
            onChange={(v) => update((p) => ({ ...p, drenos: p.drenos.map((x, i) => (i === j ? v : x)) }))}
            placeholder={`Dreno ${j + 1} - Débito (ml)`}
          />
        ))}
      </YesNo>

      <IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="dispositivos" />
      <YesNo label="Hemodiálise" value={s.hdSim} onChange={(hdSim) => set({ hdSim })}>
        <TextInput
          aria-label="Hemodiálise"
          value={s.hdTxt}
          onChange={(hdTxt) => set({ hdTxt })}
          placeholder="Valor / UF em ml"
        />
      </YesNo></div>
    </Section>
  )
}

const PADUA_CRITERIOS: readonly [string,number][] = [
  ['Câncer ativo',3],['TEV prévio (exceto trombose superficial)',3],['Mobilidade reduzida por ≥ 3 dias',3],['Trombofilia conhecida',3],
  ['Trauma ou cirurgia recente (≤ 1 mês)',2],['Idade ≥ 70 anos',1],['Insuficiência cardíaca ou respiratória',1],
  ['Infarto agudo do miocárdio ou AVC isquêmico',1],['Infecção aguda ou doença reumatológica',1],['Obesidade (IMC ≥ 30)',1],['Tratamento hormonal em curso',1],
]
function EscorePadua() {
  const [selecionados,setSelecionados]=useState<number[]>([])
  const pontos=PADUA_CRITERIOS.reduce((soma,[,peso],i)=>soma+(selecionados.includes(i)?peso:0),0)
  return <details className="rounded-md border border-border bg-card p-2 text-xs">
    <summary className="cursor-pointer font-semibold">Escore de Pádua — toque para calcular</summary>
    <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">{PADUA_CRITERIOS.map(([criterio,peso],i)=><label key={criterio} className="flex cursor-pointer items-start gap-2 rounded border p-2"><input type="checkbox" checked={selecionados.includes(i)} onChange={e=>setSelecionados(v=>e.target.checked?[...v,i]:v.filter(x=>x!==i))}/><span>{criterio} (+{peso})</span></label>)}</div>
    <div className="mt-2 rounded bg-muted p-2 font-semibold">Pádua: {pontos} pontos — {pontos>=4?'Alto risco (≥4): considerar profilaxia farmacológica se não houver contraindicações.':'Baixo risco (<4): profilaxia farmacológica geralmente não indicada apenas pelo escore.'}</div>
    <p className="mt-1 text-muted-foreground">Avaliar sangramento, plaquetas e contraindicações. Aplicável a pacientes clínicos hospitalizados; não substitui avaliação individual.</p>
  </details>
}

export function ProfilaxiasAtb({ s, set, hoje }: SectionProps) {
  const clearance = calcTfg(s)
  const finalizando = atbsFinalizando(s, hoje)
  return (
    <Section index={4} title="Profilaxias e Antibióticos">
      <div className="grid grid-cols-2 gap-2 items-start"><YesNo label="Profilaxia TEV" value={s.tevSim} onChange={(tevSim) => set({ tevSim })}>
        <SelectInput value={s.tevTxt} onChange={(tevTxt)=>set({tevTxt})} placeholder="Selecione a dose" options={["Enoxaparina 40 mg 1x/dia SC","Enoxaparina 1 mg/kg 12/12h SC","Heparina não fracionada 5.000 UI SC 12/12h"]} />
      </YesNo>
      <EscorePadua />

      <YesNo label="Profilaxia LAMG" value={s.lamgSim} onChange={(lamgSim) => set({ lamgSim })}>
        <SelectInput value={s.lamgTxt} onChange={(lamgTxt)=>set({lamgTxt})} placeholder="Selecione a dose" options={["Omeprazol 40 mg 1x/dia","Omeprazol 40 mg 2x/dia","Pantoprazol 40 mg 1x/dia","Pantoprazol 40 mg 2x/dia"]} />
      </YesNo>

      </div>
      <div className="space-y-1.5">
        <details className="rounded-md border border-border p-2">
          <summary className="cursor-pointer text-xs font-semibold">Antibióticos atuais · {s.atbSim?s.atbs.filter(a=>a.nome).map(a=>a.nome).join(' · ')||'sem registro':'não'}</summary>
          <div className="mt-2"><YesNo label="Antibióticos atuais" value={s.atbSim} onChange={(atbSim)=>set({atbSim})}>
            {finalizando.length>0&&<Alert tone="danger">Avaliar antibioticoterapia: {finalizando.map(a=>a.nome).join(', ')}</Alert>}
            <AtbList titulo="Antibióticos atuais" atbs={s.atbs} clearance={clearance} peso={s.peso} hoje={hoje} onChange={(atbs)=>set({atbs})}/>
          </YesNo></div>
        </details>
        <IntegracoesP6 s={s} set={set} update={()=>{}} hoje={hoje} part="atb" />
        <details className="rounded-md border border-border p-2">
          <summary className="cursor-pointer text-xs font-semibold">Antibióticos prévios · {s.atbPrevSim?s.atbsPrev.filter(a=>a.nome).map(a=>a.nome).join(' · ')||'sem registro':'não'}</summary>
          <div className="mt-2"><YesNo label="Antibióticos prévios" value={s.atbPrevSim} onChange={(atbPrevSim)=>set({atbPrevSim})}>
            <AtbList titulo="Antibióticos prévios" atbs={s.atbsPrev} clearance={clearance} peso={s.peso} hoje={hoje} comFim onChange={(atbsPrev)=>set({atbsPrev})}/>
          </YesNo></div>
        </details>
      </div>
    </Section>
  )
}
