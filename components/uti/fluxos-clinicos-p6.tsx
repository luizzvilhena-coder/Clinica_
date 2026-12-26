'use client'

import {useEffect, useMemo, useRef, useState} from 'react'
import {ArrowLeft, ArrowRight, BookOpen, ChevronRight, GitFork, RotateCcw, Search} from 'lucide-react'
import {edicao, type Fluxo, type Resumo} from '@/lib/fluxos-clinicos/modelo'
import {normalizarConduta} from '@/lib/condutas-especificas/consulta'
import './fluxos-clinicos-p6.css'

const destaques=['intoxicacao-paracetamol','infeccao-sepse','lesao-renal-aguda','hipercalemia','anafilaxia','cetoacidose-diabetica']
export function filtrarFluxos(itens:Resumo[], area:string, busca:string){
  const palavras=normalizarConduta(busca).split(/\s+/).filter(Boolean)
  return itens.filter(f=>{
    if(area && f.categoria!==area) return false
    const chave=normalizarConduta([f.titulo,f.categoria,...(f.aliases||[]),...f.termos].join(' '))
    const termos=chave.split(/[^a-z0-9+]+/)
    return palavras.every(p=>p.length<=3 && /^[a-z0-9+]+$/.test(p)?termos.includes(p):chave.includes(p))
  }).sort((a,b)=>{
    const peso=(f:Resumo)=>{
      if(!palavras.length) return !area && destaques.includes(f.id) ? destaques.indexOf(f.id)-destaques.length : 0
      const nome=normalizarConduta(f.titulo)
      if([...(f.aliases||[]),...f.termos].some(t=>normalizarConduta(t)===palavras.join(' '))) return -2
      return palavras.every(p=>nome.includes(p))?-1:0
    }
    return peso(a)-peso(b)
  })
}

function Lista({itens}:{itens:string[]}) {
  return <ul>{itens.map((texto,i)=><li key={i}>{texto}</li>)}</ul>
}
function Referencias({f}:{f:Fluxo}) {
  const fontes=[...f.fontesFluxo,...f.fontes].filter((item,i,a)=>a.findIndex(s=>s.url===item.url)===i)
  return <details><summary>Fontes e datas · {fontes.length}</summary>
    <p>Fluxo elaborado em {edicao}. Ficha de referência de {f.revisadoEm.split('-').reverse().join('/')}.</p>
    <ul>{fontes.map(x=><li key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.titulo} · {x.ano}</a></li>)}</ul>
  </details>
}

