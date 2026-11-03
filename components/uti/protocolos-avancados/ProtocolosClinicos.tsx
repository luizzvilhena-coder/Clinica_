'use client'
import {useEffect,useRef,useState} from 'react'
import {PROTOCOLS,interpret,type Inputs} from './engine'
import {NIHSS_ITEMS,nihssScore,SOFA_SYSTEMS,SOFA_CRITERIA,sofaScore} from './calculators'
import {ScoresTratamentos} from './ScoresTratamentos'
import {PainelPCR} from './PainelPCR'
import {caminhoClinico} from './caminho'

export type Registro={id:string;tipo:string;autor:string;inicio:string;etapa:number;valores:Inputs;escores:Record<string,string>;eventos:{hora:string;texto:string}[]}
export function ProtocolosClinicos({tipoInicial='choque',somenteLeitura=false,onSave,onDraft,profissional,initial}:{tipoInicial?:string;somenteLeitura?:boolean;onSave?:(p:Registro)=>void;onDraft?:(p:Registro)=>void;profissional:string;initial?:Partial<Registro>}){
 const tipo=PROTOCOLS[tipoInicial]?tipoInicial:'choque'
 const [etapa,setEtapa]=useState(initial?.etapa??0)
 const [valores,setValores]=useState<Inputs>(initial?.valores??{})
 const [escores,setEscores]=useState<Record<string,string>>(initial?.escores??{})
 const [eventos,setEventos]=useState<Registro['eventos']>(initial?.eventos??[])
 const [alterado,setAlterado]=useState(false)
 const draftRef=useRef(onDraft);draftRef.current=onDraft
 const pendenteRef=useRef(false)
 const ultimoRef=useRef<Registro|null>(null)
 const protocolo=PROTOCOLS[tipo]
 const atual=Math.min(etapa,protocolo.phases.length-1)
 const campos=protocolo.phases[atual].fields.filter(field=>{
  if(tipo==='avc'&&atual===2){if(field.id==='contra')return valores.ct==='Isquêmico';if(field.id==='edema')return valores.ct==='Hemorragia tumoral'}
  if(tipo==='sca'&&atual===2&&field.id==='bleeding')return valores.ecg==='Supra/equivalente'
  return true
 })
 const destino=tipo==='tep'&&atual===0&&valores.shock==='Sim'?2:Math.min(atual+1,protocolo.phases.length-1)
 const origem=tipo==='tep'&&atual===2&&valores.shock==='Sim'?0:Math.max(0,atual-1)
 const findings=interpret(tipo,valores)
 const registro=():Registro=>({id:initial?.id??crypto.randomUUID(),tipo,autor:profissional,inicio:initial?.inicio??new Date().toISOString(),etapa:atual,valores,escores,eventos})
 pendenteRef.current=alterado;ultimoRef.current=registro()
 const change=(k:string,v:string)=>{setValores(old=>({...old,[k]:v}));setAlterado(true)}
 const mudarEscores=(a:Record<string,string>)=>{setEscores(a);setAlterado(true)}
 const record=(t:string)=>{setEventos(e=>[...e,{hora:new Date().toISOString(),texto:t}]);setAlterado(true)}
 useEffect(()=>{if(!alterado||somenteLeitura||!draftRef.current)return;const id=window.setTimeout(()=>{draftRef.current?.(registro());pendenteRef.current=false;setAlterado(false)},900);return()=>window.clearTimeout(id)},[alterado,valores,escores,eventos,etapa,somenteLeitura])
 useEffect(()=>()=>{if(pendenteRef.current&&ultimoRef.current)draftRef.current?.(ultimoRef.current)},[])
 return <section className="space-y-3 rounded-xl border p-3 text-sm">
  <h2 className="font-semibold">{protocolo.name}</h2>
  <p className="rounded border border-primary/30 bg-primary/5 p-2 text-xs font-semibold">{caminhoClinico(tipo,valores)}</p>
  {tipo==='avc'&&<NIHSSPanel readOnly={somenteLeitura} answers={escores} setAnswers={mudarEscores}/>}
  {tipo==='sepse'&&<SOFAPanel readOnly={somenteLeitura} answers={escores} setAnswers={mudarEscores}/>}
  {tipo==='pcr'?<PainelPCR valores={valores} change={change} record={record} readOnly={somenteLeitura}/>:<>
    <div className="flex items-center justify-between"><b>{atual+1}/{protocolo.phases.length} · {protocolo.phases[atual].name}</b><span className="text-xs text-muted-foreground">Etapa anterior fecha ao avançar</span></div>
    <div className="grid gap-2 sm:grid-cols-2">{campos.map(field=><label key={field.id} className="space-y-1 text-xs"><span className="font-medium">{field.label}{field.unit?' · '+field.unit:''}</span>{field.type==='choice'?<select value={valores[field.id]||''} disabled={somenteLeitura} onChange={e=>change(field.id,e.target.value)} className="block w-full rounded border bg-background p-2"><option value="">Não informado</option>{field.options?.map(o=><option key={o}>{o}</option>)}</select>:<input type="number" step="any" value={valores[field.id]||''} disabled={somenteLeitura} onChange={e=>change(field.id,e.target.value)} placeholder="Não informado" className="block w-full rounded border bg-background p-2"/>}</label>)}</div>
    {!!findings.length&&<details className="rounded-lg border bg-muted/30 p-2"><summary className="cursor-pointer font-semibold">Interpretação automática ({findings.length})</summary><div className="mt-2 space-y-1">{findings.map((x,i)=><p className={'text-xs '+(x.type==='warning'?'font-semibold text-amber-700 dark:text-amber-300':'')} key={i}><b>{x.label}:</b> {x.detail}</p>)}</div></details>}
    <div className="flex justify-between"><button type="button" className="rounded border px-3 py-2 disabled:opacity-40" disabled={atual===0} onClick={()=>{setEtapa(origem);setAlterado(true)}}>Voltar</button><button type="button" className="rounded border px-3 py-2 disabled:opacity-40" disabled={atual===protocolo.phases.length-1} onClick={()=>{setEtapa(destino);setAlterado(true)}}>Próxima etapa</button></div>
  </>}
  <ScoresTratamentos key={tipo} tipo={tipo} valores={valores} answers={escores} setAnswers={mudarEscores} readOnly={somenteLeitura}/>
  <div className="flex flex-wrap gap-2"><button type="button" className="rounded bg-primary px-3 py-2 text-xs text-primary-foreground" disabled={somenteLeitura||!onSave||!profissional?.trim()} onClick={()=>{onSave?.(registro());pendenteRef.current=false;setAlterado(false)}}>Registrar avaliação</button><button type="button" className="rounded border px-3 py-2 text-xs" onClick={()=>navigator.clipboard?.writeText(JSON.stringify({protocolo:protocolo.name,valores,escores,interpretacao:findings,eventos},null,2))}>Copiar resumo</button></div>
  <p className="text-[11px] text-muted-foreground">Base: {protocolo.source}. Referência para revisão médica; nenhuma sugestão vira prescrição automaticamente.</p>
 </section>
}
function NIHSSPanel({readOnly,answers,setAnswers}:{readOnly:boolean;answers:Record<string,string>;setAnswers:(v:Record<string,string>)=>void}){
 const result=nihssScore(answers)
 return <details className="rounded-lg border p-3"><summary className="cursor-pointer font-semibold">NIHSS por 15 componentes · {result.score===null?'incompleto':result.score+'/42'}</summary><div className="mt-2 grid gap-2 sm:grid-cols-2">{NIHSS_ITEMS.map(item=><label key={item.id} className="text-xs">{item.label}<select disabled={readOnly} className="mt-1 block w-full rounded border bg-background p-2" value={answers['nihss_'+item.id]||''} onChange={e=>setAnswers({...answers,['nihss_'+item.id]:e.target.value})}><option value="">Não avaliado</option>{item.options.map((op,i)=><option key={i} value={op.points}>{op.points} — {op.label}</option>)}{['armL','armR','legL','legR','dysarthria','ataxia'].includes(item.id)&&<option value="NT">Não testável (NT)</option>}</select></label>)}</div><p className="mt-2 text-xs">{result.score===null?'Pontuação total não calculada: '+[...result.missing,...result.notTestable].join('; '):'Pontuação NIHSS = '+result.score+'/42. Um déficit incapacitante pode existir mesmo com NIHSS baixo.'}</p></details>
}
function SOFAPanel({readOnly,answers,setAnswers}:{readOnly:boolean;answers:Record<string,string>;setAnswers:(v:Record<string,string>)=>void}){
 const parsed=Object.fromEntries(SOFA_SYSTEMS.map(k=>[k,answers['sofa_'+k]?Number(answers['sofa_'+k]):null]))
 const result=sofaScore(parsed)
 return <details className="rounded-lg border p-3"><summary className="cursor-pointer font-semibold">SOFA original por sistemas · {result.total===null?'incompleto':result.total+'/24'}</summary><p className="mt-2 text-xs text-muted-foreground">Escolha o achado medido em cada sistema; o número de pontos está junto do critério. Sem medida, mantenha “Não avaliado”. O SOFA isolado não diagnostica sepse.</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{SOFA_SYSTEMS.map(k=><label key={k} className="text-xs">{k}<select disabled={readOnly} value={answers['sofa_'+k]??''} onChange={e=>setAnswers({...answers,['sofa_'+k]:e.target.value})} className="mt-1 block w-full rounded border bg-background p-2"><option value="">Não avaliado</option>{SOFA_CRITERIA[k].map((criterion,n)=><option key={n} value={n}>{n} {n===1?'ponto':'pontos'} — {criterion}</option>)}</select></label>)}</div><p className="mt-2 text-xs">{result.total===null?'Faltam sistemas: '+result.missing.join(', '):'SOFA calculado: '+result.total+'/24. Comparar com SOFA basal para avaliar disfunção aguda.'}</p><p className="mt-1 text-[11px] text-muted-foreground">Critérios: SOFA original da definição Sepsis-3 (JAMA 2016). No respiratório, os graus 3 e 4 exigem suporte respiratório; no renal, vale o maior grau entre creatinina e diurese.</p></details>
}
