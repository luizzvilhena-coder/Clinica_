import {AVALIACAO_ENFERMARIA_P6,previaNeuroEnfermariaP6,previaOxigenioEnfermariaP6} from '@/lib/avaliacao-enfermaria-p6'
import {Settings} from 'lucide-react'
import {CartaoRecolhivelResumoP6} from './cartao-recolhivel-resumo-p6'
import {sincroniaAtualVm,textoSincroniaVm} from '@/lib/revisao-ventilatoria'
import {textoStopInfusao} from '@/lib/stop-infusao'
import {escalaNeurologica} from '@/lib/escala-neurologica'
import { DVAS, SEDATIVOS, glasgowTotal, infusaoAtiva, doseDva, type LeitoState } from '@/lib/uti'
import { doseSedo, unidadeDoseDva, referenciaSedo } from '@/lib/preparos-infusao'
import { previaGasometria } from '@/lib/previas-clinicas'

export function ResumoGasometria({ s, className }: { s: LeitoState; className?: string }) {
  const previa = previaGasometria(s)
  if (!previa) return null
  return <section aria-label="Gasometria" className={className}>
    <h3 className="text-sm font-extrabold">Gasometria</h3>
    <p className="mt-0.5 break-words text-[13px] leading-snug tabular-nums">{previa}</p>
  </section>
}

// Uma única apresentação para o resumo lateral, o resumo dos leitos e as prévias.
function textoInfusao(nome:string,vazao?:string,dose?:string){
 const valor=vazao?.trim()
 return [nome,dose,valor?'('+(/^[0-9]+(?:[.,][0-9]+)?$/.test(valor)?valor+' mL/h':valor)+')':''].filter(Boolean).join(' · ')
}
export function previasDvaComDose(s:LeitoState){
 if(!s.dvaSim)return s.confirmacoes?.dva?['Sem drogas vasoativas']:s.dvaStop?[textoStopInfusao(s,'dva')]:[]
 return DVAS.filter(droga=>infusaoAtiva(s.dva?.[droga.k])).map(droga=>{
  const registro=s.dva[droga.k]
  const dose=doseDva(droga.k,registro.conc||'',registro.vazao||'',s.peso||'')
  const calculada=dose!==null&&Number.isFinite(dose)?dose.toFixed(droga.k==='vasopressina'?3:2).replace('.',',')+' '+unidadeDoseDva(droga.k):undefined
  return textoInfusao(droga.n,registro.vazao,calculada)
 })
}
export function previasSedoComDose(s:LeitoState){
 if(!s.sedoSim)return s.confirmacoes?.sedo?['Sem sedação e analgesia']:s.sedoStop?[textoStopInfusao(s,'sedo')]:[]
 return SEDATIVOS.filter(droga=>s.sedo?.[droga.k]?.on).map(droga=>{
  const registro=s.sedo[droga.k],cfg=referenciaSedo(droga.k)
  const dose=doseSedo(droga.k,registro.conc||'',registro.vazao||'',s.peso||'')
  const calculada=cfg&&dose!==null&&Number.isFinite(dose)?dose.toFixed(3).replace('.',',')+' '+cfg.unit:undefined
  return textoInfusao(droga.n,registro.vazao,calculada)
 })
}
type ParametrosVM=NonNullable<LeitoState['vmParametrosP6']>
function listarParametrosVM(parametros?:ParametrosVM){
 const campos:[keyof ParametrosVM,string,string][]=[
  ['fio2','FiO₂','%'],['peep','PEEP','cmH₂O'],['pressaoSuporte','PS','cmH₂O'],
  ['pressaoInspiratoria','Pinsp','cmH₂O'],['frequencia','FR','irpm'],
  ['volumeCorrente','VC','mL'],['volumeMinuto','VM','L/min'],
  ['pressaoPico','PIP','cmH₂O'],['pressaoPlato','Pplat','cmH₂O'],['relacaoIE','I:E','']
 ]
 return campos.flatMap(([chave,rotulo,unidade])=>{
  const valor=String(parametros?.[chave]??'').trim()
  return valor?[rotulo+' '+valor+(unidade&&!valor.endsWith(unidade)?(unidade==='%'?'':' ')+unidade:'')]:[]
 })
}
export function previaSuporteVentilatorio(s:LeitoState){
 const via=s.o2Interface==='iot'?'IOT':s.o2Interface==='tqt'?'TQT':s.o2Interface
 if(!s.o2Sim)return [s.o2Interface==='tqt'?'TQT':'',s.confirmacoes?.o2||s.o2Interface==='tqt'?'Ar ambiente':''].filter(Boolean).join(' · ')
 const vm=s.o2Interface==='iot'||(s.o2Interface==='tqt'&&s.vmAcoplado)
 if(!vm)return [via||'O₂ suplementar',s.o2Litros?.trim()&&s.o2Litros+' L/min',s.o2FiO2?.trim()&&'FiO₂ '+s.o2FiO2.replace(/%$/,'')+'%'].filter(Boolean).join(' · ')
 const atuais=listarParametrosVM(s.vmParametrosP6)
 const ultimo=(s.vmHistoricoP6||[]).slice().sort((a,b)=>(b.criadoEm??Date.parse(b.data))-(a.criadoEm??Date.parse(a.data)))[0]
 // Nunca misturar parâmetros de duas configurações ou apresentar histórico como atual.
 if(!atuais.length&&!s.vmParams?.trim()&&ultimo){
  const data=ultimo.data?.slice(0,10).split('-').reverse().join('/')
  return [via,'VM','Último registro salvo '+[data,ultimo.hora].filter(Boolean).join(' '),ultimo.modo,...listarParametrosVM(ultimo.parametros),ultimo.observacoes,ultimo.sincronia?textoSincroniaVm(ultimo.sincronia):''].filter(Boolean).join(' · ')
 }
 return [via,'VM',s.vmModo,...atuais,s.vmSincronico||s.vmAssincronico?textoSincroniaVm(sincroniaAtualVm(s)):'',s.vmParams?.trim()].filter(Boolean).join(' · ')
}

