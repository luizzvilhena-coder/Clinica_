import {FaixaVazao} from '../faixa-vazao'
import {PreparoMedicacao} from '../preparo-medicacao'
import {aplicarPadraoSeguro,referenciaSedo,referenciaDva,PERFIS_SEDO,PERFIS_DVA,unidadeDoseDva,doseSedo,numeroInfusao} from '@/lib/preparos-infusao'
import {escalaNeurologica} from '@/lib/escala-neurologica'

import { FotoClinica } from '../foto-clinica'
import { IntegracoesP6 } from './integracoes-p6'
import { VentiladorP6, GraficoVentilacaoP6 } from './ventilador-p6'
import { useState } from 'react'
import { AirVent, RefreshCcw, UtensilsCrossed, Droplet, Pill, Bug, Clock, Skull, X } from 'lucide-react'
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

function resumoRass(valor?: string) {
  const texto = String(valor || '').trim()
  if (!texto) return ''
  const match = texto.match(/^([+-]?\d+)\s*(.*)$/)
  if (!match) return texto
  const grau = match[1].replace('-', '−')
  return `RASS ${grau}${match[2] ? ' · ' + match[2].toLocaleLowerCase('pt-BR') : ''}`
}

function DoseLabel({ conc, vazao, peso }: { conc: string; vazao: string; peso: string }) {
  const dose = doseMcgKgMin(conc, vazao, peso)
  return <Result>Dose: {dose === null ? '--' : dose.toFixed(2)} mcg/kg/min</Result>
}

