'use client'
import {Hemocomponentes} from './hemocomponentes'
import type {LeitoState} from '@/lib/uti'
import {useEffect,useId,useMemo,useState} from 'react'
import type {ProtocoloConduta} from '@/lib/condutas-especificas/types'
import {filtrarCondutas,textoConduta} from '@/lib/condutas-especificas/consulta'
import {regimesPediatricosDaMedicacao,type RegimeDosePediatrica} from '@/lib/condutas-especificas/pediatria-calculo'
import {DosePediatricaConduta} from './dose-pediatrica-conduta'

const HEMOCOMPONENTES_CONDUTAS:ProtocoloConduta[]=[['hemo-hemacias','Concentrado de hemácias','CH, anemia, transfusão'],['hemo-pfc','Plasma fresco congelado (PFC)','PFC, coagulopatia'],['hemo-plaquetas','Plaquetas','trombocitopenia, transfusão'],['hemo-crio','Crioprecipitado','crio, fibrinogênio']].map(([id,titulo,alias])=>({id,titulo,categoria:'Hemoderivados / hemocomponentes',aliases:[alias,'hemoderivados','hemocomponentes'],contexto:'Avaliação transfusional individual por laboratório e contexto clínico.',avaliacao:[],conduta:[],medicacoes:[],alertas:[],fontes:[],revisadoEm:'2026-11-29'}))

const temCalculoPediatrico=(p:ProtocoloConduta,regimes:readonly RegimeDosePediatrica[])=>p.medicacoes.some(m=>regimesPediatricosDaMedicacao(p.id,m.nome,regimes).length>0)
const tituloPediatrico=(p:ProtocoloConduta)=>p.id==='pcr-adulto'?'Parada cardiorrespiratória pediátrica':p.titulo

export function DetalhePediatrico({protocolo:p,regimesPediatricos=[]}:{protocolo:ProtocoloConduta;regimesPediatricos?:readonly RegimeDosePediatrica[]}){
  return <article className="min-w-0 space-y-3 rounded-lg border bg-background p-3" aria-label={tituloPediatrico(p)}>
    <h3 className="text-base font-bold">{tituloPediatrico(p)}</h3>
    <p>Calculadoras de dose por indicação. Confira a faixa etária, a via, os limites e as condições do esquema antes de usar o resultado.</p>
    {p.medicacoes.filter(m=>regimesPediatricosDaMedicacao(p.id,m.nome,regimesPediatricos).length>0).map((m,i)=><section key={m.nome+i} className="min-w-0 rounded-md border border-blue-200 p-2.5 dark:border-blue-800"><h4 className="font-bold">{m.nome}</h4><DosePediatricaConduta protocoloId={p.id} medicacao={m} regimesPediatricos={regimesPediatricos}/></section>)}
  </article>
}

