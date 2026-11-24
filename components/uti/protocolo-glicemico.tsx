'use client'
import { ArrowRight, Clock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { LeitoState } from '@/lib/uti'
import { FAIXAS_GLICEMIA, MATRIZ_GLICEMICA, calcularManutencao, textoRegra, registrosSessao, ultimoRegistro, avisoGlicemico, registrarGlicemia, type CalculoGlicemico } from '@/lib/protocolo-glicemico'
import { Field, Grid, TextInput, TextArea, Checkbox, Alert, Result } from './form'
import { rotuloLeitoP6 } from '@/lib/setores-p6'
const numero=(s:string)=>Number(s.trim().replace(',','.'))
const formato=(v:number)=>v.toLocaleString('pt-BR',{maximumFractionDigits:3})
const dataHora=(iso:string)=>new Date(iso).toLocaleString('pt-BR',{timeZone:'America/Belem',dateStyle:'short',timeStyle:'short'})
function horarioInput(){const d=new Date();return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Belem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d).replace(' ','T')}
export function ProtocoloGlicemico({s,update,profissional='',glicemiaInicial='',concentracaoInicial='1',vazaoInicial='',horarioInicial=''}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;profissional?:string;glicemiaInicial?:string;concentracaoInicial?:string;vazaoInicial?:string;horarioInicial?:string}){
 const identidade=JSON.stringify([s.prontuario,s.nomeCompleto,s.dataNascimento,s.admissaoHospital])
 const p=s.bundleUtiP6?.glicemico,ultimo=ultimoRegistro(p),sessao=p?.sessoes?.[p.sessaoAtiva||'']
 const [glicemia,setGlicemia]=useState<string|null>(null),[conc,setConc]=useState<string|null>(null),[vazao,setVazao]=useState<string|null>(null),[adotada,setAdotada]=useState<string|null>(null),[horario,setHorario]=useState<string|null>(null),[observacao,setObservacao]=useState(''),[elegivel,setElegivel]=useState(false),[novaBase,setNovaBase]=useState(false),[erro,setErro]=useState(''),[historico,setHistorico]=useState(''),[agora,setAgora]=useState(()=>Date.now()),[aviso,setAviso]=useState('')
 useEffect(()=>{const tick=()=>setAgora(Date.now());const timer=window.setInterval(tick,15000);window.addEventListener('focus',tick);document.addEventListener('visibilitychange',tick);return()=>{window.clearInterval(timer);window.removeEventListener('focus',tick);document.removeEventListener('visibilitychange',tick)}},[])
 useEffect(()=>{setGlicemia(null);setConc(null);setVazao(null);setAdotada(null);setHorario(null);setObservacao('');setElegivel(false);setNovaBase(false);setHistorico('');setErro('');setAviso('')},[identidade])
 const c=conc??String(ultimo?.concentracao??concentracaoInicial??'1'),v=vazao??String(ultimo?.vazaoConfirmada??vazaoInicial??''),g=glicemia??(!ultimo&&horarioInicial?glicemiaInicial:'')
 const horarioEfetivo=horario??(!ultimo&&glicemia===null?horarioInicial||null:null)
 const emUso=numero(v),instante=horarioEfetivo?Date.parse(horarioEfetivo+':00-03:00'):agora,minutos=ultimo?(instante-Date.parse(ultimo.medidoEm))/60000:null
 const mudouPreparo=!!ultimo&&numero(c)!==ultimo.concentracao
 const pausada=!!ultimo?.pausaDesde
 const intervaloCompativel=pausada||!ultimo||minutos!==null&&minutos>=45&&minutos<=90
 const calculo=ultimo&&!novaBase&&!mudouPreparo?calcularManutencao({anterior:String(ultimo.glicemia),atual:g,vazao:v,concentracao:c,pausada,doseAntesPausa:ultimo.doseAntesPausa}):!ultimo&&numero(g)>0&&numero(g)<100?calcularManutencao({anterior:g,atual:g,vazao:v,concentracao:c}):null
 // Abaixo de 100, a regra de pausa é exibida imediatamente, mesmo fora do intervalo horário.
 const proposta=calculo&&(intervaloCompativel||numero(g)<100)?calculo:null
 const valorAdotado=adotada===null?(proposta?String(proposta.vazaoSugerida):v):adotada
 const pendentes=[
  ...(g.trim()&&numero(g)>=1&&numero(g)<=1000?[]:['nova glicemia entre 1 e 1.000 mg/dL']),
  ...(c.trim()&&numero(c)>0?[]:['concentração preparada maior que zero']),
  ...(v.trim()&&Number.isFinite(emUso)&&emUso>=0?[]:['vazão realmente em uso em mL/h']),
  ...(Number.isFinite(instante)?[]:['data e hora válidas']),
 ]
 const alerta=avisoGlicemico(p,agora)
 const alterar=(fn:(x:NonNullable<LeitoState['bundleUtiP6']>['glicemico'])=>NonNullable<LeitoState['bundleUtiP6']>['glicemico'])=>update(prev=>{if(JSON.stringify([prev.prontuario,prev.nomeCompleto,prev.dataNascimento,prev.admissaoHospital])!==identidade){queueMicrotask(()=>setErro('Paciente alterado. Confira o leito antes de registrar.'));return prev}return {...prev,bundleUtiP6:{...prev.bundleUtiP6,glicemico:fn(prev.bundleUtiP6?.glicemico)}}})
 const registrar=()=>{
  setErro('');setAviso('')
  if(!elegivel){setErro('Confirme adequação do protocolo ao paciente antes de registrar.');return}
  if(!ultimo&&emUso<=0){setErro('Tabela de manutenção: informe uma vazão já definida pelo médico.');return}
  if(ultimo&&!novaBase&&!proposta){setErro('Conferir os dados. Fora do intervalo horário ou após mudança de preparo, registre nova base sem ajuste automático.');return}
  if(!Number.isFinite(instante)){setErro('Informe uma data e hora válidas.');return}
  const agoraIso=new Date().toISOString(),medidoEm=horarioEfetivo?new Date(instante).toISOString():agoraIso
  const entrada={sessaoId:ultimo&&sessao&&!sessao.encerradaEm?sessao.id:crypto.randomUUID(),id:crypto.randomUUID(),medidoEm,registradoEm:agoraIso,glicemia:g,concentracao:c,vazaoEmUso:v,vazaoConfirmada:valorAdotado,profissional,observacao,tipo:ultimo&&!novaBase?'ajuste' as const:'base' as const,calculo:ultimo&&!novaBase?proposta||undefined:undefined}
  try{
   registrarGlicemia(p,entrada)
   alterar(atual=>{
    try{
     if(ultimoRegistro(atual)?.id!==ultimo?.id)throw Error('Outra aba registrou uma medida. Recalcule antes de confirmar.')
     const novo=registrarGlicemia(atual,entrada)
     queueMicrotask(()=>{setGlicemia('');setVazao(null);setConc(null);setAdotada(null);setHorario(null);setObservacao('');setNovaBase(false);setAviso('Medida e vazão confirmada registradas. Próxima aferição: '+dataHora(ultimoRegistro(novo)!.proximaEm));setAgora(Date.now())})
     return novo
    }catch(e){queueMicrotask(()=>{setAviso('');setErro(e instanceof Error?e.message:'Não foi possível registrar.')});return atual}
   })
  }catch(e){setErro(e instanceof Error?e.message:'Não foi possível registrar.')}

 }
 const encerrar=()=>{alterar(atual=>{const ativa=atual?.sessaoAtiva;if(!ativa||!atual?.sessoes?.[ativa])return atual;return {...atual,sessaoAtiva:undefined,sessoes:{...atual.sessoes,[ativa]:{...atual.sessoes[ativa],encerradaEm:new Date().toISOString()}}}});setGlicemia('');setConc(null);setVazao(null);setAdotada(null);setNovaBase(false);setAviso('Acompanhamento encerrado; histórico preservado. Isso não altera a bomba.')}
 const historicos=Object.values(p?.sessoes||{}).sort((a,b)=>b.criadaEm.localeCompare(a.criadaEm)),exibir=historico?p?.sessoes?.[historico]:sessao
 return <details data-bundle-fluxo="glicemia" className="rounded-lg border border-primary/30 bg-card p-2"><summary className="cursor-pointer font-semibold"><ArrowRight aria-hidden="true" className="p6-bundle-seta size-4 shrink-0 text-blue-600"/>2. Acompanhamento e ajuste horário{ultimo&&<span className="ml-2">{alerta?.vencido?'Aferição pendente':alerta?'Próxima em '+Math.max(0,alerta.minutos)+' min':''} · {formato(ultimo.vazaoConfirmada)} mL/h</span>}</summary><div className="mt-2 space-y-2">
 <p>{ultimo?'Informe a nova glicemia para calcular o ajuste sobre a medida anterior.':'Primeiro, confira glicemia, horário e vazão realmente em uso para registrar a base. O ajuste será calculado na próxima aferição.'}</p>
 {ultimo&&<div className="rounded-md border bg-card p-2"><b>Última medida: {ultimo.glicemia} mg/dL · {dataHora(ultimo.medidoEm)}</b><p>Vazão confirmada como aplicada: {formato(ultimo.vazaoConfirmada)} mL/h · {formato(ultimo.doseConfirmada)} UI/h · preparo {formato(ultimo.concentracao)} UI/mL.</p>{pausada&&<p className="font-semibold">Pausa registrada · dose antes da pausa: {ultimo.doseAntesPausa===undefined?'não registrada':formato(ultimo.doseAntesPausa)+' UI/h'}.</p>}</div>}
 {alerta&&<Alert tone={alerta.vencido?'warning':'info'}>{alerta.vencido?'Preencher glicemia agora':'Próxima glicemia'} · {dataHora(alerta.proximaEm)}{alerta.vencido?' · atraso de '+Math.max(0,-alerta.minutos)+' min':''}</Alert>}
 <Checkbox checked={elegivel} onChange={setElegivel}>Adulto em manutenção de insulina EV; protocolo revisto para este caso, sem CAD/EHH ou gestação. Preparo, aporte nutricional e condições clínicas conferidos.</Checkbox>
 <Grid><Field label="Nova glicemia [mg/dL]"><TextInput aria-label="Nova glicemia do protocolo" type="number" min={1} max={1000} value={g} onChange={x=>{setGlicemia(x);setAdotada(null)}} placeholder={ultimo?'Medida atual':glicemiaInicial?'Valor anterior disponível: '+glicemiaInicial:'Registrar medida atual'}/></Field><label>Data e hora da aferição<div className="flex items-center gap-1"><input aria-label="Data e hora da aferição glicêmica" type="datetime-local" className="block h-10 w-full min-w-0 rounded-md border bg-card px-2" value={horarioEfetivo??horarioInput()} onChange={e=>setHorario(e.target.value)}/><button type="button" className="shrink-0 rounded-md border px-2 py-2" title="Zerar horário; sem preenchimento, usar o momento do registro" onClick={()=>setHorario('')}>Zerar</button></div></label><Field label="Concentração preparada [UI/mL]"><TextInput aria-label="Concentração de insulina do protocolo" type="number" min={0} step="any" value={c} onChange={x=>{setConc(x);setAdotada(null)}}/></Field><Field label="Vazão em uso antes desta medida [mL/h]"><TextInput aria-label="Vazão em uso antes da glicemia" type="number" min={0} step="any" value={v} onChange={x=>{setVazao(x);setAdotada(null)}}/></Field></Grid>
 {ultimo&&<p>Comparação: {ultimo.glicemia} → {g||'—'} mg/dL · intervalo real {minutos===null?'—':Math.round(minutos)} min.</p>}
 {ultimo&&(!intervaloCompativel||mudouPreparo)&&<Alert tone="warning">{mudouPreparo?'Preparo diferente do último registro.':'Intervalo fora da janela operacional de 45–90 minutos para a tabela horária.'} Registrar nova base com a vazão definida pelo médico, sem extrapolar ajuste da tabela.</Alert>}
 {ultimo&&<Checkbox checked={novaBase} onChange={v=>{setNovaBase(v);setAdotada(null)}}>Registrar nova base / preparo, sem calcular ajuste de manutenção nesta medida</Checkbox>}
 {proposta&&!novaBase&&<div className="rounded-md border border-primary/30 bg-card p-2"><b>Regra da tabela: {proposta.texto}</b><Result>Vazão calculada: {formato(proposta.vazaoSugerida)} mL/h · Dose: {formato(proposta.doseSugerida)} UI/h</Result>{proposta.limitadaZero&&<p>Redução atingiu zero: não existe vazão negativa. Rever indicação e planejar rechecagem antes de confirmar.</p>}</div>}
 {numero(g)>0&&numero(g)<100&&<Alert tone="danger">A foto orienta pausa, correção com glicose 50% EV e rechecagem em 30 minutos até recuperação. Se glicemia &lt;70 mg/dL ou houver sintomas, tratar imediatamente e reavaliar em 15 minutos conforme avaliação assistencial. Não aguardar o aviso do aplicativo.</Alert>}
 <Grid><Field label="Vazão confirmada como aplicada [mL/h]"><TextInput aria-label="Vazão confirmada no protocolo" type="number" min={0} step="any" value={valorAdotado} onChange={setAdotada}/></Field><Field label="Observação / justificativa de ajuste diferente"><TextArea aria-label="Justificativa do ajuste glicêmico" compact value={observacao} onChange={setObservacao}/></Field></Grid>
 <output className="p6-bundle-resultado block rounded-md border p-2" aria-live="polite">{pendentes.length>0?<>Preencher: {pendentes.join('; ')}.</>:<><b>Dose na vazão em uso: {formato(emUso*numero(c))} UI/h</b>{!ultimo&&<span className="block">Primeira medida: base de acompanhamento, sem ajuste da tabela.</span>}</>}</output>
 <p>O aplicativo registra a vazão que você confirmar; ele não controla a bomba. A regra abaixo de 100 exige registrar pausa, e a retomada só é proposta quando atingir ≥140, usando 50% da dose anterior à pausa.</p>
 {erro&&<Alert tone="danger">{erro}</Alert>}{aviso&&<p role="status">{aviso}</p>}
 <div className="flex flex-wrap gap-2"><button type="button" disabled={!elegivel} className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-40" onClick={registrar}>{ultimo?'Registrar glicemia e confirmar vazão':'Iniciar acompanhamento com esta medida'}</button>{ultimo&&<button type="button" className="rounded-md border px-3 py-2" onClick={encerrar}>Encerrar acompanhamento</button>}</div>
 <p className="text-xs text-muted-foreground">Avisos dentro do aplicativo, com horário preservado ao recarregar. Com o navegador fechado ou suspenso, a emissão no horário não é garantida. Não substitui a monitorização assistencial.</p>
 <details><summary><Clock aria-hidden="true" className="p6-historico-icone"/>Histórico de glicemias e vazões</summary><div className="space-y-2 p-2"><Field label="Acompanhamento"><select className="h-10 w-full rounded-md border bg-card px-2" value={historico||sessao?.id||''} onChange={e=>setHistorico(e.target.value)}><option value="">Selecionar</option>{historicos.map(x=><option key={x.id} value={x.id}>{dataHora(x.criadaEm)}{x.encerradaEm?' · encerrado':' · ativo'}</option>)}</select></Field>{registrosSessao(exibir).slice().reverse().map(r=><article key={r.id} className="rounded-md border bg-card p-2"><b>{dataHora(r.medidoEm)} · {r.glicemia} mg/dL</b><p>Em uso: {formato(r.vazaoEmUso)} mL/h · calculada: {r.calculo?formato(r.calculo.vazaoSugerida):'base sem ajuste'} · confirmada: {formato(r.vazaoConfirmada)} mL/h ({formato(r.doseConfirmada)} UI/h).</p><p>Preparo: {formato(r.concentracao)} UI/mL · próxima: {dataHora(r.proximaEm)}</p>{r.observacao&&<p>{r.observacao}</p>}<p className="text-xs">{r.profissional||'Profissional não informado'}</p></article>)}</div></details>
 <details><summary>Consultar tabela de manutenção transcrita</summary><div className="overflow-x-auto p-2"><p>Linhas: glicemia atual. Colunas: glicemia anterior. Nos pares %, UI/h, prevalece a maior mudança. Abaixo de 100: regra de pausa; retomada ≥140.</p><p>Regra da foto abaixo de 100: parar a infusão, administrar 20 mL de glicose 50% EV, reavaliar em 30 minutos e repetir até glicemia ≥140, depois retomar 50% da dose anterior. A aplicação exige avaliação médica; na hipoglicemia &lt;70, o aplicativo antecipa o alerta de rechecagem para 15 minutos.</p><table className="w-full border-collapse text-xs"><thead><tr><th className="border p-1">Atual / anterior</th>{FAIXAS_GLICEMIA.map(f=><th className="border p-1" key={f}>{f}</th>)}</tr></thead><tbody>{MATRIZ_GLICEMICA.map((row,i)=><tr key={i}><th className="border p-1">{FAIXAS_GLICEMIA[i+1]}</th>{row.map((r,j)=><td className="border p-1" key={j}>{textoRegra(r)}</td>)}</tr>)}</tbody></table></div></details>
 </div></details>
}
export function AvisosGlicemicos({estados,setor,onAbrir,flutuante=false}:{estados:Record<number,LeitoState>;setor:string;onAbrir:(n:number)=>void;flutuante?:boolean}){
 const [agora,setAgora]=useState(()=>Date.now())
 useEffect(()=>{const tick=()=>setAgora(Date.now());const t=window.setInterval(tick,15000);window.addEventListener('focus',tick);document.addEventListener('visibilitychange',tick);return()=>{window.clearInterval(t);window.removeEventListener('focus',tick);document.removeEventListener('visibilitychange',tick)}},[])
 const vencidos=Object.entries(estados).flatMap(([n,s])=>{const aviso=avisoGlicemico(s.bundleUtiP6?.glicemico,agora);return aviso?.vencido?[{n:Number(n),aviso}]:[]})
 if(!vencidos.length)return null
 const conteudo=<section aria-label="Glicemias pendentes" role="status" className={(flutuante?'fixed right-2 top-2 z-[16000] max-h-[35dvh] w-[min(94vw,420px)] overflow-y-auto shadow-xl':'mx-2 my-1')+' space-y-1 rounded-lg border border-amber-500 bg-amber-50 p-2 text-amber-950 dark:bg-amber-950 dark:text-amber-100'}><b>Protocolo glicêmico · preencher glicemia</b><div className="flex flex-wrap gap-2">{vencidos.map(({n,aviso})=><button key={n} type="button" className="rounded-md border border-amber-600 bg-card px-3 py-2" onClick={()=>onAbrir(n)}>Leito {rotuloLeitoP6(setor,n)} · {dataHora(aviso.proximaEm)}</button>)}</div></section>
 return flutuante&&typeof document!=='undefined'?createPortal(conteudo,document.body):conteudo
}
