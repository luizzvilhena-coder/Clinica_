'use client'
import {useState} from 'react'
import {SCORE_DEFS,contextualTreatments,calculateScore} from './clinical-library'
export function ScoresTratamentos({tipo,valores={},answers,setAnswers,readOnly=false}:{tipo:string;valores?:Record<string,string>;answers:Record<string,string>;setAnswers:(a:Record<string,string>)=>void;readOnly?:boolean}){
 const [selectedScore,setSelectedScore]=useState(0);
 const [showTreatments,setShowTreatments]=useState(false);
 const [showAll,setShowAll]=useState(false);
 const scores=SCORE_DEFS[tipo]||[],score=scores[selectedScore];
 const opcoes=contextualTreatments(tipo,valores)
 const visiveis=showAll?opcoes:opcoes.filter(o=>o.status!=='não_aplicável')
 return <details className="rounded-lg border p-3 text-xs"><summary className="cursor-pointer font-semibold">Escores e tratamentos · abrir quando necessário</summary><div className="mt-2 space-y-3">
  {scores.length>0&&<div className="space-y-2"><label className="block font-semibold">Escore<select className="ml-2 rounded border bg-background p-1" value={selectedScore} onChange={e=>setSelectedScore(Number(e.target.value))}>{scores.map((x,i)=><option value={i} key={x.name}>{x.name}</option>)}</select></label>{score&&<><p>{score.description}</p><div className="grid gap-2 sm:grid-cols-2">{score.items.map(item=><label key={item.key}>{item.label}<select disabled={readOnly} className="mt-1 block w-full rounded border bg-background p-2" value={answers[score.name+'_'+item.key]??''} onChange={e=>setAnswers({...answers,[score.name+'_'+item.key]:e.target.value})}><option value="">Não avaliado</option>{item.choices.map((o,i)=><option key={i} value={i}>{o.label} · {score.name==='PPS — faixa funcional'||score.name==='SCAI'||['Hunt-Hess','WFNS','Fisher modificado','Killip-Kimball'].includes(score.name)?'grau/faixa '+o.points:o.points+' '+(o.points===1?'ponto':'pontos')}</option>)}</select></label>)}</div>{score.items.length>0&&<p className="rounded border p-2 font-medium">{calculateScore(score,answers).value===null?'Não calculável ainda; faltam: '+calculateScore(score,answers).missing.join(', '):calculateScore(score,answers).interpretation}</p>}</>}</div>}
  <button type="button" className="rounded border px-3 py-2 font-semibold" onClick={()=>setShowTreatments(x=>!x)}>{showTreatments?'Fechar':'Ver'} opções terapêuticas ({opcoes.filter(o=>o.status!=='não_aplicável').length})</button>
  {showTreatments&&<div className="space-y-2"><button type="button" className="text-xs underline" onClick={()=>setShowAll(x=>!x)}>{showAll?'Ocultar':'Mostrar'} opções não aplicáveis neste cenário</button>{visiveis.map((o,i)=><article key={i} className="space-y-1 rounded border p-2"><b>{o.name}</b><p className="text-muted-foreground">Condição: {o.status.replaceAll('_',' ')} — {o.reason}</p><p><b>Quando considerar:</b> {o.when}</p><p><b>Dose de referência:</b> {o.dose||'Conforme avaliação clínica'}</p><p><b>Via(s):</b> {o.routes.join(' / ')}</p><p className="text-amber-700 dark:text-amber-300"><b>Segurança:</b> {o.cautions}</p><p className="text-muted-foreground">Fonte: {o.source}</p></article>)}</div>}
  <p className="text-muted-foreground">Não prescreve automaticamente. Doses, vias e contraindicações exigem validação individual e protocolo local; informações ausentes nunca são presumidas normais.</p>
 </div></details>
}
