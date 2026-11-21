'use client'
import {PREPAROS,concentracaoPreparo,concentracaoArmazenada,padraoInfusao,numeroInfusao,type PreparoInfusao} from '@/lib/preparos-infusao'
export function PreparoMedicacao({droga,valor,onChange}:{droga:string;valor:{preparo?:PreparoInfusao;conc?:string};onChange:(v:{preparo?:PreparoInfusao;conc:string})=>void}){
 const preparo=valor.preparo
 const mg=['midazolam','propofol','ketamina','morfina'].includes(droga)
 const unidade=droga==='vasopressina'?'UI/mL':mg?'mg/mL':'mcg/mL'
 const fator=['propofol','ketamina','morfina'].includes(droga)?1000:1
 const mudar=(campo:keyof PreparoInfusao,v:string)=>{if(!preparo)return;const p={...preparo,[campo]:v};onChange({preparo:p,conc:concentracaoArmazenada(droga,p)})}
 const c=preparo?concentracaoPreparo(preparo):valor.conc?numeroInfusao(valor.conc)/fator:null
 return <div className="space-y-2 rounded border bg-background/70 p-2 text-xs"><strong>Preparo da infusão</strong>
  {preparo&&<label className="block">Apresentação [{preparo.unidade}]<input type="number" min="0" step="any" className="block w-full rounded border bg-background p-1" value={preparo.apresentacao} onChange={e=>mudar('apresentacao',e.target.value)}/></label>}
  <div className="grid grid-cols-3 gap-2">
   {preparo&&[['medicamentoMl','Medicação [mL]'],['diluenteMl','Diluente [mL]']].map(([k,label])=><label key={k}>{label}<input aria-label={label} type="number" min="0" step="any" className="block w-full rounded border bg-background p-1" value={preparo[k as 'medicamentoMl']} onChange={e=>mudar(k as keyof PreparoInfusao,e.target.value)}/></label>)}
   <label className={preparo?'':'col-span-3'}>Concentração final [{preparo?.unidade||unidade}]<input aria-label={'Concentração final ['+(preparo?.unidade||unidade)+']'} type="number" min="0" step="any" readOnly={!!preparo} className="block w-full rounded border bg-background p-1 font-bold" value={c!==null&&Number.isFinite(c)?Number(c.toFixed(6)):''} onChange={e=>{const n=numeroInfusao(e.target.value);onChange({preparo:undefined,conc:Number.isFinite(n)?String(n*fator):''})}}/></label>
  </div>
  {preparo?<><p>{preparo.diluente}</p>{c===null&&<p>Preencha volumes válidos.</p>}<button type="button" className="underline" onClick={()=>onChange({preparo:undefined,conc:valor.conc||''})}>Informar concentração manualmente</button></>: (PREPAROS[droga]||droga==='noradrenalina')&&<button type="button" className="rounded border px-2 py-1" onClick={()=>onChange(padraoInfusao(droga))}>Usar preparo padrão</button>}
 </div>
}
