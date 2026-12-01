'use client'
import {useState,useEffect,type ReactNode} from 'react'
import {volumeGlicose} from '@/lib/bundle-uti'
import type {SectionProps} from './types'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {FotoSinaisVitaisResumo} from './foto-sinais-vitais-resumo'
import {avaliarGlicemiaP6,fluxoGlicemiaP6,estabilidadeGlicemiaP6,calcularDtdP6,glicemiaNumeroP6,horarioGlicemiaP6,instanteGlicemiaP6,insulinasPrescritasP6,resumoIntegradoGlicemiaP6,type AfericaoGlicemiaP6,type PerfilGlicemiaP6,type ExtremoGlicemiaP6,type RevisaoGlicemiaP6,type AvaliacaoGlicemiaP6,type EstabilidadeGlicemiaP6} from '@/lib/revisao-glicemia-p6'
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
export function ControleGlicemiaIntegrada({s,update,setor='UTI',numero,hoje,foto}:{hoje:string;foto:ReactNode}&Props){
 const rev=s.glicemiaRevisaoP6||{},r=resumoIntegradoGlicemiaP6(s),perfil=rev.perfil||'',persistente=rev.persistencia||rev.faixa?.persistente||''
 const alterar=(patch:Partial<SectionProps['s']>,g:Partial<RevisaoGlicemiaP6>)=>update(st=>{
  const base={...st,...patch},anterior=st.glicemiaRevisaoP6||{},nova={...anterior,...g}
  const min=Number(base.glicemiaMin),max=Number(base.glicemiaMax)
  const resp=nova.perfil==='hiper'?nova.persistencia||'Não avaliado':'Não avaliado'
  const agora=Date.now(),ext=Object.values(nova.extremos||{})
  const tempos=ext.filter(x=>x.data&&x.hora).map(x=>instanteGlicemiaP6(x.data!,x.hora!))
  const datasOk=tempos.every(t=>Number.isFinite(t)&&t<=agora&&agora-t<=86400000)
  const valido=glicemiaNumeroP6(min)&&glicemiaNumeroP6(max)&&min<=max&&datasOk&&(['min','max'] as const).every(k=>{const t=Date.parse(nova.extremos?.[k]?.registradoEm||'');return Number.isFinite(t)&&t<=agora&&agora-t<=86400000})
  const faixa=valido?{min,max,persistente:resp==='Sim'&&max<180?'Não avaliado' as const:resp,confirmadoEm:new Date().toISOString()}:undefined
  return {...base,glicemiaRevisaoP6:{...nova,faixa}}
 })
 const selecionar=(v:PerfilGlicemiaP6)=>{
  const fem=s.sexo==='Feminino',rotulo=v==='hiper'?(fem?'Hiperglicêmica':'Hiperglicêmico'):v==='hipo'?(fem?'Hipoglicêmica':'Hipoglicêmico'):v==='eu'?(fem?'Euglicêmica':'Euglicêmico'):''
  alterar({glicemia:rotulo,confirmacoes:{...s.confirmacoes,glicemia:!!v}},{perfil:v,perfilEm:new Date().toISOString(),persistencia:v==='hiper'&&perfil==='hiper'?rev.persistencia:'Não avaliado'})
 }
 const editar=(k:'min'|'max',p:Partial<ExtremoGlicemiaP6>)=>alterar({}, {extremos:{...rev.extremos,[k]:{data:hoje,...rev.extremos?.[k],...p,registradoEm:new Date().toISOString()}}})
 return <div className="space-y-2 text-xs">
  <div className="grid grid-cols-2 items-start gap-2"><div>{foto}</div><label className="font-semibold">Perfil glicêmico<select aria-label="Perfil glicêmico" className={inp} value={perfil} onChange={e=>selecionar(e.target.value as PerfilGlicemiaP6)}><option value="">Selecionar</option><option value="hiper">Hiperglicêmico</option><option value="eu">Euglicêmico</option><option value="hipo">Hipoglicêmico</option></select></label></div>
  <div className="grid grid-cols-2 gap-1">{(['min','max'] as const).map(k=>{const campo=k==='min'?'glicemiaMin':'glicemiaMax',ext=rev.extremos?.[k]||{};return <div key={k} className="min-w-0 space-y-1 rounded border p-1.5"><label className="font-semibold">{k==='min'?'Menor':'Maior'} (mg/dL)<input aria-label={k==='min'?'Menor glicemia':'Maior glicemia'} className={inp} type="number" min={1} max={1000} value={s[campo]||''} onChange={e=>{const v=e.target.value;alterar({[campo]:v,...(k==='max'?{glicemiaValor:v}:{})},{extremos:{...rev.extremos,[k]:{...rev.extremos?.[k],registradoEm:new Date().toISOString()}}})}}/></label>{s[campo]&&<><label>Horário<input className={inp} type="time" value={ext.hora||''} onChange={e=>editar(k,{hora:e.target.value})}/></label><label>Momento<select className={inp} value={ext.momento||''} onChange={e=>editar(k,{momento:e.target.value})}><option value="">Selecionar</option>{momentos.map(m=><option key={m}>{m}</option>)}</select></label><label>Data<input className={inp} type="date" max={hoje} value={ext.data||hoje} onChange={e=>editar(k,{data:e.target.value})}/></label></>}</div>})}</div>
  {s.glicemiaMin&&s.glicemiaMax&&Number(s.glicemiaMin)>Number(s.glicemiaMax)&&<p role="alert">A menor glicemia não pode ser maior que a máxima.</p>}
  {perfil==='hiper'&&<div className="flex items-center justify-between gap-1"><p className="min-w-0 flex-1 font-semibold">Duas ou mais glicemias ≥180 mg/dL nas últimas 24h?</p><div className="flex shrink-0 flex-nowrap items-center gap-0.5 whitespace-nowrap">{(['Sim','Não','Não avaliado'] as const).map(v=><button type="button" key={v} aria-pressed={persistente===v} className={'rounded border px-1 py-1.5 text-[10px] font-semibold'+(persistente===v?' bg-primary text-primary-foreground':'')} onClick={()=>alterar({}, {persistencia:v,perfilEm:new Date().toISOString()})}>{v}</button>)}</div></div>}
  {r.min!==null&&r.min<70&&<p role="alert" className="font-semibold text-red-600">Hipoglicemia registrada — prioridade na revisão.</p>}
  {r.conflitos>0&&<p role="alert">Aferições divergentes; confira os horários.</p>}
 </div>
}
export function RevisaoGlicemiaIntegrada({s,update,setor='UTI',numero=0,hoje,turno,enfermariaLegada=false}:{hoje:string;turno:string;enfermariaLegada?:boolean}&Props){
 const uti=/^UTI(?:\s|$)/.test(setor),r=avaliarGlicemiaP6(s,uti),ins=insulinasPrescritasP6(s),chave=hoje+':'+turno,reg=s.glicemiaRevisaoP6?.avaliacoes?.[chave]
 const [administradas,setAdministradas]=useState(''),[dtd,setDtd]=useState(''),[pct,setPct]=useState('10'),[acao,setAcao]=useState<'aumentar'|'reduzir'>('aumentar'),[confirmado,setConfirmado]=useState(false),[estavel,setEstavel]=useState(false),[horarios,setHorarios]=useState(false),[contexto,setContexto]=useState(''),[risco,setRisco]=useState(''),[peso,setPeso]=useState(''),[coef,setCoef]=useState(''),[medida,setMedida]=useState(''),[aviso,setAviso]=useState('')
 const identidade=identidadeCondutas(numero,setor,s)
 useEffect(()=>{setDtd('');setAdministradas('');setConfirmado(false);setEstavel(false);setHorarios(false);setContexto('');setRisco('');setPeso('');setCoef('');setMedida('');setAviso('')},[identidade,chave])
 const patch=(p:Partial<AvaliacaoGlicemiaP6>)=>update(st=>({...st,glicemiaRevisaoP6:{...st.glicemiaRevisaoP6,avaliacoes:{...st.glicemiaRevisaoP6?.avaliacoes,[chave]:{fatores:'',justificativa:'',...st.glicemiaRevisaoP6?.avaliacoes?.[chave],...p}}}}))
 const fatoresOk=reg?.fatores==='Ajustes realizados'||reg?.fatores==='Sem ajustes necessários'||reg?.fatores==='Impossível ajustar'&&!!reg.justificativa.trim()
 const estabilidade=estabilidadeGlicemiaP6(s,chave),fluxo=fluxoGlicemiaP6(s,uti,Date.now(),estabilidade),hipo=fluxo==='hipo'
 const [ajustarEu,setAjustarEu]=useState(false)
 useEffect(()=>{setAjustarEu(false);setConfirmado(false)},[identidade,chave,fluxo])
 const mostrarSC=fluxo==='hiper'||fluxo==='eu'&&ajustarEu&&estabilidade==='Estável'
 const habilitado=estabilidade==='Estável'&&!ins.some(i=>i.tipo==='EV')&&fatoresOk&&confirmado&&estavel&&horarios&&(!ins.length||!!administradas.trim())&&contexto==='Adulto estável, SC'&&risco==='Revisados, sem impedimento'&&r.leituras.length>=2&&!r.conflitos&&!hipo&&mostrarSC
 const calc=habilitado&&(acao==='aumentar'?r.persistente:r.min!==null&&r.min<r.alvoMin)?calcularDtdP6(dtd,pct,acao):null
 const inicial=habilitado&&!ins.length&&r.persistente&&Number(peso)>0&&Number(coef)>=.2&&Number(coef)<=.6?Number(peso)*Number(coef):null
 const padrao=Array.from(new Set(r.leituras.filter(a=>a.valor>=180&&a.momento).map(a=>a.momento))).join(' · ')
 const escolherEstabilidade=(v:EstabilidadeGlicemiaP6)=>{patch({estabilidade:v,estabilidadeEm:new Date().toISOString()});setConfirmado(false);setContexto('');setEstavel(false)}
 const seletorEstabilidade=<div className="flex items-center justify-between gap-2"><b>Paciente estável ou instável?</b><div className="flex gap-1">{(['Estável','Instável'] as const).map(v=><button key={v} type="button" aria-pressed={estabilidade===v} className={bot+(estabilidade===v?' bg-primary text-primary-foreground':'')} onClick={()=>escolherEstabilidade(v)}>{v}</button>)}</div></div>
 if(hipo)return <div className="space-y-2 text-xs"><p><b>Menor:</b> {r.min??'—'} · <b>Maior:</b> {r.max??'—'} mg/dL</p><p role="alert" className="font-semibold text-red-600">Hipoglicemia: corrigir imediatamente e repetir aferição conforme protocolo.</p><CorrecaoHipoglicemia s={s} update={update} hoje={hoje} turno={turno}/></div>
 if(fluxo==='estabilidade'||fluxo==='instavel')return <div className="space-y-2 rounded border bg-card p-2 text-xs"><p><b>Menor:</b> {r.min??'—'} · <b>Maior:</b> {r.max??'—'} mg/dL</p>{seletorEstabilidade}{fluxo==='instavel'&&<p role="alert">{uti?'Paciente instável: confirmar glicemia atual e persistência para iniciar protocolo EV; não usar ajuste SC.':'Paciente instável: avaliação imediata e transferência para ambiente com suporte e monitorização adequados; não iniciar protocolo EV na enfermaria.'}</p>}</div>
 if(fluxo==='ev')return <div className="space-y-1 rounded border bg-card p-2 text-xs">
  <p><b>Menor:</b> {r.min??'—'} · <b>Maior:</b> {r.max??'—'} mg/dL</p>
  {seletorEstabilidade}
  <p><b>Dieta:</b> {s.dietaVia||'Não informada'}</p>
  {ins.length?ins.map((i,k)=><p key={k}>{i.texto} · {i.dose===null?'UI a confirmar':i.dose+' UI'} · {i.horario||'horário a confirmar'}</p>):<p>Sem insulina reconhecida na prescrição.</p>}
  {numero>0&&(s.fotosGlicemiaP6?.length?<FotoSinaisVitaisResumo s={s} numero={numero} setor={setor} fotosAnexadas={s.fotosGlicemiaP6} titulo="Glicemia" rotulo="Ver foto da glicemia" tipoFoto="glicemia" enfermariaLegada={enfermariaLegada}/>:<FotoSinaisVitaisResumo s={s} numero={numero} setor={setor} titulo="Sinais vitais" rotulo="Ver foto dos sinais vitais" enfermariaLegada={enfermariaLegada}/>)}
 </div>
 return <section className="space-y-2 rounded border bg-card p-2 text-xs">
  {numero>0&&(s.fotosGlicemiaP6?.length?<FotoSinaisVitaisResumo s={s} numero={numero} setor={setor} fotosAnexadas={s.fotosGlicemiaP6} titulo="Glicemia" rotulo="Ver foto da glicemia" tipoFoto="glicemia" enfermariaLegada={enfermariaLegada}/>:<FotoSinaisVitaisResumo s={s} numero={numero} setor={setor} titulo="Sinais vitais" rotulo="Ver foto dos sinais vitais" enfermariaLegada={enfermariaLegada}/>)}
  <b>Revisão glicêmica · {uti?'UTI adulto':'Enfermaria / adulto não crítico'}</b><p>Meta habitual: {r.alvoMin}–180 mg/dL · últimas 24h: {r.min??'—'}–{r.max??'—'} mg/dL</p>
  <p className={hipo?'font-bold text-red-600':'font-semibold'}>{hipo?'Hipoglicemia — avaliação imediata':fluxo==='ev'?'Protocolo glicêmico EV':fluxo==='hiper'?'Hiperglicemia — revisar esquema':fluxo==='pendente'?'Preencha o perfil em Controles e sinais vitais.':r.status}</p>{!r.conflitos&&!hipo&&r.persistente&&!uti&&<p>Hiperglicemia persistente: avaliar início ou intensificação de insulina SC após revisar os fatores corrigíveis.</p>}
  
  
  {fluxo!=='pendente'&&<><b>Insulinas da prescrição atual</b>{ins.length?ins.map((i,k)=><p key={k}>{i.texto} · {i.dose===null?'UI a confirmar':i.dose+' UI'} · {i.horario||'horário a confirmar'} · {i.via||'via a confirmar'} · {i.tipo}</p>):<p>Nenhuma insulina reconhecida na prescrição atual.</p>}
  <p>Dieta: {s.dietaVia||'não informada'} · hidratação: {s.hidroVia||'não informada'}</p></>}
  {fluxo==='hiper'&&seletorEstabilidade}
  {fluxo==='eu'&&ajustarEu&&seletorEstabilidade}
  {fluxo==='eu'&&<><p>{ins.length?'Se valores na meta e esquema estável, manter; se risco de hipoglicemia, ingestão reduzida ou valores abaixo da meta, avaliar redução.':'Sem insulinoterapia identificada; não iniciar somente por glicemias adequadas.'}</p>{ins.length>0&&<button type="button" className={bot} onClick={()=>setAjustarEu(v=>!v)}>{ajustarEu?'Fechar revisão de ajuste':'Avaliar necessidade de ajuste'}</button>}</>}
  {fluxo==='conferir'&&<details open><summary>Conferir aferições</summary><Afericoes s={s} update={update} setor={setor} numero={numero}/></details>}
  {mostrarSC&&<>
  {fluxo==='hiper'&&!r.persistente&&<p>{ins.length?'Confira NPH/basal, cobertura prandial e dieta; uma elevação isolada não basta para aumentar a basal.':'Sem insulina prescrita: avaliar necessidade de correção conforme protocolo local; não iniciar basal apenas por uma medida isolada.'}</p>}
  {padrao&&<p><b>Componente a considerar:</b> {padrao.includes('Jejum')?'Basal noturna (jejum elevado). ':''}{padrao.includes('Pré-almoço')?'Cobertura do café da manhã. ':''}{padrao.includes('Pré-jantar')?'NPH matinal/cobertura do almoço, conforme esquema. ':''}{padrao.includes('Ao deitar')?'Cobertura do jantar. ':''}{padrao.includes('Madrugada')?'Conferir basal noturna e risco de hipoglicemia. ':''}Confirme padrão repetido, horário da insulina e dieta antes de alterar a dose.</p>}
  <details><summary className="cursor-pointer font-semibold">Adicionar glicemias se necessário</summary><Afericoes s={s} update={update} setor={setor} numero={numero}/></details>
  <label>Fatores corrigíveis: dieta, aporte de glicose, horários, corticoides e interrupções<select className={inp} value={reg?.fatores||''} onChange={e=>{patch({fatores:e.target.value});setConfirmado(false)}}><option value="">Selecionar</option>{['Ajustes realizados','Sem ajustes necessários','Impossível ajustar','Ajustes pendentes'].map(x=><option key={x}>{x}</option>)}</select></label>
  {reg?.fatores==='Impossível ajustar'&&<label>Justificativa<input className={inp} value={reg.justificativa} onChange={e=>patch({justificativa:e.target.value})}/></label>}
  {!fatoresOk&&<p>Registre a revisão dos fatores antes do cálculo eletivo. Não atrasar tratamento urgente.</p>}
  {ins.some(i=>i.tipo==='EV')&&<p>Há insulina EV registrada; ajuste SC bloqueado até revisão do esquema e eventual transição individualizada.</p>}
  {fatoresOk&&<details><summary className="cursor-pointer font-semibold">Ajuste / início de insulina SC</summary><div className="space-y-2 pt-2">
   <label>Elegibilidade ao ajuste SC<select className={inp} value={contexto} onChange={e=>{setContexto(e.target.value);setConfirmado(false)}}><option value="">Selecionar</option>{['Adulto estável, SC','Paciente ainda crítico / sem condições de SC','Suspeita de CAD/EHH','Gestação / pediatria'].map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Função renal/hepática, hipoglicemias, tipo de diabetes, corticoides e ingestão<select className={inp} value={risco} onChange={e=>{setRisco(e.target.value);setConfirmado(false)}}><option value="">Selecionar</option>{['Revisados, sem impedimento','Risco elevado / mudança recente','Dados insuficientes'].map(x=><option key={x}>{x}</option>)}</select></label>
   {ins.length>0&&<label>Insulinas efetivamente administradas nas últimas 24h (tipo, UI, horário e correções)<textarea className={inp} rows={3} value={administradas} onChange={e=>{setAdministradas(e.target.value);setConfirmado(false)}} placeholder="Conferir com o registro de administração"/></label>}
   <label className="flex gap-1"><input type="checkbox" checked={horarios} onChange={e=>setHorarios(e.target.checked)}/>Conferi horários das glicemias e doses efetivamente administradas, inclusive correções.</label>
   <label className="flex gap-1"><input type="checkbox" checked={estavel} onChange={e=>setEstavel(e.target.checked)}/>Esquema, aporte e condição clínica estáveis; intervalo de titulação adequado ao tipo de insulina.</label>
   <label className="flex gap-1"><input type="checkbox" checked={confirmado} onChange={e=>setConfirmado(e.target.checked)}/>Confirmei indicação de manejo SC e possibilidade de monitorização.</label>
   {ins.length? <><label>Dose total diária efetivamente administrada (UI/24h)<input className={inp} type="number" min={0} value={dtd} onChange={e=>setDtd(e.target.value)}/></label><div className="grid grid-cols-2 gap-1"><label>Conduta<select className={inp} value={acao} onChange={e=>setAcao(e.target.value as 'aumentar'|'reduzir')}><option value="aumentar">Aumentar</option><option value="reduzir">Reduzir</option></select></label><label>Percentual selecionado<select className={inp} value={pct} onChange={e=>setPct(e.target.value)}>{['10','15','20'].map(x=><option key={x} value={x}>{x}%</option>)}</select></label></div>{calc&&<output className="block rounded border p-2">Variação calculada: {calc.variacao} UI/dia · DTD de referência: <b>{calc.total} UI/dia</b>. Distribua conforme padrão horário e esquema; não é uma ordem automática.</output>}</>:<><label>Peso confirmado (kg)<input className={inp} type="number" value={peso} placeholder={s.peso||''} onChange={e=>setPeso(e.target.value)}/></label><label>Coeficiente de início definido pelo médico conforme protocolo (UI/kg/dia)<input className={inp} type="number" step=".05" min=".2" max=".6" value={coef} onChange={e=>setCoef(e.target.value)}/></label>{inicial!==null&&<output className="block rounded border p-2">DTD calculada: {inicial.toFixed(1)} UI/dia. Individualizar basal, prandial e correção. Não iniciar automaticamente.</output>}</>}
   {!r.persistente&&fluxo==='hiper'&&<p>Uma elevação isolada não justifica iniciar ou aumentar basal automaticamente. Confirme o padrão e necessidade de correção conforme protocolo local.</p>}{!calc&&inicial===null&&<p>Sem cálculo de dose até confirmar dados e indicação. Se glicemias adequadas e estáveis, avaliar manutenção; se hipoglicemia ou instabilidade, revisão imediata individualizada.</p>}
   {(calc||inicial!==null)&&<><label>Esquema final definido pelo médico (insulina, UI, via SC e horários)<textarea className={inp} rows={3} value={medida} onChange={e=>setMedida(e.target.value)}/></label><button type="button" className={bot} disabled={!medida.trim()} onClick={()=>{void navigator.clipboard.writeText(medida).then(()=>setAviso('Esquema copiado. Confira e confirme na prescrição.')).catch(()=>setAviso('Não foi possível copiar. Selecione o texto manualmente.'))}}>Copiar esquema para revisão na prescrição</button>{aviso&&<p role="status">{aviso}</p>}</>}
   <p>Referência de ajuste da DTD: SBD 2026, 10–20% ou ajuste por peso. Não extrapolar para correção isolada ou insulina EV.</p>
  </div></details>}
  </>}
  <details><summary className="cursor-pointer text-muted-foreground">Referências</summary><p><a className="underline" target="_blank" rel="noreferrer" href="https://diretriz.diabetes.org.br/manejo-da-hiperglicemia-hospitalar-em-pacientes-nao-criticos/">SBD 2026 · não crítico</a> · <a className="underline" target="_blank" rel="noreferrer" href="https://diretriz.diabetes.org.br/hiperglicemia-hospitalar-no-paciente-critico/">SBD 2026 · crítico</a> · <a className="underline" target="_blank" rel="noreferrer" href="https://doi.org/10.2337/dc26-s016">ADA 2026</a></p></details>
 </section>
}

function CorrecaoHipoglicemia({s,update,hoje,turno}:Pick<SectionProps,'s'|'update'|'hoje'>&{turno:string}){
 const chave=hoje+':'+turno,d=s.bundleUtiP6?.plantoes?.[chave]?.dados||{}
 const mudar=(k:string,v:string)=>update(st=>{const b=st.bundleUtiP6||{},p=b.plantoes?.[chave]||{};return {...st,bundleUtiP6:{...b,plantoes:{...b.plantoes,[chave]:{...p,dados:{...p.dados,[k]:v}}}}}})
 const vol=volumeGlicose(d.glicoseGramas||'',d.glicoseConcentracao||'')
 return <div className="space-y-2 rounded border border-red-400/50 p-2">
 <b>Correção da hipoglicemia</b>
 {insulinasPrescritasP6(s).some(i=>i.tipo==='EV')&&<p role="alert">Insulina EV registrada: revisar imediatamente a infusão e a regra de pausa do protocolo local.</p>}
 <label>Alerta, deglutição segura e via oral permitida?<select className={inp} value={d.hipoOral||''} onChange={e=>mudar('hipoOral',e.target.value)}><option value="">Selecionar</option><option>Sim</option><option>Não</option></select></label>
 {d.hipoOral==='Sim'&&!/zero|jejum/i.test(s.dietaVia)?<p>Se apropriado, 15 g de carboidrato de ação rápida; repetir glicemia em 15 minutos e tratar novamente conforme resposta.</p>:d.hipoOral==='Não'||/zero|jejum/i.test(s.dietaVia)?<p>Avaliar glicose EV ou glucagon conforme acesso e protocolo local. Repetir glicemia em 15 minutos.</p>:<p>Defina a via segura; não atrasar tratamento de hipoglicemia.</p>}
 <div className="grid grid-cols-2 gap-1"><label>Glicose definida (g)<input className={inp} type="number" min={0} value={d.glicoseGramas||''} onChange={e=>mudar('glicoseGramas',e.target.value)}/></label><label>Concentração (%)<select className={inp} value={d.glicoseConcentracao||''} onChange={e=>mudar('glicoseConcentracao',e.target.value)}><option value="">Selecionar</option>{['5','10','25','50'].map(x=><option key={x}>{x}</option>)}</select></label></div>
 {vol!==null&&<output>Volume equivalente: {vol.toFixed(1)} mL. Não determina via, acesso ou velocidade.</output>}
 <label>Possíveis causas / prevenção de recorrência<input className={inp} value={d.hipoCausas||''} onChange={e=>mudar('hipoCausas',e.target.value)}/></label>
 </div>
}
