'use client'
import {vazaoReferencia,dosePorVazao} from '@/lib/preparos-infusao'
export function FaixaVazao({conc,peso,fator,porPeso,minimo,maximo,onChange}:{conc:string;peso:string;fator:number;porPeso:boolean;minimo?:number;maximo?:number;onChange:(campo:'refMin'|'refMax',valor:string)=>void}){
 const dados=[['refMin','Vazão mínima de referência [mL/h]',minimo],['refMax','Vazão máxima de referência [mL/h]',maximo]] as const
 const base=vazaoReferencia(1,conc,peso,fator,porPeso)
 return <div className="rounded border border-primary/40 bg-primary/5 p-2 text-xs"><div className="grid grid-cols-2 gap-2">{dados.map(([campo,label,dose])=>{const v=vazaoReferencia(dose,conc,peso,fator,porPeso);return <label key={campo}>{label}<input aria-label={label} type="number" step="any" min="0" disabled={base===null} className="block w-full rounded border bg-background p-1 font-bold disabled:opacity-50" placeholder={base===null?'Informe concentração e peso':'Não definida'} value={v===null?'':Number(v.toFixed(4))} onChange={e=>{const n=dosePorVazao(e.target.value,conc,peso,fator,porPeso);onChange(campo,n===null?'':String(n))}}/></label>})}</div>
 {base===null?<p>Informe concentração válida{porPeso?' e peso válido':''} para converter a faixa em mL/h.</p>:<p>Faixa da referência selecionada; titular conforme resposta clínica e protocolo. Não representa limite universal de segurança.</p>}
 {minimo!==undefined&&maximo!==undefined&&Number.isFinite(minimo)&&Number.isFinite(maximo)&&minimo>maximo&&<p role="alert">Mínima maior que máxima: reveja a faixa.</p>}
 </div>
}
