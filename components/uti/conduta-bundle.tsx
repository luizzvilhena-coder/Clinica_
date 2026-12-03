'use client'
import {CONDUTAS_BUNDLE,campoCondutaBundle,campoMotivoBundle,condutaAtualBundle} from '@/lib/condutas-bundle-p6'
import {insulinasPrescritasP6} from '@/lib/revisao-glicemia-p6'
import type {LeitoState} from '@/lib/uti'
import {Field,SelectInput,TextArea} from './form'
export function CondutaBundle({id,s,dados,onChange}:{id:string;s:LeitoState;dados:Record<string,string>;onChange:(patch:Record<string,string>)=>void}){
 const config=CONDUTAS_BUNDLE[id];if(!config)return null
 const key=campoCondutaBundle(id),valor=condutaAtualBundle(s,id,dados),insulinas=id==='bundle-glicemia'?insulinasPrescritasP6(s):[]
 return <section className="space-y-2 rounded-md border border-primary/30 bg-primary/5 p-2" aria-label={config.titulo}>
  <Field label={config.titulo}><SelectInput aria-label={config.titulo} placeholder="Selecionar conduta" value={valor} options={config.opcoes} onChange={v=>onChange({[key]:v,...(id==='6'?{dietaCondutaVia:s.dietaVia}:{})})}/></Field>
  {id==='bundle-glicemia'&&<div className="text-xs"><b>Insulina na prescrição atual</b>{insulinas.length?insulinas.map((i,j)=><p key={j}>{i.texto}{i.horario?' · '+i.horario:''}{i.via?' · '+i.via:''}</p>):<p>Sem insulina identificada na prescrição.</p>}</div>}
  {valor&&<label className="flex min-w-0 flex-col gap-1"><span className="text-sm font-semibold">{id==='bundle-glicemia'&&valor==='Ajusto o esquema de insulina'?'Novo esquema / ajuste definido':'Complemento do motivo / reavaliação (opcional)'}</span><TextArea compact value={dados[campoMotivoBundle(id)]||''} onChange={v=>onChange({[campoMotivoBundle(id)]:v})}/></label>}
 </section>
}
