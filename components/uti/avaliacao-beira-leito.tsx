'use client'

import {AVALIACAO_ENFERMARIA_P6,previaNeuroEnfermariaP6,previaOxigenioEnfermariaP6} from '@/lib/avaliacao-enfermaria-p6'
import {manterAberturaAbaixoP6} from '@/lib/posicao-rolagem'
import {SeletorCartoesP6} from './faixa-cartoes-p6'
import {useEffect,useState,type CSSProperties,type ReactNode} from 'react'
import {Wind,Brain,HeartPulse,GitFork} from 'lucide-react'
import {DVAS,SEDATIVOS,doseDva,infusaoAtiva,glasgowTotal} from '@/lib/uti'
import {doseSedo,referenciaSedo,unidadeDoseDva} from '@/lib/preparos-infusao'
import {textoStopInfusao} from '@/lib/stop-infusao'
import {previasDvaComDose,previasSedoComDose,previaSuporteVentilatorio} from './cartoes-resumo-clinico'
import {OxigenioEnfermariaP6,NeurologiaEnfermariaP6} from './suportes-enfermaria-p6'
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
    {erro?<span className="block text-red-700">Confira a vazão.</span>:dose&&<span className="mt-0.5 block font-normal p6-suporte-previa text-muted-foreground">{dose(rascunho)||'Dose depende do preparo e peso'}</span>}
  </label>
}

function CardSuporte({id,numero,titulo,icone,previa,rapido,onAbrir,children}:{
  id:2|3|4|5;numero?:number;titulo:string;icone:ReactNode;previa:ReactNode;rapido?:ReactNode;onAbrir?:()=>void;children:ReactNode
}){
  const posicao={2:50,3:60,4:70,5:80}[id]
  const idDetalhes=`leito-${numero}-topico-${id}`
  return <details id={idDetalhes} data-topico-leito="true" data-mobile-grupo="suporte"
    data-posicao-topico={posicao} data-faixa-topico="true" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)onAbrir?.()}}
    style={{'--posicao-topico':posicao} as CSSProperties}
    className="p6-suporte-expansivel w-full min-w-0 self-start rounded-lg border border-border bg-background">
    <summary className="cursor-pointer">
      <span className="flex items-center gap-2 text-sm font-extrabold text-primary">
        <span aria-hidden="true" className="inline-flex size-7 shrink-0 items-center justify-center">{icone}</span>
        <strong className="min-w-0 flex-1">{titulo}</strong>
      </span>
      <span className="p6-suporte-previa block break-words pl-9 text-xs">{previa}</span>
    </summary>
    <div className="p6-suporte-formulario min-w-0">{children}</div>
  </details>
}

