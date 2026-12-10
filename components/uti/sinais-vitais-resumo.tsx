import type {LeitoState} from '@/lib/uti'
import {previaGlicemiaAtualP6} from '@/lib/revisao-glicemia-p6'
import {dispositivoComDebitoP6,medidaControleP6,rotuloDispositivoControleP6} from '@/lib/controles-dispositivos-p6'
const texto=(v:unknown)=>String(v??'').trim()
const data=(v:unknown)=>texto(v).replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1')
export function SinaisVitaisResumo({s,pediatria=false,setor='UTI'}:{s:LeitoState;pediatria?:boolean;setor?:string}){
 const v=s as LeitoState&{fcMin?:string;fcMax?:string;tempMin?:string;tempMax?:string}
 const glic=previaGlicemiaAtualP6(s)
 const numero=(x:unknown)=>texto(x)&&Number.isFinite(Number(texto(x).replace(',','.')))?texto(x):''
 const fc=(s.fcAfericoes||[]).filter(Number.isFinite)
 const minimo=numero(v.fcMin)||(fc.length?String(Math.min(...fc)):''),maximo=numero(v.fcMax)||(fc.length?String(Math.max(...fc)):'')
 const paMin=s.pasMin&&s.padMin?s.pasMin+'/'+s.padMin:'',paMax=s.pasMax&&s.padMax?s.pasMax+'/'+s.padMax:''
 const linhas=[
  {id:'fc',nome:'FC',valor:texto(s.fc),min:minimo,max:maximo,unidade:'bpm'},
  {id:'pa',nome:'PA',valor:texto(s.pa),min:paMin,max:paMax,unidade:'mmHg'},
  {id:'spo2',nome:'SpO₂',valor:[texto(s.spo2)?texto(s.spo2)+'%':'',s.spo2Status].filter(Boolean).join(' · '),min:numero(s.spo2Min),max:numero(s.spo2Max),unidade:'%'},
  {id:'temp',nome:'T ax',valor:texto(s.temp),min:numero(v.tempMin),max:numero(v.tempMax),unidade:'°C'},
  {id:'gc',nome:'GC',valor:pediatria?texto(s.glicemia):glic.status,min:glic.min===null?'':String(glic.min),max:glic.max===null?'':String(glic.max),unidade:'mg/dL',atual:pediatria?numero(s.glicemiaValor):glic.valor===null?'':String(glic.valor)},
 ]
 const du=texto(s.svdDebito)?`${s.svdDebito} mL${s.p6Integracoes?.diureseHoras?' / '+s.p6Integracoes.diureseHoras+'h':''}`:s.diureseSemSvd==='anurico'?'Anúrico':s.diureseSemSvd==='fralda'?'Em fralda':''
 const bh=texto(s.balanco),bhNumero=Number(bh.replace(',','.'))
 const hd=s.hdSim?[(texto(s.hdTxt)?s.hdTxt+(numero(s.hdTxt)?' mL':''):'Em hemodiálise'),data(s.p6Integracoes?.hdData)].filter(Boolean).join(' · '):s.confirmacoes?.hd?'Não':''
 const evac=s.evac==='sim'?['Sim',texto(s.evacAspecto)].filter(Boolean).join(', '):s.evac==='nao'?'Não'+(s.evacUltima?' / última '+data(s.evacUltima):''):''
 const dispositivos=(s.p6Integracoes?.dispositivos||[]).filter(d=>!d.retirado&&dispositivoComDebitoP6(d.nome))
 return <dl className="p6-sinais-resumo grid grid-cols-2 gap-x-3" aria-label="Sinais vitais resumidos">
 {linhas.filter(l=>l.valor||l.min||l.max||l.atual).map(l=><div className="p6-sinal-resumo col-span-2" key={l.id} data-sinal={l.id}><dt>{l.nome}</dt><dd><span>{l.valor}{l.atual&&!l.min&&!l.max?(l.valor?' · ':'')+l.atual+' '+l.unidade:''}</span>{(l.min||l.max)&&<div className="p6-sinal-extremos">{l.min&&<span className="p6-sinal-min">↓ mín. {l.min} <small>{l.unidade}</small></span>}{l.max&&<span className="p6-sinal-max">↑ máx. {l.max} <small>{l.unidade}</small></span>}</div>}</dd></div>)}
 {([['du','DU',du],['bh','BH',bh?(Number.isFinite(bhNumero)&&bhNumero>0&&!bh.startsWith('+')?'+':'')+bh+' mL':''],['hd','HD',hd],['evac','Evac',evac]] as const).filter(([id, ,valor])=>valor&&(setor!=='Enfermaria'||id!=='du'&&id!=='evac')).map(([id,nome,valor])=><div className={'p6-sinal-resumo '+(setor!=='Enfermaria'&&du&&bh&&(id==='du'||id==='bh')?'col-span-1':'col-span-2')} key={id} data-sinal={id}><dt>{nome}</dt><dd>{valor}</dd></div>)}
 {dispositivos.length>0&&<div className="p6-resumo-debitos-dispositivos col-span-2">
  {dispositivos.map(d=>{
   const volume=medidaControleP6(d.debito)
   const horas=medidaControleP6(d.debitoHoras,Number.MIN_VALUE)
   return <div className="p6-sinal-resumo" key={d.id} data-sinal="dispositivo">
    <dt>{rotuloDispositivoControleP6(d.nome,d.local)}</dt>
    <dd>{volume?volume+' mL'+(horas?' em '+horas+' h':''):'Débito não informado'+(horas?' · '+horas+' h':'')}</dd>
   </div>
  })}
 </div>}
 </dl>
}
