'use client'

import {useEffect,useState,type CSSProperties,type ReactNode} from 'react'
import {Wind,Brain,HeartPulse,GitFork} from 'lucide-react'
import {DVAS,SEDATIVOS,doseDva,infusaoAtiva} from '@/lib/uti'
import {doseSedo,referenciaSedo,unidadeDoseDva} from '@/lib/preparos-infusao'
import {previaSuporteVentilatorio} from './cartoes-resumo-clinico'
import {Terapias} from './sections/terapias'
import {CamIcu} from './sections/cam-icu'
import type {SectionProps} from './types'

type Props=SectionProps & {bundleAtivo?:boolean;pediatria?:boolean;onAbrir?:()=>void}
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

function CardSuporte({id,numero,titulo,icone,previa,rapido,onAbrir,children}:{
  id:2|3|4|5;numero?:number;titulo:string;icone:ReactNode;previa:ReactNode;rapido?:ReactNode;onAbrir?:()=>void;children:ReactNode
}){
  const posicao={2:50,3:60,4:70,5:80}[id]
  const [aberto,setAberto]=useState(false)
  const idDetalhes=`leito-${numero}-topico-${id}`
  return <article className="min-w-0 self-start rounded-lg border border-border bg-background p-3">
    <div className="mb-1 flex items-center gap-2 text-sm font-extrabold text-primary">
      <span aria-hidden="true" className="inline-flex size-7 shrink-0 items-center justify-center">{icone}</span>
      <strong className="min-w-0 flex-1">{titulo}</strong>
    </div>
    <div className="min-h-8 break-words pl-9 text-xs">{previa}</div>
    {rapido&&<div className={id===3?'mt-1 grid grid-cols-2 gap-1':'mt-1 space-y-1'}>{rapido}</div>}
    <button type="button" aria-expanded={aberto} aria-controls={idDetalhes}
      onClick={()=>{const el=document.getElementById(idDetalhes) as HTMLDetailsElement|null;if(el)el.open=!el.open}}
      className="mt-2 rounded-md border border-primary/35 bg-primary/5 px-2.5 py-1.5 text-xs font-bold text-primary">Detalhes</button>
    <details id={idDetalhes} data-topico-leito="true" data-mobile-grupo="suporte"
      data-posicao-topico={posicao} data-faixa-topico="true" onToggle={e=>{setAberto(e.currentTarget.open);if(e.currentTarget.open)onAbrir?.()}}
      style={{'--posicao-topico':posicao} as CSSProperties}
      className="min-w-0">
      <summary style={{display:'none'}}>Detalhes de {titulo}</summary>
      <div className="mt-2 min-w-0 border-t border-border p-1 pt-2">{children}</div>
    </details>
  </article>
}

export function AvaliacaoBeiraLeito({s,update,numero,hoje,bundleAtivo=false,pediatria=false,onAbrir,...resto}:Props){
  const props={s,update,numero,hoje,bundleAtivo,...resto}
  const dvas=DVAS.filter(d=>infusaoAtiva(s.dva?.[d.k]))
  const sedativos=SEDATIVOS.filter(d=>s.sedoSim&&s.sedo?.[d.k]?.on)
  const registrados=s.p6Integracoes?.dispositivos?.filter(x=>!x.retirado).map(x=>x.nome).filter(Boolean)||[]
  const dispositivos=[...new Set([...registrados,s.cvcSim?'CVC':'',s.sngSim?'SNG':'',s.svdSim?'SVD':'',s.o2Interface==='iot'?'TOT':'',s.o2Interface==='tqt'?'TQT':''].filter(Boolean))]
  return <div aria-label="Suportes intensivos" className="mb-2 p-1">
    <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2">
      <CardSuporte id={2} numero={numero} onAbrir={onAbrir} titulo="Suporte de O₂ e ventilatório" icone={<Wind size={18}/>} 
        previa={<>{s.confirmacoes?.o2||s.o2Sim||s.o2Interface==='tqt'?previaSuporteVentilatorio(s)||'Não informado':'Não confirmado'}{s.saturacaoAcima94P6&&' · Sat > 94%: '+(s.saturacaoAcima94P6==='sim'?'Sim':'Não')}</>}
        rapido={s.o2Sim&&['Cateter Nasal','MNR','tqt'].includes(s.o2Interface)&&
          <VazaoRapida nome="Fluxo de O₂" unidade="L/min" valor={s.o2Litros||''}
            confirmar={o2Litros=>update(atual=>({...atual,o2Litros}))}/>}>
        <Terapias {...props} part="oxigenio" pediatria={pediatria}/>
      </CardSuporte>
      <CardSuporte id={4} numero={numero} onAbrir={onAbrir} titulo="Drogas vasoativas" icone={<HeartPulse size={18}/>} 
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
      <CardSuporte id={3} numero={numero} onAbrir={onAbrir} titulo="Sedação e avaliação neurológica" icone={<Brain size={18}/>} 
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
      <CardSuporte id={5} numero={numero} onAbrir={onAbrir} titulo="Cateteres e dispositivos" icone={<GitFork size={18}/>} 
        previa={dispositivos.join(' · ')||'Nenhum dispositivo registrado'}>
        <Terapias {...props} part="dispositivos" pediatria={pediatria}/>
      </CardSuporte>
    </div>
  </div>
}