function Apoio({f}:{f:Fluxo}) {
  return <div className="fc-apoio">
    {f.medicacoes.length>0 && <details><summary>Medicamentos e preparo · {f.medicacoes.length}</summary>
      <p>Alternativas por indicação. Confirmar peso, alergias, gestação, função renal e hepática, interações e apresentação com o protocolo local.</p>
      {f.medicacoes.map((m,i)=><details key={i}><summary>{m.nome}</summary>
        <dl>{[['Dose',m.dose],['Via',m.via],['Intervalo',m.intervalo],['Diluição',m.diluicao],['Cuidados',m.observacoes]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </details>)}
    </details>}
    {f.conduta.length>0 && <details><summary>Tratamento em detalhe</summary><Lista itens={f.conduta}/></details>}
    <details><summary>Alertas e precauções</summary><Lista itens={f.alertas}/></details>
    <Referencias f={f}/>
  </div>
}

type Escolha={origem:number;resposta:string;destino:number}
function mostrar(el:HTMLElement|null){
  el?.focus({preventScroll:true})
  el?.scrollIntoView({block:'start',behavior:'instant'})
}
function Caso({f,voltar}:{f:Fluxo;voltar:()=>void}) {
  const [historico,definir]=useState<Escolha[]>([])
  const [estudo,estudar]=useState(false)
  const [duvida,exibirDuvida]=useState(false)
  const topo=useRef<HTMLDivElement>(null)
  const atual=historico.at(-1)?.destino??1
  const ultimo=historico.at(-1)
  const toxico=f.categoria==='Intoxicações'||f.categoria==='Animais peçonhentos'
  useEffect(()=>{mostrar(topo.current)},[historico,estudo])
  function trocar(itens:Escolha[]){exibirDuvida(false);definir(itens)}
  function ir(n:number){mostrar(topo.current?.querySelector<HTMLElement>('[data-etapa="'+n+'"]')??null)}
  return <div tabIndex={-1} ref={topo} className="fc-caso">
    <div className="fc-linha">
      <button type="button" onClick={voltar}><ArrowLeft/>Temas</button>
      <div role="group" aria-label="Modo de consulta" className="fc-modos">
        <button type="button" aria-pressed={!estudo} onClick={()=>estudar(false)}><GitFork/>Caso guiado</button>
        <button type="button" aria-pressed={estudo} onClick={()=>estudar(true)}><BookOpen/>Estudar</button>
      </div>
    </div>
    <div className="fc-titulo"><small>{f.categoria} · Adultos</small><h3>{f.titulo}</h3>
      {toxico&&<a href="tel:08007226001">CIATox · 0800 722 6001</a>}
    </div>
    <p className="fc-nota">Material de estudo para adultos. Confirme no protocolo local. Sem registro no leito.</p>
    {estudo?<div className="fc-resumo">
      <p>{f.contexto}</p><strong>Avaliação e exames</strong><Lista itens={f.avaliacao}/>
      <strong>Pontos de atenção</strong><Lista itens={f.alertas}/>
      <div className="fc-indice">{f.passos.map((p,i)=><button key={i} type="button" onClick={()=>ir(i+1)}>{i+1} · {p.titulo}</button>)}</div>
    </div>:<div aria-live="polite" className="fc-trilha">
      {ultimo&&<>
        <div className="fc-linha">
          <button type="button" onClick={()=>trocar(historico.slice(0,-1))}><ArrowLeft/>Voltar</button>
          <button type="button" onClick={()=>trocar([])}><RotateCcw/>Reiniciar</button>
        </div>
        <details key={historico.length}><summary>Caminho · {historico.length} {historico.length===1?'escolha':'escolhas'}</summary>
          {historico.map(({origem,resposta},i)=><button className="fc-historico" key={i} type="button" onClick={()=>trocar(historico.slice(0,i))}>
            <span>{f.passos[origem-1].pergunta}<b>{resposta}</b></span>Alterar</button>)}
        </details>
        <p className="fc-ultimo">{f.passos[ultimo.origem-1].pergunta} <b>{ultimo.resposta}</b></p>
      </>}
    </div>}
    <div className="fc-corpo">
      <div className={estudo&&f.passos[1]?.titulo==='Se sim'?'fc-etapas fc-pares':'fc-etapas'}>
        {f.passos.map((p,i)=>{
          const n=i+1
          if(!estudo && n!==atual) return null
          return <div key={n} tabIndex={-1} data-etapa={n} className={'fc-etapa'+(p.prioridade?' fc-alerta':'')+(estudo && historico.length && (historico.some(h=>h.origem===n)||atual===n)?' fc-marcada':'')}>
            <h4><span>{estudo?n:historico.length+1}</span>{!estudo&&['Se sim','Se não'].includes(p.titulo)?'Próxima conduta':p.titulo}{estudo&&historico.length>0&&atual===n&&<small>Etapa atual</small>}</h4>
            <Lista itens={p.acoes}/>
            {!estudo && n===1 && <div className="fc-exames"><strong>Avaliação e exames</strong><Lista itens={f.avaliacao}/></div>}
            {p.pergunta&&<div className="fc-decisao">
              <strong>{p.pergunta}</strong>
              <div className="fc-opcoes">{p.opcoes.map(([rotulo,destino])=>
                <button key={rotulo} type="button" onClick={()=>estudo?ir(destino):trocar([...historico,{origem:n,resposta:rotulo,destino}])}>
                  <span>{rotulo}{estudo&&historico.some(h=>h.origem===n&&h.destino===destino)&&' ✓'}</span><ArrowRight/>{estudo&&<b>{destino}</b>}
                </button>)}</div>
              {!estudo&&<button type="button" className="fc-duvida" aria-expanded={duvida} onClick={()=>exibirDuvida(!duvida)}>Faltam dados</button>}
              {duvida&&!estudo&&<div role="status"><p>Mantenha a decisão em aberto. Confirme os dados abaixo e reavalie. Na instabilidade, priorize suporte imediato e acione a equipe.</p><Lista itens={f.avaliacao}/></div>}
            </div>}
            {estudo&&<button type="button" className="fc-duvida" onClick={()=>mostrar(topo.current)}>Voltar ao início</button>}
          </div>
        })}
      </div>
      <div className="fc-lateral">
        {atual!==1&&!estudo&&<details><summary>Avaliação e exames</summary><Lista itens={f.avaliacao}/></details>}
        <Apoio f={f}/>
      </div>
    </div>
    {estudo&&<button type="button" onClick={()=>estudar(false)}><GitFork/>Voltar ao caso guiado</button>}
  </div>
}

export function FluxosClinicosP6(){
  const [itens,setItens]=useState<Resumo[]>([])
  const [id,selecionar]=useState('')
  const [ficha,definir]=useState<Fluxo>()
  const [busca,buscar]=useState('')
  const [area,filtrar]=useState('')
  const [erro,falha]=useState('')
  const [tentativa,repetir]=useState(0)
  const lista=useRef<HTMLDivElement>(null)
  const anterior=useRef(0)
  const raiz=useRef<HTMLDivElement>(null)
  const areas=useMemo(()=>Array.from(new Set(itens.map(f=>f.categoria))).sort((a,b)=>a.localeCompare(b,'pt-BR')),[itens])
  const filtrados=useMemo(()=>filtrarFluxos(itens,area,busca),[itens,area,busca])
  useEffect(()=>{
    if(!id && itens.length){
      if(lista.current) lista.current.scrollTop=anterior.current
      raiz.current?.scrollIntoView({block:'nearest'})
      return
    }
    const ctl=new AbortController()
    const url='/api/fluxos-clinicos'+(id?'?id='+encodeURIComponent(id):'')
    fetch(url,{cache:'no-store',signal:ctl.signal}).then(async r=>{
      const data=await r.json()
      if(ctl.signal.aborted)return
      if(!r.ok)throw Error(data.error||'Acesso indisponível.')
      if(id && data.fluxo?.id===id && data.fluxo.passos?.length)definir(data.fluxo)
      else if(!id && Array.isArray(data.indice) && data.indice.length)setItens(data.indice)
      else throw Error('Resposta inválida.')
    }).catch(e=>{if(!ctl.signal.aborted)falha(e.message?.startsWith('Desbloqueie')?e.message:'Não foi possível carregar. Confira a conexão.')})
    return ()=>ctl.abort()
  },[id,itens.length,tentativa])
  function voltar(){selecionar('');definir(undefined);falha('')}
  function zerar(){if(lista.current)lista.current.scrollTop=0}
  return <div className="p6-fc" ref={raiz} data-preservar-minusculas="">
    {erro?<div role="alert"><p>{erro}</p><div className="fc-linha">
      {id&&<button type="button" onClick={voltar}>Temas</button>}
      <button type="button" onClick={()=>{falha('');repetir(v=>v+1)}}>Tentar novamente</button>
    </div></div>:id && ficha?.id===id?<Caso f={ficha} voltar={voltar}/>:id||!itens.length?
    <div role="status">Abrindo {id?'fluxo':'temas'}… {id&&<button type="button" onClick={voltar}>Cancelar</button>}</div>:
    <>
      <div className="fc-titulo"><small>UTI e emergência · Adultos</small><h3>Escolha um tema</h3>
        <p>Responda por etapas no caso guiado ou abra o fluxo inteiro para estudar.</p>
      </div>
      <div className="fc-pesquisa">
        <label><Search/><input type="search" autoComplete="off" aria-label="Pesquisar fluxos" placeholder="Doença, sintoma, sigla ou medicamento" value={busca} onChange={e=>{buscar(e.target.value);zerar()}}/></label>
        <select aria-label="Área clínica" value={area} onChange={e=>{filtrar(e.target.value);zerar()}}>
          <option value="">Todas as áreas</option>{areas.map(a=><option key={a}>{a}</option>)}
        </select>
      </div>
      <div className="fc-linha"><small role="status">{filtrados.length} de {itens.length} temas · {areas.length} áreas</small>
        {(area||busca)&&<button type="button" onClick={()=>{buscar('');filtrar('');zerar()}}>Limpar filtros</button>}
      </div>
      <div className="fc-lista" ref={lista}>
        {!filtrados.length&&<p>Nenhum tema encontrado. Tente outra sigla ou limpe os filtros.</p>}
        {filtrados.map(f=><button type="button" key={f.id} onClick={()=>{anterior.current=lista.current?.scrollTop??0;selecionar(f.id)}}>
          <span><b>{f.titulo}</b><small>{f.categoria} · {f.etapas} etapas</small></span><ChevronRight/>
        </button>)}
      </div>
      <p className="fc-nota">Material de estudo para profissionais. Confira critérios e doses nas fontes e no protocolo local. Sem gravação no prontuário.</p>
    </>}
  </div>
}
