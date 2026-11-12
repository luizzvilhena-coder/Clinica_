import { AvaliacaoProfilaxiasP6 } from './avaliacao-profilaxias-p6'
import { FotoClinica } from '../foto-clinica'
import { IntegracoesP6 } from './integracoes-p6'
import { VentiladorP6, GraficoVentilacaoP6 } from './ventilador-p6'
import { useState } from 'react'
import { AirVent } from 'lucide-react'
import { MEDICATION_DOSES } from '@/lib/medication-options'
import {
  ANTIBIOTICOS,
  PROFILAXIAS,
  CVC_LOCAIS,
  DVAS,
  infusaoAtiva,
  SEDATIVOS,
  atbsFinalizando,
  diffDays,
  calcTfg,
  nomeProfilaxiaAtual,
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
        const nomeBase=atb.nome.split(' — ')[0].trim()
        const apresentacaoAtual=atb.nome.split(' — ').slice(1).join(' — ')
        const opcoes=MEDICATION_DOSES[ANTIBIOTICOS.find(x=>x.toLocaleUpperCase('pt-BR')===nomeBase.toLocaleUpperCase('pt-BR'))||'']||[]
        const nomeNormalizado = nomeBase.toLocaleLowerCase('pt-BR')
        const renal = Object.entries(RENAL_ATB).find(([nome])=>nome.toLocaleLowerCase('pt-BR')===nomeNormalizado)?.[1]
        return (
          <div key={j} className="flex flex-col gap-1 rounded-md border border-border bg-card/60 p-1.5">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-xs">Antibiótico {j + 1}</strong>
              {dias !== null && dias >= 0 && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary">
                  {dias} {dias === 1 ? 'dia' : 'dias'} de uso
                </span>
              )}
            </div>
            <div className={'grid gap-2 [&>*]:min-w-0 '+(comFim?'grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(7rem,.55fr)_minmax(7rem,.55fr)]':'grid-cols-[minmax(0,1fr)_minmax(8rem,.55fr)]')}>
              <Field label="Nome"><AutoCompleteInput ariaLabel={`Nome do antibiótico ${j + 1}`} value={nomeBase} onChange={(nome) => setAtb({ nome })} options={ANTIBIOTICOS} placeholder="Ex: Meropenem" /></Field>
              <Field label="Data de início"><TextInput type="date" value={atb.data} onChange={(data) => setAtb({ data })} /></Field>
              {comFim&&<Field label="Data de finalização"><TextInput type="date" value={atb.fim ?? ''} onChange={(fim) => setAtb({ fim })} /></Field>}
            </div>
            {!comFim&&!!nomeBase&&(
              <Field label="Apresentação / dose registrada">
                <div className="flex flex-wrap gap-1">
                  {opcoes.map(dose=>(
                    <button type="button" key={dose} aria-pressed={apresentacaoAtual===dose} className={'rounded border px-2 py-1 text-xs '+(apresentacaoAtual===dose?'border-primary bg-primary text-primary-foreground':'border-border hover:bg-muted')} onClick={()=>setAtb({nome:nomeBase+(apresentacaoAtual===dose?'':' — '+dose)})}>{dose}</button>
                  ))}
                  {apresentacaoAtual&&!opcoes.includes(apresentacaoAtual)&&<span className="rounded border px-2 py-1 text-xs">Registrado: {apresentacaoAtual}</span>}
                  {!opcoes.length&&<input aria-label={'Apresentação registrada de '+nomeBase} className="min-w-0 flex-1 rounded border bg-background px-2 py-1 text-xs" value={apresentacaoAtual} onChange={e=>setAtb({nome:nomeBase+(e.target.value?' — '+e.target.value:'')})} placeholder="Apresentação disponível"/>}
                </div>
              </Field>
            )}
            {!comFim&&renal && <details className="rounded-md border border-amber-500/50 bg-amber-500/10 p-1.5 text-[11px]" role="status">
              <summary className="cursor-pointer font-semibold">{renal.tipo==='ajuste'?'⚠️ Ajuste renal necessário':renal.tipo==='monitorar'?'⚠️ Monitorização renal':'Sem ajuste renal habitual'} · {clearance===null?'ClCr não disponível':clearance.toFixed(1)+' mL/min'} · toque para detalhes</summary>
              <div className="mt-1 space-y-1">
                <p>{clearance===null?'Cockcroft-Gault aguardando idade, peso e creatinina.':renal.tipo==='ajuste'?'Revisar dose e intervalo para esta função renal.':'Reavaliar dose e monitorização conforme indicação.'}</p>
                <p>Hemodiálise intermitente: {renal.hd}</p>
                <p>TRS contínua (CRRT): avaliar modalidade e efluente. Não aplicar esquema de HD intermitente à CRRT.</p>
                <a href={RENAL_FONTE} target="_blank" rel="noopener noreferrer" className="underline">Consultar referência UCSF</a>
              </div>
            </details>}
          </div>
        )
      })}
    </>
  )
}

