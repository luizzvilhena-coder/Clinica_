'use client'
import {vazaoReferencia} from '@/lib/preparos-infusao'
export function FaixaVazao({conc,peso,fator,porPeso,minimo,maximo}:{conc:string;peso:string;fator:number;porPeso:boolean;minimo?:number;maximo?:number}){
 const dados=[['Vazão mínima [mL/h]',minimo],['Vazão máxima [mL/h]',maximo]] as const
 const base=vazaoReferencia(1,conc,peso,fator,porPeso)
 return <div className="rounded border border-primary/40 bg-primary/5 p-1.5 text-xs"><div className="grid grid-cols-2 gap-1.5 [&>*]:min-w-0">{dados.map(([label,dose])=>{const v=vazaoReferencia(dose,conc,peso,fator,porPeso);return <label key={label}>{label}<input aria-label={label} type="text" readOnly className="mt-0.5 block w-full rounded border bg-background px-1.5 py-1 text-xs font-bold" value={v===null?'—':Number(v.toFixed(4)).toLocaleString('pt-BR',{maximumFractionDigits:4})}/></label>})}</div>
 {base===null&&(minimo!==undefined||maximo!==undefined)&&<p className="mt-1 text-[10px]">Informe concentração válida{porPeso?' e peso válido':''}.</p>}
 </div>
}
