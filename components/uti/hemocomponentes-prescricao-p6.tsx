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
  <div className="space-y-1"><b>Quando considerar</b><p>{produto.indicacao}</p><p>Conferir: {produto.dados}</p><p>{produto.excecoes}</p></div>
  {produto.id==='hemacias'&&<p>Exemplo clínico: Hb 5,8 g/dL exige avaliação do paciente; esse valor não vira dose ou volume. Se a transfusão for indicada em adulto estável sem sangramento ativo, considerar uma unidade e reavaliar clínica e Hb antes de repetir (NICE NG24). Não aplicar essa orientação à hemorragia, pediatria ou neonatologia; baixo peso exige avaliação própria.</p>}
  {produto.id==='plaquetas'&&<details><summary className="cursor-pointer underline">Exemplos de indicação — AABB/ICTMG 2025</summary><p>{'<10.000/µL'}: trombocitopenia hipoproliferativa sem sangramento durante quimioterapia ou transplante alogênico; {'<20.000/µL'}: punção lombar; {'<50.000/µL'}: cirurgia maior não neuroaxial em adultos. São contextos específicos, não critérios universais nem regras para neonatologia. A contagem não determina mL.</p></details>}
  <div className="space-y-1"><b>Como calcular o volume em mL</b>
   {produto.id==='plasma'?<><p>O profissional decide a indicação e a dose, confere o peso e informa ambos. A ferramenta opcional apenas multiplica kg × mL/kg; os campos começam vazios.</p><p>Exemplo didático: 70 kg × 15 mL/kg = 1.050 mL. O valor 15 é apenas parte do exemplo, não uma dose pré-selecionada ou recomendação para o paciente.</p><p>O guia do Ministério da Saúde cita 10–20 mL/kg, conforme condição clínica e hemodinâmica (PDF, página 47). Essa faixa não define indicação nem preenche a ferramenta.</p></>:<>
    {produto.id==='hemacias'&&<><p>Após o produto e a quantidade serem definidos clinicamente, confirme o volume real com a agência/rotulagem. Hb não se converte em mL.</p><p>Exemplo fictício de leitura do rótulo: uma unidade já escolhida pelo profissional, com 280 mL informados no rótulo, corresponde a 280 mL. Não é dose nem equivalência fixa por unidade.</p></>}
    {produto.id==='plaquetas'&&<><p>Randômicas (sangue total), pool (concentrados agrupados) e aférese (coleta por aférese) são apresentações distintas. Confirme qual produto foi escolhido e o volume total real da agência/rotulagem; não use a contagem plaquetária para decidir mL.</p><p>Exemplo fictício de soma de volumes já confirmados: 50 mL + 60 mL = 110 mL. Esses números não são volumes padrão nem dose; para pool ou aférese, use o volume real do produto fornecido.</p></>}
    {produto.id==='crio'&&<><p>Indicação e dose dependem de fibrinogênio, cenário, produto e protocolo local. Não há meta universal neste aplicativo. Não converta mg de fibrinogênio em mL por suposição; confirme os volumes reais com a hemoterapia.</p><p>Exemplo fictício de soma de volumes já confirmados: 15 mL + 20 mL = 35 mL. Esses números não são dose nem volume padrão por unidade.</p></>}
    <p>Se os volumes individuais diferirem, some cada volume real confirmado. Digite o total no campo manual; não há conversão automática por unidade.</p>
   </>}
   <p>Exemplos não alteram a prescrição. Só o volume em mL informado e confirmado entra na prescrição e no PDF.</p>
  </div>
  <details><summary className="cursor-pointer underline">Fontes, versões e limites</summary><div className="mt-1 space-y-2">
   <p>Adultos, pediatria e neonatologia exigem avaliações próprias. O conteúdo é informativo e não substitui a requisição hemoterápica local. Protocolo institucional: não disponibilizado nem validado; versão local não informada. Calculadora clínica desabilitada até protocolo vigente e aprovação explícita da hemoterapia.</p>
   <p><a className="underline" href="https://portaldeboaspraticas.iff.fiocruz.br/wp-content/uploads/2022/07/guia_uso_hemocomponentes_2ed.pdf" target="_blank" rel="noreferrer">Ministério da Saúde · Guia para uso de hemocomponentes · 2ª edição, 1ª reimpressão, 2015 · cópia hospedada pela Fiocruz</a> · <a className="underline" href={FONTE_HEMOCOMPONENTES_P6} target="_blank" rel="noreferrer">BVS/MS</a>. Referência geral, não protocolo local.</p>
   {produto.id==='hemacias'&&<><p><a className="underline" href={MANUAL_DISPENSACAO_HEMOPA_P6} target="_blank" rel="noreferrer">Manual de dispensação de concentrado de hemácias da Gerência de Distribuição da Fundação HEMOPA, Belém–PA · UFPA, 2023</a>. Material acadêmico de dispensação: a requisição informa volume ou quantidade e a decisão é clínica. Volume da unidade não é dose. Não comprova protocolo institucional vigente nem se aplica aos outros produtos.</p><p><a className="underline" href="https://www.nice.org.uk/guidance/ng24/chapter/Red-blood-cell-transfusion" target="_blank" rel="noreferrer">NICE NG24 · hemácias, recomendações 1.6.1–1.6.2 (2015), diretriz atualizada em 2026</a> · <a className="underline" href={FONTE_AABB_P6} target="_blank" rel="noreferrer">AABB 2023 · DOI 10.1001/jama.2023.12914</a></p></>}
   {produto.id==='plaquetas'&&<p><a className="underline" href={FONTE_PLAQUETAS_2025_P6} target="_blank" rel="noreferrer">AABB/ICTMG · diretriz internacional de plaquetas, 2025 · DOI 10.1001/jama.2025.7529</a>. Critérios de indicação contextualizados; não definem volume individual.</p>}
   {(produto.id==='hemacias'||produto.id==='plasma'||produto.id==='crio')&&<p><a className="underline" href={FONTE_HC_UFMG_2026_P6} target="_blank" rel="noreferrer">HC-UFMG/Ebserh · Transfusão de hemocomponentes · PRT.UHO.117, versão 03, 22/04/2026</a>. Referência externa, não HEMOPA nem protocolo local. {produto.id==='plasma'&&<>O protocolo cita 15–20 mL/kg nos cenários descritos; conferir o contexto na fonte. Nenhuma faixa é copiada para a ferramenta, que funciona sem salvar automaticamente.</>}</p>}
  </div></details>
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
