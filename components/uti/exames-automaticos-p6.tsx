'use client'
import {useEffect,useRef,useState} from 'react'
import {filaExamesAbaP6} from '@/lib/consultas-exames-cliente-p6'
import {consultaPedeRetomadaP6} from '@/lib/continuidade-exames-p6'
import {rotuloUnidadeLaboratorioP6} from '@/lib/unidade-consulta-laboratorio-p6'
import {ultimaDataResultadoLaboratorioP6} from '@/lib/datas-disponiveis-laboratorio-p6'
import {CNES_MACEDO_P6} from '@/lib/hospitais-documentos-p6'
import {identidadePortal,pacienteValido,unidadePlantao} from '@/lib/portal-imagem'
import type {ConsultaAutomaticaP6,TipoPortalP6,DadosExamesP6} from '@/lib/exames-automaticos-p6'
import {rotaSetor} from '@/lib/setores-p6'
import type {SectionProps} from './types'
const rotulos:Record<ConsultaAutomaticaP6['estado'],string>={fila:'Aguardando consulta',consultando:'Consultando o portal',atualizado:'Resultados atualizados',parcial:'Retomando consulta automaticamente',identificacao:'Conferir identificação',erro:'Nova tentativa programada',pendente:'Aguardando liberação no laboratório','sem-exames':'Sem resultados disponíveis'}
type Alvo=Pick<SectionProps,'s'|'numero'|'setor'|'hospital'>
export function CulturasGuamaP6(props:Alvo){
 const painel=useRef<HTMLDivElement>(null),[aberto,setAberto]=useState(false)
 const unidade=unidadePlantao(props.hospital||''),identidade=identidadePortal(props.s)
 const anterior=(props.s as DadosExamesP6).examesAutomaticosP6?.laboratorio
 const atual=anterior?.identidade===identidade&&anterior.unidade===unidade?anterior:undefined
 const guama=unidade==='2694778'||unidade==='2337339'&&atual?.unidadeConsultada==='2694778'
 useEffect(()=>{
  if(!guama)return
  const caixa=painel.current?.closest('details')
  const acompanhar=()=>setAberto(!caixa||caixa.open)
  acompanhar()
  caixa?.addEventListener('toggle',acompanhar)
  return ()=>caixa?.removeEventListener('toggle',acompanhar)
 },[guama])
 if(!guama)return null
 return <div ref={painel}>{aberto&&<ExamesAutomaticosP6 {...props} tipo="laboratorio" culturas inicial={atual}
  key={JSON.stringify([props.setor,props.numero,identidade,unidade])}/>}</div>
}
export function ExamesAutomaticosP6({s,numero,setor='UTI',hospital,tipo,culturas=false,inicial}:Alvo&{tipo:TipoPortalP6;culturas?:boolean;inicial?:ConsultaAutomaticaP6}){
 const [consulta,setConsulta]=useState<ConsultaAutomaticaP6|null>(null),[aviso,setAviso]=useState(''),[solicitando,setSolicitando]=useState(false)
 const identidade=identidadePortal(s),unidade=unidadePlantao(hospital||''),vivo=useRef(''),requisicao=useRef<((forcar:boolean)=>Promise<void>)|null>(null)
 const chave=JSON.stringify([setor,numero,unidade,identidade,tipo,culturas])
 useEffect(()=>{
  setConsulta(null);setAviso('')
  if(!numero||!unidade||!pacienteValido(s)||tipo==='imagem'&&unidade===CNES_MACEDO_P6){setConsulta(null);return}
  vivo.current=chave;let ativo=true,emCurso=false,manualPendente=false,ultimaRetomada=0,timer:ReturnType<typeof setTimeout>|undefined
  let atual:ConsultaAutomaticaP6|null=null
  const aceitar=(r:any)=>{
   if(!ativo||vivo.current!==chave)return
   const c=r?.consulta
   if(c&&c.identidade===identidade&&c.unidade===unidade){atual=c;setConsulta(c);setAviso('')}
  }
  const base=rotaSetor('/api/exames-automaticos',setor),params=new URLSearchParams({numero:String(numero),unidade,tipo})
  const vigente=()=>ativo&&vivo.current===chave
  const visivel=()=>vigente()&&document.visibilityState!=='hidden'&&navigator.onLine!==false
  const agendar=(ms:number)=>{
   if(timer)clearTimeout(timer)
   if(!visivel())return
   const espera=filaExamesAbaP6.espera()
   timer=setTimeout(ler,Math.max(ms,espera)+(espera?Math.floor(Math.random()*1800):0))
  }
  const falhou=()=>{
   if(!vigente())return
   setAviso('A consulta será retomada automaticamente.')
   agendar(10000)
  }
  const ler=async()=>{
   if(!visivel()||emCurso)return
   emCurso=true
   try{
    const r=await filaExamesAbaP6.executar(visivel,()=>fetch(base+(base.includes('?')?'&':'?')+params,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(12000)}))
    if(!r?.ok){falhou();return}
    aceitar(await r.json())
   }catch{falhou();return}
   finally{
    emCurso=false
    if(manualPendente&&visivel()){manualPendente=false;void pedir(true)}
   }
   if(!visivel()||emCurso)return
   if((!atual&&(!culturas||unidade==='2694778')||consultaPedeRetomadaP6(atual))&&Date.now()-ultimaRetomada>=10000){void pedir();return}
   agendar(atual&&['fila','consultando','parcial','erro'].includes(atual.estado)?5000:60000)
  }
  const pedir=async(forcar=false)=>{
   if(!visivel())return
   if(emCurso){if(forcar)manualPendente=true;return}
   emCurso=true;manualPendente=false;setSolicitando(true)
   if(timer)clearTimeout(timer)
   try{
    const r=await filaExamesAbaP6.executar(visivel,()=>fetch(base,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({numero,unidade,tipo,forcar,localPlantao:true}),signal:AbortSignal.timeout(12000)}),forcar)
    if(!r?.ok){falhou();return}
    ultimaRetomada=Date.now()
    aceitar(await r.json())
    agendar(2500)
   }catch{falhou()}
   finally{emCurso=false;if(vigente())setSolicitando(false)}
  }
  const retomar=()=>{if(visivel()&&!emCurso)agendar(100)}
  requisicao.current=pedir
  document.addEventListener('visibilitychange',retomar)
  window.addEventListener('online',retomar)
  setSolicitando(false)
  // Ao abrir Culturas, ler a consulta compartilhada. Só Atualizar força uma nova busca.
  if(culturas)void ler()
  else void pedir()
  return()=>{
   ativo=false
   document.removeEventListener('visibilitychange',retomar)
   window.removeEventListener('online',retomar)
   if(timer)clearTimeout(timer)
   if(vivo.current===chave)requisicao.current=null
  }
 },[chave])
 if(!numero||!unidade)return null
 if(tipo==='imagem'&&unidade===CNES_MACEDO_P6)return <section className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary/5 p-2 text-xs">
  <strong>Imagem · Medcloud</strong>
  <a href="https://medcloud.co/app/do/guest" target="_blank" rel="noopener noreferrer" className="font-semibold underline">Abrir Medcloud</a>
 </section>
 const valido=pacienteValido(s),ocupado=solicitando||consulta?.estado==='consultando'
 if(culturas){
  const atual=consulta||inicial
  const dados=valido&&atual?.unidadeConsultada==='2694778'&&atual.estado!=='identificacao'?atual.culturasDgs:undefined
  const andamento=atual?.estado==='fila'||atual?.estado==='consultando'
  const outraUnidade=!!atual?.unidadeConsultada&&atual.unidadeConsultada!=='2694778'
  const situacao=!valido||atual?.estado==='identificacao'?'Confira nome completo e data de nascimento.':
   aviso|| (andamento||solicitando?'Consultando o DGS…':atual?.estado==='erro'?'Falha na atualização. Nova tentativa programada.':
   outraUnidade?'A consulta do laboratório está em outra unidade.':
   !dados?'Aguardando a consulta de culturas.':dados.parcial?'Leitura parcial. Confira as datas antes de usar os resultados.':
   !dados.itens.length?'Nenhuma cultura encontrada no período consultado.':'')
  return <section aria-label="Culturas do DGS" className="space-y-2 rounded-md border border-primary/30 bg-card p-2 text-xs">
   <div className="flex flex-wrap items-center justify-between gap-2">
    <strong>Culturas · DGS Guamá</strong>
    <button type="button" data-p6-acao="secundaria" disabled={!valido||ocupado||andamento||outraUnidade} onClick={()=>void requisicao.current?.(true)}>Atualizar culturas</button>
   </div>
   {situacao&&<p role="status">{situacao}</p>}
   {dados&&<ResultadosCulturasP6 dados={dados}/>}
  </section>
 }
 const ultimaColeta=tipo==='laboratorio'?ultimaDataResultadoLaboratorioP6((s.labHistory||[]).filter(b=>Object.values(b.values||{}).some(v=>String(v??'').trim()))):''
 const rotulo=consulta?.estado==='sem-exames'&&ultimaColeta?'Sem novos resultados':consulta?rotulos[consulta.estado]:''
 const instante=consulta?.estado==='consultando'?consulta.solicitadoEm:consulta?.terminadoEm
 const horario=instante?new Date(instante).toLocaleTimeString('pt-BR',{timeZone:'America/Belem',hour:'2-digit',minute:'2-digit'}):''
 return <section className="space-y-2 rounded-md border border-primary/30 bg-primary/5 p-2 text-xs" aria-label={tipo==='laboratorio'?'Consulta automática do laboratório':'Consulta automática de imagem'}>
  <div className="flex flex-wrap items-center justify-between gap-2">
   <strong>{tipo==='laboratorio'?'Laboratório '+(unidade===CNES_MACEDO_P6?'MED+ · UniExames':'DGS')+' · resultados por coleta':'Imagem · MobileMed'}</strong>
   <button type="button" data-p6-acao="secundaria" disabled={!valido||ocupado} onClick={()=>void requisicao.current?.(true)}>Atualizar</button>
  </div>
  <p role="status">{!valido?'Informe nome completo e data de nascimento para conferir os resultados.':aviso||consulta?aviso||rotulo: 'Preparando consulta automática.'}{horario?' · '+horario:''}</p>
  {ultimaColeta&&<p>Último resultado salvo · coleta de {ultimaColeta.split('-').reverse().join('/')}</p>}
  {consulta?.aviso&&<p>{consulta.aviso}</p>}
  {tipo==='laboratorio'&&consulta?.unidadeConsultada&&<p>Unidade consultada: {rotuloUnidadeLaboratorioP6(consulta.unidadeConsultada)}</p>}
  {tipo==='laboratorio'&&!!consulta?.laboratorio?.length&&<details><summary className="cursor-pointer font-semibold">Conferir resultados recebidos</summary><div className="mt-2 space-y-2">{consulta.laboratorio.map(b=><div key={b.id} className="rounded border bg-card p-2"><b>{b.date.split('-').reverse().join('/')}{b.horaColeta?' · '+b.horaColeta:''}</b><p className="whitespace-pre-wrap">{b.text}</p>{!!b.pendencias?.length&&<p className="text-destructive">Conferir · {b.pendencias.join(' · ')}</p>}</div>)}</div></details>}
 </section>
}

