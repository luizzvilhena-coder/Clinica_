'use client'

import {useEffect,useState} from 'react'
import {DVAS,SEDATIVOS,doseDva,infusaoAtiva} from '@/lib/uti'
import {doseSedo,referenciaSedo,unidadeDoseDva} from '@/lib/preparos-infusao'
import {previaSuporteVentilatorio} from './cartoes-resumo-clinico'
import type {SectionProps} from './types'

type Props=Pick<SectionProps,'s'|'update'|'numero'|'hoje'>
const horaBelem=()=>new Date().toLocaleTimeString('pt-BR',{timeZone:'America/Belem',hour:'2-digit',minute:'2-digit',hour12:false})
const numeroValido=(valor:string)=>!valor.trim()||(/^\d+(?:[.,]\d+)?$/.test(valor.trim())&&Number(valor.replace(',','.'))>=0)

function VazaoRapida({nome,valor,unidade='mL/h',dose,confirmar}:{
  nome:string;valor:string;unidade?:string;dose?:(vazao:string)=>string;confirmar:(valor:string)=>void
}){
  const [rascunho,setRascunho]=useState(valor),[erro,setErro]=useState(false)
  useEffect(()=>{setRascunho(valor);setErro(false)},[valor])
  const salvar=()=>{
    if(!numeroValido(rascunho)){setErro(true);return}
    setErro(false)
    if(rascunho!==valor)confirmar(rascunho)
  }
  return <label className="block min-w-0 text-[11px] font-semibold">{nome} · {unidade}
    <input inputMode="decimal" aria-label={nome+' · vazão'} value={rascunho}
      onChange={e=>{setRascunho(e.target.value);setErro(false)}} onBlur={salvar}
      onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
      className="mt-1 h-10 w-full rounded border bg-background px-2 text-sm tabular-nums" placeholder="Vazão" />
    {erro?<span className="block text-red-700">Confira a vazão.</span>:dose&&<span className="mt-0.5 block font-normal text-muted-foreground">{dose(rascunho)||'Dose depende do preparo e peso'}</span>}
  </label>
}

export function AvaliacaoBeiraLeito({s,update,numero,hoje}:Props){
  const abrir=(id:number)=>{
    const topico=document.getElementById('leito-'+numero+'-topico-'+id) as HTMLDetailsElement|null
    if(topico){topico.open=true;topico.scrollIntoView({behavior:'smooth',block:'start'})}
  }
  const dvas=DVAS.filter(d=>infusaoAtiva(s.dva?.[d.k]))
  const sedativos=SEDATIVOS.filter(d=>s.sedoSim&&s.sedo?.[d.k]?.on)
  const registrados=s.p6Integracoes?.dispositivos?.filter(x=>!x.retirado).map(x=>x.nome).filter(Boolean)||[]
  const dispositivos=[...new Set([...registrados,s.cvcSim?'CVC':'',s.sngSim?'SNG':'',s.svdSim?'SVD':'',s.o2Interface==='iot'?'TOT':'',s.o2Interface==='tqt'?'TQT':''].filter(Boolean))]
  const detalhes=(id:number)=><button type="button" onClick={()=>abrir(id)} className="rounded border bg-background px-2 py-1 text-[11px] font-bold text-primary">Detalhes</button>
  return <section aria-label="Avaliação à beira-leito" className="mb-2 rounded-xl border-2 border-primary/40 bg-primary/5 p-2.5">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="text-sm font-extrabold">Avaliação à beira-leito</h3><p className="text-[11px] text-muted-foreground">Veja os suportes ativos e ajuste a vazão. Preparo, parâmetros e histórico ficam em Detalhes.</p></div>
      <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"
        onClick={()=>update(atual=>({...atual,avaliacaoBeiraLeitoP6:{data:hoje,hora:horaBelem()}}))}>Confirmar avaliação</button>
    </div>
    {s.avaliacaoBeiraLeitoP6?.data===hoje&&<p className="mb-2 text-[11px] font-semibold">Avaliação confirmada hoje às {s.avaliacaoBeiraLeitoP6.hora}; os dados clínicos não foram modificados.</p>}
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <div className="min-w-0 rounded-lg border bg-card p-2">
        <div className="mb-1 flex items-center justify-between gap-1"><strong className="text-xs">O₂ e ventilação</strong>{detalhes(2)}</div>
        <p className="break-words text-xs">{s.confirmacoes?.o2||s.o2Sim||s.o2Interface==='tqt'?previaSuporteVentilatorio(s)||'Não informado':'Não confirmado'}</p>
        {s.o2Sim&&['Cateter Nasal','MNR','tqt'].includes(s.o2Interface)&&
          <VazaoRapida nome="Fluxo de O₂" unidade="L/min" valor={s.o2Litros||''}
            confirmar={o2Litros=>update(atual=>({...atual,o2Litros}))}/>}
      </div>
      <div className="min-w-0 rounded-lg border bg-card p-2">
        <div className="mb-1 flex items-center justify-between gap-1"><strong className="text-xs">Drogas vasoativas</strong>{detalhes(4)}</div>
        {dvas.length?dvas.map(d=>{
          const registro=s.dva[d.k]
          return <div key={d.k} className="mt-1 rounded border px-2 py-1">
            <VazaoRapida nome={d.n} valor={registro.vazao||''}
              dose={vazao=>{const dose=doseDva(d.k,registro.conc||'',vazao,s.peso||'');return dose===null?'':dose.toFixed(d.k==='vasopressina'?3:2)+' '+unidadeDoseDva(d.k)}}
              confirmar={vazao=>update(atual=>({...atual,dva:{...atual.dva,[d.k]:{...atual.dva[d.k],vazao}}}))}/>
          </div>
        }):<p className="text-xs text-muted-foreground">{s.confirmacoes?.dva&&!s.dvaSim?'Sem DVA':'Nenhuma DVA registrada'}</p>}
      </div>
      <div className="min-w-0 rounded-lg border bg-card p-2">
        <div className="mb-1 flex items-center justify-between gap-1"><strong className="text-xs">Sedação e neurologia</strong>{detalhes(3)}</div>
        <p className="text-xs">{s.rass?'RASS '+s.rass+' · ':''}{s.bps?'BPS '+s.bps:'Avaliação detalhada no tópico'}</p>
        {sedativos.map(d=>{
          const registro=s.sedo[d.k],cfg=referenciaSedo(d.k)
          return <div key={d.k} className="mt-1 rounded border px-2 py-1">
            <VazaoRapida nome={d.n} valor={registro.vazao||''}
              dose={vazao=>{const dose=doseSedo(d.k,registro.conc||'',vazao,s.peso||'');return dose===null||!cfg?'':dose.toFixed(3)+' '+cfg.unit}}
              confirmar={vazao=>update(atual=>({...atual,sedo:{...atual.sedo,[d.k]:{...atual.sedo[d.k],vazao}}}))}/>
          </div>
        })}
        {!sedativos.length&&<p className="text-xs text-muted-foreground">{s.sedoStop?'Sedação suspensa':'Sem sedativo ativo registrado'}</p>}
      </div>
      <div className="min-w-0 rounded-lg border bg-card p-2">
        <div className="mb-1 flex items-center justify-between gap-1"><strong className="text-xs">Dispositivos</strong>{detalhes(5)}</div>
        <p className="text-xs">{dispositivos.join(' · ')||'Nenhum dispositivo registrado'}</p>
      </div>
    </div>
  </section>
}
