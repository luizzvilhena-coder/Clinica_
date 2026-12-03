'use client'
import {motivosDispositivoBundle,alternarMotivoDispositivo} from '@/lib/condutas-bundle-p6'
export function MotivosDispositivoBundle({nome,valor,onChange}:{nome:string;valor:string;onChange:(v:string)=>void}){
 const motivos=motivosDispositivoBundle(nome);if(!motivos.length)return null
 const selecionados=valor.split(';').map(v=>v.trim())
 return <div className="col-span-full flex flex-wrap gap-1" aria-label={'Indicações de '+nome}>{motivos.map(m=><button type="button" key={m} aria-pressed={selecionados.includes(m)} className={'rounded border px-2 py-1 text-xs '+(selecionados.includes(m)?'bg-primary text-primary-foreground':'bg-background')} onClick={()=>onChange(alternarMotivoDispositivo(valor,m))}>{m}</button>)}</div>
}
