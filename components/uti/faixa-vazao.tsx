'use client'
import {vazaoReferencia} from '@/lib/preparos-infusao'
export function FaixaVazao({vazao,onVazaoChange,conc,peso,fator,porPeso,minimo,maximo}:{vazao:string;onVazaoChange:(v:string)=>void;conc:string;peso:string;fator:number;porPeso:boolean;minimo?:number;maximo?:number}){
 const dados=[['Vazão mínima [mL/h]',minimo],['Vazão máxima [mL/h]',maximo]] as const
 const base=vazaoReferencia(1,conc,peso,fator,porPeso)
 const campo='mt-0.5 block min-w-0 w-full rounded border bg-background px-1.5 py-1 text-xs font-bold'
 return <div className="rounded border border-primary/40 bg-primary/5 p-1.5 text-xs"><div className="grid grid-cols-3 gap-1.5 [&>*]:min-w-0">
 <label>Vazão [mL/h]<input aria-label="Vazão [mL/h]" type="number" min="0" step="any" className={campo} value={vazao} onChange={e=>onVazaoChange(e.target.value)}/></label>
 {dados.map(([label,dose])=>{const v=vazaoReferencia(dose,conc,peso,fator,porPeso);return <label key={label}>{label}<input aria-label={label} type="text" readOnly className={campo} value={v===null?'—':Number(v.toFixed(4)).toLocaleString('pt-BR',{maximumFractionDigits:4})}/></label>})}</div>
 {base===null&&(minimo!==undefined||maximo!==undefined)&&<p className="mt-1 text-[10px]">Informe concentração válida{porPeso?' e peso válido':''}.</p>}
 </div>
}