export function DetalheConduta({protocolo:p}:{protocolo:ProtocoloConduta}){
  const [copia,setCopia]=useState('')
  async function copiar(){
    try{await navigator.clipboard.writeText(textoConduta(p).toLocaleUpperCase('pt-BR'));setCopia('Referência copiada para revisão médica.')}
    catch{setCopia('A cópia não foi permitida. Selecione o texto do protocolo e copie pelo navegador.')}
  }
  return <article className="min-w-0 space-y-3 rounded-lg border bg-background p-3" aria-label={p.titulo}>
    <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-base font-bold">{p.titulo}</h3><p className="text-xs text-muted-foreground">{p.categoria} · Fontes conferidas em {p.revisadoEm.split('-').reverse().join('/')}</p></div><button type="button" className="rounded-md border px-3 py-2 text-sm font-semibold" onClick={()=>void copiar()} data-p6-acao="secundaria">Copiar referência</button></div>
    {copia&&<p role="status">{copia}</p>}
    <p>{p.contexto}</p>
    <div><h4 className="font-bold">Avaliação inicial</h4><ul className="list-disc space-y-1 pl-5">{p.avaliacao.map((x,i)=><li key={i}>{x}</li>)}</ul></div>
    <div><h4 className="font-bold">Tratamento</h4><ol className="list-decimal space-y-1 pl-5">{p.conduta.map((x,i)=><li key={i}>{x}</li>)}</ol></div>
    {p.medicacoes.length>0&&<div><h4 className="mb-2 font-bold">Medicações e preparo</h4><div className="space-y-2">{p.medicacoes.map((m,i)=><section key={m.nome+i} className="min-w-0 rounded-md border border-blue-200 bg-blue-50/50 p-2.5 dark:border-blue-800 dark:bg-blue-950/20"><h5 className="font-bold">{m.nome}</h5><dl className="mt-1 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
      <div><dt className="font-semibold">Dose</dt><dd className="m-0 break-words">{m.dose}</dd></div>
      {[['Via',m.via],['Intervalo / duração',m.intervalo],['Preparo / diluição',m.diluicao],['Cuidados e ajustes',m.observacoes]].map(([titulo,texto])=><div key={titulo} className={titulo==='Cuidados e ajustes'?'sm:col-span-2':''}><dt className="font-semibold">{titulo}</dt><dd className="m-0 break-words">{texto}</dd></div>)}
    </dl></section>)}</div></div>}
    <div className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100"><h4 className="font-bold">Cuidados e contraindicações</h4><ul className="list-disc space-y-1 pl-5">{p.alertas.map((x,i)=><li key={i}>{x}</li>)}</ul></div>
    <details className="rounded-md border p-2"><summary className="cursor-pointer font-semibold">Diretrizes, bulas e referências</summary><ul className="mt-2 space-y-2">{p.fontes.map((f,i)=><li key={i}><a href={f.url} target="_blank" rel="noreferrer" className="break-words underline">{f.titulo} — {f.ano}</a></li>)}</ul></details>
  </article>
}

