'use client'
import {useState,useEffect} from 'react'
import {usaBundleUti,volumeGlicose} from '@/lib/bundle-uti'
import type {SectionProps} from './types'
import {Segmented} from './form'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {FotoSinaisVitaisResumo} from './foto-sinais-vitais-resumo'
import {corrigirAfericoesGlicemiaP6,avaliarGlicemiaP6,fluxoGlicemiaP6,estabilidadeGlicemiaP6,sugerirAjusteNphP6,glicemiaNumeroP6,horarioGlicemiaP6,instanteGlicemiaP6,insulinasPrescritasP6,resumoIntegradoGlicemiaP6,type AfericaoGlicemiaP6,type PerfilGlicemiaP6,type RevisaoGlicemiaP6,type AvaliacaoGlicemiaP6,type EstabilidadeGlicemiaP6} from '@/lib/revisao-glicemia-p6'
type Props=Pick<SectionProps,'s'|'update'|'setor'|'numero'>
const inp='block w-full min-w-0 rounded border bg-background p-1.5 text-xs'
const bot='rounded border px-2 py-1.5 font-semibold'
const momentos=['Jejum','Pré-almoço','Pré-jantar','Ao deitar','Madrugada','Pós-prandial','Outros']
type Linha={id:string;valor:string;data:string;hora:string;momento:string;original?:AfericaoGlicemiaP6;erro?:string}
const chaveAfericao=(a:{data:string;hora:string})=>a.data+'T'+a.hora
const vazia=():Linha=>({id:crypto.randomUUID(),valor:'',data:horarioGlicemiaP6().split('T')[0],hora:'',momento:''})
function registrosAfericoes(s:SectionProps['s']){
 const atuais=resumoIntegradoGlicemiaP6(s).registros
 const vistos=new Set(atuais.map(a=>chaveAfericao(a)+':'+a.valor))
 const anteriores=(s.glicemiaRevisaoP6?.afericoes||[]).filter(a=>!vistos.has(chaveAfericao(a)+':'+a.valor))
 return [...atuais,...anteriores].sort((a,b)=>chaveAfericao(b).localeCompare(chaveAfericao(a)))
}
function Afericoes({s,update,setor='UTI',numero=0,mostrarMomento=false}:Props&{mostrarMomento?:boolean}){
 const [linhas,setLinhas]=useState<Linha[]>([]),[excluir,setExcluir]=useState<string|null>(null)
 const identidade=identidadeCondutas(numero,setor,s)
 useEffect(()=>{setLinhas([]);setExcluir(null)},[identidade])
 const r=resumoIntegradoGlicemiaP6(s),registros=registrosAfericoes(s)
 const editar=(id:string,p:Partial<Linha>)=>setLinhas(v=>v.map(x=>x.id===id?{...x,erro:undefined,...p}:x))
 const cancelar=(id:string)=>setLinhas(v=>v.filter(l=>l.id!==id))
 const gravar=(l:Linha)=>{
  const instante=instanteGlicemiaP6(l.data,l.hora)
  if(!glicemiaNumeroP6(l.valor)||!Number.isFinite(instante)||instante>Date.now()){
   editar(l.id,{erro:'Confira valor, data e hora da aferição.'});return
  }
  const original=l.original,antiga=original?chaveAfericao(original):null
  const novo={id:crypto.randomUUID(),valor:Number(l.valor),data:l.data,hora:l.hora,momento:l.momento},chave=chaveAfericao(novo)
  let gravou=false,erro='Não foi possível confirmar. Confira a aferição.'
  update(st=>{
   if(identidadeCondutas(numero,setor,st)!==identidade)return st
   const atuais=registrosAfericoes(st)
   if(original&&!atuais.some(a=>chaveAfericao(a)===antiga&&a.valor===original.valor)){erro='O registro foi alterado. Abra a aferição novamente para editar.';return st}
   if(chave!==antiga&&atuais.some(a=>chaveAfericao(a)===chave)){erro='Já existe uma aferição nesse horário. Use Editar.';return st}
   const next=corrigirAfericoesGlicemiaP6(st,[novo],antiga?[antiga]:[])
   gravou=next!==st;return next
  })
  if(gravou)cancelar(l.id)
  else editar(l.id,{erro})
 }
 const remover=(a:AfericaoGlicemiaP6)=>{
  const chave=chaveAfericao(a)
  update(st=>identidadeCondutas(numero,setor,st)===identidade&&registrosAfericoes(st).some(x=>chaveAfericao(x)===chave&&x.valor===a.valor)?corrigirAfericoesGlicemiaP6(st,[],[chave]):st)
  setLinhas(v=>v.filter(l=>!l.original||chaveAfericao(l.original)!==chave));setExcluir(null)
 }
 return <div className="p6-afericoes-lista space-y-2 text-xs">
  {registros.length>0&&<div className="space-y-1" aria-label="Aferições registradas">{registros.map(a=>{
   const chave=chaveAfericao(a),id=chave+':'+a.valor
   return <div className="p6-afericao-registrada flex flex-wrap items-center gap-1.5 border-b py-1" key={id}>
    <span className="min-w-0 flex-1"><b>{a.valor} mg/dL</b> · {a.data.split('-').reverse().join('/')} · {a.hora}{a.momento?' · '+a.momento:''}</span>
    <div className="ml-auto flex flex-wrap justify-end gap-1" data-p6-acoes="linha">
     {excluir===id?<><button type="button" className={bot+' border-red-500 text-red-700 dark:text-red-300'} onClick={()=>remover(a)} data-p6-acao="perigo">Confirmar exclusão</button><button type="button" className={bot} onClick={()=>setExcluir(null)} data-p6-acao="cancelar">Cancelar</button></>:<>
      <button type="button" aria-label={'Editar aferição de '+a.data+' às '+a.hora} className={bot} disabled={linhas.some(l=>l.original&&chaveAfericao(l.original)===chave)} onClick={()=>{setLinhas(v=>[...v,{id:crypto.randomUUID(),valor:String(a.valor),data:a.data,hora:a.hora,momento:a.momento||'',original:a}]);setExcluir(null)}} data-p6-acao="editar">Editar</button>
      <button type="button" aria-label={'Excluir aferição de '+a.data+' às '+a.hora} className={bot+' border-red-500 text-red-700 dark:text-red-300'} onClick={()=>setExcluir(id)} data-p6-acao="perigo">Excluir</button>
     </>}
    </div>
   </div>
  })}</div>}
  {!!r.conflitos&&<p role="alert">Há {r.conflitos} horários com valores divergentes. Edite para confirmar o valor correto; salvar substitui os valores desse horário. Excluir remove o horário completo.</p>}
  {linhas.map((l,i)=><div key={l.id} className="p6-glicemia-afericao gap-1 rounded border p-1" aria-label={(l.original?'Editar aferição':'Nova aferição')+' '+(i+1)}>
   <label>Glicemia (mg/dL)<input className={inp} type="number" min={1} max={1000} value={l.valor} onChange={e=>editar(l.id,{valor:e.target.value})}/></label>
   <label>Data<input className={inp} type="date" value={l.data} onChange={e=>editar(l.id,{data:e.target.value})}/></label>
   <label>Hora<input className={inp} type="time" value={l.hora} onChange={e=>editar(l.id,{hora:e.target.value})}/></label>
   {mostrarMomento&&<label className="col-span-3">Momento<select className={inp} value={l.momento} onChange={e=>editar(l.id,{momento:e.target.value})}><option value="">Selecionar</option>{momentos.map(m=><option key={m}>{m}</option>)}</select></label>}
   {l.erro&&<p className="col-span-3 text-red-700 dark:text-red-300" role="alert">{l.erro}</p>}
   <div className="p6-afericao-decisoes col-span-3 flex items-center justify-end gap-2" data-p6-acoes="linha">
    <button type="button" className={bot+' border-red-500 text-red-700 dark:text-red-300'} onClick={()=>cancelar(l.id)} data-p6-acao="cancelar">Cancelar</button>
    <button type="button" className={bot+' border-primary bg-primary text-primary-foreground'} onClick={()=>gravar(l)} data-p6-acao="principal">Confirmar</button>
   </div>
  </div>)}
  <div className="p6-afericoes-acoes" data-p6-acoes="linha"><button type="button" className={bot+' p6-mais-afericao'} onClick={()=>{const linha=vazia();setLinhas(v=>[...v,linha])}} data-p6-acao="incluir">+ Aferição</button></div>
 </div>
}
export function ControleGlicemiaIntegrada({s,update,setor='UTI',numero}:Props){
 const rev=s.glicemiaRevisaoP6||{},r=resumoIntegradoGlicemiaP6(s),perfil=rev.perfil||'',persistente=rev.persistencia||rev.faixa?.persistente||''
 const alterar=(patch:Partial<SectionProps['s']>,g:Partial<RevisaoGlicemiaP6>)=>update(st=>({...st,...patch,glicemiaRevisaoP6:{...st.glicemiaRevisaoP6,...g}}))
 const selecionar=(v:PerfilGlicemiaP6)=>{
  const fem=s.sexo==='Feminino',rotulo=v==='hiper'?(fem?'Hiperglicêmica':'Hiperglicêmico'):v==='hipo'?(fem?'Hipoglicêmica':'Hipoglicêmico'):v==='eu'?(fem?'Euglicêmica':'Euglicêmico'):''
  alterar({glicemia:rotulo,confirmacoes:{...s.confirmacoes,glicemia:!!v}},{perfil:v,perfilEm:new Date().toISOString(),persistencia:v==='hiper'&&perfil==='hiper'?rev.persistencia:'Não avaliado'})
 }
 return <div className="space-y-2 text-xs">
  <div className="p6-glicemia-cabecalho"><label className="p6-seletor-estado-pc max-w-xs font-semibold"><span className="p6-perfil-glicemico-titulo">Perfil glicêmico</span><select aria-label="Perfil glicêmico" className={inp} value={perfil} onChange={e=>selecionar(e.target.value as PerfilGlicemiaP6)}><option value="">Selecionar</option><option value="hiper">Hiperglicêmico</option><option value="eu">Euglicêmico</option><option value="hipo">Hipoglicêmico</option></select></label></div>
  <Afericoes s={s} update={update} setor={setor} numero={numero}/>
  {perfil==='hiper'&&<div className="p6-glicemia-persistencia border-t pt-2"><Segmented
   label="Duas ou mais glicemias ≥180 mg/dL nas últimas 24h?"
   value={persistente||'Não avaliado'}
   options={[{value:'Não',label:'Não'},{value:'Sim',label:'Sim'},{value:'Não avaliado',label:'Não avaliado'}] as const}
   onChange={v=>alterar({}, {persistencia:v||'Não avaliado',perfilEm:new Date().toISOString()})}
  /></div>}
  {r.min!==null&&r.min<70&&<p role="alert" className="font-semibold text-red-600">Hipoglicemia registrada — prioridade na revisão.</p>}
 </div>
}
export function RevisaoGlicemiaIntegrada({s,update,setor='UTI',numero=0,hoje,turno,enfermariaLegada=false}:{hoje:string;turno:string;enfermariaLegada?:boolean}&Props){
 const uti=usaBundleUti(setor),r=avaliarGlicemiaP6(s,uti),ins=insulinasPrescritasP6(s),chave=hoje+':'+turno,reg=s.glicemiaRevisaoP6?.avaliacoes?.[chave]
 const [ajustarEu,setAjustarEu]=useState(false)
 const identidade=identidadeCondutas(numero,setor,s)

 const patch=(p:Partial<AvaliacaoGlicemiaP6>)=>update(st=>({...st,glicemiaRevisaoP6:{...st.glicemiaRevisaoP6,avaliacoes:{...st.glicemiaRevisaoP6?.avaliacoes,[chave]:{fatores:'',justificativa:'',...st.glicemiaRevisaoP6?.avaliacoes?.[chave],...p}}}}))
 const fatoresOk=reg?.fatores==='Ajustes realizados'||reg?.fatores==='Sem ajustes necessários'||reg?.fatores==='Impossível ajustar'&&!!reg.justificativa.trim()
 const estabilidade=estabilidadeGlicemiaP6(s,chave),fluxo=fluxoGlicemiaP6(s,uti,Date.now(),estabilidade),hipo=fluxo==='hipo'
 useEffect(()=>{setAjustarEu(false)},[identidade,chave,fluxo])
 const mostrarSC=fluxo==='hiper'||fluxo==='eu'&&ajustarEu&&estabilidade==='Estável'
 const padrao=Array.from(new Set(r.leituras.filter(a=>a.valor>=180&&a.momento).map(a=>a.momento))).join(' · ')
 const escolherEstabilidade=(v:EstabilidadeGlicemiaP6)=>{patch({estabilidade:estabilidade===v?'':v,estabilidadeEm:new Date().toISOString()});}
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
  <p className={hipo?'font-bold text-red-600':'font-semibold'}>{hipo?'Hipoglicemia — avaliação imediata':fluxo==='hiper'?'Hiperglicemia — revisar esquema':fluxo==='pendente'?'Preencha o perfil em Controles e sinais vitais.':r.status}</p>{!r.conflitos&&!hipo&&r.persistente&&!uti&&<p>Hiperglicemia persistente: avaliar início ou intensificação de insulina SC após revisar os fatores corrigíveis.</p>}
  
  
  {fluxo!=='pendente'&&<><b>Insulinas da prescrição atual</b>{ins.length?ins.map((i,k)=><p key={k}>{i.texto} · {i.dose===null?'UI a confirmar':i.dose+' UI'} · {i.horario||'horário a confirmar'} · {i.via||'via a confirmar'} · {i.tipo}</p>):<p>Nenhuma insulina reconhecida na prescrição atual.</p>}
  <p>Dieta: {s.dietaVia||'não informada'} · hidratação: {s.hidroVia||'não informada'}</p></>}
  {fluxo==='hiper'&&seletorEstabilidade}
  {fluxo==='eu'&&ajustarEu&&seletorEstabilidade}
  {fluxo==='eu'&&<><p>{ins.length?'Se valores na meta e esquema estável, manter; se risco de hipoglicemia, ingestão reduzida ou valores abaixo da meta, avaliar redução.':'Sem insulinoterapia identificada; não iniciar somente por glicemias adequadas.'}</p>{ins.length>0&&<button type="button" className={bot} onClick={()=>setAjustarEu(v=>!v)}>{ajustarEu?'Fechar revisão de ajuste':'Avaliar necessidade de ajuste'}</button>}</>}
  {fluxo==='conferir'&&<details><summary>Conferir aferições</summary><Afericoes s={s} update={update} setor={setor} numero={numero}/></details>}
  {mostrarSC&&<>
  {fluxo==='hiper'&&!r.persistente&&<p>{ins.length?'Confira NPH/basal, cobertura prandial e dieta; uma elevação isolada não basta para aumentar a basal.':'Sem insulina prescrita: avaliar necessidade de correção conforme protocolo local; não iniciar basal apenas por uma medida isolada.'}</p>}
  {padrao&&<p><b>Componente a considerar:</b> {padrao.includes('Jejum')?'Basal noturna (jejum elevado). ':''}{padrao.includes('Pré-almoço')?'Cobertura do café da manhã. ':''}{padrao.includes('Pré-jantar')?'NPH matinal/cobertura do almoço, conforme esquema. ':''}{padrao.includes('Ao deitar')?'Cobertura do jantar. ':''}{padrao.includes('Madrugada')?'Conferir basal noturna e risco de hipoglicemia. ':''}Confirme padrão repetido, horário da insulina e dieta antes de alterar a dose.</p>}
  <details className="rounded border p-1.5"><summary className="cursor-pointer font-semibold">Adicionar / editar glicemias e horários{r.leituras.length?' · '+r.leituras.length:''}</summary><div className="mt-1"><Afericoes s={s} update={update} setor={setor} numero={numero} mostrarMomento/></div></details>
  <label>Fatores corrigíveis: dieta, aporte de glicose, horários, corticoides e interrupções<select className={inp} value={reg?.fatores||''} onChange={e=>{patch({fatores:e.target.value})}}><option value="">Selecionar</option>{['Ajustes realizados','Sem ajustes necessários','Impossível ajustar','Ajustes pendentes'].map(x=><option key={x}>{x}</option>)}</select></label>
  {reg?.fatores==='Impossível ajustar'&&<label>Justificativa<input className={inp} value={reg.justificativa} onChange={e=>patch({justificativa:e.target.value})}/></label>}
  {!fatoresOk&&<p>Registre a revisão dos fatores antes do cálculo eletivo. Não atrasar tratamento urgente.</p>}
  {ins.some(i=>i.tipo==='EV')&&<p>Há insulina EV registrada; ajuste SC bloqueado até revisão do esquema e eventual transição individualizada.</p>}
  {fatoresOk&&!ins.some(i=>i.tipo==='EV')&&<AjusteInsulinaSC key={identidade+':'+chave} s={s} update={update} r={r} ins={ins}/>}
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


function AjusteInsulinaSC({s,update,r,ins}:{s:SectionProps['s'];update:SectionProps['update'];r:ReturnType<typeof avaliarGlicemiaP6>;ins:ReturnType<typeof insulinasPrescritasP6>}){
 const nph=ins.filter(i=>/\bNPH\b/i.test(i.texto)&&i.tipo!=='Correção'&&i.tipo!=='EV')
 const manha=s.glicemiaRevisaoP6?.ajusteNph?.manha||'',noite=s.glicemiaRevisaoP6?.ajusteNph?.noite||''
 const [confirmar,setConfirmar]=useState(false)
 const dose=(campo:'manha'|'noite',valor:string)=>{setConfirmar(false);update(st=>({...st,glicemiaRevisaoP6:{...st.glicemiaRevisaoP6,ajusteNph:{manha:st.glicemiaRevisaoP6?.ajusteNph?.manha||'',noite:st.glicemiaRevisaoP6?.ajusteNph?.noite||'',[campo]:valor}}}))}
 const assinatura=JSON.stringify([r.leituras,manha,noite])
 useEffect(()=>setConfirmar(false),[assinatura])
 const [peso,setPeso]=useState(''),[coef,setCoef]=useState('')
 const resultado=sugerirAjusteNphP6(r.leituras,manha,noite)
 const inicial=!ins.length&&r.persistente&&Number(peso)>0&&Number(coef)>=.2&&Number(coef)<=.6?Number(peso)*Number(coef):null
 return <div className="space-y-2 rounded border bg-card p-2">
  <b>{ins.length?'Ajuste de insulina SC':'Avaliar início de insulina SC'}</b>
  {nph.length>0&&<><p>Para NPH basal em duas aplicações diárias, confirme as doses realmente administradas. A direção e o percentual são calculados pelo padrão de jejum e pré-jantar.</p>
   <div className="grid grid-cols-2 gap-1"><label>Manhã (UI)<input className={inp} type="number" min={0} value={manha} onChange={e=>{dose('manha',e.target.value)}}/></label><label>Noite (UI)<input className={inp} type="number" min={0} value={noite} onChange={e=>{dose('noite',e.target.value)}}/></label></div>
   {resultado.percentual!==null?<output className="block rounded border bg-primary/5 p-2"><b>{resultado.percentual===0?'Manter':resultado.percentual>0?'Aumentar '+resultado.percentual+'%':'Reduzir '+Math.abs(resultado.percentual)+'%'}</b><p>{resultado.motivo}</p><p>Manhã: {manha} → <b>{resultado.manha} UI</b></p><p>Noite: {noite} → <b>{resultado.noite} UI</b></p><p>Referência calculada; não altera a prescrição.</p></output>:<p>{resultado.motivo}</p>}
  </>}
  {!!ins.length&&!nph.length&&<p>Esquema diferente de NPH duas vezes ao dia: individualizar basal/prandial conforme tipo de insulina e horários, sem extrapolar o algoritmo de NPH.</p>}
  {!ins.length&&<>{r.persistente?<><label>Peso confirmado (kg)<input className={inp} type="number" value={peso} placeholder={s.peso||''} onChange={e=>{setPeso(e.target.value);setConfirmar(false)}}/></label><label>Coeficiente inicial definido conforme protocolo (UI/kg/dia)<input className={inp} type="number" step=".05" min=".2" max=".6" value={coef} onChange={e=>{setCoef(e.target.value);setConfirmar(false)}}/></label>{inicial!==null&&<output>DTD calculada: {inicial.toFixed(1)} UI/dia; individualizar componentes.</output>}</>:<p>Elevação isolada: avaliar correção e novas aferições, sem iniciar basal automaticamente.</p>}</>}
  {(nph.length>0&&resultado.percentual!==null||inicial!==null)&&<><label className="flex items-start gap-1"><input type="checkbox" checked={confirmar} onChange={e=>setConfirmar(e.target.checked)}/>Confirmo adulto não crítico, esquema e dieta estáveis, intervalo de titulação 24–48h, função renal/hepática, tipo de diabetes, corticoides, doses administradas e ausência de contraindicação ou risco aumentado de hipoglicemia.</label>{confirmar&&<p className="font-semibold">Referência conferida. Individualize e arredonde para a apresentação disponível antes de prescrever.</p>}</>}
  <details><summary>Fonte do cálculo</summary><a className="underline" href="https://diretriz.diabetes.org.br/manejo-da-hiperglicemia-hospitalar-em-pacientes-nao-criticos/" target="_blank" rel="noreferrer">SBD 2026 · R10–R12, estudo DEAN</a></details>
 </div>
}
