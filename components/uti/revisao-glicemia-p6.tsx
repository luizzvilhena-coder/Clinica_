'use client'
import {useState,useEffect} from 'react'
import type {SectionProps} from './types'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {FotoSinaisVitaisResumo} from './foto-sinais-vitais-resumo'
import {avaliarGlicemiaP6,calcularDtdP6,glicemiaNumeroP6,horarioGlicemiaP6,instanteGlicemiaP6,insulinasPrescritasP6,resumoIntegradoGlicemiaP6,type AfericaoGlicemiaP6} from '@/lib/revisao-glicemia-p6'
type Props=Pick<SectionProps,'s'|'update'|'setor'|'numero'>
const inp='block w-full min-w-0 rounded border bg-background p-1.5 text-xs'
const bot='rounded border px-2 py-1.5 font-semibold'
const momentos=['Jejum','Pré-almoço','Pré-jantar','Ao deitar','Madrugada','Pós-prandial','Outros']
type Linha={valor:string;data:string;hora:string;momento:string}
const vazia=():Linha=>{const [data,hora]=horarioGlicemiaP6().split('T');return {valor:'',data,hora,momento:''}}
function Afericoes({s,update,setor='UTI',numero=0}:Props){
 const [linhas,setLinhas]=useState<Linha[]>([vazia()]),[erro,setErro]=useState(''),[aviso,setAviso]=useState('')
 const identidade=identidadeCondutas(numero,setor,s)
 useEffect(()=>{setLinhas([vazia()]);setErro('');setAviso('')},[identidade])
 const r=resumoIntegradoGlicemiaP6(s)
 const editar=(i:number,p:Partial<Linha>)=>setLinhas(v=>v.map((x,j)=>i===j?{...x,...p}:x))
 const gravar=()=>{
  const preenchidas=linhas.filter(l=>l.valor.trim())
  if(!preenchidas.length||preenchidas.some(l=>!glicemiaNumeroP6(l.valor)||!Number.isFinite(instanteGlicemiaP6(l.data,l.hora))||instanteGlicemiaP6(l.data,l.hora)>Date.now())){setErro('Confira valor, data e horário de todas as aferições.');return}
  const novas=preenchidas.map(l=>({...l,valor:Number(l.valor),id:crypto.randomUUID()}))
  const chaves=new Set(novas.map(l=>l.data+'T'+l.hora))
  if(chaves.size!==novas.length||novas.some(l=>r.leituras.some(a=>a.data===l.data&&a.hora===l.hora&&a.valor!==l.valor))){setErro('Há valores diferentes para o mesmo horário. Confira os registros antes de salvar.');return}
  update(st=>{if(identidadeCondutas(numero,setor,st)!==identidade)return st;const anteriores=st.glicemiaRevisaoP6?.afericoes||[];const afericoes=[...anteriores.filter(a=>!chaves.has(a.data+'T'+a.hora)),...novas].slice(-500);return {...st,glicemiaRevisaoP6:{...st.glicemiaRevisaoP6,afericoes}}})
  setLinhas([vazia()]);setErro('');setAviso('Aferições registradas no prontuário.')
 }

 return <div className="space-y-2 text-xs">
  {r.leituras.length>0&&<div className="max-h-32 overflow-y-auto">{r.leituras.map(a=><div className="flex justify-between border-b py-1" key={a.id}><span>{a.data.split('-').reverse().join('/')} {a.hora} {a.momento||''}</span><b>{a.valor} mg/dL</b></div>)}</div>}
  {!!r.conflitos&&<p role="alert">Há {r.conflitos} horários com valores divergentes. Confira o prontuário; não serão usados em cálculos.</p>}

  {linhas.map((l,i)=><div key={i} className="grid grid-cols-2 gap-1 rounded border p-1"><label>Glicemia (mg/dL)<input className={inp} type="number" min={1} max={1000} value={l.valor} onChange={e=>editar(i,{valor:e.target.value})}/></label><label>Data<input className={inp} type="date" value={l.data} onChange={e=>editar(i,{data:e.target.value})}/></label><label>Hora<input className={inp} type="time" value={l.hora} onChange={e=>editar(i,{hora:e.target.value})}/></label><label>Momento<select className={inp} value={l.momento} onChange={e=>editar(i,{momento:e.target.value})}><option value="">Selecionar</option>{momentos.map(m=><option key={m}>{m}</option>)}</select></label>{linhas.length>1&&<button type="button" className={bot} onClick={()=>setLinhas(v=>v.filter((_,j)=>i!==j))}>Retirar linha</button>}</div>)}
  <div className="flex flex-wrap gap-1"><button type="button" className={bot} onClick={()=>setLinhas(v=>[...v,vazia()])}>+ Aferição</button><button type="button" className={bot+' bg-primary text-primary-foreground'} onClick={gravar}>Confirmar aferições</button></div>
  {erro&&<p role="alert" className="text-red-600">{erro}</p>}{aviso&&<p role="status">{aviso}</p>}
 </div>
}
export function ControleGlicemiaIntegrada({s,update,setor='UTI',numero}:Props){
 const r=resumoIntegradoGlicemiaP6(s),[erro,setErro]=useState('')
 const persistente=r.confirmada?.persistente||''
 const confirmar=(v:'Sim'|'Não'|'Não avaliado')=>{
  const min=Number(s.glicemiaMin),max=Number(s.glicemiaMax)
  if(!glicemiaNumeroP6(min)||!glicemiaNumeroP6(max)||min>max||v==='Sim'&&max<180){setErro('Preencha menor e maior glicemia das últimas 24 horas e confira a resposta.');return}
  setErro('');update(st=>({...st,glicemiaRevisaoP6:{...st.glicemiaRevisaoP6,faixa:{min,max,persistente:v,confirmadoEm:new Date().toISOString()}}}))
 }
 return <div className="space-y-2"><div className="grid grid-cols-2 gap-1">{(['glicemiaMin','glicemiaMax'] as const).map((k,i)=><label key={k}>{i?'Maior':'Menor'} (mg/dL)<input className={inp} type="number" min={1} max={1000} value={s[k]||''} placeholder={String((i?r.max:r.min)??'')} onChange={e=>{const valor=e.target.value;update(st=>({...st,[k]:valor,...(i?{glicemiaValor:valor}:{})}))}}/></label>)}</div><p>≥180 mg/dL em duas ou mais medidas nas últimas 24h?</p><div className="flex flex-wrap gap-1">{(['Sim','Não','Não avaliado'] as const).map(v=><button type="button" className={bot+(persistente===v?' bg-primary text-primary-foreground':'')} key={v} onClick={()=>confirmar(v)}>{v}</button>)}</div>{r.persistente&&<p className="font-semibold text-amber-700">Hiperglicemia persistente{r.consecutivas?' · duas consecutivas':''}.</p>}{erro&&<p role="alert">{erro}</p>}<details><summary className="cursor-pointer font-semibold">Aferições / horários / foto</summary><Afericoes s={s} update={update} setor={setor} numero={numero}/></details></div>
}
export function RevisaoGlicemiaIntegrada({s,update,setor='UTI',numero=0,hoje,turno,enfermariaLegada=false}:{hoje:string;turno:string;enfermariaLegada?:boolean}&Props){
 const uti=/^UTI(?:\s|$)/.test(setor),r=avaliarGlicemiaP6(s,uti),ins=insulinasPrescritasP6(s),chave=hoje+':'+turno,reg=s.glicemiaRevisaoP6?.avaliacoes?.[chave]
 const [administradas,setAdministradas]=useState(''),[dtd,setDtd]=useState(''),[pct,setPct]=useState('10'),[acao,setAcao]=useState<'aumentar'|'reduzir'>('aumentar'),[confirmado,setConfirmado]=useState(false),[estavel,setEstavel]=useState(false),[horarios,setHorarios]=useState(false),[contexto,setContexto]=useState(''),[risco,setRisco]=useState(''),[peso,setPeso]=useState(''),[coef,setCoef]=useState(''),[medida,setMedida]=useState(''),[aviso,setAviso]=useState('')
 const identidade=identidadeCondutas(numero,setor,s)
 useEffect(()=>{setDtd('');setAdministradas('');setConfirmado(false);setEstavel(false);setHorarios(false);setContexto('');setRisco('');setPeso('');setCoef('');setMedida('');setAviso('')},[identidade,chave])
 const patch=(p:Partial<{fatores:string;justificativa:string}>)=>update(st=>({...st,glicemiaRevisaoP6:{...st.glicemiaRevisaoP6,avaliacoes:{...st.glicemiaRevisaoP6?.avaliacoes,[chave]:{fatores:'',justificativa:'',...st.glicemiaRevisaoP6?.avaliacoes?.[chave],...p}}}}))
 const fatoresOk=reg?.fatores==='Ajustes realizados'||reg?.fatores==='Sem ajustes necessários'||reg?.fatores==='Impossível ajustar'&&!!reg.justificativa.trim()
 const hipo=r.min!==null&&r.min<70
 const habilitado=!ins.some(i=>i.tipo==='EV')&&fatoresOk&&confirmado&&estavel&&horarios&&(!ins.length||!!administradas.trim())&&contexto==='Adulto estável, SC'&&risco==='Revisados, sem impedimento'&&r.leituras.length>=2&&!r.conflitos&&!hipo&&!(uti&&r.persistente)
 const calc=habilitado&&(acao==='aumentar'?r.persistente:r.min!==null&&r.min<r.alvoMin)?calcularDtdP6(dtd,pct,acao):null
 const inicial=habilitado&&!ins.length&&r.persistente&&Number(peso)>0&&Number(coef)>=.2&&Number(coef)<=.6?Number(peso)*Number(coef):null
 const padrao=Array.from(new Set(r.leituras.filter(a=>a.valor>=180&&a.momento).map(a=>a.momento))).join(' · ')
 return <section className="space-y-2 rounded border bg-card p-2 text-xs">
  {numero>0&&(s.fotosGlicemiaP6?.length?<FotoSinaisVitaisResumo s={s} numero={numero} setor={setor} fotosAnexadas={s.fotosGlicemiaP6} titulo="Glicemia" rotulo="Ver foto da glicemia" tipoFoto="glicemia" enfermariaLegada={enfermariaLegada}/>:<FotoSinaisVitaisResumo s={s} numero={numero} setor={setor} titulo="Sinais vitais" rotulo="Ver foto dos sinais vitais" enfermariaLegada={enfermariaLegada}/>)}
  <b>Revisão glicêmica · {uti?'UTI adulto':'Enfermaria / adulto não crítico'}</b><p>Meta habitual: {r.alvoMin}–180 mg/dL · últimas 24h: {r.min??'—'}–{r.max??'—'} mg/dL</p>
  <p className={hipo?'font-bold text-red-600':'font-semibold'}>{r.status}</p>{!r.conflitos&&!hipo&&r.persistente&&!uti&&<p>Se persistência confirmada após avaliar fatores corrigíveis, considerar iniciar esquema SC (sem insulina) ou intensificar o componente correspondente (com insulina).</p>}{!r.conflitos&&!hipo&&!r.persistente&&r.min!==null&&r.min>=r.alvoMin&&r.max!==null&&r.max<=180&&<p>Se estabilidade clínica, alimentar e renal confirmadas: manter esquema atual, sem aumento automático.</p>}
  {hipo&&<p role="alert">Tratar hipoglicemia imediatamente conforme protocolo local, repetir medida em 15 min e revisar esquema. Não aguarde ajustes nutricionais.</p>}
  {uti&&r.persistente&&<p>Abra a avaliação de insulinoterapia EV abaixo; não use o ajuste SC para paciente crítico instável.</p>}
  <b>Insulinas da prescrição atual</b>{ins.length?ins.map((i,k)=><p key={k}>{i.texto} · {i.dose===null?'UI a confirmar':i.dose+' UI'} · {i.horario||'horário a confirmar'} · {i.via||'via a confirmar'} · {i.tipo}</p>):<p>Nenhuma insulina reconhecida na prescrição atual.</p>}
  <p>Dieta: {s.dietaVia||'não informada'} · hidratação: {s.hidroVia||'não informada'}</p>
  {padrao&&<p>Hiperglicemia nos momentos registrados: {padrao}. {padrao.includes('Jejum')?'Avaliar componente basal noturno. ':''}{padrao.includes('Pré-almoço')?'Avaliar cobertura do café da manhã. ':''}{padrao.includes('Pré-jantar')?'Avaliar cobertura do almoço/NPH matinal, conforme esquema. ':''}{padrao.includes('Ao deitar')?'Avaliar cobertura do jantar. ':''}Não atribuir uma alteração isolada a uma dose sem conferir administração e nutrição.</p>}
  <details open={r.max!==null&&r.max>=180&&!r.persistente||undefined}><summary className="cursor-pointer font-semibold">Conferir / acrescentar aferições e horários</summary><Afericoes s={s} update={update} setor={setor} numero={numero}/></details>
  <label>Fatores corrigíveis: dieta, aporte de glicose, horários, corticoides e interrupções<select className={inp} value={reg?.fatores||''} onChange={e=>{patch({fatores:e.target.value});setConfirmado(false)}}><option value="">Selecionar</option>{['Ajustes realizados','Sem ajustes necessários','Impossível ajustar','Ajustes pendentes'].map(x=><option key={x}>{x}</option>)}</select></label>
  {reg?.fatores==='Impossível ajustar'&&<label>Justificativa<input className={inp} value={reg.justificativa} onChange={e=>patch({justificativa:e.target.value})}/></label>}
  {!fatoresOk&&<p>Registre a revisão dos fatores antes do cálculo eletivo. Não atrasar tratamento urgente.</p>}
  {ins.some(i=>i.tipo==='EV')&&<p>Há insulina EV registrada; ajuste SC bloqueado até revisão do esquema e eventual transição individualizada.</p>}
  {!(uti&&r.persistente)&&<details><summary className="cursor-pointer font-semibold">Ajuste / início de insulina SC</summary><div className="space-y-2 pt-2">
   <label>Contexto<select className={inp} value={contexto} onChange={e=>{setContexto(e.target.value);setConfirmado(false)}}><option value="">Selecionar</option>{['Adulto estável, SC','Paciente crítico / instável','Suspeita de CAD/EHH','Gestação / pediatria'].map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Função renal/hepática, hipoglicemias, tipo de diabetes, corticoides e ingestão<select className={inp} value={risco} onChange={e=>{setRisco(e.target.value);setConfirmado(false)}}><option value="">Selecionar</option>{['Revisados, sem impedimento','Risco elevado / mudança recente','Dados insuficientes'].map(x=><option key={x}>{x}</option>)}</select></label>
   {ins.length>0&&<label>Insulinas efetivamente administradas nas últimas 24h (tipo, UI, horário e correções)<textarea className={inp} rows={3} value={administradas} onChange={e=>{setAdministradas(e.target.value);setConfirmado(false)}} placeholder="Conferir com o registro de administração"/></label>}
   <label className="flex gap-1"><input type="checkbox" checked={horarios} onChange={e=>setHorarios(e.target.checked)}/>Conferi horários das glicemias e doses efetivamente administradas, inclusive correções.</label>
   <label className="flex gap-1"><input type="checkbox" checked={estavel} onChange={e=>setEstavel(e.target.checked)}/>Esquema, aporte e condição clínica estáveis; intervalo de titulação adequado ao tipo de insulina.</label>
   <label className="flex gap-1"><input type="checkbox" checked={confirmado} onChange={e=>setConfirmado(e.target.checked)}/>Confirmei indicação de manejo SC e possibilidade de monitorização.</label>
   {ins.length? <><label>Dose total diária efetivamente administrada (UI/24h)<input className={inp} type="number" min={0} value={dtd} onChange={e=>setDtd(e.target.value)}/></label><div className="grid grid-cols-2 gap-1"><label>Conduta<select className={inp} value={acao} onChange={e=>setAcao(e.target.value as 'aumentar'|'reduzir')}><option value="aumentar">Aumentar</option><option value="reduzir">Reduzir</option></select></label><label>Percentual selecionado<select className={inp} value={pct} onChange={e=>setPct(e.target.value)}>{['10','15','20'].map(x=><option key={x} value={x}>{x}%</option>)}</select></label></div>{calc&&<output className="block rounded border p-2">Variação calculada: {calc.variacao} UI/dia · DTD de referência: <b>{calc.total} UI/dia</b>. Distribua conforme padrão horário e esquema; não é uma ordem automática.</output>}</>:<><label>Peso confirmado (kg)<input className={inp} type="number" value={peso} placeholder={s.peso||''} onChange={e=>setPeso(e.target.value)}/></label><label>Coeficiente de início definido pelo médico conforme protocolo (UI/kg/dia)<input className={inp} type="number" step=".05" min=".2" max=".6" value={coef} onChange={e=>setCoef(e.target.value)}/></label>{inicial!==null&&<output className="block rounded border p-2">DTD calculada: {inicial.toFixed(1)} UI/dia. Individualizar basal, prandial e correção. Não iniciar automaticamente.</output>}</>}
   {!calc&&inicial===null&&<p>Sem cálculo de dose até confirmar dados e indicação. Se glicemias adequadas e estáveis, avaliar manutenção; se hipoglicemia ou instabilidade, revisão imediata individualizada.</p>}
   {(calc||inicial!==null)&&<><label>Esquema final definido pelo médico (insulina, UI, via SC e horários)<textarea className={inp} rows={3} value={medida} onChange={e=>setMedida(e.target.value)}/></label><button type="button" className={bot} disabled={!medida.trim()} onClick={()=>{void navigator.clipboard.writeText(medida).then(()=>setAviso('Esquema copiado. Confira e confirme na prescrição.')).catch(()=>setAviso('Não foi possível copiar. Selecione o texto manualmente.'))}}>Copiar esquema para revisão na prescrição</button>{aviso&&<p role="status">{aviso}</p>}</>}
   <p>Referência de ajuste da DTD: SBD 2026, 10–20% ou ajuste por peso. Não extrapolar para correção isolada ou insulina EV.</p>
  </div></details>}
  <p><a className="underline" target="_blank" rel="noreferrer" href="https://diretriz.diabetes.org.br/manejo-da-hiperglicemia-hospitalar-em-pacientes-nao-criticos/">SBD 2026 · não crítico</a> · <a className="underline" target="_blank" rel="noreferrer" href="https://diretriz.diabetes.org.br/hiperglicemia-hospitalar-no-paciente-critico/">SBD 2026 · crítico</a> · <a className="underline" target="_blank" rel="noreferrer" href="https://doi.org/10.2337/dc26-s016">ADA 2026</a></p>
 </section>
}