function itensAvaliacao(s:LeitoState,enfermaria:boolean){
  if(enfermaria){
    const {estado,neurologia}=previaNeuroEnfermariaP6(s)
    return [
      [AVALIACAO_ENFERMARIA_P6.oxigenio,previaOxigenioEnfermariaP6(s)],
      ['Estado geral',estado],
      ['Avaliação neurológica',neurologia],
    ]
  }
  const oxigenio=previaSuporteVentilatorio(s)
  const drogas=previasDvaComDose(s)
  const sedativos=previasSedoComDose(s)
  const glasgow = glasgowTotal(s)
  const neurologia = [
    ...sedativos,
    !sedativos.length && !s.sedoSim && s.sedoStop && textoStopInfusao(s,'sedo'),
    escalaNeurologica(s)==='rass' && s.rass && 'RASS ' + s.rass,
    escalaNeurologica(s)==='glasgow' && glasgow !== null && 'Glasgow ' + glasgow + (s.glasgowVerbal === 'T' ? 'T' : '/15'),
  ].filter(Boolean).join(' · ')
  return [
    ['Suporte de O₂ e ventilatório', oxigenio],
    ['Drogas vasoativas', drogas.join(' · ') || (s.dvaStop ? textoStopInfusao(s,'dva') : s.confirmacoes?.dva && !s.dvaSim ? 'Sem DVA' : '')],
    ['Sedação e avaliação neurológica', neurologia],
  ]
}

export function ResumoSuportes({ s, compacto=false,onEditar,somenteLeitura=false,setor='UTI' }: { s: LeitoState; compacto?: boolean;onEditar?:()=>void;somenteLeitura?:boolean;setor?:string }) {
  const enfermaria=setor==='Enfermaria'
  const titulo=enfermaria?AVALIACAO_ENFERMARIA_P6.titulo:'Suportes intensivos'
  const registrados = s.p6Integracoes?.dispositivos || []
  const nomesRegistrados = new Set(registrados.map(item => item.nome?.trim().toLowerCase()))
  const dispositivos = [...new Set([
    ...registrados.filter(item => !item.retirado).map(item => item.nome?.trim()),
    ...[
      s.cvcSim && 'CVC', s.sngSim && 'SNG', s.svdSim && 'SVD',
      s.o2Sim && s.o2Interface === 'iot' && 'TOT', s.o2Interface === 'tqt' && 'TQT',
      ...(s.drenoSim ? s.drenos || [] : []),
      ...(s.outrosDispositivosSim ? s.outrosDispositivos || [] : []),
    ].filter(nome => typeof nome === 'string' && !nomesRegistrados.has(nome.trim().toLowerCase())),
  ].filter(Boolean))]
  const itens=[...itensAvaliacao(s,enfermaria),['Cateteres e dispositivos',dispositivos.join(' · ')]]
  const lista=
    <dl className="p6-suportes-lista">
      {itens.map(([rotulo, valor]) => <div key={rotulo} className="p6-suporte-item">
        <dt className="p6-suporte-rotulo text-sm font-extrabold leading-snug">{rotulo}</dt>
        <dd className="p6-suporte-dados break-words text-[12px] font-normal leading-snug">{valor || '—'}</dd>
      </div>)}
    </dl>
  if(compacto)return <CartaoRecolhivelResumoP6 titulo={titulo} setor={setor} onEditar={onEditar} somenteLeitura={somenteLeitura} classeCorpo="p6-suportes-intensivos">{lista}</CartaoRecolhivelResumoP6>
  return <section aria-label={titulo} className="p6-suportes-intensivos shrink-0 rounded-md border bg-background p-2">
    <div className="p6-suportes-cabecalho"><h3 className="text-sm font-extrabold">{titulo}</h3>{onEditar&&<button type="button" className="p6-resumo-editar" aria-label={'Editar '+titulo.toLowerCase()+' no resumo'} disabled={somenteLeitura} onClick={onEditar} data-p6-engrenagem title={'Editar '+titulo.toLowerCase()} data-p6-acao="editar-icone"><Settings aria-hidden="true" strokeWidth={2}/></button>}</div>
    {lista}
  </section>
}

export function PreviasCompactas({ itens }: { itens: { label: string }[] }) {
  if (!itens.length) return null
  return <span data-p6-previa-copiavel className="p6-previa-compacta">
    {itens.map((item, i) => {const profilaxia=item.label.match(/^(TEV|LAMG) ([+×X])$/);return <span key={i}>{profilaxia?<>{profilaxia[1]} <span data-p6-profilaxia-sinal={profilaxia[2]==='+'?'sim':'nao'}>{profilaxia[2]}</span></>:item.label}</span>})}
  </span>
}

