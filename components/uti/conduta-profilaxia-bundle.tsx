'use client'
import {motivosProfilaxiaBundleP6} from '@/lib/motivos-conduta-bundle-p6'
import {Field,SelectInput,TextArea} from './form'
export function CondutaProfilaxiaBundle({tipo,dados,dado}:{tipo:'tev'|'lamg';dados:Record<string,string>;dado:(k:string,v:string)=>void}){
 const nome=tipo==='tev'?'TEV':'LAMG',motivos=motivosProfilaxiaBundleP6(tipo,dados)
 return <div className="space-y-2 rounded border border-primary/30 bg-primary/5 p-2"><Field label={'Conduta de profilaxia de '+nome}><SelectInput aria-label={'Conduta de profilaxia de '+nome} placeholder="Selecionar conduta" value={dados[tipo+'Conduta']||''} options={['Mantenho','Inicio','Suspendo','Não indico','Contraindico']} onChange={v=>dado(tipo+'Conduta',v)}/></Field>{dados[tipo+'Conduta']&&<><b className="text-sm">Por quê?</b>{motivos.length>0&&<p className="text-xs">{motivos.join('; ')}</p>}<Field label={motivos.length?'Complemento da justificativa (opcional)':'Motivo da conduta'}><TextArea compact aria-label={'Motivo da profilaxia de '+nome} value={dados[tipo+'Motivo']||''} onChange={v=>dado(tipo+'Motivo',v)}/></Field>{!motivos.length&&<p role="status" className="text-xs">Informe o motivo ou complete os critérios da revisão.</p>}</>}</div>
}
