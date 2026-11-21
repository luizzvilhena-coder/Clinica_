'use client'
import {PREPAROS,concentracaoPreparo,concentracaoArmazenada,padraoInfusao,type PreparoInfusao} from '@/lib/preparos-infusao'
export function PreparoMedicacao({droga,valor,onChange}:{droga:string;valor:{preparo?:PreparoInfusao};onChange:(v:{preparo?:PreparoInfusao;conc:string})=>void}){
 const preparo=valor.preparo
 if(!preparo)return PREPAROS[droga]||droga==='noradrenalina'?<button type="button" className="rounded border px-2 py-1 text-xs" onClick={()=>onChange(padraoInfusao(droga))}>Usar preparo padrão</button>:null
 const mudar=(campo:keyof PreparoInfusao,v:string)=>{const p={...preparo,[campo]:v};onChange({preparo:p,conc:concentracaoArmazenada(droga,p)})}
 const c=concentracaoPreparo(preparo)
 return <div className="space-y-1 rounded border bg-background/70 p-2 text-xs"><strong>Preparo da infusão</strong><div className="grid grid-cols-2 gap-2">{[['apresentacao','Apresentação ('+preparo.unidade+')'],['medicamentoMl','Medicação (mL)'],['diluenteMl','Diluente (mL)']].map(([k,label])=><label key={k}>{label}<input aria-label={label} type="number" min="0" step="any" className="block w-full rounded border bg-background p-1" value={preparo[k as 'apresentacao']} onChange={e=>mudar(k as keyof PreparoInfusao,e.target.value)}/></label>)}</div><p>{preparo.diluente}</p><strong>{c===null?'Preencha volumes válidos.':'Concentração final: '+Number(c.toFixed(6)).toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+preparo.unidade}</strong></div>
}
