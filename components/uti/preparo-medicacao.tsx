'use client'
import {PREPAROS,concentracaoPreparo,concentracaoArmazenada,padraoInfusao,numeroInfusao,type PreparoInfusao} from '@/lib/preparos-infusao'
export function PreparoMedicacao({droga,valor,onChange}:{droga:string;valor:{preparo?:PreparoInfusao;conc?:string};onChange:(v:{preparo?:PreparoInfusao;conc:string})=>void}){
 const preparo=valor.preparo
 const mg=['midazolam','propofol','ketamina','morfina'].includes(droga)
 const unidade=droga==='vasopressina'?'UI/mL':mg?'mg/mL':'mcg/mL'
 const fator=['propofol','ketamina','morfina'].includes(droga)?1000:1
 const mudar=(campo:keyof PreparoInfusao,v:string)=>{if(!preparo)return;const p={...preparo,[campo]:v};onChange({preparo:p,conc:concentracaoArmazenada(droga,p)})}
 const c=preparo?concentracaoPreparo(preparo):valor.conc?numeroInfusao(valor.conc)/fator:null
 const campo='mt-0.5 block min-w-0 w-full rounded border bg-background px-1.5 py-1 text-xs'
 return <div className="space-y-1.5 rounded border bg-background/70 p-2 text-xs">
  <div className="grid grid-cols-2 gap-1.5 [&>*]:min-w-0">
   {preparo&&[['medicamentoMl','Medicação [mL]'],['diluenteMl','Diluente [mL]']].map(([k,label])=><label key={k} className="p-1">{label}<input aria-label={label} type="number" min="0" step="any" className={campo} value={preparo[k as 'medicamentoMl']} onChange={e=>mudar(k as keyof PreparoInfusao,e.target.value)}/></label>)}
   {preparo&&<label className="p-1">Apresentação [{preparo.unidade}]<input aria-label={'Apresentação ['+preparo.unidade+']'} type="number" min="0" step="any" className={campo} value={preparo.apresentacao} onChange={e=>mudar('apresentacao',e.target.value)}/></label>}
   <label className={(preparo?'':'col-span-2 ')+'rounded bg-violet-700 p-1 font-semibold text-white'}>Concentração final [{preparo?.unidade||unidade}]<input aria-label={'Concentração final ['+(preparo?.unidade||unidade)+']'} type="number" min="0" step="any" readOnly={!!preparo} className="mt-0.5 block min-w-0 w-full rounded border border-violet-400 bg-violet-700 px-1.5 py-1 text-xs font-bold text-white" value={c!==null&&Number.isFinite(c)?Number(c.toFixed(6)):''} onChange={e=>{const n=numeroInfusao(e.target.value);onChange({preparo:undefined,conc:Number.isFinite(n)?String(n*fator):''})}}/></label>
  </div>
  {preparo?<><p className="text-[10px] text-muted-foreground">{preparo.diluente}</p>{c===null&&<p>Preencha volumes válidos.</p>}<button type="button" className="text-[10px] underline" onClick={()=>onChange({preparo:undefined,conc:valor.conc||''})}>Informar concentração manualmente</button></>: (PREPAROS[droga]||droga==='noradrenalina')&&<button type="button" className="rounded border px-2 py-1" onClick={()=>onChange(padraoInfusao(droga))}>Usar preparo padrão</button>}
 </div>
}
