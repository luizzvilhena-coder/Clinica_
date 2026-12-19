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
const observarAutor=(fn:()=>void)=>{window.addEventListener('clinica:profissional',fn);return()=>window.removeEventListener('clinica:profissional',fn)}
const etapas:Record<string,string>={site:'acesso ao site',email:'e-mail da unidade',senha:'campo de senha',preenchimento:'preenchimento da senha',proximo:'avanço do formulário',entrar:'envio do login',autenticacao:'entrada no portal',unidade:'conferência da unidade',filtro:'pesquisa do paciente',lista:'lista de exames',estudos:'abertura dos laudos',navegador:'abertura do leitor',arquivos:'preparação do leitor',playwright:'carregamento do leitor',leito:'conferência do leito'}
export function avisoMobilemed(status:number,erro?:string,codigo?:string){
 if(erro==='configuracao')return 'MobileMed: a conta desta unidade não está disponível no servidor.'
 if(erro==='leito')return 'O paciente do leito mudou. A consulta anterior foi interrompida.'
 if(erro==='ocupado'||status===429)return 'MobileMed: já existe uma consulta deste leito em andamento.'
 if(status===401)return 'Não foi possível conferir o acesso atual do aplicativo. Use Atualizar para tentar novamente.'
 if(status===403)return 'A consulta de imagens não está disponível neste acesso.'
 if(erro==='offline')return 'Sem internet. Use Atualizar quando a conexão voltar.'
 if(codigo&&/^[a-z0-9]+-(?:(?:sp|va)-)?[a-z]+$/.test(codigo)){
  const [etapa,...partes]=codigo.split('-'),causa=partes.at(-1)
  const motivo=causa==='recusado'?'o portal recusou o acesso da unidade':causa==='verificacao'?'o portal solicitou uma verificação adicional':causa==='unidade'?'a unidade não pôde ser confirmada':causa==='conta'?'a conta da unidade não foi reconhecida':causa==='loginaberto'?'o portal não concluiu a entrada':causa==='tempo'?'o portal demorou a responder':'a consulta não foi concluída'
  return `MobileMed: ${motivo}${etapas[etapa]?' durante '+etapas[etapa]:''}. (IMG-${codigo.toUpperCase()})`
 }
 return 'MobileMed temporariamente indisponível. Os laudos já conferidos foram preservados.'
}
function novaConsulta({numero,setor,cnes,identidade,autor}:{numero:number;setor:string;cnes:string;identidade:string;autor:string}):Consulta{
 let controle:AbortController|undefined
 const concluidos=new Set<string>(),aba=crypto.randomUUID()
 const publicar=(dados:Dados)=>{consulta.dados=dados;consulta.ouvintes.forEach(fn=>fn())}
 const habilitada=()=>profissionalDaSessao()?.perfil?.id===autor&&profissionalDaSessao()?.administrador
 async function iniciar(reiniciar=true){
  if(!habilitada()||controle)return
  if(!navigator.onLine){publicar({...consulta.dados,aviso:avisoMobilemed(0,'offline'),ocupado:false});return}
  if(reiniciar)concluidos.clear()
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
    publicar({...consulta.dados,itens:r.status===409?[]:consulta.dados.itens,ocupado:false,incompleta:true,aviso:avisoMobilemed(r.status,d?.erro,d?.codigo)})
    return
   }
   if(!Array.isArray(d.estudos))throw Error('formato')
   if(d.homonimo||d.validouUnidade===false&&!d.listaIncompleta){publicar({itens:[],aviso:d.homonimo?'Nome ou nascimento divergente no portal. Nenhum laudo importado.':'Não foi possível confirmar a unidade no MobileMed.',incompleta:true});return}
   const parcial=!!(d.parcial||d.listaIncompleta||d.retomar)
   for(const id of d.concluidos||[])if(typeof id==='string')concluidos.add(id)
   let itens:Estudo[]=d.estudos
   if(parcial||d.retomados)itens=mesclarEstudosMobilemed(consulta.dados.itens,itens)
   consulta.ultima=Date.now()
   publicar({itens,ocupado:false,incompleta:parcial,aviso:parcial?'Consulta parcial. Os laudos recebidos estão disponíveis. Use Atualizar para continuar a leitura deste leito.':!itens.length?'Nenhum exame encontrado para este paciente no período consultado.':''})
   if(!parcial)concluidos.clear()
  }catch{
   if(controle!==ctrl||!habilitada())return
   publicar({...consulta.dados,ocupado:false,incompleta:true,aviso:avisoMobilemed(0,navigator.onLine?'rede':'offline')})
  }finally{
   clearTimeout(limite)
   if(controle===ctrl){
    controle=undefined
    if(consulta.dados.ocupado)publicar({...consulta.dados,ocupado:false,incompleta:true,aviso:'Consulta interrompida. Use Atualizar para consultar novamente este leito.'})
   }
  }
 }
 const consulta:Consulta={dados:vazio,ouvintes:new Set(),ultima:0,iniciar:(reiniciar=true)=>void iniciar(reiniciar),parar:()=>{
  const anterior=controle;controle=undefined;anterior?.abort()
  consulta.dados={...consulta.dados,ocupado:false}
 }}
 return consulta
}
export function useConsultaImagem({s,numero,setor,hospital}:LeitoImagem){
 const ativa=useContext(ConsultaImagemAtiva)
 const profissional=useSyncExternalStore(observarAutor,profissionalDaSessao,()=>null)
 const autor=profissional?.perfil?.id||'',cnes=unidadePlantao(hospital||'')||'',identidade=identidadePortal(s)
 const pronto=pacienteValido(s),permitida=!!(profissional?.modo==='profissional'&&profissional.administrador&&autor&&numero&&setor&&cnes&&pronto)
 const chave=JSON.stringify([autor,setor,numero,cnes,identidade])
 const [resposta,setResposta]=useState<{chave:string;dados:Dados}>()
 useEffect(()=>{
  // Uma instância ainda hidratando outro leito não pode cancelar a busca ativa.
  for(const [k,v] of consultas)if(k!==chave&&!v.ouvintes.size&&!v.dados.ocupado&&(Date.now()-v.ultima>3600000||autor&&JSON.parse(k)[0]!==autor)){v.parar();consultas.delete(k)}
  if(!permitida)return
  let consulta=consultas.get(chave)
  if(!consulta){consulta=novaConsulta({numero:numero!,setor:setor!,cnes,identidade,autor});consultas.set(chave,consulta)}
  const atual=consulta
  const ouvir=()=>setResposta({chave,dados:atual.dados})
  atual.ouvintes.add(ouvir);ouvir()
  return()=>{
   atual.ouvintes.delete(ouvir)
  }
 },[chave,permitida])
 const motivo=!profissional?'Conferindo o acesso atual do aplicativo…':!profissional.administrador||profissional.modo!=='profissional'?'Consulta MobileMed disponível no acesso do administrador.':!cnes?'Selecione o hospital do plantão para consultar o MobileMed.':!numero||!setor?'Selecione um leito para consultar o MobileMed.':!pronto?'Informe nome completo e data de nascimento do paciente para consultar o MobileMed.':'Use Atualizar para consultar os laudos deste leito.'
 const dados=permitida&&resposta?.chave===chave?resposta.dados:vazio
 return {...dados,aviso:dados.aviso||(!dados.itens.length?motivo:''),ativa,chave,cnes,pronto,podeConsultar:permitida,
  atualizar:()=>{if(permitida)consultas.get(chave)?.iniciar(!dados.incompleta)}
 }
}