export function AvaliacaoBeiraLeito({s,update,numero,hoje,bundleAtivo=false,pediatria=false,onAbrir,setor='UTI',...resto}:Props){
  const props={s,update,numero,hoje,bundleAtivo,setor,...resto}
  const enfermaria=setor==='Enfermaria'
  const titulo=enfermaria?AVALIACAO_ENFERMARIA_P6.titulo:'Suportes intensivos'
  const neuroEnfermaria=enfermaria?previaNeuroEnfermariaP6(s):null
  const dvas=enfermaria?[]:DVAS.filter(d=>infusaoAtiva(s.dva?.[d.k]))
  const sedativos=enfermaria?[]:SEDATIVOS.filter(d=>s.sedoSim&&s.sedo?.[d.k]?.on)
  const glasgow=glasgowTotal(s)
  const previaNeurologica=neuroEnfermaria
    ?[neuroEnfermaria.estado,neuroEnfermaria.neurologia].filter(Boolean).join(' · ')||'Não informado'
    :(sedativos.length
    ?[...previasSedoComDose(s),s.rass&&'RASS '+s.rass,s.bps&&'BPS '+s.bps]
    :[glasgow===null?'Glasgow não informado':'Glasgow '+glasgow+(s.glasgowVerbal==='T'?'T':'/15'),s.sedoStop&&textoStopInfusao(s,'sedo')]
  ).filter(Boolean).join(' · ')
  const dataCurta=(data?:string)=>{if(!data)return '';const iso=data.match(/^(\d{4})-(\d{2})-(\d{2})/);if(iso)return iso[3]+'/'+iso[2];const br=data.match(/^(\d{1,2})\/(\d{1,2})/);return br?br[1].padStart(2,'0')+'/'+br[2].padStart(2,'0'):''}
  const registros=s.p6Integracoes?.dispositivos?.filter(x=>!x.retirado&&x.nome?.trim())||[]
  const dispositivos=registros.map(x=>[x.nome,dataCurta(x.data)].filter(Boolean).join(' · '))
  const adicionar=(nome:string,data?:string)=>{if(!registros.some(x=>x.nome.trim().toUpperCase()===nome))dispositivos.push([nome,dataCurta(data)].filter(Boolean).join(' · '))}
  if(s.cvcSim)adicionar('CVC',s.cvcImplante)
  if(s.sngSim)adicionar('SNG',s.sngImplante)
  if(s.svdSim)adicionar('SVD',s.svdImplante)
  if(s.o2Interface==='iot')adicionar('TOT',s.viaAereaImplante)
  if(s.o2Interface==='tqt')adicionar('TQT',s.viaAereaImplante)
  return <div onClickCapture={manterAberturaAbaixoP6} aria-label={titulo} className="col-span-full mb-2 w-full min-w-0 p-1">
    <div className="grid w-full grid-cols-1 items-start gap-2">
      <SeletorCartoesP6 tipo="suportes" rotulo={titulo}/>
      <CardSuporte id={2} numero={numero} onAbrir={onAbrir} titulo={enfermaria?AVALIACAO_ENFERMARIA_P6.oxigenio:'Suporte de O₂ e ventilatório'} icone={<Wind size={18}/>}
        previa={enfermaria?previaOxigenioEnfermariaP6(s)||'Não informado':<>{s.confirmacoes?.o2||s.o2Sim||s.o2Interface==='tqt'?previaSuporteVentilatorio(s)||'Não informado':'Não confirmado'}{s.saturacaoAcima94P6&&' · Sat > 94%: '+(s.saturacaoAcima94P6==='sim'?'Sim':'Não')}{s.cabeceiraGraus&&' · Cabeceira '+s.cabeceiraGraus+'°'}</>}
        rapido={s.o2Sim&&['Cateter Nasal','MNR','tqt'].includes(s.o2Interface)&&
          <VazaoRapida nome="Fluxo de O₂" unidade="L/min" valor={s.o2Litros||''}
            confirmar={o2Litros=>update(atual=>({...atual,o2Litros}))}/>}>
        {setor==='Enfermaria'?<OxigenioEnfermariaP6 {...props}/>:<Terapias {...props} part="oxigenio" pediatria={pediatria}/>}
      </CardSuporte>
      {setor!=='Enfermaria'&&<CardSuporte id={4} numero={numero} onAbrir={onAbrir} titulo="Drogas vasoativas" icone={<HeartPulse size={18}/>} 
        previa={dvas.length?previasDvaComDose(s).join(' · '):s.dvaStop?textoStopInfusao(s,'dva'):s.confirmacoes?.dva&&!s.dvaSim?'Sem DVA':'Nenhuma DVA registrada'}
        rapido={dvas.map(d=>{
          const registro=s.dva[d.k]
          return <div key={d.k} className="mt-1 rounded border px-2 py-1">
            <VazaoRapida nome={d.n} valor={registro.vazao||''}
              dose={vazao=>{const dose=doseDva(d.k,registro.conc||'',vazao,s.peso||'');return dose===null?'':dose.toFixed(d.k==='vasopressina'?3:2)+' '+unidadeDoseDva(d.k)}}
              confirmar={vazao=>update(atual=>({...atual,dva:{...atual.dva,[d.k]:{...atual.dva[d.k],vazao}}}))}/>
          </div>
        })}>
        <Terapias {...props} part="dva" pediatria={pediatria}/>
      </CardSuporte>}
      <CardSuporte id={3} numero={numero} onAbrir={onAbrir} titulo={enfermaria?AVALIACAO_ENFERMARIA_P6.neurologia:'Sedação e avaliação neurológica'} icone={<Brain size={18}/>}
        previa={previaNeurologica}
        rapido={sedativos.map(d=>{
          const registro=s.sedo[d.k],cfg=referenciaSedo(d.k)
          return <div key={d.k} className="mt-1 rounded border px-2 py-1">
            <VazaoRapida nome={d.n} valor={registro.vazao||''}
              dose={vazao=>{const dose=doseSedo(d.k,registro.conc||'',vazao,s.peso||'');return dose===null||!cfg?'':dose.toFixed(3)+' '+cfg.unit}}
              confirmar={vazao=>update(atual=>({...atual,sedo:{...atual.sedo,[d.k]:{...atual.sedo[d.k],vazao}}}))}/>
          </div>
        })}>
        {setor==='Enfermaria'?<NeurologiaEnfermariaP6 {...props}/>:<><Terapias {...props} part="sedacao" pediatria={pediatria}/>
        {!bundleAtivo&&<CamIcu {...props}/>}</>}
      </CardSuporte>
      <CardSuporte id={5} numero={numero} onAbrir={onAbrir} titulo="Cateteres e dispositivos" icone={<GitFork size={18}/>} 
        previa={dispositivos.join(' · ')||'Nenhum dispositivo registrado'}>
        <Terapias {...props} part="dispositivos" pediatria={pediatria}/>
      </CardSuporte>
    </div>
  </div>
}

