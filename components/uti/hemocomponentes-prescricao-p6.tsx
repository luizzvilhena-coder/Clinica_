'use client'
import {classeCardPrescricao} from '@/lib/prescricao-card-p6'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {HEMOCOMPONENTES_P6,FONTE_PLAQUETAS_2025_P6,FONTE_HC_UFMG_2026_P6,MANUAL_DISPENSACAO_HEMOPA_P6,FONTE_HEMOCOMPONENTES_P6,FONTE_AABB_P6,identificarHemocomponenteP6,lerQuantidadeHemocomponenteP6,volumeHemocomponenteP6,confirmarHemocomponenteP6,type HemocomponenteP6} from '@/lib/hemocomponentes-prescricao-p6'

type Update=(fn:(s:LeitoState)=>LeitoState)=>void
export function InformacoesHemocomponente({produto}:{produto:HemocomponenteP6}){
 const [aberto,setAberto]=useState(false)
 return <><button type="button" className="rounded border border-amber-600/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 underline underline-offset-2 dark:text-amber-200" aria-expanded={aberto} onClick={()=>setAberto(v=>!v)}>⚠ Indicações do hemocomponente</button>
 {aberto&&<section aria-label={'Indicações de '+produto.nome} className="w-full space-y-2 rounded border border-amber-500/50 bg-card p-3 text-xs normal-case">
  <div className="flex items-center justify-between gap-2"><strong>{produto.nome}</strong><button type="button" aria-label="Fechar indicações" className="rounded border px-2" onClick={()=>setAberto(false)}>×</button></div>
  <p><b>Indicação:</b> {produto.indicacao}</p><p>{produto.dados} {produto.excecoes}</p>
  {produto.id==='hemacias'&&<>
   <p><b>Dose de referência:</b> se indicada em adulto estável, sem sangramento ativo, considerar 1 unidade inicial; reavaliar clínica e Hb antes de eventual segunda. Hb isolada não define dose. Não extrapolar a hemorragia, baixo peso, pediatria ou neonatologia.</p>
   <p><b>Exemplo:</b> Hb 5,8 g/dL requer avaliação, não vira quantidade. Se o profissional prescrever 1 unidade, registre 1 unidade. Registre 280 mL apenas se esse for o volume real confirmado no rótulo/agência; 280 é um exemplo fictício, não equivalência por unidade.</p>
   <p><a className="underline" href="https://www.nice.org.uk/guidance/ng24/resources/blood-transfusion-pdf-1837331897029#page=11" target="_blank" rel="noreferrer">NICE NG24 · hemácias, dose e reavaliação após cada unidade</a></p>
  </>}
  {produto.id==='plasma'&&<>
   <p><b>Dose de referência:</b> após indicação confirmada, o guia do MS descreve 10–20 mL/kg, conforme quadro clínico e hemodinâmico. Essa faixa não determina indicação nem é dose automática.</p>
   <p><b>Exemplo:</b> 70 kg × 15 mL/kg = 1.050 mL, somente se o profissional tiver escolhido essa dose. Exemplo estático; registre manualmente o volume prescrito.</p>
  </>}
  {produto.id==='plaquetas'&&<>
   <p><b>Dose de referência:</b> para concentrados de plaquetas randômicas, o guia menciona 1 unidade por 7–10 kg, com esquemas próprios conforme indicação terapêutica/profilática, sangramento e população. Conferir o cenário e o protocolo do serviço. Contagem plaquetária não determina mL.</p>
   <p><b>Exemplo:</b> se o protocolo aplicável do serviço usar 1 unidade de randômicas por 10 kg, 70 kg → 7 unidades. Não é uma regra universal nem dose sugerida para este paciente.</p>
   <p><b>Pool:</b> concentrados agrupados; confirmar produto e quantidade com a hemoterapia. <b>Aférese:</b> produto coletado por aférese; confirmar produto e quantidade. Não aplicar a fórmula das randômicas a pool ou aférese, nem presumir mL fixos.</p>
   <details><summary className="cursor-pointer underline">Contextos de indicação — AABB/ICTMG 2025</summary><p>{'<10.000/µL'}: trombocitopenia hipoproliferativa sem sangramento durante quimioterapia ou transplante alogênico; {'<20.000/µL'}: punção lombar; {'<50.000/µL'}: cirurgia maior não neuroaxial em adultos. Não são critérios universais nem regras de dose ou volume.</p><a className="underline" href={FONTE_PLAQUETAS_2025_P6} target="_blank" rel="noreferrer">AABB/ICTMG · 2025 · DOI 10.1001/jama.2025.7529</a></details>
  </>}
  {produto.id==='crio'&&<>
   <p><b>Dose de referência:</b> o guia descreve 1–1,5 unidades por 10 kg em situações específicas de hipofibrinogenemia, disfibrinogenemia e deficiência de fator XIII. A dose depende do fibrinogênio, cenário, indicação e produto; conferir o protocolo local. Não há meta universal nem dose automática.</p>
   <p><b>Exemplo:</b> em um cenário em que a regra de 1 unidade por 10 kg tenha sido escolhida e validada pelo serviço, 70 kg → 7 unidades. É apenas ilustração dessa regra; não define a dose individual nem o volume. mL somente pelo volume real confirmado pela agência/rotulagem, sem converter mg de fibrinogênio em mL.</p>
  </>}
  <p><a className="underline" href={'https://portaldeboaspraticas.iff.fiocruz.br/wp-content/uploads/2022/07/guia_uso_hemocomponentes_2ed.pdf#page='+({hemacias:36,plaquetas:41,plasma:47,crio:52}[produto.id])} target="_blank" rel="noreferrer">Ministério da Saúde · Guia para uso de hemocomponentes · 2ª edição, 1ª reimpressão (2015), hospedado pela Fiocruz · página PDF {({hemacias:36,plaquetas:41,plasma:47,crio:52}[produto.id])}</a>. Referência geral; não é protocolo HEMOPA.</p>
  <p>Os exemplos não preenchem campos nem alteram a prescrição. O profissional define e confirma a quantidade e a unidade; para produtos em unidades, mL somente se confirmado pela agência/rótulo, sem equivalência presumida. Adultos, pediatria e neonatologia exigem avaliações próprias.</p>
  <details><summary className="cursor-pointer underline">Outras fontes e limites</summary><div className="mt-1 space-y-2">
   <p>Protocolo local e versão institucional não validados neste aplicativo. Este conteúdo não substitui avaliação clínica nem a requisição hemoterápica local.</p>
   {produto.id==='hemacias'&&<><p><a className="underline" href={MANUAL_DISPENSACAO_HEMOPA_P6} target="_blank" rel="noreferrer">Manual acadêmico de dispensação de concentrado de hemácias · Fundação HEMOPA, Belém · UFPA, 2023</a>. A requisição informa volume ou quantidade; a decisão é clínica. Volume da unidade não é dose e o manual não comprova protocolo local vigente nem se aplica aos outros produtos.</p><p><a className="underline" href={FONTE_AABB_P6} target="_blank" rel="noreferrer">AABB · diretriz de hemácias 2023 · DOI 10.1001/jama.2023.12914</a></p></>}
   {(produto.id==='plasma'||produto.id==='crio')&&<p><a className="underline" href={FONTE_HC_UFMG_2026_P6} target="_blank" rel="noreferrer">HC-UFMG/Ebserh · PRT.UHO.117, versão 03, 22/04/2026</a>. Referência externa, não HEMOPA nem protocolo local. Confirmar o contexto na fonte.</p>}
   <p><a className="underline" href={FONTE_HEMOCOMPONENTES_P6} target="_blank" rel="noreferrer">Guia do Ministério da Saúde na BVS</a></p>
  </div></details>
 </section>}</>
}
function QuantidadeManual({produto,valorInicial='',onConfirmar,onCancelar}:{produto:HemocomponenteP6;valorInicial?:string;onConfirmar:(valor:string,unidade:'mL'|'unidade(s)')=>void;onCancelar:()=>void}){
 const anterior=lerQuantidadeHemocomponenteP6(valorInicial),[valor,setValor]=useState(produto.id==='plasma'&&anterior?.unidade==='unidade(s)'?valorInicial:anterior?.valor||valorInicial),[unidade,setUnidade]=useState<'mL'|'unidade(s)'>(produto.id==='plasma'?'mL':anterior?.unidade||'mL'),[erro,setErro]=useState('')
 return <div className="grid w-full gap-2 border-t pt-2 text-xs normal-case">
  <p>Registre a quantidade definida pelo profissional. mL somente com volume confirmado pela agência/rotulagem; não há conversão entre unidades e mL.</p>
  <div className="p6-hemo-quantidade grid min-w-0 grid-cols-2 items-end gap-2"><label className="min-w-0">Unidade de registro<select aria-label="Unidade manual do hemocomponente" disabled={produto.id==='plasma'} value={unidade} onChange={e=>{setUnidade(e.target.value as 'mL'|'unidade(s)');setValor('');setErro('')}} className="block w-full rounded border bg-background p-2"><option value="mL">mL</option>{produto.id!=='plasma'&&<option value="unidade(s)">unidade(s)</option>}</select></label>
  <label className="min-w-0">Quantidade manual ({unidade})<input aria-label="Quantidade manual do hemocomponente" inputMode="decimal" autoComplete="off" value={valor} onChange={e=>{setValor(e.target.value);setErro('')}} className="block w-full rounded border bg-background p-2"/></label></div>
  <InformacoesHemocomponente produto={produto}/>
  {erro&&<p role="alert" className="text-destructive">{erro}</p>}
  <div className="p6-hemo-confirmacao flex w-full flex-wrap justify-end gap-2"><button type="button" className="rounded border p-2" onClick={onCancelar}>Cancelar</button><button type="button" className="rounded border bg-primary p-2 font-bold text-primary-foreground" onClick={()=>{const numero=volumeHemocomponenteP6(valor);if(numero===null){setErro('Informe uma quantidade numérica maior que zero na unidade selecionada.');return}onConfirmar(numero,unidade)}}>Confirmar e incluir na prescrição</button></div>
 </div>
}
export function AdicionarHemocomponentePrescricaoP6({update}:{update:Update}){
 const [aberto,setAberto]=useState(false),[id,setId]=useState('')
 const produto=HEMOCOMPONENTES_P6.find(h=>h.id===id)
 const fechar=()=>{setAberto(false);setId('')}
 return <li className="mt-1 flex flex-wrap items-center gap-2 rounded-md border border-primary/40 bg-card p-2">
  <button type="button" aria-expanded={aberto} className="min-w-0 flex-1 text-left text-xs font-semibold uppercase text-primary" onClick={()=>aberto?fechar():setAberto(true)}>Adicionar hemocomponente</button><button type="button" aria-label="Abrir seleção de hemocomponentes" className="rounded border px-2" onClick={()=>aberto?fechar():setAberto(true)}>{aberto?'−':'+'}</button>
  {aberto&&<div className="grid w-full gap-2 border-t pt-2 text-xs"><label>Hemocomponente<select aria-label="Selecionar hemocomponente" className="block w-full rounded border bg-background p-2" value={id} onChange={e=>setId(e.target.value)}><option value="">Selecione</option>{HEMOCOMPONENTES_P6.map(h=><option key={h.id} value={h.id}>{h.nome}</option>)}</select></label>{produto&&<QuantidadeManual key={id} produto={produto} onCancelar={fechar} onConfirmar={(valor,unidade)=>{update(s=>confirmarHemocomponenteP6(s,produto.id,valor,undefined,unidade));fechar()}}/>}</div>}
 </li>
}
export function LinhaHemocomponentePrescricaoP6({s,update,index,numero,onRemover,onCancelarNovo=onRemover,aberto,onAbrir,onFechar}:{s:LeitoState;update:Update;index:number;numero:number;onRemover:()=>void;onCancelarNovo?:()=>void;aberto:boolean;onAbrir:()=>boolean;onFechar:()=>void}){
 const nome=s.prescManual[index],produto=identificarHemocomponenteP6(nome),dose=s.prescManualDetalhes?.[index]?.dose||''
 const [erro,setErro]=useState('')
 const editar=()=>{if(onAbrir())setErro('')}
 if(!produto)return null
 return <li className={classeCardPrescricao(numero-1)+' p6-prescricao-manual-item p6-prescricao-hemo-item'} data-p6-prescricao-manual-index={index}>
  <span className="w-5 shrink-0 text-right font-semibold tabular-nums">{numero}.</span><div className="min-w-0 flex-1"><button type="button" className="w-full min-w-0 whitespace-pre-wrap break-words text-left text-[10px] font-medium uppercase" aria-expanded={aberto} onClick={editar}>{nome} · {dose} · {s.prescManualDetalhes?.[index]?.via||'EV'}</button></div>
  <button type="button" aria-label={'Editar quantidade de '+nome} className="p6-prescricao-acao-item rounded border px-2" onClick={aberto?onFechar:editar}>✎</button><button type="button" aria-label={'Remover '+nome} className="p6-prescricao-acao-item rounded border px-2 text-destructive" onClick={onRemover}>×</button>
  {aberto&&<QuantidadeManual key={dose} produto={produto} valorInicial={dose} onCancelar={()=>{if(!lerQuantidadeHemocomponenteP6(dose))onCancelarNovo();else onFechar()}} onConfirmar={(valor,unidade)=>{update(st=>{if(st.prescManual[index]!==nome||(st.prescManualDetalhes?.[index]?.dose||'')!==dose){setErro('A prescrição mudou. Confira a linha e repita a edição.');return st}return confirmarHemocomponenteP6(st,produto.id,valor,index,unidade)});onFechar()}}/>}
  {erro&&<p role="alert" className="w-full text-destructive">{erro}</p>}
 </li>
}
