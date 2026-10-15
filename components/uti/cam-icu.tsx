'use client'
import {useState} from 'react'
export function CamIcu(){
 const [a,setA]=useState(''),[b,setB]=useState(''),[c,setC]=useState(''),[d,setD]=useState('')
 const possible=!!a&&!!b&&!!c&&!!d
 const positive=possible&&a==='sim'&&b==='sim'&&(c==='sim'||d==='sim')
 const untestable=a==='nao'
 const fields=[['1. Alteração aguda ou flutuante do estado mental',a,setA],['2. Desatenção',b,setB],['3. Nível de consciência alterado (RASS diferente de zero)',c,setC],['4. Pensamento desorganizado',d,setD]] as const
 return <details className="rounded-md border border-violet-500/40 bg-violet-500/5 p-2"><summary className="cursor-pointer text-xs font-bold">CAM-ICU · avaliação de delirium</summary><div className="mt-2 space-y-2">
 <p className="text-[11px] text-muted-foreground">Antes de aplicar, avalie RASS. Se RASS −4 ou −5, paciente não avaliável pelo CAM-ICU. Aplique os testes de atenção e pensamento, não apenas observação.</p>
 {fields.map(([label,value,change])=><label key={label} className="flex items-center justify-between gap-2 text-xs"><span>{label}</span><select className="max-w-28 rounded border bg-background p-1" value={value} onChange={e=>change(e.target.value)}><option value="">Avaliar</option><option value="sim">Sim</option><option value="nao">Não</option></select></label>)}
 <p role="status" className="rounded border p-2 text-xs font-bold">{!possible?'Resultado pendente: complete os quatro critérios.':untestable?'CAM-ICU negativo pelos critérios informados; confira se o paciente é avaliável.':positive?'CAM-ICU POSITIVO — delirium provável; correlacionar clinicamente.':'CAM-ICU NEGATIVO pelos critérios informados.'}</p>
 <p className="text-[10px] text-muted-foreground">Ferramenta de apoio, não substitui avaliação clínica. Esta versão não registra o resultado no histórico.</p>
 </div></details>
}