export function CondutasEspecificas({setor,s}:{idade?:string;setor?:string;s?:LeitoState}){
  const id=useId(),[protocolos,setProtocolos]=useState<ProtocoloConduta[]>([]),[erro,setErro]=useState(''),[carregando,setCarregando]=useState(true),[tentativa,setTentativa]=useState(0)
  const [regimesPediatricos,setRegimesPediatricos]=useState<RegimeDosePediatrica[]>([])
  const [busca,setBusca]=useState(''),[categoria,setCategoria]=useState(''),[selecionado,setSelecionado]=useState(''),[limite,setLimite]=useState(30)
  const pediatrico=setor==='Pediatria'
  useEffect(()=>{
    const controller=new AbortController();setCarregando(true);setErro('')
    fetch('/api/condutas-especificas',{cache:'no-store',signal:controller.signal}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error||'Não foi possível consultar as condutas.');if(!Array.isArray(data.protocolos)||!Array.isArray(data.regimesPediatricos))throw Error('Resposta inválida. Tente novamente.');setProtocolos(data.protocolos);setRegimesPediatricos(data.regimesPediatricos)}).catch(e=>{if(e.name!=='AbortError')setErro(e.message||'Falha de conexão.')}).finally(()=>{if(!controller.signal.aborted)setCarregando(false)})
    return()=>controller.abort()
  },[tentativa,pediatrico])
  const disponiveis=useMemo(()=>pediatrico?protocolos.filter(p=>temCalculoPediatrico(p,regimesPediatricos)):[...protocolos,...HEMOCOMPONENTES_CONDUTAS],[protocolos,pediatrico,regimesPediatricos])
  const categorias=useMemo(()=>Array.from(new Set(disponiveis.map(p=>p.categoria))).sort((a,b)=>a.localeCompare(b,'pt-BR')),[disponiveis])
  const filtrados=useMemo(()=>filtrarCondutas(disponiveis,busca,categoria),[disponiveis,busca,categoria])
  const ativo=disponiveis.find(p=>p.id===selecionado)
  return <div className="min-w-0 space-y-3 px-2 pb-3 text-sm">
    {pediatrico?<p className="rounded-md border bg-blue-50 p-2 dark:bg-blue-950/20">Calculadoras de doses de protocolos pediátricos por indicação. Informe peso e idade em cada card. Confirme alergias, função renal/hepática e apresentação disponível; recém-nascidos exigem protocolo neonatal. Esta lista reúne as indicações com cálculo disponível.</p>:<><p className="rounded-md border bg-blue-50 p-2 dark:bg-blue-950/20">Referência para adultos, organizada por doença. Confirmar diagnóstico, alergias, peso, função renal/hepática, gestação e apresentação disponível antes de prescrever. Doses usuais são condicionadas à indicação de cada medicamento.</p>
    <p>Preparo: respeite o volume final, o diluente e a velocidade descritos; confirme compatibilidade e bula da apresentação utilizada com a farmácia clínica. A consulta permite copiar a referência para revisão médica.</p></>}
    {carregando?<p role="status">Carregando condutas específicas…</p>:erro?<div role="alert"><p>{erro}</p><button type="button" className="mt-2 rounded border px-3 py-2" onClick={()=>setTentativa(v=>v+1)} data-p6-acao="secundaria">Tentar novamente</button></div>:<>
      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2"><label htmlFor={id+'-busca'} className="block font-semibold">Pesquisar doença, sigla ou medicação<input id={id+'-busca'} type="search" value={busca} onChange={e=>{setBusca(e.target.value);setLimite(30);setSelecionado('')}} className="mt-1 block w-full min-w-0 rounded-md border bg-background p-2 font-normal" placeholder="Ex.: sepse, TEP, hipercalemia, metanol"/></label><label htmlFor={id+'-categoria'} className="block font-semibold">Área<select id={id+'-categoria'} value={categoria} onChange={e=>{setCategoria(e.target.value);setLimite(30);setSelecionado('')}} className="mt-1 block w-full min-w-0 rounded-md border bg-background p-2 font-normal"><option value="">Todas as áreas</option>{categorias.map(c=><option key={c}>{c}</option>)}</select></label></div>
      <p role="status" className="text-xs text-muted-foreground">{filtrados.length} de {disponiveis.length} {pediatrico?'indicações com cálculo pediátrico':'condutas'}</p>
      <div className="grid min-w-0 grid-cols-1 items-start gap-3"><nav aria-label="Doenças e condições" className="max-h-72 space-y-1 overflow-y-auto rounded-md border p-1 xl:max-h-[65vh]">{filtrados.length===0?<p className="p-2">Nenhum resultado. Pesquise outro nome ou limpe o filtro.</p>:filtrados.slice(0,limite).map(p=><button key={p.id} type="button" aria-pressed={selecionado===p.id} className={'block w-full rounded-md border p-2 text-left '+(selecionado===p.id?'border-blue-500 bg-blue-100 text-blue-950 dark:bg-blue-950 dark:text-blue-100':'bg-background hover:bg-muted')} onClick={()=>setSelecionado(p.id)}><span className="block font-semibold">{pediatrico?tituloPediatrico(p):p.titulo}</span><span className="text-xs">{p.categoria}</span></button>)}{filtrados.length>limite&&<button type="button" className="w-full rounded border px-3 py-2 font-semibold" onClick={()=>setLimite(v=>v+30)} data-p6-acao="secundaria">Mostrar mais doenças</button>}</nav><div className="min-w-0">{ativo?(ativo.id.startsWith('hemo-')?<Hemocomponentes key={ativo.id} s={s} produtoInicial={ativo.titulo} embutido/>:pediatrico?<DetalhePediatrico key={ativo.id} protocolo={ativo} regimesPediatricos={regimesPediatricos}/>:<DetalheConduta key={ativo.id} protocolo={ativo}/>):<p className="rounded-md border p-3">{pediatrico?'Selecione uma indicação para calcular doses pediátricas.':'Selecione uma doença para consultar avaliação, tratamento, medicações e referências.'}</p>}</div></div>
    </>}
  </div>
}
