'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {HEMOCOMPONENTES_P6,FONTE_PLAQUETAS_2025_P6,FONTE_HC_UFMG_2026_P6,MANUAL_DISPENSACAO_HEMOPA_P6,FONTE_HEMOCOMPONENTES_P6,FONTE_AABB_P6,identificarHemocomponenteP6,multiplicarVolumeManualPfcP6,volumeHemocomponenteP6,confirmarHemocomponenteP6,type HemocomponenteP6} from '@/lib/hemocomponentes-prescricao-p6'

type Update=(fn:(s:LeitoState)=>LeitoState)=>void
function InformacoesHemocomponente({produto}:{produto:HemocomponenteP6}){
 const [aberto,setAberto]=useState(false)
 return <><button type="button" className="rounded border border-amber-600/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 underline underline-offset-2 dark:text-amber-200" aria-expanded={aberto} onClick={()=>setAberto(v=>!v)}>⚠ Indicações do hemocomponente</button>
 {aberto&&<section aria-label={'Indicações de '+produto.nome} className="w-full space-y-2 rounded border border-amber-500/50 bg-card p-3 text-xs normal-case">
  <div className="flex items-center justify-between gap-2"><strong>{produto.nome}</strong><button type="button" aria-label="Fechar indicações" className="rounded border px-2" onClick={()=>setAberto(false)}>×</button></div>
  <p><b>Indicação clínica:</b> {produto.indicacao}</p><p><b>Dados relevantes:</b> {produto.dados}</p><p><b>Exceções e limites:</b> {produto.excecoes}</p>
  <p>Adultos, pediatria e neonatologia exigem avaliações próprias; não extrapole regras entre esses grupos.</p>
  {produto.id==='hemacias'&&<p><a className="underline" href={MANUAL_DISPENSACAO_HEMOPA_P6} target="_blank" rel="noreferrer">Manual de dispensação de concentrado de hemácias da Gerência de Distribuição da Fundação HEMOPA, Belém–PA · UFPA, 2023</a>. Material acadêmico de dispensação: a requisição informa volume ou quantidade e a decisão é clínica. O volume de uma unidade não é a dose do paciente. Não comprova protocolo institucional vigente validado e não fundamenta cálculo automático nem regras para outros hemocomponentes.</p>}
  {produto.id==='plaquetas'&&<div className="space-y-1"><p><a className="underline" href={FONTE_PLAQUETAS_2025_P6} target="_blank" rel="noreferrer">AABB/ICTMG · diretriz internacional de transfusão de plaquetas, 2025 · DOI 10.1001/jama.2025.7529</a>. Referência externa de indicação clínica, não de volume individual.</p><p>Exemplos contextuais da diretriz: {'<10.000/µL'} em trombocitopenia hipoproliferativa sem sangramento durante quimioterapia ou transplante alogênico; {'<20.000/µL'} para punção lombar; {'<50.000/µL'} para cirurgia maior não neuroaxial em adultos. Não são critérios universais: conferir população, sangramento, procedimento, exceções e contexto clínico; não extrapolar à neonatologia.</p><p>Randômicas (obtidas de sangue total), pool (agrupamento de concentrados) e aférese (coleta por aférese) são apresentações distintas. Confirmar o produto com a hemoterapia; sem equivalência automática entre apresentações ou conversão para mL.</p></div>}
  {(produto.id==='plasma'||produto.id==='crio')&&<div className="space-y-1"><p><a className="underline" href={FONTE_HC_UFMG_2026_P6} target="_blank" rel="noreferrer">HC-UFMG/Ebserh · Transfusão de hemocomponentes · PRT.UHO.117, versão 03, emissão 22/04/2026</a>. Protocolo externo de outra instituição; não é HEMOPA nem protocolo local validado para este serviço.</p>{produto.id==='plasma'?<p>Referência textual de dose: o protocolo cita PFC 15–20 mL/kg quando indicado nos cenários descritos. Essa faixa não define a indicação nem é uma sugestão para este paciente. Conferir população, contexto e limites no protocolo. A faixa da referência não preenche campos. A multiplicação opcional usa somente peso e dose digitados e conferidos pelo profissional, sem salvar automaticamente.</p>:<p>A indicação e a reposição de crioprecipitado dependem do fibrinogênio e do contexto clínico. O volume por unidade é variável; não há conversão automática para mL. Confirme o produto e o volume manual com a hemoterapia.</p>}<p>Indicação clínica e dose são decisões distintas. Somente o volume em mL informado e confirmado pelo profissional entra na prescrição e no PDF.</p></div>}
  <p><b>Protocolo institucional:</b> não disponibilizado nem validado neste aplicativo. Versão local: não informada. Referências gerais abaixo não são protocolo local.</p>
  <p><a className="underline" href={FONTE_HEMOCOMPONENTES_P6} target="_blank" rel="noreferrer">Ministério da Saúde · Guia para uso de hemocomponentes · 2ª edição (2014), 1ª reimpressão (2015)</a>{produto.id==='hemacias'&&<> · <a className="underline" href={FONTE_AABB_P6} target="_blank" rel="noreferrer">AABB · Diretriz de concentrado de hemácias, 2023 · DOI 10.1001/jama.2023.12914</a></>}</p>
 </section>}</>
}
export function MultiplicacaoManualPfcP6({onUsar}:{onUsar:(ml:string)=>void}){
 const [aberto,setAberto]=useState(false),[peso,setPeso]=useState(''),[dose,setDose]=useState(''),[conferido,setConferido]=useState(false),[resultado,setResultado]=useState<ReturnType<typeof multiplicarVolumeManualPfcP6>>(null),[erro,setErro]=useState('')
 const limpar=()=>{setAberto(false);setPeso('');setDose('');setConferido(false);setResultado(null);setErro('')}
 const invalidar=()=>{setConferido(false);setResultado(null);setErro('')}
 return <div className="w-full rounded border p-2"><button type="button" className="rounded border px-2 py-1 font-semibold" aria-expanded={aberto} onClick={()=>aberto?limpar():setAberto(true)}>Calcular volume em mL</button>{aberto&&<div className="mt-2 grid gap-2">
  <p>Apenas multiplicação manual para PFC. O profissional escolhe a dose e confere o peso; nenhum dado é buscado ou sugerido pelo aplicativo. Esta ferramenta não avalia indicação nem valida dose clínica.</p>
  <label>Peso conferido pelo profissional (kg)<input aria-label="Peso manual para PFC (kg)" inputMode="decimal" autoComplete="off" className="block w-full rounded border bg-background p-2" value={peso} onChange={e=>{setPeso(e.target.value);invalidar()}}/></label>
  <label>Dose escolhida pelo profissional (mL/kg)<input aria-label="Dose manual para PFC (mL/kg)" inputMode="decimal" autoComplete="off" className="block w-full rounded border bg-background p-2" value={dose} onChange={e=>{setDose(e.target.value);invalidar()}}/></label>
  <label className="flex items-start gap-2"><input type="checkbox" checked={conferido} onChange={e=>{setConferido(e.target.checked);setResultado(null);setErro('')}}/>Conferi o peso e a dose em mL/kg que escolhi.</label>
  <button type="button" className="rounded border p-2" onClick={()=>{const r=multiplicarVolumeManualPfcP6(peso,dose);if(!conferido||!r){setResultado(null);setErro('Informe peso e dose numéricos maiores que zero, com resultado finito, e confirme a conferência.');return}setResultado(r);setErro('')}}>Conferir multiplicação</button>
  {erro&&<p role="alert" className="text-destructive">{erro}</p>}{resultado&&<><output className="font-semibold">{resultado.conta}</output><p>Sem arredondamento. Revise o resultado; usar abaixo altera somente o volume em rascunho. A prescrição ainda exige confirmação separada.</p><button type="button" className="rounded border p-2 font-bold" onClick={()=>{onUsar(resultado.volume);limpar()}}>Usar resultado no rascunho</button></>}
  <button type="button" className="rounded border p-2" onClick={limpar}>Cancelar cálculo</button>
 </div>}</div>
}
function VolumeManual({produto,valorInicial='',onConfirmar,onCancelar}:{produto:HemocomponenteP6;valorInicial?:string;onConfirmar:(ml:string)=>void;onCancelar:()=>void}){
 const [volume,setVolume]=useState(valorInicial),[erro,setErro]=useState('')
 return <div className="grid w-full gap-2 border-t pt-2 text-xs normal-case">
  <p>Informe o volume definido pelo profissional em mL. Não há conversão para bolsas ou volume presumido por unidade.</p>
  <label>Volume manual (mL)<input aria-label="Volume manual do hemocomponente (mL)" inputMode="decimal" autoComplete="off" value={volume} onChange={e=>{setVolume(e.target.value);setErro('')}} className="block w-full rounded border bg-background p-2"/></label>
  <button type="button" disabled className="rounded border p-2 opacity-60">Calculadora clínica desabilitada</button>
  <p>Falta protocolo institucional vigente e aprovação explícita do serviço de hemoterapia para adulto, pediatria ou neonatologia. Nenhuma dose ou volume é sugerido; Hb isolada não determina o volume.</p>
  {produto.id==='plasma'&&<MultiplicacaoManualPfcP6 onUsar={ml=>{setVolume(ml);setErro('')}}/>}
  <InformacoesHemocomponente produto={produto}/>
  {erro&&<p role="alert" className="text-destructive">{erro}</p>}
  <div className="flex flex-wrap gap-2"><button type="button" className="rounded border bg-primary p-2 font-bold text-primary-foreground" onClick={()=>{const ml=volumeHemocomponenteP6(volume);if(ml===null){setErro('Informe um volume numérico maior que zero em mL.');return}onConfirmar(ml)}}>Confirmar volume e incluir na prescrição</button><button type="button" className="rounded border p-2" onClick={onCancelar}>Cancelar</button></div>
 </div>
}
export function AdicionarHemocomponentePrescricaoP6({update}:{update:Update}){
 const [aberto,setAberto]=useState(false),[id,setId]=useState('')
 const produto=HEMOCOMPONENTES_P6.find(h=>h.id===id)
 const fechar=()=>{setAberto(false);setId('')}
 return <li className="mt-1 flex flex-wrap items-center gap-2 rounded-md border border-primary/40 bg-card p-2">
  <button type="button" aria-expanded={aberto} className="min-w-0 flex-1 text-left text-xs font-semibold uppercase text-primary" onClick={()=>aberto?fechar():setAberto(true)}>Adicionar hemocomponente</button><button type="button" aria-label="Abrir seleção de hemocomponentes" className="rounded border px-2" onClick={()=>aberto?fechar():setAberto(true)}>{aberto?'−':'+'}</button>
  {aberto&&<div className="grid w-full gap-2 border-t pt-2 text-xs"><label>Hemocomponente<select aria-label="Selecionar hemocomponente" className="block w-full rounded border bg-background p-2" value={id} onChange={e=>setId(e.target.value)}><option value="">Selecione</option>{HEMOCOMPONENTES_P6.map(h=><option key={h.id} value={h.id}>{h.nome}</option>)}</select></label>{produto&&<VolumeManual key={id} produto={produto} onCancelar={fechar} onConfirmar={ml=>{update(s=>confirmarHemocomponenteP6(s,produto.id,ml));fechar()}}/>}</div>}
 </li>
}
export function LinhaHemocomponentePrescricaoP6({s,update,index,numero,onRemover}:{s:LeitoState;update:Update;index:number;numero:number;onRemover:()=>void}){
 const [editando,setEditando]=useState(false),[erro,setErro]=useState('')
 const nome=s.prescManual[index],produto=identificarHemocomponenteP6(nome),dose=s.prescManualDetalhes?.[index]?.dose||''
 if(!produto)return null
 return <li className="p6-prescricao-item flex min-w-0 flex-wrap items-center gap-2 rounded border border-sky-300 bg-card p-2 text-xs">
  <span>{numero}.</span><span className="min-w-0 flex-1 break-words uppercase">{nome} · {dose} · EV</span>
  <button type="button" aria-label={'Editar volume de '+nome} className="rounded border px-2" onClick={()=>{setErro('');setEditando(v=>!v)}}>✎</button><button type="button" aria-label={'Remover '+nome} className="rounded border px-2 text-destructive" onClick={onRemover}>×</button>
  <InformacoesHemocomponente produto={produto}/>
  {editando&&<VolumeManual key={dose} produto={produto} valorInicial={dose.replace(/\s*mL$/i,'')} onCancelar={()=>setEditando(false)} onConfirmar={ml=>{update(st=>{if(st.prescManual[index]!==nome||st.prescManualDetalhes?.[index]?.dose!==dose){setErro('A prescrição mudou. Confira a linha e repita a edição.');return st}return confirmarHemocomponenteP6(st,produto.id,ml,index)});setEditando(false)}}/>}
  {erro&&<p role="alert" className="w-full text-destructive">{erro}</p>}
 </li>
}
