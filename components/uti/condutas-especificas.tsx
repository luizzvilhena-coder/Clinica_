'use client'
import {useEffect,useId,useMemo,useState} from 'react'
import type {ProtocoloConduta} from '@/lib/condutas-especificas/types'
import {filtrarCondutas,textoConduta} from '@/lib/condutas-especificas/consulta'

export function DetalheConduta({protocolo:p}:{protocolo:ProtocoloConduta}){
  const [copia,setCopia]=useState('')
  async function copiar(){
    try{await navigator.clipboard.writeText(textoConduta(p));setCopia('Referência copiada para revisão médica.')}
    catch{setCopia('A cópia não foi permitida. Selecione o texto do protocolo e copie pelo navegador.')}
  }
  return <article className="min-w-0 space-y-3 rounded-lg border bg-background p-3" aria-label={p.titulo}>
    <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-base font-bold">{p.titulo}</h3><p className="text-xs text-muted-foreground">{p.categoria} · Fontes conferidas em {p.revisadoEm.split('-').reverse().join('/')}</p></div><button type="button" className="rounded-md border px-3 py-2 text-sm font-semibold" onClick={()=>void copiar()}>Copiar referência</button></div>
    {copia&&<p role="status">{copia}</p>}
    <p>{p.contexto}</p>
    <div><h4 className="font-bold">Avaliação inicial</h4><ul className="list-disc space-y-1 pl-5">{p.avaliacao.map((x,i)=><li key={i}>{x}</li>)}</ul></div>
    <div><h4 className="font-bold">Tratamento</h4><ol className="list-decimal space-y-1 pl-5">{p.conduta.map((x,i)=><li key={i}>{x}</li>)}</ol></div>
    {p.medicacoes.length>0&&<div><h4 className="mb-2 font-bold">Medicações e preparo</h4><div className="space-y-2">{p.medicacoes.map((m,i)=><section key={i} className="min-w-0 rounded-md border border-blue-200 bg-blue-50/50 p-2.5 dark:border-blue-800 dark:bg-blue-950/20"><h5 className="font-bold">{m.nome}</h5><dl className="mt-1 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">{[['Dose',m.dose],['Via',m.via],['Intervalo / duração',m.intervalo],['Preparo / diluição',m.diluicao],['Cuidados e ajustes',m.observacoes]].map(([titulo,texto])=><div key={titulo} className={titulo==='Cuidados e ajustes'?'sm:col-span-2':''}><dt className="font-semibold">{titulo}</dt><dd className="m-0 break-words">{texto}</dd></div>)}</dl></section>)}</div></div>}
    <div className="rounded-md border border-amber-300 bg-amber-50 p-2.5 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100"><h4 className="font-bold">Cuidados e contraindicações</h4><ul className="list-disc space-y-1 pl-5">{p.alertas.map((x,i)=><li key={i}>{x}</li>)}</ul></div>
    <details className="rounded-md border p-2"><summary className="cursor-pointer font-semibold">Diretrizes, bulas e referências</summary><ul className="mt-2 space-y-2">{p.fontes.map((f,i)=><li key={i}><a href={f.url} target="_blank" rel="noreferrer" className="break-words underline">{f.titulo} — {f.ano}</a></li>)}</ul></details>
  </article>
}

