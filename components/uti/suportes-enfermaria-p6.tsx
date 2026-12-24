'use client'
import type {SectionProps} from './types'
import {Field,SelectInput,TextInput,YesNo} from './form'
import {ESTADOS_GERAIS_P6,PADROES_RESPIRATORIOS_P6} from '@/lib/avaliacao-enfermaria-p6'
import type {LeitoState} from '@/lib/uti'
export function OxigenioEnfermariaP6({s,set}:Pick<SectionProps,'s'|'set'>){
 return <div className="space-y-2 p-2">
  <div data-oxigenio-suplementar={s.o2Sim?"sim":"nao"} className="p6-enfermaria-respiracao grid min-w-0 grid-cols-1 items-start gap-2 sm:grid-cols-2">
   <YesNo label="Oxigênio suplementar" value={s.o2Sim} semResposta={!s.o2Sim&&!s.confirmacoes?.o2} onClear={()=>set({o2Sim:false,confirmacoes:{...s.confirmacoes,o2:false}})} onChange={o2Sim=>set({o2Sim,confirmacoes:{...s.confirmacoes,o2:true}})}/>
   <Field label="Padrão respiratório" className="p6-enfermaria-padrao"><SelectInput aria-label="Padrão respiratório" value={s.padraoRespiratorioEnfermariaP6||''} placeholder="Selecionar padrão ventilatório" options={PADROES_RESPIRATORIOS_P6} onChange={v=>set({padraoRespiratorioEnfermariaP6:(v||undefined) as LeitoState['padraoRespiratorioEnfermariaP6']})}/></Field>
   {s.o2Sim&&<div className="p6-enfermaria-o2-detalhes col-span-full grid min-w-0 grid-cols-2 gap-2">
   <Field label="Interface" className="p6-enfermaria-interface"><SelectInput aria-label="Interface de oxigênio" value={s.o2Interface} placeholder="Selecionar interface" options={['Cateter Nasal',{value:'MNR',label:'Máscara não reinalante'},'Inalante',...(!['Cateter Nasal','MNR','Inalante',''].includes(s.o2Interface)?[{value:s.o2Interface,label:s.o2Interface==='tqt'?'Traqueostomia':s.o2Interface==='iot'?'Tubo orotraqueal':s.o2Interface}]:[])]} onChange={o2Interface=>set({o2Interface})}/></Field>
   <Field label="Fluxo de O₂ (L/min)" className="p6-enfermaria-fluxo"><TextInput aria-label="Fluxo de oxigênio em litros por minuto" type="number" min={0} step="0.5" value={s.o2Litros||''} onChange={o2Litros=>set({o2Litros})} placeholder="L/min"/></Field>
   </div>}
  </div>
 </div>
}
export function NeurologiaEnfermariaP6({s,set}:Pick<SectionProps,'s'|'set'>){
 return <div className="space-y-2 p-2">
  <Field label="Estado geral" className="p6-seletor-estado-pc p6-estado-geral-enfermaria"><SelectInput aria-label="Estado geral do paciente" value={s.estadoGeralP6||''} placeholder="Selecionar estado geral" options={ESTADOS_GERAIS_P6} onChange={v=>set({estadoGeralP6:(v||undefined) as LeitoState['estadoGeralP6']})}/></Field>
  <Field label="Descrição neurológica"><TextInput textoLivre aria-label="Descrição neurológica" value={s.neuroDescricao||''} onChange={neuroDescricao=>set({neuroDescricao})} placeholder="Descreva a avaliação neurológica"/></Field>
  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3"><label className="text-xs font-bold">Glasgow ocular<select aria-label="Glasgow ocular" className="mt-1 block w-full rounded border bg-background p-2" value={s.glasgowOcular||''} onChange={e=>set({glasgowOcular:e.target.value})}><option value="">Selecione</option>{[['4','4 — Espontânea'],['3','3 — À voz'],['2','2 — À pressão'],['1','1 — Ausente']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><label className="text-xs font-bold">Glasgow verbal<select aria-label="Glasgow verbal" className="mt-1 block w-full rounded border bg-background p-2" value={s.glasgowVerbal||''} onChange={e=>set({glasgowVerbal:e.target.value})}><option value="">Selecione</option>{[['5','5 — Orientado'],['4','4 — Confuso'],['3','3 — Palavras'],['2','2 — Sons'],['1','1 — Ausente'],['T','T — Intubado']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><label className="text-xs font-bold">Glasgow motor<select aria-label="Glasgow motor" className="mt-1 block w-full rounded border bg-background p-2" value={s.glasgowMotora||''} onChange={e=>set({glasgowMotora:e.target.value})}><option value="">Selecione</option>{[['6','6 — Obedece comandos'],['5','5 — Localiza'],['4','4 — Flexão normal'],['3','3 — Flexão anormal'],['2','2 — Extensão'],['1','1 — Ausente']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><div className="rounded-md border bg-muted/30 p-2 text-sm font-semibold sm:col-span-3">Glasgow total: {s.glasgowOcular&&s.glasgowVerbal&&s.glasgowMotora?(s.glasgowVerbal==='T'?String(Number(s.glasgowOcular)+Number(s.glasgowMotora))+'T (O'+s.glasgowOcular+'+M'+s.glasgowMotora+')':String(Number(s.glasgowOcular)+Number(s.glasgowVerbal)+Number(s.glasgowMotora))+'/15'):'—'}</div></div>
 </div>
}
