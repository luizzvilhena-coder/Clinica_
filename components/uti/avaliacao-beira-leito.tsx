'use client'

import {useEffect,useState,type CSSProperties,type ReactNode} from 'react'
import {Wind,Brain,HeartPulse,GitFork} from 'lucide-react'
import {DVAS,SEDATIVOS,doseDva,infusaoAtiva} from '@/lib/uti'
import {doseSedo,referenciaSedo,unidadeDoseDva} from '@/lib/preparos-infusao'
import {previaSuporteVentilatorio} from './cartoes-resumo-clinico'
import {Terapias} from './sections/terapias'
import {CamIcu} from './sections/cam-icu'
import type {SectionProps} from './types'

type Props=SectionProps & {bundleAtivo?:boolean;pediatria?:boolean}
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

function CardSuporte({id,numero,titulo,icone,previa,rapido,children}:{
  id:2|3|4|5;numero?:number;titulo:string;icone:ReactNode;previa:ReactNode;rapido?:ReactNode;children:ReactNode
}){
  const posicao={2:50,3:60,4:70,5:80}[id]
  return <article className="min-w-0 self-start rounded-lg border-2 border-primary/35 bg-card p-3 shadow-sm">
    <div className="mb-1 flex items-center gap-2 text-sm font-extrabold text-primary">
      <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10">{icone}</span>
      <strong>{titulo}</strong>
    </div>
    <div className="min-h-8 break-words text-xs">{previa}</div>
    {rapido&&<div className="mt-1 space-y-1">{rapido}</div>}
    <details id={`leito-${numero}-topico-${id}`} data-topico-leito="true"
      data-posicao-topico={posicao} data-faixa-topico="true"
      style={{'--posicao-topico':posicao} as CSSProperties}
      className="mt-2 min-w-0 rounded-md border border-primary/30 bg-background">
      <summary className="cursor-pointer px-3 py-2 text-xs font-bold text-primary">Detalhes · {titulo}</summary>
      <div className="min-w-0 border-t p-1">{children}</div>
    </details>
  </article>
}

export function AvaliacaoBeiraLeito({s,update,numero,hoje,bundleAtivo=false,pediatria=false,...resto}:Props){
  const props={s,update,numero,hoje,bundleAtivo,...resto}
  const dvas=DVAS.filter(d=>infusaoAtiva(s.dva?.[d.k]))
  const sedativos=SEDATIVOS.filter(d=>s.sedoSim&&s.sedo?.[d.k]?.on)
  const registrados=s.p6Integracoes?.dispositivos?.filter(x=>!x.retirado).map(x=>x.nome).filter(Boolean)||[]
  const dispositivos=[...new Set([...registrados,s.cvcSim?'CVC':'',s.sngSim?'SNG':'',s.svdSim?'SVD':'',s.o2Interface==='iot'?'TOT':'',s.o2Interface==='tqt'?'TQT':''].filter(Boolean))]
  return <section aria-label="Avaliação à beira-leito" className="mb-2 rounded-xl border-2 border-primary/40 bg-primary/5 p-3">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="text-sm font-extrabold">Avaliação à beira-leito</h3>
        <p className="text-[11px] text-muted-foreground">Veja os suportes ativos; abra Detalhes dentro do próprio card para completar a avaliação.</p></div>
      <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"
        onClick={()=>update(atual=>({...atual,avaliacaoBeiraLeitoP6:{data:hoje,hora:horaBelem()}}))}>Confirmar avaliação</button>
    </div>
    {s.avaliacaoBeiraLeitoP6?.data===hoje&&<p className="mb-2 text-[11px] font-semibold">Avaliação confirmada hoje às {s.avaliacaoBeiraLeitoP6.hora}.</p>}
    <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2">
      <CardSuporte id={2} numero={numero} titulo="Suporte de O₂ e ventilatório" icone={<Wind size={18}/>}
        previa={<>{s.confirmacoes?.o2||s.o2Sim||s.o2Interface==='tqt'?previaSuporteVentilatorio(s)||'Não informado':'Não confirmado'}{s.saturacaoAcima94P6&&' · Sat > 94%: '+(s.saturacaoAcima94P6==='sim'?'Sim':'Não')}</>}
        rapido={s.o2Sim&&['Cateter Nasal','MNR','tqt'].includes(s.o2Interface)&&
          <VazaoRapida nome="Fluxo de O₂" unidade="L/min" valor={s.o2Litros||''}
            confirmar={o2Litros=>update(atual=>({...atual,o2Litros}))}/>}>
        <Terapias {...props} part="oxigenio" pediatria={pediatria}/>
      </CardSuporte>
      <CardSuporte id={4} numero={numero} titulo="Drogas vasoativas" icone={<HeartPulse size={18}/>}
        previa={dvas.length?dvas.map(d=>d.n+' '+(s.dva[d.k].vazao||'—')+' mL/h').join(' · '):s.confirmacoes?.dva&&!s.dvaSim?'Sem DVA':'Nenhuma DVA registrada'}
        rapido={dvas.map(d=>{
          const registro=s.dva[d.k]
          return <div key={d.k} className="mt-1 rounded border px-2 py-1">
            <VazaoRapida nome={d.n} valor={registro.vazao||''}
              dose={vazao=>{const dose=doseDva(d.k,registro.conc||'',vazao,s.peso||'');return dose===null?'':dose.toFixed(d.k==='vasopressina'?3:2)+' '+unidadeDoseDva(d.k)}}
              confirmar={vazao=>update(atual=>({...atual,dva:{...atual.dva,[d.k]:{...atual.dva[d.k],vazao}}}))}/>
          </div>
        })}>
        <Terapias {...props} part="dva" pediatria={pediatria}/>
      </CardSuporte>
      <CardSuporte id={3} numero={numero} titulo="Sedação e avaliação neurológica" icone={<Brain size={18}/>}
        previa={<>{s.rass?'RASS '+s.rass+' · ':''}{s.bps?'BPS '+s.bps+' · ':''}{sedativos.length?sedativos.map(d=>d.n+' '+(s.sedo[d.k].vazao||'—')+' mL/h').join(' · '):s.sedoStop?'Sedação suspensa':'Sem sedativo ativo registrado'}</>}
        rapido={sedativos.map(d=>{
          const registro=s.sedo[d.k],cfg=referenciaSedo(d.k)
          return <div key={d.k} className="mt-1 rounded border px-2 py-1">
            <VazaoRapida nome={d.n} valor={registro.vazao||''}
              dose={vazao=>{const dose=doseSedo(d.k,registro.conc||'',vazao,s.peso||'');return dose===null||!cfg?'':dose.toFixed(3)+' '+cfg.unit}}
              confirmar={vazao=>update(atual=>({...atual,sedo:{...atual.sedo,[d.k]:{...atual.sedo[d.k],vazao}}}))}/>
          </div>
        })}>
        <Terapias {...props} part="sedacao" pediatria={pediatria}/>
        {!bundleAtivo&&<CamIcu {...props}/>}
      </CardSuporte>
      <CardSuporte id={5} numero={numero} titulo="Cateteres e dispositivos" icone={<GitFork size={18}/>}
        previa={dispositivos.join(' · ')||'Nenhum dispositivo registrado'}>
        <Terapias {...props} part="dispositivos" pediatria={pediatria}/>
      </CardSuporte>
    </div>
  </section>
}
