import {emVentilacaoMecanica,sincroniaAtualVm,textoSincroniaVm,type RevisaoVmPlantaoP6} from './revisao-ventilatoria'
import type { ProtocoloGlicemicoP6 } from './protocolo-glicemico'
import type { LeitoState } from './uti'
import {orientacoesPreviaFluidos} from './revisao-fluidos'
export const ITENS_BUNDLE = [
 ['6','Dieta e hidratação'],['bundle-dor','Dor e sedação'],['bundle-tre','Despertar e TRE'],['bundle-delirium','Delirium e sono'],['9','Profilaxias'],['bundle-mobilizacao','Mobilização e ventilação mecânica'],['bundle-dispositivos','Dispositivos'],['21','Antibióticos atuais'],['bundle-atb','Revisão de antibióticos'],['bundle-glicemia','Glicemia'],['bundle-cabeceira','Cabeceira e posicionamento'],['bundle-familia','Família e comunicação'],
] as const
export type ItemBundle = typeof ITENS_BUNDLE[number][0]
export type StatusBundle = 'pendente'|'realizado'|'nao-indicado'|'contraindicado'
export type ChecagemBundle = { status:StatusBundle; observacao:string; avaliadoEm:string; profissional:string }
export type PlantaoBundle = { ventilacao?:RevisaoVmPlantaoP6; dados?:Record<string,string>; checagens?:Partial<Record<ItemBundle,ChecagemBundle>>; contatoId?:string }
export type ContatoBundle = { id:string; plantao:string; atualizadoEm:string; profissional:string; status:string; nome:string; vinculo:string; forma:string; horario:string; resumo:string; pendencias:string; motivo:string }
export type RevisaoDispositivoBundle = { funcionamento?:string; curativo?:string; acao?:string; dataReferencia?:string; intervaloDias?:string; protocolo?:string }
export type BundleUtiP6 = { glicemico?:ProtocoloGlicemicoP6; plantoes?:Record<string,PlantaoBundle>; contatos?:Record<string,ContatoBundle>; dispositivos?:Record<string,RevisaoDispositivoBundle> }
export const usaBundleUti=(setor:string)=>/^UTI(?:\s|$)/.test(setor)
export function numeroBundle(v:unknown){const s=String(v??'').trim().replace(',','.');return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)?Number(s):NaN}
function dataValida(s:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const t=Date.parse(s+'T12:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t:null}
export function prazoDispositivo(dataImplante:string,meta:RevisaoDispositivoBundle,hoje:string){
 const implante=dataValida(dataImplante),base=dataValida(meta.dataReferencia||dataImplante),agora=dataValida(hoje),dias=numeroBundle(meta.intervaloDias)
 if(implante===null||base===null||agora===null||implante>agora||base<implante||!Number.isInteger(dias)||dias<=0||dias>365||!meta.acao||!meta.protocolo?.trim())return null
 const data=new Date(base+dias*86400000).toISOString().slice(0,10),restam=Math.round((base+dias*86400000-agora)/86400000)
 return {data,restam,texto:restam<0?`${meta.acao}: revisar atraso de ${-restam} dia(s)`:restam===0?`${meta.acao}: previsto para hoje`:`${meta.acao}: em ${restam} dia(s)`}
}
export function calcularInsulina(peso:string,doseKgHora:string,concentracao:string){
 const p=numeroBundle(peso),d=numeroBundle(doseKgHora),c=numeroBundle(concentracao)
 return p>0&&d>0&&c>0?{unidadesHora:p*d,mlHora:p*d/c}:null
}
export function volumeGlicose(gramas:string,concentracaoPercentual:string){const g=numeroBundle(gramas),c=numeroBundle(concentracaoPercentual);return g>0&&c>0&&c<=50?g*100/c:null}
export function resumoGlicemia(s:LeitoState){
 const ext=s as LeitoState&{glicemiaMin?:string;glicemiaMax?:string}
 const snap=[...(s.p6ControlesHistorico||[])].sort((a,b)=>(b.criadoEm||0)-(a.criadoEm||0)||b.data.localeCompare(a.data))[0]
 const leituras=(snap?.glicemiaAfericoes||[]).map(x=>({valor:numeroBundle(x.valor),hora:x.hora||'',data:snap?.data||''})).filter(x=>x.valor>0)
 const ordenadas=leituras.slice().sort((a,b)=>a.hora.localeCompare(b.hora))
 const min=numeroBundle(ext.glicemiaMin),max=numeroBundle(ext.glicemiaMax)
 return {min:min>0?min:leituras.length?Math.min(...leituras.map(x=>x.valor)):null,max:max>0?max:leituras.length?Math.max(...leituras.map(x=>x.valor)):null,ultima:ordenadas.at(-1)||null}
}
export const dorSedacaoNaoAplicavel=(s:LeitoState)=>s.escalaNeuroP6==='glasgow'&&!s.sedoSim
export const camIcuNaoAvaliavel=(s:LeitoState)=>s.escalaNeuroP6!=='glasgow'&&['-4','-5'].includes(String(s.rass||'').trim())
export const treNaoAplicavel=(s:LeitoState)=>!(s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'&&s.vmAcoplado))
export function pendenciasBundle(s:LeitoState,chave:string){
 const plantao=s.bundleUtiP6?.plantoes?.[chave],x=s.p6Integracoes||{},dados=plantao?.dados||{}
 return ITENS_BUNDLE.filter(([id])=>{
  const c=plantao?.checagens?.[id]
  if(id==='bundle-tre'&&treNaoAplicavel(s)||id==='bundle-dor'&&dorSedacaoNaoAplicavel(s))return false
  if(!c||c.status==='pendente')return true
  if(c.status!=='realizado')return !(c.observacao||'').trim()
  if(id==='6')return !dados.dietaTolerancia||['Não tolerada','Interrompida'].includes(dados.dietaTolerancia)&&!dados.dietaMotivo?.trim()
  if(id==='bundle-dor')return !x.rassMeta||['-4','-5'].includes(x.rassMeta)&&!x.indicacaoProfunda?.trim()
  if(id==='bundle-tre')return s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'&&s.vmAcoplado)&&(!x.tre||x.tre==='Pendente'||x.tre==='Realizado'&&(!x.resultadoTre||!x.viaAereaPosTre)||x.tre==='Não elegível'&&!dados.treMotivo?.trim())||x.tre==='Realizado'&&(!x.resultadoTre||!x.viaAereaPosTre)
  if(id==='bundle-delirium')return !camIcuNaoAvaliavel(s)&&!(s.camIcu||[]).some(r=>chave.startsWith(r.data)&&chave.endsWith(r.turno))
  if(id==='bundle-dispositivos')return dispositivosLegadosBundle(s).length>0||(x.dispositivos||[]).some(r=>!r.retirado&&!r.revisao)
  if(id==='21')return !s.confirmacoes?.atb
  if(id==='bundle-atb')return !!s.atbSim&&(s.atbs||[]).filter(a=>a.nome).some((a,i)=>{const r=x.atbRevisoes?.[a.nome+'-'+a.data+'-'+i];return !r?.conduta||!r.renal||r.renal==='Pendente'})
  if(id==='bundle-cabeceira')return !s.cabeceiraGraus||!dados.cabeceiraAlvo||!dados.cabeceiraMotivo
  if(id==='bundle-mobilizacao')return !dados.imsAtual||!dados.imsAlvo||(emVentilacaoMecanica(s)&&!plantao?.ventilacao?.historico?.length)
  if(id==='bundle-familia'){const f=s.bundleUtiP6?.contatos?.[plantao?.contatoId||''];return !f?.status||f.status==='Pendente'||f.status==='Realizada'&&(!f.nome.trim()||!f.forma||!f.horario||!f.resumo.trim())||['Tentativa sem sucesso','Não se aplica'].includes(f.status)&&!f.motivo.trim()}
  return false
 }).map(([,nome])=>nome)
}


/** Compact previews from recorded information only; never mark a shift as checked. */
export function previasBundleUti(s:LeitoState,chave:string):Partial<Record<ItemBundle,string[]>>{
 const plantao=s.bundleUtiP6?.plantoes?.[chave],dados=plantao?.dados||{},x=s.p6Integracoes||{}
 const clean=(v:unknown)=>String(v??'').trim()
 const list=(v:(string|undefined)[])=>v.filter((t):t is string=>!!t?.trim())
 const date=(v?:string)=>clean(v).replace(/^(\d{4})-(\d{2})-(\d{2}).*$/,'$3/$2').replace(/^(\d{1,2})[/.](\d{1,2})[/.]\d{4}$/,'$1/$2')
 const dieta=clean(s.dietaVia)?['Dieta: '+clean(s.dietaVia),clean(s.dietaTipo),clean(s.dietaVazao)?clean(s.dietaVazao)+' mL/h':''].filter(Boolean).join(' · '):''
 const ven=(sol?:string,vol?:string,vaz?:string)=>clean(sol)||clean(vol)||clean(vaz)?['Hidratação EV',clean(sol),clean(vol)?clean(vol)+' mL/24h':clean(vaz)?clean(vaz)+' mL/h':''].filter(Boolean).join(' · '):''
 const oral=(sol?:string,dose?:string,intervalo?:string)=>clean(sol)||clean(dose)||clean(intervalo)?['Hidratação oral/gavagem',clean(sol),clean(dose)?clean(dose)+' mL':'',clean(intervalo)?'a cada '+clean(intervalo)+'h':''].filter(Boolean).join(' · '):''
 const hidr=s.hidroVia==='ambas'?[ven(s.hidroVenosaSol,s.hidroVenosaVol,s.hidroVenosaMlH),oral(s.hidroOralSol,s.hidroOralDoseMl,s.hidroOralIntervaloH)]:
  s.hidroVia==='venosa'?[ven(s.hidroSol,s.hidroVol,s.hidroMlH)]:
  s.hidroVia==='oral_gavagem'?[oral(s.hidroSol,s.hidroDoseMl,s.hidroIntervaloH)]:[]
 const sedNome:Record<string,string>={propofol:'Propofol',midazolam:'Midazolam',fentanil:'Fentanil',precedex:'Precedex',ketamina:'Cetamina',morfina:'Morfina',dipirona:'Dipirona',tramadol:'Tramadol'}
 const sed=Object.entries(s.sedo||{}).filter(([,v])=>v?.on).map(([k])=>sedNome[k]||k)
 const revisao=clean(x.revisaoSedacao)
 const cam=(s.camIcu||[]).filter(c=>c.data===chave.split(':')[0]&&c.turno===chave.split(':').slice(1).join(':')&&c.resultado!=='Pendente').at(-1)
 const dispositivos=[...(x.dispositivos||[]).filter(d=>!d.retirado&&!!d.nome?.trim()),...dispositivosLegadosBundle(s)]
 const dispositPreview=[...new Set(dispositivos.map(d=>[clean(d.nome),date(d.data)].filter(Boolean).join(' · ')).filter(Boolean))]
 const glic=resumoGlicemia(s)
 const valorGlic=clean(dados.glicemiaAtual)||clean(glic.ultima?.valor)||clean((s as LeitoState&{glicemiaValor?:string}).glicemiaValor)
 const sessaoG=s.bundleUtiP6?.glicemico?.sessoes?.[s.bundleUtiP6?.glicemico?.sessaoAtiva||'']
 const sessaoAtiva=!!sessaoG&&!sessaoG.encerradaEm&&Object.keys(sessaoG.registros||{}).length>0
 const contato=s.bundleUtiP6?.contatos?.[plantao?.contatoId||'']
 const familia=contato?.status&&contato.status!=='Pendente'?[clean(contato.status)==='Realizada'?'Comunicação realizada':clean(contato.status),clean(contato.forma),clean(contato.horario)].filter(Boolean).join(' · '):''
 return {
  '6':list([dieta,...hidr,...orientacoesPreviaFluidos(dados,s,chave.split(':')[0]),clean(dados.dietaTolerancia)?'Tolerância: '+dados.dietaTolerancia:'']),
  'bundle-dor':dorSedacaoNaoAplicavel(s)?['Meta RASS não se aplica']:list([...sed,clean(s.bps)?'BPS '+s.bps:'',revisao?(revisao==='Manter'?'Sedação: manter':revisao==='Reduzir'?'Sedação: reduzir':revisao==='Avaliar troca'?'Avaliar troca':revisao):'']),
  'bundle-tre':list([!(s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'&&s.vmAcoplado))?'Não avaliável — sem VMI':'',s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'&&s.vmAcoplado)&&x.despertar==='Realizado'?'Despertar realizado':'',x.tre==='Realizado'?['TRE realizado',clean(x.resultadoTre),clean(x.viaAereaPosTre)].filter(Boolean).join(' · '):'']),
  'bundle-delirium':camIcuNaoAvaliavel(s)?['CAM-ICU não avaliável']:cam?.resultado?['CAM-ICU '+cam.resultado]:[],
  '9':[],
  'bundle-mobilizacao':list([clean(dados.imsAtual)?'IMS atual '+dados.imsAtual:'',clean(dados.imsAlvo)?'IMS alvo '+dados.imsAlvo:'',emVentilacaoMecanica(s)?textoSincroniaVm(sincroniaAtualVm(s)):'Ventilação mecânica não avaliável',clean(dados.mobilizacaoEvolucao)]),
  'bundle-dispositivos':dispositPreview,
  '21':s.atbSim?(s.atbs||[]).filter(a=>a.nome?.trim()).map(a=>[clean(a.nome).split(' — ')[0],clean(a.data)?'D1 '+date(a.data):''].filter(Boolean).join(' · ')):[],
  'bundle-atb':[],
  'bundle-glicemia':list([numeroBundle(valorGlic)>0?'Glicemia '+valorGlic+' mg/dL':'',sessaoAtiva?'Protocolo glicêmico em uso':clean(dados.protocoloInsulina)?'Protocolo definido':'']),
  'bundle-cabeceira':list([clean(s.cabeceiraGraus)?'Cabeceira '+s.cabeceiraGraus+'°':'',clean(dados.cabeceiraAlvo)?'Alvo '+dados.cabeceiraAlvo+'°':'']),
  'bundle-familia':familia?[familia]:[]
 }
}

export function dispositivosLegadosBundle(s:LeitoState){
 const integrados=s.p6Integracoes?.dispositivos||[]
 const candidatos=[s.cvcSim?{nome:'CVC',data:s.cvcImplante,local:s.cvcTxt}:null,s.svdSim?{nome:'SVD',data:s.svdImplante,local:''}:null,s.sngSim?{nome:'SNG',data:s.sngImplante,local:''}:null]
 return candidatos.filter((r):r is {nome:string;data:string;local:string}=>!!r).filter(r=>!integrados.some(d=>!d.retirado&&d.nome.toUpperCase()===r.nome))
}

/** A disclosure level follows the nearest owning details, across layout wrappers. */
export function sincronizarAcordeaoBundle(raiz:HTMLElement,atual:HTMLDetailsElement){
 if(!raiz.contains(atual))return
 const fechar=(el:HTMLDetailsElement)=>{
  el.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(filho=>{filho.open=false})
  el.open=false
 }
 if(!atual.open){atual.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(fechar);return}
 const dono=(el:HTMLDetailsElement)=>{
  const pai=el.parentElement?.closest('details')
  return pai&&raiz.contains(pai)?pai:null
 }
 const pai=dono(atual)
 raiz.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(irmao=>{
  if(irmao!==atual&&dono(irmao)===pai)fechar(irmao)
 })
}

/** Native capture is necessary: toggle does not bubble from details. */
export function observarAcordeaoBundle(raiz:HTMLElement){
 const alternou=(evento:Event)=>{
  if(evento.target instanceof HTMLDetailsElement)sincronizarAcordeaoBundle(raiz,evento.target)
 }
 raiz.addEventListener('toggle',alternou,true)
 return ()=>raiz.removeEventListener('toggle',alternou,true)
}
