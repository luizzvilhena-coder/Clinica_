'use client'
import type {LeitoState} from '@/lib/uti'
import {estadosEliminacoesP6,linhasEliminacoesP6,type AlteracaoEliminacoesP6,type EstadoEliminacaoP6} from '@/lib/funcoes-eliminacoes-p6'
import {Field,SelectInput,TextInput} from './form'
const opcoes=[{value:'presente',label:'Presente'},{value:'ausente',label:'Ausente'},{value:'nao_registrada',label:'Não registrada'}]
export function FuncoesEliminacoesP6({s,onChange,somenteLeitura=false,resumo=false,onDetalhe}:{s:LeitoState;onChange:(v:AlteracaoEliminacoesP6)=>void;somenteLeitura?:boolean;resumo?:boolean;onDetalhe?:(v:Partial<LeitoState>)=>void}){
 const estado=estadosEliminacoesP6(s),presentes=estado.diurese==='presente'&&estado.evacuacoes==='presente'
 return <fieldset disabled={somenteLeitura} data-p6-funcoes-eliminacoes className="min-w-0 space-y-2 border-0 p-0">
  <div className="flex justify-end"><button type="button" aria-pressed={presentes} title={presentes?'Desmarcar diurese e evacuações presentes':'Marcar diurese e evacuações como presentes'} className={'rounded-md border px-2 py-1 text-xs font-semibold '+(presentes?'border-primary bg-primary text-primary-foreground':'border-border bg-card text-primary')} onClick={()=>onChange({diurese:presentes?'nao_registrada':'presente',evacuacoes:presentes?'nao_registrada':'presente'})}>Presentes ?</button></div>
  {resumo?<div className="text-xs">{linhasEliminacoesP6(s).map(l=><p key={l}>{l}</p>)}{s.balanco?.trim()&&<p className="p6-resumo-balanco"><b>Balanço hídrico:</b> {Number(s.balanco.replace(',','.'))>0&&!s.balanco.startsWith('+')?'+':''}{s.balanco} mL</p>}</div>:<>
   <Field label="Diurese"><SelectInput aria-label="Presença de diurese" value={estado.diurese} options={opcoes} onChange={v=>onChange({diurese:v as EstadoEliminacaoP6})}/></Field>
   <Field label="Evacuações"><SelectInput aria-label="Presença de evacuações" value={estado.evacuacoes} options={opcoes.map(o=>({...o,label:o.value==='presente'?'Presentes':o.value==='ausente'?'Ausentes':'Não registradas'}))} onChange={v=>onChange({evacuacoes:v as EstadoEliminacaoP6})}/></Field>
   {onDetalhe&&s.evac==='sim'&&<><Field label="Aspecto"><SelectInput value={s.evacAspecto} options={['Normais','Diarreicas','Sanguinolentas']} onChange={evacAspecto=>onDetalhe({evacAspecto})}/></Field><Field label="Data da evacuação"><TextInput type="date" value={s.p6Integracoes?.evacData||''} onChange={evacData=>onDetalhe({p6Integracoes:{...s.p6Integracoes,evacData}})}/></Field></>}
   {onDetalhe&&s.evac==='nao'&&<Field label="Último registro"><TextInput type="date" value={s.evacUltima} onChange={evacUltima=>onDetalhe({evacUltima})}/></Field>}
  </>}
 </fieldset>
}
