'use client'
import {useDicionarioClinicoP6} from '@/lib/dicionario-clinico-cliente-p6'
import {nomesCadastradosP6} from '@/lib/dicionario-clinico-p6'
import {useId} from 'react'
import {NptPrescricaoP6} from './npt-prescricao-p6'
import {viaNptPrescricaoP6,limparNptPorMudancaDeViaP6} from '@/lib/npt-prescricao-p6'
import type {LeitoState} from '@/lib/uti'
import {SOLUCOES_EV,SOLUCOES_ORAIS,aporteGlicemico,calcularAporte,decimalAporte,dietaComVazao,atualizarDietaHidratacao} from '@/lib/dieta-hidratacao'
type Props={s:LeitoState;set:(v:Partial<LeitoState>)=>void;parte:'dieta'|'hidratacao';prescricao?:boolean}
const campo='h-8 w-full min-w-0 rounded border bg-background px-1.5 text-xs font-normal uppercase'
const rotulo='flex min-w-0 flex-col gap-1 text-[10px] font-semibold uppercase'
export function DietaHidratacao({s,set,parte,prescricao=false}:Props){
 const tipoId=useId()
 const {aliases}=useDicionarioClinicoP6(parte==='dieta')
 const tiposNovos=nomesCadastradosP6('DIETA',aliases).map(x=>x.replace(/^(?:VIA ORAL|ENTERAL|PARENTERAL|MISTA)\s*/i,'').trim()).filter(Boolean)
 const alterar=(v:Partial<LeitoState>)=>{const n=atualizarDietaHidratacao(s,v);set(Object.fromEntries(Object.entries(n).filter(([k,valor])=>valor!==s[k as keyof LeitoState])) as Partial<LeitoState>)}
 if(parte==='dieta')return <div className="p6-dieta-campos grid w-full grid-cols-2 gap-2 uppercase" data-p6-dieta-com-vazao={dietaComVazao(s.dietaVia)||undefined}>
  <label className={rotulo}>DIETA<select aria-label="Dieta" className={campo} value={s.dietaVia} onChange={e=>alterar({dietaVia:e.target.value,...(!dietaComVazao(e.target.value)?{dietaVazao:''}:{}),...limparNptPorMudancaDeViaP6(s.dietaVia,e.target.value),...(!/oral/i.test(e.target.value)?{dietaHorario:''}:{})})}><option value="">SELECIONAR</option>{[...new Set(['Via Oral','Enteral','Enteral artesanal','Mista (oral + enteral)','Parenteral central','Parenteral periférica','Zero',...(s.dietaVia?[s.dietaVia]:[])])].map(x=><option key={x}>{x}</option>)}</select></label>
  {s.dietaVia&&!/^(?:zero|jejum|npo)$/i.test(s.dietaVia)&&<><label className={rotulo}>TIPO<input aria-label="Tipo de dieta" list={tipoId} className={campo} value={[s.dietaTipo,s.dietaDrc&&'DRC',s.dietaDiabetico&&'DM2',s.dietaHipertenso&&'HIPOSSÓDICA / HAS'].filter(Boolean).join(' / ')} onChange={e=>alterar({dietaTipo:e.target.value,dietaDrc:false,dietaDiabetico:false,dietaHipertenso:false})} placeholder="HIPOSSÓDICA, DRC, HAS, DM2..."/><datalist id={tipoId}>{[...new Set(['Hipossódica','DRC','HAS','DM2','Hipossódica / DRC / DM2',...tiposNovos])].map(x=><option key={x} value={x}/>)}</datalist></label>{/oral/i.test(s.dietaVia)&&<label className={rotulo}>HORÁRIO<select aria-label="Horário da dieta" className={campo} value={s.dietaHorario||''} onChange={e=>alterar({dietaHorario:e.target.value})}><option value="">SELECIONAR</option>{[...new Set(['1/1h','2/2h','3/3h','4/4h','6/6h','8/8h','12/12h','24/24h',...(s.dietaHorario?[s.dietaHorario]:[])])].map(x=><option key={x}>{x}</option>)}</select></label>}{dietaComVazao(s.dietaVia)&&<label className={rotulo}>VAZÃO (ML/H)<input aria-label="Vazão da dieta" type="number" min="0" step="any" className={campo} value={s.dietaVazao||''} onChange={e=>alterar({dietaVazao:e.target.value})}/></label>}</>}
  {prescricao&&viaNptPrescricaoP6(s.dietaVia)&&<NptPrescricaoP6 s={s} set={set}/>}
 </div>
 const ambas=s.hidroVia==='ambas',ev=ambas||s.hidroVia==='venosa',oral=ambas||s.hidroVia==='oral_gavagem'
 const sol=ambas?s.hidroVenosaSol||'':s.hidroSol
 const aporte=aporteGlicemico(sol)
 const q=ambas?s.hidroVenosaMlH||'':s.hidroMlH||''
 const volume=ambas?s.hidroVenosaDoseMl||'':s.hidroVenosaDoseUnicaMl||''
 const intervalo=ambas?s.hidroVenosaIntervaloMin||'':s.hidroVenosaIntervaloUnicoMin||''
 const mudarEv=(tipo:'sol'|'volume'|'intervalo'|'vazao',valor:string)=>{
  const chaves=ambas?{sol:'hidroVenosaSol',volume:'hidroVenosaDoseMl',intervalo:'hidroVenosaIntervaloMin',vazao:'hidroVenosaMlH'}:{sol:'hidroSol',volume:'hidroVenosaDoseUnicaMl',intervalo:'hidroVenosaIntervaloUnicoMin',vazao:'hidroMlH'}
  alterar({[chaves[tipo]]:valor,...(tipo==='sol'&&aporteGlicemico(valor)?{[chaves.volume]:'',[chaves.intervalo]:''}:{})})
 }
 const nOral=ambas?s.hidroOralSol||'':s.hidroSol
 const restricaoEmEdicao=prescricao&&s.restricaoHidrica
 return <div className="w-full space-y-2 uppercase">
  <div className={restricaoEmEdicao?'p6-hidratacao-limite grid min-w-0 grid-cols-2 items-end gap-2':'contents'}>
  <label className={rotulo}>HIDRATAÇÃO<select aria-label="Via da hidratação" className={campo} value={s.hidroVia||(prescricao&&s.restricaoHidrica?'restricao':s.confirmacoes?.hidro?'sem':'')} onChange={e=>{
   const escolhido=e.target.value;const via=(escolhido==='sem'||escolhido==='restricao'?'':escolhido) as LeitoState['hidroVia'];const v:Partial<LeitoState>={hidroVia:via,...(prescricao?{restricaoHidrica:escolhido==='restricao'}:{}),confirmacoes:{...s.confirmacoes,hidro:!!escolhido}}
   if(via==='ambas'&&s.hidroVia==='venosa')Object.assign(v,{hidroVenosaSol:s.hidroSol,hidroVenosaMlH:s.hidroMlH,hidroVenosaDoseMl:s.hidroVenosaDoseUnicaMl,hidroVenosaIntervaloMin:s.hidroVenosaIntervaloUnicoMin})
   if(via==='ambas'&&s.hidroVia==='oral_gavagem')Object.assign(v,{hidroOralSol:s.hidroSol,hidroOralDoseMl:s.hidroDoseMl,hidroOralIntervaloH:s.hidroIntervaloH})
   if(s.hidroVia==='ambas'&&via==='venosa')Object.assign(v,{hidroSol:s.hidroVenosaSol||'',hidroMlH:s.hidroVenosaMlH||'',hidroVenosaDoseUnicaMl:s.hidroVenosaDoseMl||'',hidroVenosaIntervaloUnicoMin:s.hidroVenosaIntervaloMin||''})
   if(s.hidroVia==='ambas'&&via==='oral_gavagem')Object.assign(v,{hidroSol:s.hidroOralSol||'',hidroDoseMl:s.hidroOralDoseMl||'',hidroIntervaloH:s.hidroOralIntervaloH||''})
   if(s.hidroVia&&via&&via!=='ambas'&&s.hidroVia!=='ambas'&&via!==s.hidroVia)Object.assign(v,{hidroSol:'',hidroMlH:'',hidroVenosaDoseUnicaMl:'',hidroVenosaIntervaloUnicoMin:'',hidroDoseMl:'',hidroIntervaloH:''})
   alterar(v)
  }}><option value="">SELECIONAR</option><option value="sem">SEM HIDRATAÇÃO</option><option value="venosa">VENOSA</option><option value="oral_gavagem">ORAL / GAVAGEM</option><option value="ambas">VENOSA + ORAL / GAVAGEM</option>{prescricao&&<option value="restricao">RESTRIÇÃO HÍDRICA</option>}</select></label>
  {restricaoEmEdicao&&<label className={rotulo}>Limite (mL/24h)<input aria-label="Restrição hídrica (mL/24h)" type="number" min="0" className={campo} value={s.limiteHidrico24h||''} onChange={e=>alterar({limiteHidrico24h:e.target.value})}/></label>}
  </div>
  {ev&&<div className="grid grid-cols-2 gap-2 rounded border p-2"><label className={rotulo}>SOLUÇÃO EV<select aria-label="Solução EV" className={campo} value={sol} onChange={e=>mudarEv('sol',e.target.value)}><option value="">SELECIONAR</option>{[...new Set([...SOLUCOES_EV,...(sol?[sol]:[])])].map(x=><option key={x}>{x}</option>)}</select></label><label className={rotulo}>VAZÃO (ML/H)<input aria-label="Vazão EV" type="number" min="0" step="any" className={campo} value={q} onChange={e=>mudarEv('vazao',e.target.value)}/></label>
  {!aporte&&<><label className={rotulo}>VOLUME POR VEZ (ML)<input aria-label="Volume por vez" type="number" min="0" step="any" className={campo} value={volume} onChange={e=>mudarEv('volume',e.target.value)}/></label><label className={rotulo}>INTERVALO<select aria-label="Intervalo EV" className={campo} value={intervalo} onChange={e=>mudarEv('intervalo',e.target.value)}><option value="">SEM FREQUÊNCIA</option>{[30,60,120,180,240,360,480,720,1440].map(x=><option key={x} value={String(x)}>{x<60?x+' MIN':x/60+'/'+x/60+'H'}</option>)}</select></label></>}
  {aporte&&prescricao&&<div className="col-span-2 space-y-2"><div className="grid grid-cols-2 gap-2"><label className={rotulo}>PESO (KG)<input aria-label="Peso para aporte" type="number" min="0" step="any" className={campo} value={s.peso||''} onChange={e=>alterar({peso:e.target.value})}/></label><label className={rotulo}>META DE GLICOSE<input aria-label="Meta de glicose" type="number" min="0" step="any" className={campo} value={s.aporteMeta||''} onChange={e=>alterar({aporteMeta:e.target.value})}/></label><label className={rotulo}>UNIDADE<select aria-label="Unidade da meta de glicose" className={campo} value={s.aporteUnidade||'mg/kg/min'} onChange={e=>alterar({aporteUnidade:e.target.value as LeitoState['aporteUnidade']})}><option>mg/kg/min</option><option>g/dia</option></select></label></div>
  <p className="text-[10px] normal-case">Montagem para infundir em 24h. Sem vazão total, mostra apenas o volume de SG necessário, sem SF.</p>
  <div className="overflow-x-auto"><table className="w-full text-left text-[10px]"><thead><tr><th>SG</th><th>SG (ML)</th><th>SF 0,9% (ML)</th><th>ML/H</th><th>FINAL</th><th/></tr></thead><tbody>{[5,10,25,50].map(c=>{
   const a=calcularAporte({peso:s.peso,meta:s.aporteMeta,unidade:s.aporteUnidade,vazao:q,concentracao:c})
   return <tr key={c} className={s.aporteConcentracao===String(c)?'bg-blue-100 dark:bg-blue-950':''}><th>{c}%</th><td>{a?decimalAporte(a.sg):'—'}</td><td>{a?.compativel?decimalAporte(a.sf):'—'}</td><td>{a?decimalAporte(a.vazao):'—'}</td><td>{a?.compativel?decimalAporte(a.concentracaoFinal)+'%':'—'}</td><td><button type="button" aria-label={'Usar SG '+c+'%'} className="rounded border px-2 py-1 disabled:opacity-40" disabled={!a?.compativel} onClick={()=>alterar({aporteConcentracao:String(c)})}>{s.aporteConcentracao===String(c)?'✓':'USAR'}</button>{a&&!a.compativel&&<span className="block">EXCEDE VAZÃO</span>}</td></tr>
  })}</tbody></table></div>
  <p className="text-[10px] normal-case">SG 25% e 50%: concentrados para diluição. Conferir concentração final e acesso venoso; considerar acesso central se a concentração final for maior que 5% ou a osmolaridade for ≥900 mOsm/L. Aporte glicêmico não substitui nutrição parenteral nem define a necessidade de SF. A meta e a vazão total são definidas pelo prescritor.</p>
  <a className="text-[10px] underline" href="https://www.nice.org.uk/guidance/cg174/chapter/Recommendations" target="_blank" rel="noreferrer">Referência: NICE CG174</a> <a className="text-[10px] underline" href="https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=b5cb7a5a-bbe8-4217-a82e-da818f7771c9" target="_blank" rel="noreferrer">Diluição e acesso venoso</a>
  </div>}</div>}
  {oral&&<div className="grid grid-cols-3 gap-2 rounded border p-2"><label className={rotulo}>TIPO ORAL<select aria-label="Solução oral" className={campo} value={nOral} onChange={e=>alterar(ambas?{hidroOralSol:e.target.value}:{hidroSol:e.target.value})}><option value="">SELECIONAR</option>{[...new Set([...SOLUCOES_ORAIS,...(nOral?[nOral]:[])])].map(x=><option key={x}>{x}</option>)}</select></label><label className={rotulo}>DOSE (ML)<input aria-label="Volume oral por dose" type="number" min="0" step="any" className={campo} value={(ambas?s.hidroOralDoseMl:s.hidroDoseMl)||''} onChange={e=>alterar(ambas?{hidroOralDoseMl:e.target.value}:{hidroDoseMl:e.target.value})}/></label><label className={rotulo}>INTERVALO (H)<select aria-label="Intervalo oral" className={campo} value={(ambas?s.hidroOralIntervaloH:s.hidroIntervaloH)||''} onChange={e=>alterar(ambas?{hidroOralIntervaloH:e.target.value}:{hidroIntervaloH:e.target.value})}><option value="">SELECIONAR</option>{[...new Set(['1','2','3','4','6','8','12','24',...((ambas?s.hidroOralIntervaloH:s.hidroIntervaloH)?[String(ambas?s.hidroOralIntervaloH:s.hidroIntervaloH)]:[])])].map(h=><option key={h} value={h}>{h}/{h}H</option>)}</select></label></div>}
 </div>
}
