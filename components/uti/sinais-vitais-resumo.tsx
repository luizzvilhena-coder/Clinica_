import {rotuloPressaoArterialP6} from '@/lib/classificacao-vitais-p6'
import {gruposUti2} from '@/lib/setores-p6'
import type {LeitoState} from '@/lib/uti'
import {previaGlicemiaAtualP6,resumoIntegradoGlicemiaP6} from '@/lib/revisao-glicemia-p6'
import {dispositivoComDebitoP6,medidaControleP6,rotuloDispositivoControleP6} from '@/lib/controles-dispositivos-p6'
const texto=(v:unknown)=>String(v??'').trim()
const data=(v:unknown)=>texto(v).replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1')
export function resumoUtiP6(setor:string){
 return setor==='UTI'||setor==='UTI 2'||gruposUti2.some(grupo=>grupo.setor===setor)
}
export function SinaisVitaisResumo({s,pediatria=false,setor='UTI'}:{s:LeitoState;pediatria?:boolean;setor?:string}){
 const uti=resumoUtiP6(setor)
 const v=s as LeitoState&{fcMin?:string;fcMax?:string;tempMin?:string;tempMax?:string}
 const glic=previaGlicemiaAtualP6(s)
 const afericoes=resumoIntegradoGlicemiaP6(s).registros
 const numero=(x:unknown)=>texto(x)&&Number.isFinite(Number(texto(x).replace(',','.')))?texto(x):''
 const fc=(s.fcAfericoes||[]).filter(Number.isFinite)
 const minimo=numero(v.fcMin)||(fc.length?String(Math.min(...fc)):''),maximo=numero(v.fcMax)||(fc.length?String(Math.max(...fc)):'')
 const paMin=s.pasMin&&s.padMin?s.pasMin+'/'+s.padMin:'',paMax=s.pasMax&&s.padMax?s.pasMax+'/'+s.padMax:''
 const linhas=[
  {id:'fc',nome:'Frequência cardíaca',valor:texto(s.fc),min:minimo,max:maximo,unidade:'bpm'},
  {id:'pa',nome:'Pressão arterial',valor:rotuloPressaoArterialP6(s.pa),min:paMin,max:paMax,unidade:'mmHg'},
  {id:'spo2',nome:'SpO₂',valor:texto(s.spo2Status),min:numero(s.spo2Min),max:numero(s.spo2Max),unidade:'%',atual:numero(s.spo2)},
  {id:'temp',nome:'Temperatura',valor:texto(s.tempStatus).replace(/^Febre$/, 'Febril')||(s.febreSim?'Febril':s.hipotermiaSim?'Hipotermia':''),min:numero(v.tempMin),max:numero(v.tempMax),unidade:'°C',atual:numero(s.temp)},
  {id:'gc',nome:'Glicemia',valor:pediatria?texto(s.glicemia):glic.status,min:'',max:'',unidade:'mg/dL',atual:afericoes.length?'':pediatria?numero(s.glicemiaValor):glic.valor===null?'':String(glic.valor)},
 ]
 const du=texto(s.svdDebito)?`${s.svdDebito} mL${s.p6Integracoes?.diureseHoras?' / '+s.p6Integracoes.diureseHoras+'h':''}`:s.diureseSemSvd==='anurico'?'Anúrico':s.diureseSemSvd==='fralda'?'Em fralda':''
 const bh=texto(s.balanco),bhNumero=Number(bh.replace(',','.'))
 const hd=s.hdSim?[(texto(s.hdTxt)?s.hdTxt+(numero(s.hdTxt)?' mL':''):'Em hemodiálise'),data(s.p6Integracoes?.hdData)].filter(Boolean).join(' · '):s.confirmacoes?.hd?'Não':''
 const evac=s.evac==='sim'?['Sim',texto(s.evacAspecto)].filter(Boolean).join(', '):s.evac==='nao'?'Não'+(s.evacUltima?' / última '+data(s.evacUltima):''):''
 const dispositivos=(s.p6Integracoes?.dispositivos||[]).filter(d=>!d.retirado&&dispositivoComDebitoP6(d.nome))
 return <dl className="p6-sinais-resumo grid grid-cols-2 gap-x-3" data-setor={setor} data-p6-sinais-uti={uti||undefined} aria-label="Sinais vitais resumidos">
 {linhas.map(l=><div className="p6-sinal-resumo col-span-2" key={l.id} data-sinal={l.id}>
  <dt>{l.nome}</dt>
  <dd className="p6-sinal-valor">
   {!l.valor&&!l.min&&!l.max&&!l.atual&&!(l.id==='gc'&&afericoes.length>0)&&<span>—</span>}
   {l.valor&&<span>{l.valor}</span>}
   {l.atual&&!l.min&&!l.max&&<span>{l.atual} {l.unidade}</span>}
   {(l.min||l.max)&&<span className="p6-sinal-extremos">
    {l.min&&<span className="p6-sinal-min" aria-label="Valor mínimo">↓ {l.min} <small>{l.unidade}</small></span>}
    {l.max&&<span className="p6-sinal-max" aria-label="Valor máximo">↑ {l.max} <small>{l.unidade}</small></span>}
   </span>}
   {l.id==='gc'&&afericoes.length>0&&<span className="p6-glicemias-resumo">{afericoes.map(a=>a.hora+' '+a.valor).join(' / ')} mg/dL</span>}
  </dd>
 </div>)}
 {([['du','Diurese',du],['bh','Balanço hídrico',bh?(Number.isFinite(bhNumero)&&bhNumero>0&&!bh.startsWith('+')?'+':'')+bh+' mL':''],['hd','Hemodiálise',hd],['evac','Evacuações',evac]] as const).filter(([id])=>uti||id==='hd').map(([id,nome,valor])=><div className="p6-sinal-resumo col-span-2" key={id} data-sinal={id}><dt>{nome}</dt><dd>{valor||"—"}</dd></div>)}
 {dispositivos.length>0&&<div className="p6-resumo-debitos-dispositivos col-span-2">
  {dispositivos.map(d=>{
   const volume=medidaControleP6(d.debito)
   const horas=medidaControleP6(d.debitoHoras,Number.MIN_VALUE)
   return <div className="p6-sinal-resumo" key={d.id} data-sinal="dispositivo">
    <dt>{rotuloDispositivoControleP6(d.nome,d.local)}</dt>
    <dd>{volume?volume+' mL'+(horas?' em '+horas+' h':''):'—'}</dd>
   </div>
  })}
 </div>}
 </dl>
}