const dataBr=(dia:string)=>dia.split('-').reverse().join('/')
const momento=(ms:number)=>new Date(ms).toLocaleString('pt-BR',{timeZone:'America/Belem',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
export function ResultadosCulturasP6({dados}:{dados:NonNullable<ConsultaAutomaticaP6['culturasDgs']>}){
 const atuais=dados.itens.filter(a=>!dados.parcial||a.verificadaEm===dados.consultadoEm)
 const liberadas=atuais.filter(a=>a.estado==='Resultado disponível').length
 const pendentes=atuais.filter(a=>a.estado==='Pendente').length
 const conferir=atuais.length-liberadas-pendentes
 return <>
  <p>Última busca em {momento(dados.consultadoEm)}</p>
  {!!atuais.length&&<p className="font-semibold">Liberadas {liberadas} · Pendentes {pendentes}{conferir?' · Conferir '+conferir:''}</p>}
  {dados.itens.map(a=>{
   const anterior=dados.parcial&&a.verificadaEm<dados.consultadoEm
   const liberada=a.estado==='Resultado disponível'
   const status=liberada?'Resultado liberado':a.estado==='Conferir'?'Conferir no DGS':a.amostraPendente?'Aguardando coleta':'Resultado pendente'
   const titulo=<>
    <strong>{[a.tipo,a.amostra,a.material].filter(Boolean).join(' · ')}</strong>
    <span className="block">{a.data?'Coleta em '+dataBr(a.data)+(a.hora?' às '+a.hora:''):a.solicitacao?'Pedido em '+dataBr(a.solicitacao):'Data não informada'}</span>
    {anterior&&<span className="block font-semibold">Leitura anterior de {momento(a.verificadaEm)} · sem confirmação nesta busca</span>}
    <span className="font-semibold">{status}{liberada&&a.resultadoData?' em '+dataBr(a.resultadoData):''}</span>
   </>
   return liberada?<details key={a.id} className="break-words rounded border p-2">
    <summary className="cursor-pointer">{titulo}</summary>
    {a.detalhe&&<p className="mt-1 whitespace-pre-wrap">{a.detalhe}</p>}
    {a.sensibilidade&&<p className="mt-1 whitespace-pre-wrap">{a.sensibilidade}</p>}
   </details>:<div key={a.id} className="break-words rounded border p-2">{titulo}</div>
  })}
 </>
}