export function Terapias({ s, set, update, hoje, part = 'dieta', espelho = false, pediatria = false }: SectionProps & {part?: 'dieta'|'hidratacao'|'dva'|'sedacao'|'oxigenio'|'dispositivos';espelho?:boolean;pediatria?:boolean}) {
  const [dvaSelecionada,setDvaSelecionada]=useState<string>('')
  const [dvaAberta,setDvaAberta]=useState<string>('')
  const [sedSelecionado,setSedSelecionado]=useState<string>('')
  const [sedAberto,setSedAberto]=useState<string>('')
  const dvaAtivas = DVAS.filter(d=>infusaoAtiva(s.dva?.[d.k]))
  const sedativosAtivos = SEDATIVOS.filter(f=>s.sedo?.[f.k]?.on)
  const pendenciasDva = s.dvaSim ? [
    ...(dvaAtivas.length===0?['selecionar DVA']:[]),
    ...dvaAtivas.flatMap(d=>[!s.dva?.[d.k]?.conc?'concentração de '+d.n:'',!s.dva?.[d.k]?.vazao?'vazão de '+d.n:''].filter(Boolean)),
    ...(!String(s.lactato||'').trim()?['lactato']:[]),
  ] : []
  const pendenciasSedo = s.sedoSim ? [
    ...(sedativosAtivos.length===0?['selecionar sedativo']:[]),
    ...sedativosAtivos.flatMap(f=>[!s.sedo?.[f.k]?.conc?'concentração de '+f.n:'',!s.sedo?.[f.k]?.vazao?'vazão de '+f.n:''].filter(Boolean)),
  ] : []
  const mlKg = hidroMlKg(s)
  const finalizando = atbsFinalizando(s, hoje)

  return (
    <Section index={1} title={{dieta:"Dieta e hidratação",hidratacao:"Hidratação",dva:"DVA e choque",sedacao:"Sedação e avaliação neurológica",oxigenio:"Suporte de O2 e ventilatório",dispositivos:"Cateteres, dispositivos e cuidados especiais"}[part]}>
      {part==="dieta"&&<><div className="grid grid-cols-2 gap-1.5 items-end">
        <Field label="Dieta"><TextInput value={s.dietaVia} onChange={(dietaVia)=>set({dietaVia})} placeholder="Ex.: Enteral, oral, líquido-pastosa, zero" /></Field>
        <Field label="Tipo de dieta"><TextInput value={s.dietaTipo??''} onChange={(dietaTipo)=>set({dietaTipo})} placeholder="Ex.: HAS, DM, nefropata" /></Field>
      </div>
      {s.dietaVia&&s.dietaVia.toLocaleLowerCase('pt-BR')!=='zero'&&<Field label="Vazão da dieta (mL/h)"><TextInput type="number" min={0} value={s.dietaVazao??''} onChange={(dietaVazao)=>set({dietaVazao})} placeholder="Ex.: 40" /></Field>}</>}

      {part==="dieta"&&!pediatria&&<div className="p6-hydration-grid grid grid-cols-2 sm:grid-cols-4 gap-1.5 items-start rounded-md border border-border bg-background p-1.5 [&>*]:min-w-0">
        <Field label="Hidratação">
          <SelectInput
            value={s.hidroVia}
            onChange={(v) => set({ hidroVia: v as typeof s.hidroVia })}
            placeholder="Selecione..."
            options={[
              { value: 'venosa', label: 'Venosa' },
              { value: 'oral_gavagem', label: 'Oral / Gavagem' },
              { value: 'ambas', label: 'Venosa + Oral / Gavagem' },
            ]}
          />
        </Field>
        {s.hidroVia === 'ambas' ? <div className="col-span-4 grid grid-cols-1 gap-2 rounded border p-2 sm:grid-cols-2"><div className="space-y-2 rounded border bg-white p-2 text-slate-900"><b className="text-xs font-extrabold">Venosa / EV</b><Field label="Solução EV"><SelectInput value={s.hidroVenosaSol||''} onChange={hidroVenosaSol=>set({hidroVenosaSol})} options={['Ringer Simples (RS)','Ringer Lactato (RL)','SF 0,9%','SF 0,45%','SF 3%','SG 5%','SG 10%','SG 50%','Solução Glicofisiológica','Solução Salina','Albumina 5%','Albumina 20%','Albumina 25%','Outra solução']}/></Field><Field label="Volume EV (mL/24h)"><TextInput value={s.hidroVenosaVol||''} onChange={hidroVenosaVol=>set({hidroVenosaVol})}/></Field><Field label="Vazão EV (mL/h)"><TextInput value={s.hidroVenosaMlH||''} onChange={hidroVenosaMlH=>set({hidroVenosaMlH})}/></Field></div><div className="space-y-2 rounded border border-emerald-300 bg-emerald-50 p-2 text-emerald-950"><b className="text-xs font-extrabold">Oral / Gavagem</b><Field label="Solução oral"><SelectInput value={s.hidroOralSol||''} onChange={hidroOralSol=>set({hidroOralSol})} options={['Água livre','Água filtrada','Solução de reidratação oral','Outra solução oral']}/></Field><Field label="Volume por dose (mL)"><TextInput value={s.hidroOralDoseMl||''} onChange={hidroOralDoseMl=>set({hidroOralDoseMl})}/></Field><Field label="Intervalo (h)"><TextInput value={s.hidroOralIntervaloH||''} onChange={hidroOralIntervaloH=>set({hidroOralIntervaloH})}/></Field></div></div> : s.hidroVia === 'venosa' ? (
          <Field label="Solução">
            <SelectInput
              value={s.hidroSol}
              onChange={(hidroSol) => set({ hidroSol })}
              options={['Ringer Simples (RS)','Ringer Lactato (RL)','SF 0,9%','SF 0,45%','SF 3%','SG 5%','SG 10%','SG 50%','Solução Glicofisiológica','Solução Salina','Albumina 5%','Albumina 20%','Albumina 25%','Outra solução']}
            />
          </Field>
        ) : s.hidroVia === 'oral_gavagem' ? <Field label="Solução"><SelectInput value={s.hidroSol} onChange={hidroSol=>set({hidroSol})} options={['Água livre','Água filtrada','Solução de reidratação oral','Outra solução oral']} /></Field> : null}
        {s.hidroVia === 'oral_gavagem'&&<><Field label="Volume por dose (mL)"><TextInput type="number" value={s.hidroDoseMl||''} onChange={hidroDoseMl=>set({hidroDoseMl})}/></Field><Field label="Intervalo (h)"><TextInput type="number" value={s.hidroIntervaloH||''} onChange={hidroIntervaloH=>set({hidroIntervaloH})}/></Field></>}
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
      </div>}



      {part==="dieta"&&<details className="rounded-md border border-border p-2 text-xs"><summary className="cursor-pointer font-semibold">Restrição hídrica e meta de balanço</summary><div className="mt-2 grid grid-cols-2 gap-2"><label className="flex items-center gap-2"><input type="checkbox" checked={!!s.restricaoHidrica} onChange={e=>set({restricaoHidrica:e.target.checked})}/>Restrição hídrica</label><Field label="Limite (mL/24h)"><TextInput type="number" value={s.limiteHidrico24h||''} onChange={limiteHidrico24h=>set({limiteHidrico24h})}/></Field><Field label="Ingesta aferida (mL/24h)"><TextInput type="number" value={s.ingestaHidrica24h||''} onChange={ingestaHidrica24h=>set({ingestaHidrica24h})}/></Field><Field label="Meta máxima de BH (mL)"><TextInput type="number" value={s.metaBalanco24h||''} onChange={metaBalanco24h=>set({metaBalanco24h})}/></Field></div></details>}
      {part==="dva"&&<div className="space-y-2 rounded-md border p6-pastel-red p-2">
        <div className="grid grid-cols-2 gap-2 items-start [&>*]:min-w-0">
          <YesNo label="Drogas Vasoativas (DVA)" pending={!s.confirmacoes?.dva} value={s.dvaSim} onChange={(dvaSim)=>set({dvaSim,confirmacoes:{...s.confirmacoes,dva:true}} as any)}/>
          {!s.dvaSim ? <div className="rounded-md border border-border p-2"><Checkbox checked={s.dvaStop??false} onChange={(dvaStop)=>set({dvaStop,dvaStopData:dvaStop?s.dvaStopData:''})}>STOP DVA?</Checkbox>{s.dvaStop&&<Field label="Data do STOP DVA"><TextInput type="date" value={s.dvaStopData??''} onChange={(dvaStopData)=>set({dvaStopData})}/></Field>}</div> : <IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="choque"/>}
        </div>
        {s.dvaSim&&<div className="rounded-md border border-border p-2 space-y-2">
          <strong className="text-xs">DVA · selecionar, preencher e confirmar</strong>
          {pendenciasDva.length>0&&<p className="text-[10px] font-semibold text-red-600 dark:text-red-400" role="status"><span aria-hidden="true">*</span> Pendente para revisar: {pendenciasDva.join(' · ')} (não obrigatório)</p>}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <select aria-label="Selecionar DVA" className="min-w-0 rounded border bg-background p-2 text-xs" value={dvaSelecionada} onChange={e=>setDvaSelecionada(e.target.value)}><option value="">Selecionar...</option>{DVAS.map(d=><option key={d.k} value={d.k}>{d.n}</option>)}</select>
            <button type="button" disabled={!dvaSelecionada} className="rounded bg-primary px-3 py-1.5 text-xs text-primary-foreground disabled:opacity-40" onClick={()=>setDvaAberta(dvaSelecionada)}>+ Adicionar</button>
          </div>
          <div className="p6-dva-drug-grid grid grid-cols-2 gap-1.5 [&>*]:min-w-0">{DVAS.filter(d=>infusaoAtiva(s.dva?.[d.k])||dvaAberta===d.k).map(d=>{
            const inf=s.dva?.[d.k]??{conc:'',vazao:''}
            const setInf=(patch:Partial<typeof inf>)=>update(p=>({...p,dva:{...p.dva,[d.k]:{...(p.dva?.[d.k]??{conc:'',vazao:''}),on:true,...patch}}}))
            const dose=doseDva(d.k,inf.conc,inf.vazao,s.peso)
            const vaso=d.k==='vasopressina'
            const preenchida=infusaoAtiva(inf)
            const aberta=dvaAberta===d.k
            return <div key={d.k} data-p6-dva-drug={d.k} data-p6-dva-active={preenchida?'true':'false'} className={(aberta?'col-span-2 p6-dva-drug-card--open ':'')+(preenchida?'p6-dva-drug-card--active ':'')+'p6-dva-drug-card min-w-0 rounded-lg border-2 border-red-300 bg-red-50 p-2.5 shadow-sm dark:border-red-800 dark:bg-red-950/40'}>
              <button type="button" className="p6-dva-drug-button flex w-full items-center gap-2 text-left text-sm font-bold text-red-900 dark:text-red-100" onClick={()=>setDvaAberta(aberta?'':d.k)}><span aria-hidden="true" className="p6-dva-drug-icon flex size-8 shrink-0 items-center justify-center rounded-full bg-red-600 text-base text-white">⚡</span><span className="min-w-0 flex-1">{d.n}<span className="mt-0.5 block text-xs font-semibold text-red-800/80 dark:text-red-200/80">{dose!==null?dose.toFixed(vaso?3:2)+' '+(vaso?'UI/min':'mcg/kg/min'):'Dose ainda não calculada'}</span></span></button>
              {aberta&&<div className="mt-2 space-y-2">
                <Grid><Field label={'Concentração ('+d.unidade+')'}><TextInput type="number" value={inf.conc} onChange={conc=>setInf({conc})}/></Field><Field label="Vazão (mL/h)"><TextInput type="number" value={inf.vazao} onChange={vazao=>setInf({vazao})}/></Field></Grid>
                <Result>Dose: {dose===null?'—':dose.toFixed(vaso?3:2)} {vaso?'UI/min':'mcg/kg/min'}</Result>
                {dose!==null&&((d.k==='vasopressina'&&dose>0.04)||(d.k==='nipride'&&dose>10))&&<Alert tone="danger">Dose acima da referência de segurança. Conferir preparo e protocolo institucional.</Alert>}
                <span className="block text-[10px] text-muted-foreground">Conferir concentração final, unidades e protocolo institucional.</span>
                <div className="flex gap-2"><button type="button" className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground" onClick={()=>setDvaAberta('')}>Confirmar</button><button type="button" className="rounded border px-2 py-1 text-xs text-destructive" onClick={()=>{setInf({on:false,conc:'',vazao:'',textoImportado:''});setDvaAberta('')}}>Remover</button></div>
              </div>}
            </div>
          })}</div>
          <Grid><Field className="p6-dva-perfusion-field" label="TEC (seg)"><TextInput value={s.tec} onChange={tec=>set({tec})}/></Field><Field className="p6-dva-perfusion-field" label={s.dvaSim&&!String(s.lactato||'').trim()?'Lactato * (pendente)':'Lactato'}><TextInput value={s.lactato} onChange={lactato=>set({lactato})}/></Field></Grid>
        </div>}
      </div>}
      {part==="sedacao"&&<div className="space-y-2">
        <label className="flex flex-wrap items-center gap-2 rounded-md border border-teal-500/30 bg-teal-500/5 p-2 text-xs font-semibold">Estado geral
          <select aria-label="Estado geral do paciente" value={s.estadoGeralP6||''} onChange={e=>set({estadoGeralP6:(e.target.value||undefined) as 'regular'|'grave'|'gravissimo'|undefined})} className="min-w-0 flex-1 rounded border bg-background p-2 text-xs"><option value="">Não informado</option><option value="regular">Regular estado geral (REG)</option><option value="grave">Grave estado geral (GEG)</option><option value="gravissimo">Gravíssimo estado geral (GGEG)</option></select>
        </label>
        <div className={espelho?"grid grid-cols-1 gap-1.5 items-start [&>*]:min-w-0":"grid grid-cols-2 gap-2 items-start [&>*]:min-w-0"}>
          <div className="min-w-0 space-y-2 rounded-md border border-blue-500/40 bg-blue-500/10 p-2">
            <YesNo label="Sedoanalgesia" value={s.sedoSim} onChange={sedoSim=>set({sedoSim,...(sedoSim?{sedoStop:false,sedoStopData:'',sedoStopHora:''}:{})})}/>
            <div className="rounded-md border border-border p-2"><Checkbox checked={s.sedoStop??false} onChange={sedoStop=>{update(st=>({...st,sedoStop,sedoStopData:sedoStop?(st.sedoStopData||hoje):'',sedoStopHora:sedoStop?(st.sedoStopHora||new Date().toTimeString().slice(0,5)):'',sedoSim:sedoStop?false:st.sedoSim,sedo:sedoStop?Object.fromEntries(Object.entries(st.sedo).map(([k,v])=>[k,{...v,on:false}])):st.sedo}));if(sedoStop)setSedAberto('')}}>STOP sedoanalgesia?</Checkbox>{s.sedoStop&&<div className="grid grid-cols-2 gap-2"><Field label="Data do STOP"><TextInput type="date" value={s.sedoStopData??''} onChange={sedoStopData=>set({sedoStopData})}/></Field><Field label="Hora do STOP"><input aria-label="Hora do STOP" type="time" value={s.sedoStopHora??''} onChange={e=>set({sedoStopHora:e.target.value})} className="w-full rounded border bg-background p-2 text-xs"/></Field></div>}</div>
          </div>
      <details className="min-w-0 rounded-md border border-violet-500/40 bg-violet-500/10 p-2">
        <summary className="cursor-pointer text-sm font-bold">Avaliação neurológica · {[s.rass?'RASS '+s.rass:'',glasgowTotal(s)!==null?'Glasgow '+glasgowTotal(s)+(s.glasgowVerbal==='T'?'T':'/15'):''].filter(Boolean).join(' · ')||'Não informado'}</summary>
        <div className="mt-2 flex flex-col gap-1.5">
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={!!s.rassProfundoNecessario} onChange={e=>set({rassProfundoNecessario:e.target.checked})}/> Necessidade clínica de RASS -4 ou -5</label>
        {s.sedoSim ? <div className="grid grid-cols-1 gap-1.5 [&>*]:min-w-0">
          <Field label="RASS"><SelectInput value={s.rass} onChange={(rass)=>set({rass})} placeholder="Selecione..." options={RASS}/></Field>
          <Field label="BPS"><SelectInput value={s.bps} onChange={(bps)=>set({bps})} placeholder="Selecione..." options={['3','4','5','6','7','8','9','10','11','12']}/></Field>
          <Field label="Pupilas"><SelectInput value={s.pupilas} onChange={(pupilas)=>set({pupilas})} placeholder="Selecione..." options={['Isocóricas e fotorreagentes','Isocóricas e não fotorreagentes','Anisocóricas e fotorreagentes','Anisocóricas e não fotorreagentes','Mióticas','Midriáticas']}/></Field>
        </div> : <>
          <div className="grid grid-cols-1 gap-1.5">
            <Field label="Glasgow ocular"><SelectInput value={s.glasgowOcular} onChange={(glasgowOcular)=>set({glasgowOcular})} placeholder="O" options={[{value:'4',label:'4 — Espontânea'},{value:'3',label:'3 — À voz'},{value:'2',label:'2 — À pressão'},{value:'1',label:'1 — Ausente'}]}/></Field>
            <Field label={pediatria?'Glasgow verbal pediátrico':'Glasgow verbal'}><SelectInput value={s.glasgowVerbal} onChange={(glasgowVerbal)=>set({glasgowVerbal})} placeholder="V" options={pediatria?[{value:'5',label:'5 — Sorri, balbucia ou interage apropriadamente'},{value:'4',label:'4 — Choro consolável ou interação reduzida'},{value:'3',label:'3 — Choro persistente ou palavras inadequadas'},{value:'2',label:'2 — Gemidos ou sons incompreensíveis'},{value:'1',label:'1 — Sem resposta'},{value:'T',label:'T — Intubado'}]:[{value:'5',label:'5 — Orientado'},{value:'4',label:'4 — Confuso'},{value:'3',label:'3 — Palavras'},{value:'2',label:'2 — Sons'},{value:'1',label:'1 — Ausente'},{value:'T',label:'T — Intubado'}]}/></Field>
            <Field label="Glasgow motora"><SelectInput value={s.glasgowMotora} onChange={(glasgowMotora)=>set({glasgowMotora})} placeholder="M" options={[{value:'6',label:'6 — Obedece comandos'},{value:'5',label:'5 — Localiza'},{value:'4',label:'4 — Flexão normal'},{value:'3',label:'3 — Flexão anormal'},{value:'2',label:'2 — Extensão'},{value:'1',label:'1 — Ausente'}]}/></Field>
          </div>
          <div className="grid grid-cols-1 gap-1.5 items-end"><Result>Glasgow total: {s.glasgowVerbal === 'T' ? (s.glasgowOcular && s.glasgowMotora ? `${glasgowTotal(s)}T (O${s.glasgowOcular}+V1+M${s.glasgowMotora})` : '--T') : glasgowTotal(s) ?? '--'}</Result>
          <Field label="Pupilas"><SelectInput value={s.pupilas} onChange={(pupilas)=>set({pupilas})} placeholder="Selecione..." options={['Isocóricas e fotorreagentes','Isocóricas e não fotorreagentes','Anisocóricas e fotorreagentes','Anisocóricas e não fotorreagentes','Mióticas','Midriáticas']}/></Field></div>
          <Field label="Descrição neurológica"><TextInput value={s.neuroDescricao} onChange={(neuroDescricao)=>set({neuroDescricao})} placeholder="Ex: consciente e orientado, desorientado, afásico, arresponsivo..." /></Field>
        </>}
        </div>
      </details>
        </div>
        {s.sedoSim&&<div className="rounded-md border border-border p-2 space-y-2">
          <strong className="text-xs">Sedoanalgesia · selecionar, preencher e confirmar</strong>
          {pendenciasSedo.length>0&&<p className="text-[10px] font-semibold text-red-600 dark:text-red-400" role="status"><span aria-hidden="true">*</span> Pendente para revisar: {pendenciasSedo.join(' · ')} (não obrigatório)</p>}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <select aria-label="Selecionar sedativo" className="min-w-0 rounded border bg-background p-2 text-xs" value={sedSelecionado} onChange={e=>setSedSelecionado(e.target.value)}><option value="">Selecionar...</option>{SEDATIVOS.map(f=><option key={f.k} value={f.k}>{f.n}</option>)}</select>
            <button type="button" disabled={!sedSelecionado} className="rounded bg-primary px-3 py-1.5 text-xs text-primary-foreground disabled:opacity-40" onClick={()=>{update(p=>({...p,sedo:{...p.sedo,[sedSelecionado]:{...p.sedo[sedSelecionado],on:true}}}));setSedAberto(sedSelecionado)}}>+ Adicionar</button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 [&>*]:min-w-0">{SEDATIVOS.filter(f=>s.sedo?.[f.k]?.on||sedAberto===f.k).map(f=>{
            const sed=s.sedo[f.k]
            const setSed=(patch:Partial<typeof sed>)=>update(p=>({...p,sedo:{...p.sedo,[f.k]:{...p.sedo[f.k],...patch}}}))
            const limits:Record<string,{unit:string,max:number,factor:number}>={propofol:{unit:'mcg/kg/min',max:50,factor:60},midazolam:{unit:'mg/kg/h',max:0.1,factor:1},fentanil:{unit:'mcg/kg/h',max:5,factor:1},precedex:{unit:'mcg/kg/h',max:0.7,factor:1}}
            const cfg=limits[f.k]
            const conc=Number((sed.conc||'').replace(',','.'))
            const target=Number((sed.alvo||'').replace(',','.'))
            const weight=Number(String(s.peso||'').replace(',','.'))
            const rate=cfg&&conc>0&&weight>0&&target>0?target*weight*cfg.factor/conc:null
            const actual=cfg&&conc>0&&weight>0&&Number(sed.vazao)>0?conc*Number(sed.vazao)/(weight*cfg.factor):null
            return <div key={f.k} className={(sedAberto===f.k?'col-span-2 ':'')+'min-w-0 rounded-lg border-2 border-violet-300 bg-violet-50 p-2.5 shadow-sm dark:border-violet-800 dark:bg-violet-950/40'}>
              <button type="button" className="flex w-full items-center gap-2 text-left text-sm font-bold text-violet-950 dark:text-violet-100" onClick={()=>setSedAberto(sedAberto===f.k?'':f.k)}><span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-base text-white">✚</span><span className="min-w-0 flex-1">{(!sed.conc||!sed.vazao)&&<span className="mr-1 text-red-600 dark:text-red-400" title="Concentração ou vazão pendente">*</span>}{f.n}<span className="mt-0.5 block text-xs font-semibold text-violet-800/80 dark:text-violet-200/80">{sed.vazao||'—'} mL/h</span></span></button>
              {sed.textoImportado&&<p className="mt-1 whitespace-pre-wrap text-[10px] text-muted-foreground">Registro de origem: {sed.textoImportado}</p>}{sedAberto===f.k&&<div className="mt-2 space-y-2">
                <div className="grid grid-cols-2 gap-2 [&>*]:min-w-0">
                  <Field label="Vazão (mL/h)"><TextInput type="number" value={sed.vazao} onChange={vazao=>setSed({vazao})}/></Field>
                  <Field label={f.k==='midazolam'?'Concentração final (mg/mL)':'Concentração final (mcg/mL)'}><TextInput type="number" value={sed.conc||''} onChange={conc=>setSed({conc})}/></Field>
                  {cfg&&<Field label={'Dose-alvo ('+cfg.unit+')'}><TextInput type="number" value={sed.alvo||''} onChange={alvo=>setSed({alvo})}/></Field>}
                </div>
                {rate!==null&&<Result>Vazão calculada: {rate.toFixed(2)} mL/h</Result>}
                {actual!==null&&<Result>Dose na vazão informada: {actual.toFixed(3)} {cfg.unit}</Result>}
                {cfg&&(target>cfg.max||(actual!==null&&actual>cfg.max))&&<Alert tone="danger">Dose acima da faixa de referência. Conferir indicação, diluição e protocolo.</Alert>}
                <span className="block text-[10px] text-muted-foreground">Conferir unidade, preparo e protocolo institucional.</span>
                <div className="flex gap-2"><button type="button" className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground" onClick={()=>setSedAberto('')}>Confirmar</button><button type="button" className="rounded border px-2 py-1 text-xs text-destructive" onClick={()=>{setSed({on:false});setSedAberto('')}}>Remover</button></div>
              </div>}
            </div>
          })}</div>
        </div>}
      </div>}

      {part==="oxigenio"&&<><FotoClinica tipo="ventilador" s={s} set={set} update={update} hoje={hoje}/><div className="grid grid-cols-2 gap-2 items-start rounded-md border border-teal-500/35 bg-teal-500/5 p-1.5 [&>*]:min-w-0"><div className="min-w-0"><YesNo label="Suporte de O2" pending={!s.confirmacoes?.o2} value={s.o2Sim} onChange={(o2Sim) => set({ o2Sim,confirmacoes:{...s.confirmacoes,o2:true} } as any)}>
        <div className="grid grid-cols-2 gap-1.5 items-end [&>*]:min-w-0">
        <Field label="Interface">
          <SelectInput
            value={s.o2Interface}
            onChange={(o2Interface) => set({ o2Interface })}
            options={[
              'Cateter Nasal',
              'MNR',
              ...(pediatria ? ['Cateter nasal de alto fluxo', 'Máscara de Venturi'] : []),
              { value: 'iot', label: 'IOT' },
              { value: 'tqt', label: 'TQT' },
            ]}
          />
        </Field>
        {(s.o2Interface === 'MNR' || s.o2Interface === 'Cateter Nasal' || pediatria && ['Cateter nasal de alto fluxo','Máscara de Venturi'].includes(s.o2Interface)) && <Field label="Fluxo O₂ (L/min)"><TextInput type="number" step="0.5" min={0} value={s.o2Litros ?? ''} onChange={(o2Litros)=>set({o2Litros})} placeholder="Fluxo ajustado" /></Field>}
        {pediatria&&['Cateter nasal de alto fluxo','Máscara de Venturi'].includes(s.o2Interface)&&<Field label="FiO₂ ajustada no dispositivo (%)"><TextInput type="number" min={21} max={100} step="1" value={s.o2FiO2??''} onChange={(o2FiO2)=>set({o2FiO2})} placeholder="Ex: 40" /></Field>}
        </div>
      </YesNo></div>
      <div className="min-w-0 rounded-md border border-border p-2">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] items-end gap-1">
          <YesNo label="Cabeceira elevada" pending={!s.confirmacoes?.cabeceira} value={s.cabeceiraElevada ?? false} onChange={(cabeceiraElevada) => set({ cabeceiraElevada, cabeceiraGraus: cabeceiraElevada ? s.cabeceiraGraus : '',confirmacoes:{...s.confirmacoes,cabeceira:true} } as any)} />
          {s.cabeceiraElevada && <Field label="Inclinação"><SelectInput value={s.cabeceiraGraus ?? ''} onChange={(cabeceiraGraus) => set({ cabeceiraGraus })} options={['15','30','45'].map(v=>({value:v,label:v+'°'}))} /></Field>}
        </div>
      </div>
      {s.o2Sim && (s.o2Interface === 'iot' || s.o2Interface === 'tqt') && <details className="col-span-2 min-w-0 rounded-md border border-emerald-600/40 bg-emerald-500/10 p-3">
        <summary className="cursor-pointer text-base font-extrabold"><span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1"><AirVent className="size-5" aria-hidden="true"/>Ventilação mecânica · parâmetros<span className="text-sm font-semibold text-muted-foreground">{[s.vmModo,...([['FiO₂',s.vmParametrosP6?.fio2,'%'],['PEEP',s.vmParametrosP6?.peep,'cmH₂O'],['FR',s.vmParametrosP6?.frequencia,'irpm'],['PS',s.vmParametrosP6?.pressaoSuporte,'cmH₂O'],['VC',s.vmParametrosP6?.volumeCorrente,'mL']] as const).filter(([,value])=>value?.trim()).map(([label,value,unit])=>`${label} ${value}${unit==='%'?'%':' '+unit}`)].filter(Boolean).join(' · ')}</span></span></summary>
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
            <VentiladorP6 s={s} set={set} update={update} hoje={hoje}/>
          </div>
        </div>
      </details>}
      </div></>}
      {part==="sedacao"&&<><IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="sedacao"/><details className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3"><summary className="cursor-pointer text-base font-extrabold text-amber-900 dark:text-amber-200">Gráfico comparativo da ventilação · FiO₂, pressões e modos</summary><div className="mt-2"><GraficoVentilacaoP6 historico={s.vmHistoricoP6||[]}/></div></details></>}

      {part==="dispositivos"&&<IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="dispositivos" />}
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

export function ProfilaxiasAtb({ s, set, update, hoje, part = 'tudo' }: SectionProps & {part?: 'tudo'|'profilaxias'|'atb-atual'|'atb-previo'|'atb'}) {
  const clearance = calcTfg(s)
  const finalizando = atbsFinalizando(s, hoje)
  const [selecionandoAtb, setSelecionandoAtb] = useState(false)
  const [atbsSelecionados, setAtbsSelecionados] = useState<number[]>([])
  return (
    <Section index={4} title={part==='profilaxias'?'Profilaxias':part==='atb'?'Antibióticos':part==='atb-atual'?'Antibióticos atuais':'Profilaxias e Antibióticos'}>
      {(part==='tudo'||part==='profilaxias')&&<>
      <AvaliacaoProfilaxiasP6 s={s} update={update}/>
      <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2">
      <div className="min-w-0 space-y-2 rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-950 dark:border-rose-900 dark:bg-rose-950/25 dark:text-rose-100"><YesNo label="Profilaxia TEV / Anticoagulação" value={s.tevSim} onChange={(tevSim) => set({ tevSim })}>
        <SelectInput value={nomeProfilaxiaAtual(s.tevTxt,'tev')} onChange={(tevTxt)=>set({ tevTxt })} placeholder="Selecione o medicamento" options={['Enoxaparina','Heparina não fracionada']} />
      </YesNo>
      {s.tevSim&&/enoxaparina/i.test(nomeProfilaxiaAtual(s.tevTxt,'tev'))&&<Alert tone="warning">Conferir dose, indicação, peso e ClCr na prescrição. Ajuste renal não é automático.</Alert>}</div>

      <div className="min-w-0 space-y-2 rounded-lg border border-sky-200 bg-sky-50 p-2 text-sky-950 dark:border-sky-900 dark:bg-sky-950/25 dark:text-sky-100"><YesNo label="Profilaxia LAMG" value={s.lamgSim} onChange={(lamgSim) => set({ lamgSim })}>
        <SelectInput value={nomeProfilaxiaAtual(s.lamgTxt,'lamg')} onChange={(lamgTxt)=>set({ lamgTxt })} placeholder="Selecione o medicamento" options={['Omeprazol','Pantoprazol','Famotidina']} />
      </YesNo>
      {s.lamgSim&&/famotidina/i.test(nomeProfilaxiaAtual(s.lamgTxt,'lamg'))&&<Alert tone="warning">Famotidina: avaliar ajuste conforme função renal.</Alert>}</div>

      </div>
      </>}
      {(part!=='profilaxias')&&<div className="space-y-1">
        {(part==='tudo'||part==='atb-atual'||part==='atb')&&<details onToggle={e=>{const atual=e.currentTarget;if(atual.open)atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="rounded-lg border-2 border-emerald-500/60 bg-emerald-50/70 p-2 dark:bg-emerald-950/25">
          <summary onClick={e=>{const atual=e.currentTarget.parentElement as HTMLDetailsElement;atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="cursor-pointer text-base leading-7 font-extrabold text-emerald-900 dark:text-emerald-200">Antibióticos atuais · {s.atbSim?s.atbs.filter(a=>a.nome).map(a=>a.nome).join(' · ')||'sem registro':'não'}</summary>
          <div className="mt-2"><div className="mb-2 space-y-2 rounded border border-border p-2">
            <button type="button" disabled={!s.atbs.some(a=>a.nome.trim())} className="rounded border border-primary px-3 py-2 text-xs font-semibold disabled:opacity-40" onClick={()=>{setSelecionandoAtb(v=>!v);setAtbsSelecionados([])}}>Selecionar antibióticos para prévios</button>
            {selecionandoAtb&&<div className="space-y-2">
              <p className="text-xs text-muted-foreground">Marque apenas os antibióticos que deseja encerrar. Os outros permanecerão atuais.</p>
              {s.atbs.map((a,i)=>a.nome.trim()&&<label key={i} className="flex items-center gap-2 rounded border border-border p-2 text-xs"><input type="checkbox" checked={atbsSelecionados.includes(i)} onChange={e=>setAtbsSelecionados(v=>e.target.checked?[...v,i]:v.filter(x=>x!==i))}/>{a.nome}</label>)}
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={!atbsSelecionados.length} className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-40" onClick={()=>{const indices=[...atbsSelecionados];if(!window.confirm(`Transferir ${indices.length} antibiótico(s) selecionado(s) para prévios?`))return;update(st=>{const escolhidos=st.atbs.filter((a,i)=>indices.includes(i)&&a.nome.trim());if(!escolhidos.length)return st;const restantes=st.atbs.filter((_,i)=>!indices.includes(i));return {...st,atbsPrev:[...st.atbsPrev.filter(a=>a.nome.trim()),...escolhidos.map(a=>({...a,fim:a.fim||hoje}))],atbPrevSim:true,atbs:restantes.length?restantes:[emptyAtb()],atbSim:true}});setAtbsSelecionados([]);setSelecionandoAtb(false)}}>Confirmar transferência</button>
                <button type="button" className="rounded border px-3 py-2 text-xs" onClick={()=>{setSelecionandoAtb(false);setAtbsSelecionados([])}}>Cancelar</button>
              </div>
            </div>}
          </div><YesNo label="Antibióticos atuais" pending={!s.confirmacoes?.atb} value={s.atbSim} onChange={(atbSim)=>set({atbSim,confirmacoes:{...s.confirmacoes,atb:true}} as any)}>
            {finalizando.length>0&&<Alert tone="danger">Avaliar antibioticoterapia: {finalizando.map(a=>a.nome).join(', ')}</Alert>}
            <AtbList titulo="Antibióticos atuais" atbs={s.atbs} clearance={clearance} peso={s.peso} hoje={hoje} onChange={(atbs)=>set({atbs})}/>
          </YesNo></div>
        </details>}
        {(part==='tudo'||part==='atb-atual'||part==='atb')&&<IntegracoesP6 s={s} set={set} update={()=>{}} hoje={hoje} part="atb" />}
        {(part==='tudo'||part==='atb-previo'||part==='atb')&&<details onToggle={e=>{const atual=e.currentTarget;if(atual.open)atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="rounded-lg border-2 border-amber-500/60 bg-amber-50/70 p-2 dark:bg-amber-950/25">
          <summary onClick={e=>{const atual=e.currentTarget.parentElement as HTMLDetailsElement;atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="cursor-pointer text-base leading-7 font-extrabold text-amber-900 dark:text-amber-200">Antibióticos prévios · {s.atbPrevSim?s.atbsPrev.filter(a=>a.nome).map(a=>a.nome).join(' · ')||'sem registro':'não'}</summary>
          <div className="mt-2"><YesNo label="Antibióticos prévios" pending={!s.confirmacoes?.atbPrev} value={s.atbPrevSim} onChange={(atbPrevSim)=>set({atbPrevSim,confirmacoes:{...s.confirmacoes,atbPrev:true}} as any)}>
            <AtbList titulo="Antibióticos prévios" atbs={s.atbsPrev} clearance={clearance} peso={s.peso} hoje={hoje} comFim onChange={(atbsPrev)=>set({atbsPrev})}/>
          </YesNo></div>
        </details>}
      </div>}
    </Section>
  )
}




