import {useEffect,useState} from 'react'
import {identidadePortal,pacienteValido,unidadePlantao} from '@/lib/portal-imagem'
import {rotaSetor} from '@/lib/setores-p6'
import type {SectionProps} from './types'

export type LeitoPortal=Pick<SectionProps,'s'|'numero'|'setor'|'hospital'>
type Resposta<T>={itens:T[];aviso:string;ocupado?:boolean}
type Estado<T>={dados?:Resposta<T>;ouvintes:Set<()=>void>;cancelar:()=>void;consultar:()=>void}
const mensagens:Record<string,string>={
 configuracao:'Consulta automática ainda não ativada para esta unidade.',
 leito:'Confira se o nome e o nascimento estão salvos neste leito.',
 ocupado:'Consulta em andamento. Aguarde um instante.',
 portal:'O portal não respondeu à consulta. Tente atualizar.',
 acesso:'Consulta automática restrita a profissionais habilitados.',
 dados:'Confira os dados do leito.'
}
export function criarConsulta<T>(url:string,interpretar:(r:any)=>Resposta<T>){
 // Apenas em memória e durante a visualização deste paciente.
 const ativos=new Map<string,Estado<T>>()
 let fila=Promise.resolve()
 function iniciar(chave:string,setor:string,numero:number,cnes:string,identidade:string){
  let atual=true,pendente=false
  const ctrl=new AbortController()
  const estado:Estado<T>={ouvintes:new Set(),consultar,cancelar}
  ativos.set(chave,estado)
  function exibir(r:Resposta<T>){
   if(!atual)return
   estado.dados=r
   estado.ouvintes.forEach(f=>f())
  }
  function consultar(){
   if(!atual||pendente||document.visibilityState==='hidden')return
   if(!navigator.onLine){exibir({itens:[],aviso:'Sem internet. Os registros salvos continuam disponíveis.'});return}
   pendente=true
   exibir({itens:[],aviso:'Aguardando consulta…',ocupado:true})
   fila=fila.then(async()=>{
    if(!atual)return
    try{
     if(document.visibilityState==='hidden'){exibir({itens:[],aviso:'Consulta pausada.'});return}
     exibir({itens:[],aviso:'Consultando exames…',ocupado:true})
     const res=await fetch(rotaSetor(url,setor),{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:ctrl.signal,
      body:JSON.stringify({numero,cnes,identidade})})
     const r=await res.json()
     exibir(res.ok&&!r.erro?interpretar(r):{itens:[],aviso:mensagens[r.erro]||'Consulta indisponível.'})
    }catch{exibir({itens:[],aviso:'Falha de conexão. Tente atualizar.'})}
    finally{pendente=false}
   })
  }
  const reabrir=()=>{if(document.visibilityState==='visible'&&(!estado.dados||estado.dados.aviso==='Consulta pausada.'))consultar()}
  const inicio=setTimeout(consultar,750)
  const hora=setInterval(consultar,3600000)
  window.addEventListener('online',consultar)
  document.addEventListener('visibilitychange',reabrir)
  function cancelar(){
   atual=false
   ctrl.abort()
   clearTimeout(inicio)
   clearInterval(hora)
   window.removeEventListener('online',consultar)
   document.removeEventListener('visibilitychange',reabrir)
   ativos.delete(chave)
  }
  return estado
 }
 return function useConsulta({s,setor,numero,hospital}:LeitoPortal){
  const cnes=unidadePlantao(hospital||''),identidade=identidadePortal(s)
  const chave=JSON.stringify([setor,numero,cnes,identidade])
  const [resposta,definir]=useState<{chave:string;dados?:Resposta<T>}>()
  const pronto=pacienteValido(s)
  useEffect(()=>{
   if(!pronto||!cnes||!setor||!numero)return
   const estado=ativos.get(chave)||iniciar(chave,setor,numero,cnes,identidade)
   const ouvir=()=>definir({chave,dados:estado.dados})
   estado.ouvintes.add(ouvir)
   ouvir()
   return ()=>{estado.ouvintes.delete(ouvir);if(!estado.ouvintes.size)estado.cancelar()}
  },[chave,pronto,cnes,setor,numero,identidade])
  const dados=resposta?.chave===chave?resposta.dados:undefined
  return {chave,cnes,pronto,identidade,itens:dados?.itens||[],ocupado:dados?.ocupado,
   atualizar:()=>ativos.get(chave)?.consultar(),aviso:pronto?dados?.aviso:'Informe o nome completo e a data de nascimento para conferir a identidade.'}
 }
}