export function CondutasEspecificas({idade,setor}:{idade?:string;setor?:string}){
  const id=useId(),[protocolos,setProtocolos]=useState<ProtocoloConduta[]>([]),[erro,setErro]=useState(''),[carregando,setCarregando]=useState(true),[tentativa,setTentativa]=useState(0)
  const [busca,setBusca]=useState(''),[categoria,setCategoria]=useState(''),[selecionado,setSelecionado]=useState(''),[limite,setLimite]=useState(30)
  const pediatrico=setor==='Pediatria'||(idade?.trim()&&Number.isFinite(Number(idade.replace(',','.')))&&Number(idade.replace(',','.'))<18)
  useEffect(()=>{
    if(pediatrico){setCarregando(false);return}
    const controller=new AbortController();setCarregando(true);setErro('')
    fetch('/api/condutas-especificas',{cache:'no-store',signal:controller.signal}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error||'Não foi possível consultar as condutas.');if(!Array.isArray(data.protocolos))throw Error('Resposta inválida. Tente novamente.');setProtocolos(data.protocolos)}).catch(e=>{if(e.name!=='AbortError')setErro(e.message||'Falha de conexão.')}).finally(()=>{if(!controller.signal.aborted)setCarregando(false)})
    return()=>controller.abort()
  },[tentativa,pediatrico])
  const categorias=useMemo(()=>Array.from(new Set(protocolos.map(p=>p.categoria))).sort((a,b)=>a.localeCompare(b,'pt-BR')),[protocolos])
  const filtrados=useMemo(()=>filtrarCondutas(protocolos,busca,categoria),[protocolos,busca,categoria])
  const ativo=protocolos.find(p=>p.id===selecionado)
  if(pediatrico)return <p className="p-3">As condutas desta seção usam doses de adultos. Para este paciente, utilize protocolos pediátricos.</p>
  return <div className="min-w-0 space-y-3 px-2 pb-3 text-sm">
    <p className="rounded-md border bg-blue-50 p-2 dark:bg-blue-950/20">Referência para adultos, organizada por doença. Confirmar diagnóstico, alergias, peso, função renal/hepática, gestação e apresentação disponível antes de prescrever. Doses usuais são condicionadas à indicação de cada medicamento.</p>
    <p>Preparo: respeite o volume final, o diluente e a velocidade descritos; confirme compatibilidade e bula da apresentação utilizada com a farmácia clínica. A consulta permite copiar a referência para revisão médica.</p>
    {carregando?<p role="status">Carregando condutas específicas…</p>:erro?<div role="alert"><p>{erro}</p><button type="button" className="mt-2 rounded border px-3 py-2" onClick={()=>setTentativa(v=>v+1)}>Tentar novamente</button></div>:<>
      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2"><label htmlFor={id+'-busca'} className="block font-semibold">Pesquisar doença, sigla ou medicação<input id={id+'-busca'} type="search" value={busca} onChange={e=>{setBusca(e.target.value);setLimite(30);setSelecionado('')}} className="mt-1 block w-full min-w-0 rounded-md border bg-background p-2 font-normal" placeholder="Ex.: sepse, TEP, hipercalemia, metanol"/></label><label htmlFor={id+'-categoria'} className="block font-semibold">Área<select id={id+'-categoria'} value={categoria} onChange={e=>{setCategoria(e.target.value);setLimite(30);setSelecionado('')}} className="mt-1 block w-full min-w-0 rounded-md border bg-background p-2 font-normal"><option value="">Todas as áreas</option>{categorias.map(c=><option key={c}>{c}</option>)}</select></label></div>
      <p role="status" className="text-xs text-muted-foreground">{filtrados.length} de {protocolos.length} condutas</p>
      <div className="grid min-w-0 grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(180px,1fr)_minmax(0,2fr)]"><nav aria-label="Doenças e condições" className="max-h-72 space-y-1 overflow-y-auto rounded-md border p-1 xl:max-h-[65vh]">{filtrados.length===0?<p className="p-2">Nenhum resultado. Pesquise outro nome ou limpe o filtro.</p>:filtrados.slice(0,limite).map(p=><button key={p.id} type="button" aria-pressed={selecionado===p.id} className={'block w-full rounded-md border p-2 text-left '+(selecionado===p.id?'border-blue-500 bg-blue-100 text-blue-950 dark:bg-blue-950 dark:text-blue-100':'bg-background hover:bg-muted')} onClick={()=>setSelecionado(p.id)}><span className="block font-semibold">{p.titulo}</span><span className="text-xs">{p.categoria}</span></button>)}{filtrados.length>limite&&<button type="button" className="w-full rounded border px-3 py-2 font-semibold" onClick={()=>setLimite(v=>v+30)}>Mostrar mais doenças</button>}</nav><div className="min-w-0">{ativo?<DetalheConduta key={ativo.id} protocolo={ativo}/>:<p className="rounded-md border p-3">Selecione uma doença para consultar avaliação, tratamento, medicações e referências.</p>}</div></div>
    </>}
  </div>
}
