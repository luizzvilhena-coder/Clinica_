'use client'
import {Field,SelectInput,TextArea} from './form'
export function CondutaProfilaxiaBundle({tipo,dados,dado}:{tipo:'tev'|'lamg';dados:Record<string,string>;dado:(k:string,v:string)=>void}){
 const nome=tipo==='tev'?'TEV':'LAMG'
 return <div className="space-y-2 rounded border border-primary/30 bg-primary/5 p-2"><Field label={'Conduta de profilaxia de '+nome}><SelectInput aria-label={'Conduta de profilaxia de '+nome} placeholder="Selecionar conduta" value={dados[tipo+'Conduta']||''} options={['Mantenho','Inicio','Suspendo','Não indico','Contraindico']} onChange={v=>dado(tipo+'Conduta',v)}/></Field>{dados[tipo+'Conduta']&&<label className="flex min-w-0 flex-col gap-1"><span className="text-sm font-semibold">Complemento do motivo / ajuste definido (opcional)</span><TextArea compact value={dados[tipo+'Motivo']||''} onChange={v=>dado(tipo+'Motivo',v)}/></label>}</div>
}
