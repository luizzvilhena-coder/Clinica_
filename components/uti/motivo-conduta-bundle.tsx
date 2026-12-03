'use client'
import type {LeitoState} from '@/lib/uti'
import {campoMotivoBundle} from '@/lib/condutas-bundle-p6'
import {OPCOES_MOTIVO_BUNDLE,motivosCondutaBundleP6} from '@/lib/motivos-conduta-bundle-p6'
import {TextArea} from './form'
export function MotivoCondutaBundle({s,id,dados,acao,chave='',onChange}:{s:LeitoState;id:string;dados:Record<string,string>;acao:string;chave?:string;onChange:(patch:Record<string,string>)=>void}){
 const key=campoMotivoBundle(id),motivos=motivosCondutaBundleP6(s,id,dados,acao,chave),marcados=(dados[key]||'').split(';').map(v=>v.trim())
 return <div className="space-y-2"><b className="text-sm">Por quê?</b>{motivos.length>0&&<p className="text-xs">{motivos.join('; ')}</p>}
 <div className="flex flex-wrap gap-1">{(OPCOES_MOTIVO_BUNDLE[id]||[]).map(v=><button type="button" key={v} aria-pressed={marcados.includes(v)} className={'rounded border px-2 py-1 text-xs '+(marcados.includes(v)?'bg-primary text-primary-foreground':'bg-background')} onClick={()=>onChange({[key]:(marcados.includes(v)?marcados.filter(m=>m!==v):[...marcados.filter(Boolean),v]).join('; ')})}>{v}</button>)}</div>
 <label className="flex flex-col gap-1 text-sm"><span>{motivos.length?'Complemento do motivo (opcional)':'Motivo da conduta'}</span><TextArea aria-label="Motivo da conduta" compact value={dados[key]||''} onChange={v=>onChange({[key]:v})}/></label>
 {!motivos.length&&<p role="status" className="text-xs font-semibold">Escolha ou informe o motivo para concluir a conduta.</p>}</div>
}