function clampInt(v: string, min: number, max: number) {
  const n = parseInt(v, 10)
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

function QuantidadeAtb({titulo,atbs,onChange}:{titulo:string;atbs:Atb[];onChange:(atbs:Atb[])=>void}){
 return <label className="flex items-center gap-1 text-xs font-semibold"><span className="sr-only">Quantidade de {titulo}</span><select aria-label={'Quantidade de '+titulo} value={atbs.length} onChange={e=>onChange(resize(atbs,clampInt(e.target.value,1,10),emptyAtb))} className="h-9 w-12 rounded border bg-background px-1 text-center text-sm font-bold">{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label>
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
  const neuroEscala=escalaNeurologica(s)
  const sedativosAtivos = SEDATIVOS.filter(f=>s.sedo?.[f.k]?.on)
  const pendenciasSedo = s.sedoSim ? [
    ...(sedativosAtivos.length===0?['selecionar sedativo']:[]),
    ...sedativosAtivos.flatMap(f=>[!s.sedo?.[f.k]?.conc?'concentração de '+f.n:'',!s.sedo?.[f.k]?.vazao?'vazão de '+f.n:''].filter(Boolean)),
  ] : []
  const mlKg = hidroMlKg(s)
  const finalizando = atbsFinalizando(s, hoje)

  return (
    <Section index={1} title={{dieta:"Dieta e hidratação",hidratacao:"Hidratação",dva:"Drogas vasoativas",sedacao:"Sedação e avaliação neurológica",oxigenio:"Suporte de O2 e ventilatório",dispositivos:"Cateteres, dispositivos e cuidados especiais"}[part]}>
      {part==="dieta"&&<details className="mb-2"><summary><UtensilsCrossed aria-hidden="true" className="p6-subtopico-icone"/>Dieta</summary><div className="grid grid-cols-2 gap-1.5 items-end">
        <Field label="Dieta"><TextInput value={s.dietaVia} onChange={(dietaVia)=>set({dietaVia})} placeholder="Ex.: Enteral, oral, líquido-pastosa, zero" /></Field>
        <Field label="Tipo de dieta"><TextInput value={s.dietaTipo??''} onChange={(dietaTipo)=>set({dietaTipo})} placeholder="Ex.: HAS, DM, nefropata" /></Field>
      </div>
      {s.dietaVia&&s.dietaVia.toLocaleLowerCase('pt-BR')!=='zero'&&<Field label="Vazão da dieta (mL/h)"><TextInput type="number" min={0} value={s.dietaVazao??''} onChange={(dietaVazao)=>set({dietaVazao})} placeholder="Ex.: 40" /></Field>}</details>}

      {part==="dieta"&&<details><summary><Droplet aria-hidden="true" className="p6-subtopico-icone"/>Hidratação</summary>{!pediatria&&<div className="p6-hydration-grid grid grid-cols-2 sm:grid-cols-4 gap-1.5 items-start rounded-md border border-border bg-background p-1.5 [&>*]:min-w-0">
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
        {s.hidroVia === 'ambas' ? <div className="col-span-full grid grid-cols-1 gap-2 rounded border p-2 sm:grid-cols-2"><div className="space-y-2 rounded border bg-white p-2 text-slate-900"><b className="text-xs font-extrabold">Venosa / EV</b><Field label="Solução EV"><SelectInput value={s.hidroVenosaSol||''} onChange={hidroVenosaSol=>set({hidroVenosaSol})} options={['Ringer Simples (RS)','Ringer Lactato (RL)','SF 0,9%','SF 0,45%','SF 3%','SG 5%','SG 10%','SG 50%','Solução Glicofisiológica','Solução Salina','Albumina 5%','Albumina 20%','Albumina 25%','Outra solução']}/></Field><Field label="Volume EV (mL/24h)"><TextInput value={s.hidroVenosaVol||''} onChange={hidroVenosaVol=>set({hidroVenosaVol})}/></Field><Field label="Vazão EV (mL/h)"><TextInput value={s.hidroVenosaMlH||''} onChange={hidroVenosaMlH=>set({hidroVenosaMlH})}/></Field></div><div className="space-y-2 rounded border border-emerald-300 bg-emerald-50 p-2 text-emerald-950"><b className="text-xs font-extrabold">Oral / Gavagem</b><Field label="Solução oral"><SelectInput value={s.hidroOralSol||''} onChange={hidroOralSol=>set({hidroOralSol})} options={['Água livre','Água filtrada','Solução de reidratação oral','Outra solução oral']}/></Field><Field label="Volume por dose (mL)"><TextInput value={s.hidroOralDoseMl||''} onChange={hidroOralDoseMl=>set({hidroOralDoseMl})}/></Field><Field label="Intervalo (h)"><TextInput value={s.hidroOralIntervaloH||''} onChange={hidroOralIntervaloH=>set({hidroOralIntervaloH})}/></Field></div></div> : s.hidroVia === 'venosa' ? (
          <Field label="Solução">
            <SelectInput
              value={s.hidroSol}
              onChange={(hidroSol) => set({ hidroSol })}
              options={['Ringer Simples (RS)','Ringer Lactato (RL)','SF 0,9%','SF 0,45%','SF 3%','SG 5%','SG 10%','SG 50%','Solução Glicofisiológica','Solução Salina','Albumina 5%','Albumina 20%','Albumina 25%','Outra solução']}
            />
          </Field>
        ) : s.hidroVia === 'oral_gavagem' ? <Field label="Solução"><SelectInput value={s.hidroSol} onChange={hidroSol=>set({hidroSol})} options={['Água livre','Água filtrada','Solução de reidratação oral','Outra solução oral']} /></Field> : null}
        {s.hidroVia === 'oral_gavagem'&&<><Field label="Volume por dose (mL)"><TextInput type="number" value={s.hidroDoseMl||''} onChange={hidroDoseMl=>set({hidroDoseMl})}/></Field><Field label="Intervalo (h)"><TextInput type="number" value={s.hidroIntervaloH||''} onChange={hidroIntervaloH=>set({hidroIntervaloH})}/></Field></>}
        {s.hidroVia==='venosa'&&<Field label="Volume 24h (ml)">
          <TextInput type="number" value={s.hidroVol} onChange={(hidroVol) => set({ hidroVol })} placeholder="Ex: 2000" />
        </Field>}
        {s.hidroVia==='venosa'&&<Field label="Vazão (ml/h)">
          <TextInput type="number" value={s.hidroMlH ?? ''} onChange={(hidroMlH) => set({ hidroMlH })} placeholder="Ex: 83" />
        </Field>}
        <div className="col-span-full flex flex-wrap items-center gap-1.5">
        {mlKg !== null && mlKg > 30 && (
          <Alert tone="danger">Volume {'>'} 30 ml/kg ({mlKg.toFixed(1)} ml/kg em 24h)!</Alert>
        )}
        <Alert tone="info">Avaliar diurese</Alert>
        </div>
      </div>}



      <details className="rounded-md border border-border p-2 text-xs"><summary className="cursor-pointer font-semibold">Restrição hídrica e meta de balanço</summary><div className="mt-2 grid grid-cols-2 gap-2"><label className="flex items-center gap-2"><input type="checkbox" checked={!!s.restricaoHidrica} onChange={e=>set({restricaoHidrica:e.target.checked})}/>Restrição hídrica</label><Field label="Limite (mL/24h)"><TextInput type="number" value={s.limiteHidrico24h||''} onChange={limiteHidrico24h=>set({limiteHidrico24h})}/></Field><Field label="Ingesta aferida (mL/24h)"><TextInput type="number" value={s.ingestaHidrica24h||''} onChange={ingestaHidrica24h=>set({ingestaHidrica24h})}/></Field><Field label="Meta máxima de BH (mL)"><TextInput type="number" value={s.metaBalanco24h||''} onChange={metaBalanco24h=>set({metaBalanco24h})}/></Field></div></details></details>}
      {part==="dva"&&<div className="space-y-2 rounded-md border p6-pastel-red p-2">
        <div className="grid grid-cols-1 gap-2 items-start sm:grid-cols-[minmax(180px,0.8fr)_minmax(0,1.2fr)] [&>*]:min-w-0">
          <YesNo label="Drogas Vasoativas (DVA)" pending={!s.confirmacoes?.dva} value={s.dvaSim} onChange={(dvaSim)=>set({dvaSim,confirmacoes:{...s.confirmacoes,dva:true}} as any)}/>
          {s.dvaSim ? <div className="flex min-w-0 flex-wrap items-end gap-2">
            <label className="min-w-0 flex-[1_1_145px] text-xs font-semibold">Selecionar DVA<select aria-label="Selecionar DVA" className="mt-1 h-9 w-full min-w-0 rounded border bg-background px-2 text-xs" value={dvaSelecionada} onChange={e=>setDvaSelecionada(e.target.value)}><option value="">Selecionar...</option>{DVAS.map(d=><option key={d.k} value={d.k}>{d.n}</option>)}</select></label>
            <button type="button" disabled={!dvaSelecionada} className="h-9 shrink-0 rounded bg-primary px-3 text-xs text-primary-foreground disabled:opacity-40" onClick={()=>{update(p=>({...p,dva:{...p.dva,[dvaSelecionada]:{...aplicarPadraoSeguro(dvaSelecionada,p.dva[dvaSelecionada]||{conc:'',vazao:''}),on:true}}}));setDvaAberta(dvaSelecionada)}}>+ Adicionar</button>
          </div> : <div className="min-w-0 rounded-md border border-border p-2"><Checkbox checked={s.dvaStop??false} onChange={(dvaStop)=>set({dvaStop,dvaStopData:dvaStop?s.dvaStopData:''})}>STOP DVA?</Checkbox>{s.dvaStop&&<Field label="Data do STOP DVA"><TextInput type="date" value={s.dvaStopData??''} onChange={(dvaStopData)=>set({dvaStopData})}/></Field>}</div>}
        </div>
        {s.dvaSim&&<div className="rounded-md border border-border p-2 space-y-2">
          <div className="p6-dva-drug-grid grid grid-cols-2 gap-1.5 [&>*]:min-w-0">{DVAS.filter(d=>infusaoAtiva(s.dva?.[d.k])||dvaAberta===d.k).map(d=>{
            const inf=s.dva?.[d.k]??{conc:'',vazao:''}
            const setInf=(patch:Partial<typeof inf>)=>update(p=>({...p,dva:{...p.dva,[d.k]:{...(p.dva?.[d.k]??{conc:'',vazao:''}),on:true,...patch}}}))
            const dose=doseDva(d.k,inf.conc,inf.vazao,s.peso)
            const refDva=pediatria?undefined:referenciaDva(d.k,inf.refPerfil)
            const minDva=inf.refMin!==undefined?numeroInfusao(inf.refMin):refDva?.min
            const maxDva=inf.refMax!==undefined?numeroInfusao(inf.refMax):refDva?.max
            const faixaDvaValida=!(Number.isFinite(minDva)&&Number.isFinite(maxDva)&&minDva!>maxDva!)
            const vaso=d.k==='vasopressina'
            const preenchida=infusaoAtiva(inf)
            const aberta=dvaAberta===d.k
            return <div key={d.k} data-p6-dva-drug={d.k} data-p6-dva-active={preenchida?'true':'false'} className={(aberta?'col-span-2 p6-dva-drug-card--open ':'')+(preenchida?'p6-dva-drug-card--active ':'')+'p6-dva-drug-card min-w-0 rounded-lg border-2 border-red-300 bg-red-50 p-2.5 shadow-sm dark:border-red-800 dark:bg-red-950/40'}>
              <button type="button" className="p6-dva-drug-button flex w-full items-center gap-2 text-left text-sm font-bold text-red-900 dark:text-red-100" onClick={()=>setDvaAberta(aberta?'':d.k)}><span aria-hidden="true" className="p6-dva-drug-icon flex size-8 shrink-0 items-center justify-center rounded-full bg-red-600 text-base text-white">⚡</span><span className="min-w-0 flex-1">{d.n}<span className="mt-0.5 block text-xs font-semibold text-red-800/80 dark:text-red-200/80">{dose!==null?dose.toFixed(vaso?3:2)+' '+unidadeDoseDva(d.k):'Dose ainda não calculada'}</span></span></button>
              {aberta&&<div className="mt-2 space-y-2">
                <PreparoMedicacao droga={d.k} valor={inf} onChange={setInf}/>
                <Field label="Vazão [mL/h]"><TextInput type="number" value={inf.vazao} onChange={vazao=>setInf({vazao})}/></Field>
                <Result>Dose: {dose===null?'—':dose.toFixed(vaso?3:2)} {unidadeDoseDva(d.k)}</Result>
                {!pediatria&&<label className="block text-xs">Referência de infusão<select className="block w-full rounded border bg-background p-2" value={refDva?.id||''} onChange={e=>setInf({refPerfil:e.target.value,refMin:undefined,refMax:undefined})}>{(PERFIS_DVA[d.k]||[]).map(p=><option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>}
                <FaixaVazao conc={inf.conc} peso={s.peso} fator={60} porPeso={!['vasopressina','nitroglicerina'].includes(d.k)} minimo={minDva} maximo={maxDva} onChange={(campo,valor)=>setInf({[campo]:valor})}/>
                {faixaDvaValida&&dose!==null&&Number.isFinite(minDva)&&dose<minDva!-1e-9&&<Alert tone="info">Dose abaixo da referência informada. Avaliar resposta clínica.</Alert>}
                {faixaDvaValida&&dose!==null&&Number.isFinite(maxDva)&&dose>maxDva!+1e-9&&<Alert tone="danger">Dose acima da referência informada. Conferir preparo e protocolo.</Alert>}
                {refDva&&<p className="text-[10px]">{refDva.nota} <a className="underline" href={refDva.url} target="_blank" rel="noreferrer">Consultar fonte</a></p>}
                <span className="block text-[10px] text-muted-foreground">Conferir concentração final, unidades e protocolo institucional.</span>
                <div className="flex gap-2"><button type="button" className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground" onClick={()=>setDvaAberta('')}>Confirmar</button><button type="button" className="rounded border px-2 py-1 text-xs text-destructive" onClick={()=>{setInf({on:false,conc:'',vazao:'',textoImportado:''});setDvaAberta('')}}>Remover</button></div>
              </div>}
            </div>
          })}</div>
          <Grid><Field className="p6-dva-perfusion-field" label="TEC (seg)"><TextInput value={s.tec} onChange={tec=>set({tec})}/></Field><Field className="p6-dva-perfusion-field" label="Lactato"><TextInput value={s.lactato} onChange={lactato=>set({lactato})}/></Field></Grid>
        </div>}
      </div>}
      {part==="sedacao"&&<div className="space-y-2">
        <label className="flex flex-wrap items-center gap-2 rounded-md border border-teal-500/30 bg-teal-500/5 p-2 text-xs font-semibold">Estado geral
          <select aria-label="Estado geral do paciente" value={s.estadoGeralP6||''} onChange={e=>set({estadoGeralP6:(e.target.value||undefined) as 'regular'|'grave'|'gravissimo'|undefined})} className="min-w-0 flex-1 rounded border bg-background p-2 text-xs"><option value="">Não informado</option><option value="regular">Regular estado geral (REG)</option><option value="grave">Grave estado geral (GEG)</option><option value="gravissimo">Gravíssimo estado geral (GGEG)</option></select>
        </label>
        <div className={espelho?"grid grid-cols-1 gap-1.5 items-stretch [&>*]:min-w-0":"grid grid-cols-2 gap-2 items-stretch [&>*]:min-w-0"}>
          <div className="min-w-0 space-y-2 rounded-md border border-blue-500/40 bg-blue-500/10 p-2">
            <div className="flex flex-wrap items-end gap-2"><div className="min-w-0 flex-1"><YesNo label="Sedoanalgesia" value={s.sedoSim} onChange={sedoSim=>set({sedoSim,...(sedoSim?{sedoStop:false,sedoStopData:'',sedoStopHora:''}:{})})}/></div><div className="rounded-md border border-border px-2 py-1"><Checkbox checked={s.sedoStop??false} onChange={sedoStop=>{update(st=>({...st,sedoStop,sedoStopData:sedoStop?(st.sedoStopData||hoje):'',sedoStopHora:sedoStop?(st.sedoStopHora||new Date().toTimeString().slice(0,5)):'',sedoSim:sedoStop?false:st.sedoSim,sedo:sedoStop?Object.fromEntries(Object.entries(st.sedo).map(([k,v])=>[k,{...v,on:false}])):st.sedo}));if(sedoStop)setSedAberto('')}}>STOP</Checkbox></div></div>
            {s.sedoStop&&<div className="grid grid-cols-2 gap-2"><Field label="Data do STOP"><TextInput type="date" value={s.sedoStopData??''} onChange={sedoStopData=>set({sedoStopData})}/></Field><Field label="Hora do STOP"><input aria-label="Hora do STOP" type="time" value={s.sedoStopHora??''} onChange={e=>set({sedoStopHora:e.target.value})} className="w-full rounded border bg-background p-2 text-xs"/></Field></div>}
          </div>
      <details className="min-w-0 rounded-md border border-violet-500/40 bg-violet-500/10 p-2">
        <summary className="cursor-pointer text-sm font-bold"><strong className="!font-extrabold">Avaliação neurológica</strong>{neuroEscala==='glasgow'&&glasgowTotal(s)!==null&&<strong className="!font-bold text-blue-800 dark:text-blue-200"> · Glasgow {glasgowTotal(s)}{s.glasgowVerbal==='T'?'T':'/15'}</strong>}{neuroEscala==='rass'?(s.rass?<strong className="!font-bold text-blue-800 dark:text-blue-200"> · {resumoRass(s.rass)}</strong>:' · Não informado'):glasgowTotal(s)===null?' · Não informado':''}</summary>
        {neuroEscala==='rass'&&s.rass&&<div className="mt-2 rounded-md border-2 border-violet-400/70 bg-violet-100 px-3 py-2 text-sm font-extrabold text-violet-950 shadow-sm dark:border-violet-500/60 dark:bg-violet-950/60 dark:text-violet-100" aria-label={`Resultado do RASS: ${resumoRass(s.rass)}`}>{resumoRass(s.rass)}</div>}
        <div className="mt-2 flex flex-col gap-1.5">
        <Field label="Escala da avaliação neurológica"><SelectInput value={neuroEscala} onChange={valor=>set({escalaNeuroP6:valor as 'rass'|'glasgow'})} options={[{value:'rass',label:'RASS'},{value:'glasgow',label:'Escala de Glasgow'}]}/></Field>
        {neuroEscala==='rass'&&<label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={!!s.rassProfundoNecessario} onChange={e=>set({rassProfundoNecessario:e.target.checked})}/> Necessidade clínica de RASS -4 ou -5</label>}
        {neuroEscala==='rass' ? <div className="grid grid-cols-1 gap-1.5 [&>*]:min-w-0">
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
          <div className="rounded-lg border-2 border-violet-500/60 bg-violet-50 px-3 py-2 text-sm font-extrabold text-violet-950 shadow-sm dark:border-violet-400/60 dark:bg-violet-950/40 dark:text-violet-100" aria-label="Resumo da avaliação neurológica">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>{glasgowTotal(s)!==null ? `Glasgow ${s.glasgowVerbal==='T'?`${glasgowTotal(s)}T`:`${glasgowTotal(s)}/15`}` : 'Glasgow não informado'}</span>
            </div>
          </div>
          {s.sedoSim&&<Field label="BPS"><SelectInput value={s.bps} onChange={bps=>set({bps})} placeholder="Selecione..." options={['3','4','5','6','7','8','9','10','11','12']}/></Field>}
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
            <button type="button" disabled={!sedSelecionado} className="rounded bg-primary px-3 py-1.5 text-xs text-primary-foreground disabled:opacity-40" onClick={()=>{update(p=>({...p,sedo:{...p.sedo,[sedSelecionado]:{...aplicarPadraoSeguro(sedSelecionado,p.sedo[sedSelecionado]||{on:false,vazao:''}),on:true}}}));setSedAberto(sedSelecionado)}}>+ Adicionar</button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 [&>*]:min-w-0">{SEDATIVOS.filter(f=>s.sedo?.[f.k]?.on||sedAberto===f.k).map(f=>{
            const sed=s.sedo[f.k]
            const setSed=(patch:Partial<typeof sed>)=>update(p=>({...p,sedo:{...p.sedo,[f.k]:{...p.sedo[f.k],...patch}}}))
            const unidadeMg=['midazolam','propofol','ketamina','morfina'].includes(f.k)
            const fatorExibicao=['propofol','ketamina','morfina'].includes(f.k)?1000:1
            const cfg=referenciaSedo(f.k,sed.refPerfil)
            const conc=Number((sed.conc||'').replace(',','.'))
            const target=Number((sed.alvo||'').replace(',','.'))
            const weight=Number(String(s.peso||'').replace(',','.'))
            const basePeso=cfg?.peso?weight:1
            const rate=cfg&&conc>0&&basePeso>0&&target>0?target*basePeso*cfg.factor/conc:null
            const actual=doseSedo(f.k,sed.conc||'',sed.vazao,s.peso)
            const minimo=sed.refMin!==undefined?numeroInfusao(sed.refMin):pediatria?NaN:cfg?.min
            const maximo=sed.refMax!==undefined?numeroInfusao(sed.refMax):pediatria?NaN:cfg?.max
            const faixaValida=!(Number.isFinite(minimo)&&Number.isFinite(maximo)&&minimo!>maximo!)
            return <div key={f.k} className={(sedAberto===f.k?'col-span-2 ':'')+'min-w-0 rounded-lg border-2 border-violet-300 bg-violet-50 p-2.5 shadow-sm dark:border-violet-800 dark:bg-violet-950/40'}>
              <button type="button" className="flex w-full items-center gap-2 text-left text-sm font-bold text-violet-950 dark:text-violet-100" onClick={()=>setSedAberto(sedAberto===f.k?'':f.k)}><span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-base text-white">✚</span><span className="min-w-0 flex-1">{(!sed.conc||!sed.vazao)&&<span className="mr-1 text-red-600 dark:text-red-400" title="Concentração ou vazão pendente">*</span>}{f.n}<span className="mt-0.5 block text-xs font-semibold text-violet-800/80 dark:text-violet-200/80">{sed.vazao||'—'} mL/h</span></span></button>
              {sed.textoImportado&&<p className="mt-1 whitespace-pre-wrap text-[10px] text-muted-foreground">Registro de origem: {sed.textoImportado}</p>}{sedAberto===f.k&&<div className="mt-2 space-y-2">
                <PreparoMedicacao droga={f.k} valor={sed} onChange={setSed}/>
                <div className="grid grid-cols-2 gap-2 [&>*]:min-w-0">
                  <Field label="Vazão (mL/h)"><TextInput type="number" value={sed.vazao} onChange={vazao=>setSed({vazao})}/></Field>
                </div>
                {actual!==null&&<Result>Dose na vazão informada: {actual.toFixed(3)} {cfg.unit}</Result>}
                {cfg&&!pediatria&&<label className="block text-xs">Referência de infusão<select className="block w-full rounded border bg-background p-2" value={cfg.id} onChange={e=>setSed({refPerfil:e.target.value,refMin:undefined,refMax:undefined})}>{(PERFIS_SEDO[f.k]||[]).map(p=><option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>}
                {cfg&&<><FaixaVazao conc={sed.conc||''} peso={s.peso} fator={cfg.factor} porPeso={cfg.peso} minimo={minimo} maximo={maximo} onChange={(campo,valor)=>setSed({[campo]:valor})}/><p className="text-[10px]">{pediatria?'Faixas adultas não aplicadas. Defina protocolo pediátrico.':cfg.fonte}{cfg.nota&&' · '+cfg.nota}{cfg.url&&<a className="ml-1 underline" href={cfg.url} target="_blank" rel="noreferrer">Consultar fonte</a>}</p></>}
                {cfg&&faixaValida&&actual!==null&&Number.isFinite(maximo)&&actual>maximo!+1e-9&&<Alert tone="danger">Vazão acima da referência selecionada. Conferir indicação, preparo e protocolo.</Alert>}
                {cfg&&faixaValida&&actual!==null&&Number.isFinite(minimo)&&actual<minimo!-1e-9&&<Alert tone="info">Vazão abaixo da referência selecionada. Avaliar resposta clínica; não implica aumento automático.</Alert>}
                <span className="block text-[10px] text-muted-foreground">Conferir unidade, preparo e protocolo institucional.</span>
                <div className="flex gap-2"><button type="button" className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground" onClick={()=>setSedAberto('')}>Confirmar</button><button type="button" className="rounded border px-2 py-1 text-xs text-destructive" onClick={()=>{setSed({on:false});setSedAberto('')}}>Remover</button></div>
              </div>}
            </div>
          })}</div>
        </div>}
      </div>}

      {part==="oxigenio"&&<><FotoClinica tipo="ventilador" s={s} set={set} update={update} hoje={hoje}/><div className="grid grid-cols-2 gap-2 items-start rounded-md border border-blue-500/35 bg-blue-500/5 p-1.5 [&>*]:min-w-0"><div className="min-w-0"><YesNo label="Suporte de O2" pending={!s.confirmacoes?.o2} value={s.o2Sim} onChange={(o2Sim) => set({ o2Sim,vmAcoplado:o2Sim?s.vmAcoplado:false,confirmacoes:{...s.confirmacoes,o2:true} } as any)}>
        <div className="grid grid-cols-2 gap-1.5 items-end [&>*]:min-w-0">
        <div className="[&_select]:font-semibold"><Field label="Interface">
          <SelectInput
            value={s.o2Interface}
            onChange={(o2Interface) => set({ o2Interface,vmAcoplado:o2Interface===s.o2Interface?s.vmAcoplado:false })}
            options={[
              'Cateter Nasal',
              { value: 'MNR', label: 'Máscara não reinalante' },
              ...(pediatria ? ['Cateter nasal de alto fluxo', 'Máscara de Venturi'] : []),
              { value: 'iot', label: 'Tubo orotraqueal' },
              { value: 'tqt', label: 'Traqueostomia' },
            ]}
          />
        </Field></div>
        {(s.o2Interface === 'MNR' || s.o2Interface === 'Cateter Nasal' || s.o2Interface === 'tqt' || pediatria && ['Cateter nasal de alto fluxo','Máscara de Venturi'].includes(s.o2Interface)) && <Field label={s.o2Interface==='tqt'?'Fluxo pela cânula (L/min)':'Fluxo O₂ (L/min)'}><TextInput type="number" step="0.5" min={0} value={s.o2Litros ?? ''} onChange={(o2Litros)=>set({o2Litros})} placeholder="Fluxo ajustado" /></Field>}
        {pediatria&&['Cateter nasal de alto fluxo','Máscara de Venturi'].includes(s.o2Interface)&&<Field label="FiO₂ ajustada no dispositivo (%)"><TextInput type="number" min={21} max={100} step="1" value={s.o2FiO2??''} onChange={(o2FiO2)=>set({o2FiO2})} placeholder="Ex: 40" /></Field>}
        </div>
      </YesNo>{!s.o2Sim&&<label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={s.o2Interface==='tqt'} onChange={e=>set({o2Interface:e.target.checked?'tqt':'Cateter Nasal',vmAcoplado:false})}/> Traqueostomia</label>}</div>
      <div className="min-w-0 rounded-md border border-border p-2">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] items-end gap-1">
          <YesNo label="Cabeceira elevada" pending={!s.confirmacoes?.cabeceira} value={s.cabeceiraElevada ?? false} onChange={(cabeceiraElevada) => set({ cabeceiraElevada, cabeceiraGraus: cabeceiraElevada ? s.cabeceiraGraus : '',confirmacoes:{...s.confirmacoes,cabeceira:true} } as any)} />
          {s.cabeceiraElevada && <Field label="Inclinação"><SelectInput value={s.cabeceiraGraus ?? ''} onChange={(cabeceiraGraus) => set({ cabeceiraGraus })} options={['15','30','45'].map(v=>({value:v,label:v+'°'}))} /></Field>}
        </div>
      </div>
      {(s.o2Interface === 'tqt' || s.o2Sim && s.o2Interface === 'iot') && <details className="col-span-2 min-w-0 rounded-md border border-blue-600/40 bg-blue-500/10 p-3">
        <summary className="cursor-pointer text-base font-extrabold"><span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1"><AirVent className="size-5" aria-hidden="true"/>{s.o2Interface==='tqt'?'Traqueostomia · ventilação opcional':'Ventilação mecânica · parâmetros'}<span className="text-sm font-semibold text-muted-foreground">{(s.o2Interface==='iot'||s.vmAcoplado)&&[s.vmModo,...([['FiO₂',s.vmParametrosP6?.fio2,'%'],['PEEP',s.vmParametrosP6?.peep,'cmH₂O'],['FR',s.vmParametrosP6?.frequencia,'irpm'],['PS',s.vmParametrosP6?.pressaoSuporte,'cmH₂O'],['VC',s.vmParametrosP6?.volumeCorrente,'mL']] as const).filter(([,value])=>value?.trim()).map(([label,value,unit])=>`${label} ${value}${unit==='%'?'%':' '+unit}`)].filter(Boolean).join(' · ')}</span></span></summary>
        <div className="mt-2">
<div className="flex flex-col gap-3 border-t border-dashed border-border pt-3">
            <Grid>
              <Field label="Data de implementação"><TextInput type="date" value={s.viaAereaImplante} onChange={(viaAereaImplante) => set({ viaAereaImplante })} /></Field>
              <Field label="Data de troca"><TextInput type="date" value={s.viaAereaTroca} onChange={(viaAereaTroca) => set({ viaAereaTroca })} /></Field>
            </Grid>
            {s.o2Interface==='tqt'&&<Checkbox checked={s.vmAcoplado} onChange={(vmAcoplado) => set({ vmAcoplado,o2Sim:vmAcoplado?true:s.o2Sim })}>Acoplado à ventilação mecânica</Checkbox>}
            {(s.o2Interface==='iot'||s.vmAcoplado)&&<><div className="grid grid-cols-3 gap-1 items-start [&_label]:min-w-0">
              {s.o2Interface==='iot'&&<Checkbox checked={s.vmAcoplado} onChange={(vmAcoplado) => set({ vmAcoplado })}>Acoplado</Checkbox>}
              <Checkbox checked={s.vmSincronico} onChange={(vmSincronico) => set({ vmSincronico, vmAssincronico: vmSincronico ? false : s.vmAssincronico })}>Sincrônico</Checkbox>
              <Checkbox checked={!!s.vmAssincronico} onChange={(vmAssincronico) => set({ vmAssincronico, vmSincronico: vmAssincronico ? false : s.vmSincronico })}>Assincrônico</Checkbox>
            </div>
            <VentiladorP6 s={s} set={set} update={update} hoje={hoje}/></>}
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

      <div className="grid grid-cols-1 gap-2">
      <details><summary><Droplet aria-hidden="true" className="p6-subtopico-icone"/>Profilaxia TEV</summary><div className="min-w-0 space-y-2 rounded-lg border border-sky-200 bg-sky-50 p-2 text-sky-950 dark:border-sky-900 dark:bg-sky-950/25 dark:text-sky-100"><YesNo label="Profilaxia TEV / Anticoagulação" value={s.tevSim} onChange={(tevSim) => set({ tevSim })}>
        <SelectInput value={nomeProfilaxiaAtual(s.tevTxt,'tev')} onChange={(tevTxt)=>set({ tevTxt })} placeholder="Selecione o medicamento" options={['Enoxaparina','Heparina não fracionada']} />
      </YesNo>
      {s.tevTxt.trim()&&s.tevTxt.trim()!==nomeProfilaxiaAtual(s.tevTxt,'tev')&&<p className="whitespace-pre-wrap break-words text-sm">{s.tevTxt}</p>}
      {s.tevSim&&/enoxaparina/i.test(nomeProfilaxiaAtual(s.tevTxt,'tev'))&&<Alert tone="warning">Conferir dose, indicação, peso e ClCr na prescrição. Ajuste renal não é automático.</Alert>}</div></details>

      <details><summary><Pill aria-hidden="true" className="p6-subtopico-icone"/>Profilaxia LAMG</summary><div className="min-w-0 space-y-2 rounded-lg border border-sky-200 bg-sky-50 p-2 text-sky-950 dark:border-sky-900 dark:bg-sky-950/25 dark:text-sky-100"><YesNo label="Profilaxia LAMG" value={s.lamgSim} onChange={(lamgSim) => set({ lamgSim })}>
        <SelectInput value={nomeProfilaxiaAtual(s.lamgTxt,'lamg')} onChange={(lamgTxt)=>set({ lamgTxt })} placeholder="Selecione o medicamento" options={['Omeprazol','Pantoprazol','Famotidina']} />
      </YesNo>
      {s.lamgTxt.trim()&&s.lamgTxt.trim()!==nomeProfilaxiaAtual(s.lamgTxt,'lamg')&&<p className="whitespace-pre-wrap break-words text-sm">{s.lamgTxt}</p>}
      {s.lamgSim&&/famotidina/i.test(nomeProfilaxiaAtual(s.lamgTxt,'lamg'))&&<Alert tone="warning">Famotidina: avaliar ajuste conforme função renal.</Alert>}</div></details>

      </div>
      </>}
      {(part!=='profilaxias')&&<div className="space-y-1">
        {(part==='tudo'||part==='atb-atual'||part==='atb')&&<details onToggle={e=>{const atual=e.currentTarget;if(atual.open)atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="rounded-lg border border-sky-200 bg-sky-50 p-2 dark:border-sky-900 dark:bg-sky-950/25">
          <summary onClick={e=>{const atual=e.currentTarget.parentElement as HTMLDetailsElement;atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="cursor-pointer text-base leading-7 font-extrabold text-emerald-900 dark:text-emerald-200"><Bug aria-hidden="true" className="p6-subtopico-icone"/>Antibióticos atuais · {s.atbSim?s.atbs.filter(a=>a.nome).map(a=>[a.nome.split(' — ')[0],a.data?new Date(a.data+'T12:00:00').toLocaleDateString('pt-BR'):''].filter(Boolean).join(' · ')).join(' · ')||'sem registro':'não'}</summary>
          <div className="mt-2">{selecionandoAtb&&<div className="mb-2 space-y-2 rounded border border-border p-2">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Marque apenas os antibióticos que deseja encerrar. Os outros permanecerão atuais.</p>
              {s.atbs.map((a,i)=>a.nome.trim()&&<label key={i} className="flex items-center gap-2 rounded border border-border p-2 text-xs"><input type="checkbox" checked={atbsSelecionados.includes(i)} onChange={e=>setAtbsSelecionados(v=>e.target.checked?[...v,i]:v.filter(x=>x!==i))}/>{a.nome}</label>)}
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={!atbsSelecionados.length} className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-40" onClick={()=>{const indices=[...atbsSelecionados];if(!window.confirm(`Transferir ${indices.length} antibiótico(s) selecionado(s) para prévios?`))return;update(st=>{const escolhidos=st.atbs.filter((a,i)=>indices.includes(i)&&a.nome.trim());if(!escolhidos.length)return st;const restantes=st.atbs.filter((_,i)=>!indices.includes(i));return {...st,atbsPrev:[...st.atbsPrev.filter(a=>a.nome.trim()),...escolhidos.map(a=>({...a,fim:a.fim||hoje}))],atbPrevSim:true,atbs:restantes.length?restantes:[emptyAtb()],atbSim:true}});setAtbsSelecionados([]);setSelecionandoAtb(false)}}>Confirmar transferência</button>
                <button type="button" className="rounded border px-3 py-2 text-xs" onClick={()=>{setSelecionandoAtb(false);setAtbsSelecionados([])}}>Cancelar</button>
              </div>
            </div>
          </div>}<YesNo label="Antibióticos atuais" pending={!s.confirmacoes?.atb} value={s.atbSim} onChange={(atbSim)=>set({atbSim,confirmacoes:{...s.confirmacoes,atb:true}} as any)} actions={<>{s.atbSim&&<QuantidadeAtb titulo="antibióticos atuais" atbs={s.atbs} onChange={atbs=>set({atbs})}/>}<button type="button" disabled={!s.atbs.some(a=>a.nome.trim())} className="flex h-9 items-center gap-1 rounded border border-primary px-2 text-xs font-semibold disabled:opacity-40" onClick={()=>{setSelecionandoAtb(v=>!v);setAtbsSelecionados([])}}><RefreshCcw size={14} aria-hidden="true"/> Exportar para prévios</button></>}>
            {finalizando.length>0&&<Alert tone="danger">Avaliar antibioticoterapia: {finalizando.map(a=>a.nome).join(', ')}</Alert>}
            <AtbList titulo="Antibióticos atuais" atbs={s.atbs} clearance={clearance} peso={s.peso} hoje={hoje} onChange={(atbs)=>set({atbs})}/>
          </YesNo></div>
        </details>}
        {(part==='tudo'||part==='atb-atual'||part==='atb')&&<details><summary><Clock aria-hidden="true" className="p6-subtopico-icone"/>Avaliação de antibióticos</summary><IntegracoesP6 s={s} set={set} update={()=>{}} hoje={hoje} part="atb" /></details>}
        {(part==='tudo'||part==='atb-previo'||part==='atb')&&<details onToggle={e=>{const atual=e.currentTarget;if(atual.open)atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="rounded-lg border border-sky-200 bg-sky-50 p-2 dark:border-sky-900 dark:bg-sky-950/25">
          <summary onClick={e=>{const atual=e.currentTarget.parentElement as HTMLDetailsElement;atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="cursor-pointer text-base leading-7 font-extrabold text-amber-900 dark:text-amber-200"><span className="p6-subtopico-icone" aria-hidden="true"><Skull size={14}/><X size={8} className="absolute -bottom-0.5 -right-0.5 rounded bg-background"/></span>Antibióticos prévios · {s.atbPrevSim?s.atbsPrev.filter(a=>a.nome).map(a=>a.nome).join(' · ')||'sem registro':'não'}</summary>
          <div className="mt-2"><YesNo label="Antibióticos prévios" pending={!s.confirmacoes?.atbPrev} value={s.atbPrevSim} onChange={(atbPrevSim)=>set({atbPrevSim,confirmacoes:{...s.confirmacoes,atbPrev:true}} as any)} actions={s.atbPrevSim&&<QuantidadeAtb titulo="antibióticos prévios" atbs={s.atbsPrev} onChange={atbsPrev=>set({atbsPrev})}/>}>
            <AtbList titulo="Antibióticos prévios" atbs={s.atbsPrev} clearance={clearance} peso={s.peso} hoje={hoje} comFim onChange={(atbsPrev)=>set({atbsPrev})}/>
          </YesNo></div>
        </details>}
      </div>}
    </Section>
  )
}




