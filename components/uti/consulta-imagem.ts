'use client'
import {createContext,useContext,useEffect,useState,useSyncExternalStore} from 'react'
import {identidadePortal,pacienteValido,unidadePlantao,mesclarEstudosMobilemed,type Estudo} from '@/lib/portal-imagem'
import {atualizarProfissionalDaSessao,profissionalDaSessao} from '@/lib/profissional-cliente'
import {rotaSetor} from '@/lib/setores-p6'
import type {SectionProps} from './types'

export type LeitoImagem=Pick<SectionProps,'s'|'numero'|'setor'|'hospital'|'premium'>
export const ConsultaImagemAtiva=createContext(false)
type Dados={itens:Estudo[];aviso:string;ocupado?:boolean;incompleta?:boolean}
type Consulta={dados:Dados;ouvintes:Set<()=>void>;iniciar:(manual?:boolean)=>void;parar:()=>void;ultima:number}
const vazio:Dados={itens:[],aviso:''}
const consultas=new Map<string,Consulta>()
const eventoPreferencia='p6:mobilemed-preferencia'
const observarAutor=(fn:()=>void)=>{window.addEventListener('clinica:profissional',fn);return()=>window.removeEventListener('clinica:profissional',fn)}
const observarPreferencia=(fn:()=>void)=>{window.addEventListener(eventoPreferencia,fn);window.addEventListener('storage',fn);return()=>{window.removeEventListener(eventoPreferencia,fn);window.removeEventListener('storage',fn)}}
const preferencia=(cnes:string)=>'p6:mobilemed:auto:'+cnes
const automatico=(cnes:string)=>{try{return localStorage.getItem(preferencia(cnes))!=='0'}catch{return true}}
const etapas:Record<string,string>={site:'acesso ao site',email:'e-mail da unidade',senha:'campo de senha',preenchimento:'preenchimento da senha',proximo:'avanço do formulário',entrar:'envio do login',autenticacao:'entrada no portal',unidade:'conferência da unidade',filtro:'pesquisa do paciente',lista:'lista de exames',estudos:'abertura dos laudos',navegador:'abertura do leitor',arquivos:'preparação do leitor',playwright:'carregamento do leitor',leito:'conferência do leito'}
export function avisoMobilemed(status:number,erro?:string,codigo?:string){
 if(erro==='configuracao')return 'MobileMed: a conta desta unidade não está disponível no servidor.'
 if(erro==='leito')return 'O paciente do leito mudou. A consulta anterior foi interrompida.'
 if(erro==='ocupado'||status===429)return 'MobileMed: aguardando a consulta que já está em andamento.'
 if(status===401)return 'Não foi possível conferir o acesso atual do aplicativo. A consulta será retomada automaticamente.'
 if(status===403)return 'A consulta de imagens não está disponível neste acesso.'
 if(erro==='offline')return 'Sem internet. A consulta será retomada ao reconectar.'
 if(codigo&&/^[a-z0-9]+-(?:(?:sp|va)-)?[a-z]+$/.test(codigo)){
  const [etapa,...partes]=codigo.split('-'),causa=partes.at(-1)
  const motivo=causa==='recusado'?'o portal recusou o acesso da unidade':causa==='verificacao'?'o portal solicitou uma verificação adicional':causa==='unidade'?'a unidade não pôde ser confirmada':causa==='conta'?'a conta da unidade não foi reconhecida':causa==='loginaberto'?'o portal não concluiu a entrada':causa==='tempo'?'o portal demorou a responder':'a consulta não foi concluída'
  return `MobileMed: ${motivo}${etapas[etapa]?' durante '+etapas[etapa]:''}. (IMG-${codigo.toUpperCase()})`
 }
 return 'MobileMed temporariamente indisponível. Os laudos já conferidos foram preservados.'
}
function novaConsulta({numero,setor,cnes,identidade,autor}:{numero:number;setor:string;cnes:string;identidade:string;autor:string}):Consulta{
 let controle:AbortController|undefined,timer:ReturnType<typeof setTimeout>|undefined,tentativas=0
 const concluidos=new Set<string>(),aba=crypto.randomUUID()
 const publicar=(dados:Dados)=>{consulta.dados=dados;consulta.ouvintes.forEach(fn=>fn())}
 const cancelarTimer=()=>{clearTimeout(timer);timer=undefined}
 const programar=(ms:number)=>{
  cancelarTimer()
  if(!consulta.ouvintes.size||!automatico(cnes))return
  timer=setTimeout(()=>{timer=undefined;void iniciar()},ms)
 }
 const habilitada=()=>consulta.ouvintes.size>0&&profissionalDaSessao()?.perfil?.id===autor&&profissionalDaSessao()?.administrador
 async function iniciar(manual=false){
  if(!habilitada()||controle||document.hidden||!manual&&!automatico(cnes))return
  cancelarTimer()
  if(!navigator.onLine){publicar({...consulta.dados,aviso:avisoMobilemed(0,'offline'),ocupado:false});return}
  if(manual){tentativas=0;concluidos.clear()}
  const ctrl=new AbortController();controle=ctrl
  const limite=setTimeout(()=>ctrl.abort(),85000)
  publicar({...consulta.dados,ocupado:true,aviso:'Consultando imagens no MobileMed…'})
  const atual=()=>controle===ctrl&&!ctrl.signal.aborted&&habilitada()
  const enviar=()=>fetch(rotaSetor('/api/imagem-mobilemed',setor),{method:'POST',credentials:'same-origin',cache:'no-store',signal:ctrl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({numero,cnes,identidade,aba,concluidos:[...concluidos].slice(0,48)})})
  try{
   let r=await enviar()
   // Uma renovação silenciosa usa o mesmo mecanismo das demais ações do app.
   if(r.status===401&&atual()){
    const sessao=await atualizarProfissionalDaSessao().catch(()=>null)
    if(!atual())return
    if(sessao?.perfil?.id===autor&&sessao.administrador)r=await enviar()
   }
   if(!atual())return
   const d=await r.json().catch(()=>null)
   if(!atual())return
   const responsavel=r.headers.get('x-eclinic-autor')
   if(responsavel&&responsavel!==autor){publicar(vazio);return}
   if(!r.ok||!d||d.erro){
    const terminal=[403,409,410].includes(r.status)||d?.erro==='configuracao'||/-(?:conta|recusado|verificacao|unidade|divergente|ambiguo|origem)$/.test(d?.codigo||'')
    publicar({...consulta.dados,itens:r.status===409?[]:consulta.dados.itens,ocupado:false,incompleta:true,aviso:avisoMobilemed(r.status,d?.erro,d?.codigo)})
    if(!terminal)programar([3500,15000,60000,300000][Math.min(tentativas++,3)])
    return
   }
   if(!Array.isArray(d.estudos))throw Error('formato')
   if(d.homonimo||d.validouUnidade===false&&!d.listaIncompleta){publicar({itens:[],aviso:d.homonimo?'Nome ou nascimento divergente no portal. Nenhum laudo importado.':'Não foi possível confirmar a unidade no MobileMed.',incompleta:true});return}
   const parcial=!!(d.parcial||d.listaIncompleta||d.retomar)
   for(const id of d.concluidos||[])if(typeof id==='string')concluidos.add(id)
   let itens:Estudo[]=d.estudos
   if(parcial||d.retomados)itens=mesclarEstudosMobilemed(consulta.dados.itens,itens)
   consulta.ultima=Date.now()
   publicar({itens,ocupado:false,incompleta:parcial,aviso:parcial?'Consulta parcial. Os laudos recebidos estão disponíveis; a busca será retomada.':!itens.length?'Nenhum exame encontrado para este paciente no período consultado.':''})
   if(d.retomar)programar([3500,15000,60000,300000][Math.min(tentativas++,3)])
   else{tentativas=0;concluidos.clear();programar(3600000)}
  }catch{
   if(controle!==ctrl||!habilitada())return
   publicar({...consulta.dados,ocupado:false,incompleta:true,aviso:avisoMobilemed(0,navigator.onLine?'rede':'offline')})
   programar([3500,15000,60000,300000][Math.min(tentativas++,3)])
  }finally{
   clearTimeout(limite)
   if(controle===ctrl)controle=undefined
  }
 }
 const consulta:Consulta={dados:vazio,ouvintes:new Set(),ultima:0,iniciar:(manual=false)=>void iniciar(manual),parar:()=>{
  cancelarTimer();const anterior=controle;controle=undefined;anterior?.abort()
  consulta.dados={...consulta.dados,ocupado:false}
 }}
 return consulta
}
export function useConsultaImagem({s,numero,setor,hospital,premium}:LeitoImagem){
 const ativa=useContext(ConsultaImagemAtiva)
 const profissional=useSyncExternalStore(observarAutor,profissionalDaSessao,()=>null)
 const autor=profissional?.perfil?.id||'',cnes=unidadePlantao(hospital||'')||'',identidade=identidadePortal(s)
 const pronto=pacienteValido(s),permitida=!!(premium&&profissional?.administrador&&autor&&numero&&setor&&cnes&&pronto)
 const chave=JSON.stringify([autor,setor,numero,cnes,identidade])
 const auto=useSyncExternalStore(observarPreferencia,()=>automatico(cnes),()=>true)
 const [resposta,setResposta]=useState<{chave:string;dados:Dados}>()
 useEffect(()=>{
  for(const [k,v] of consultas)if(k!==chave&&(!v.ouvintes.size&&Date.now()-v.ultima>3600000||JSON.parse(k)[0]!==autor)){v.parar();consultas.delete(k)}
  if(!permitida||!ativa)return
  let consulta=consultas.get(chave)
  if(!consulta){consulta=novaConsulta({numero:numero!,setor:setor!,cnes,identidade,autor});consultas.set(chave,consulta)}
  const atual=consulta
  const ouvir=()=>setResposta({chave,dados:atual.dados})
  atual.ouvintes.add(ouvir);ouvir()
  const retomar=()=>{if(!document.hidden&&navigator.onLine)atual.iniciar()}
  const inicio=setTimeout(()=>atual.iniciar(),300)
  const hora=setInterval(retomar,3600000)
  window.addEventListener('online',retomar);window.addEventListener('pageshow',retomar);document.addEventListener('visibilitychange',retomar)
  return()=>{
   clearTimeout(inicio);clearInterval(hora)
   window.removeEventListener('online',retomar);window.removeEventListener('pageshow',retomar);document.removeEventListener('visibilitychange',retomar)
   atual.ouvintes.delete(ouvir)
   if(!atual.ouvintes.size)atual.parar()
  }
 },[chave,permitida,ativa,auto])
 const dados=permitida&&resposta?.chave===chave?resposta.dados:vazio
 return {...dados,chave,cnes,pronto,podeConsultar:permitida,automatico:auto,
  atualizar:()=>{if(permitida&&ativa)consultas.get(chave)?.iniciar(true)},
  alterarAutomatico:(ligar:boolean)=>{try{localStorage.setItem(preferencia(cnes),ligar?'1':'0');window.dispatchEvent(new Event(eventoPreferencia))}catch{}}
 }
}
