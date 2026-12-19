'use client'

import {useEffect,useRef,useState} from 'react'
import {identidadePortal,pacienteValido,unidadePlantao} from '@/lib/portal-imagem'
import {profissionalDaSessao,atualizarProfissionalDaSessao} from '@/lib/profissional-cliente'
import {rotaSetor} from '@/lib/setores-p6'
import {ROTULOS_CONSULTA_GPT,type RespostaConsultaGpt,type TipoConsultaGpt} from '@/lib/consulta-gpt-contrato'
import type {LeitoPortal} from './consulta-portais'

type Props=LeitoPortal&{premium?:boolean}
type Marcador={token?:string;consulta:string}
const endpoint='/api/consulta-exames-gpt'
// Somente o marcador opaco da tarefa. Nenhum nome, laudo ou senha no storage.
function salvo(chave:string):Marcador|undefined{try{const s=JSON.parse(sessionStorage.getItem(chave)||'null');if(typeof s?.consulta==='string')return s}catch{}}
function guardar(chave:string,v?:Marcador){try{if(v)sessionStorage.setItem(chave,JSON.stringify(v));else sessionStorage.removeItem(chave)}catch{}}
export function criarConsultaGpt<T>(tipo:TipoConsultaGpt,converter:(r:any)=>{itens:T[];leitura?:string;aviso?:string}){
 return function useConsultaGpt(props:Props){
  const identidade=identidadePortal(props.s),cnes=unidadePlantao(props.hospital||'')
  const autor=profissionalDaSessao()?.perfil?.id||''
  const chave=JSON.stringify([tipo,props.setor,props.numero,cnes,autor,identidade])
  const storage='p6:gpt-portal:'+JSON.stringify([tipo,props.setor,props.numero,cnes,autor])
  const pronto=!!(props.numero&&props.setor&&cnes&&pacienteValido(props.s))
  const permitido=props.premium===true&&profissionalDaSessao()?.administrador===true
  const [estado,setEstado]=useState<RespostaConsultaGpt>()
  const [resultado,setResultado]=useState<{itens:T[];leitura?:string;aviso?:string}>({itens:[]})
  const [origemResultado,setOrigemResultado]=useState(chave)
  const [origemEstado,setOrigemEstado]=useState(chave)
  const [ocupado,setOcupado]=useState(false)
  const [incerto,setIncerto]=useState(false)
  const [limite,setLimite]=useState(50)
  const [erro,setErro]=useState('')
  const tarefa=useRef<Marcador|undefined>(undefined)
  const trava=useRef(false),vivo=useRef(true),atual=useRef(chave)
  atual.current=chave
  const body={numero:props.numero,cnes,tipo,identidade}
  async function pedir(acao:string,extra:Record<string,unknown>={},marcador=tarefa.current){
   const options={method:'POST',credentials:'same-origin' as const,cache:'no-store' as const,headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,...marcador,acao,...extra})}
   let res=await fetch(rotaSetor(endpoint,props.setor!),{...options,signal:AbortSignal.timeout(50000)})
   if(res.status===401){
    const acesso=await atualizarProfissionalDaSessao()
    if(!acesso||acesso.perfil?.id!==autor)throw Error('Não foi possível usar o acesso atual do aplicativo.')
    res=await fetch(rotaSetor(endpoint,props.setor!),{...options,signal:AbortSignal.timeout(50000)})
   }
   const r=await res.json().catch(()=>null) as RespostaConsultaGpt|null
   if(!res.ok||!r){
    if((r as RespostaConsultaGpt&{inicioNaoAceito?:boolean})?.inicioNaoAceito){tarefa.current=undefined;guardar(storage)}
    throw Error(r?.aviso||'A resposta não foi confirmada. Confira o andamento antes de iniciar outra busca.')
   }
   return r
  }
  async function receber(r:RespostaConsultaGpt,origem=chave){
   if(!vivo.current||atual.current!==origem)return
   setEstado(r);setOrigemEstado(origem);setErro('');setIncerto(false)
   if(r.limiteCentavos)setLimite(r.limiteCentavos)
   if(r.token&&r.consulta){tarefa.current={token:r.token,consulta:r.consulta};guardar(storage,tarefa.current)}
   if(r.estado==='concluido'){
    if(r.dados){setResultado(converter(r.dados));setOrigemResultado(origem)}
    // Só excluir a tarefa hospedada depois de o navegador receber os resultados.
    try{await pedir('encerrar');if(atual.current===origem){guardar(storage);tarefa.current=undefined}}
    catch{if(atual.current===origem)setErro('Resultados recebidos. Use Encerrar consulta para liberar o navegador remoto.')}
    if(vivo.current&&atual.current===origem)setOcupado(false)
   }else if(r.estado==='cancelado'){
    guardar(storage);tarefa.current=undefined;setOcupado(false)
   }else setOcupado(r.estado==='consultando'||r.estado==='autorizacao')
  }
  async function executar(acao:string,extra:Record<string,unknown>={}){
   if(trava.current||!permitido||!pronto)return
   trava.current=true;setErro('')
   const origem=chave
   try{await receber(await pedir(acao,extra),origem)}
   catch(e){if(vivo.current&&atual.current===origem){setErro(e instanceof Error?e.message:'Não foi possível conferir a consulta.');setIncerto(true);setOcupado(false)}}
   finally{trava.current=false}
  }
  async function iniciar(){
   if(trava.current||tarefa.current||!permitido||!pronto)return
   trava.current=true;setErro('');setOcupado(true)
   const origem=chave
   try{
    const res=await fetch(rotaSetor(endpoint,props.setor!),{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(25000)})
    const r=await res.json()
    if(!res.ok)throw Error(r.aviso||'Não foi possível verificar o acesso ao navegador GPT.')
    if(!vivo.current||atual.current!==origem)return
    setLimite(r.limiteCentavos)
   }catch(e){if(vivo.current&&atual.current===origem){setErro(e instanceof Error?e.message:'A verificação não foi concluída.');setOcupado(false)}return}
   finally{trava.current=false}
   tarefa.current={consulta:crypto.randomUUID()};guardar(storage,tarefa.current)
   setResultado({itens:[]});setEstado({estado:'consultando',aviso:'Iniciando consulta com GPT…'});setOcupado(true)
   await executar('iniciar')
  }
  useEffect(()=>{
   vivo.current=true;tarefa.current=undefined;trava.current=false;setEstado(undefined);setResultado({itens:[]});setErro('');setOcupado(false);setIncerto(false)
   if(permitido&&pronto){
    const anterior=salvo(storage)
    if(anterior){tarefa.current=anterior;setIncerto(true);setErro('Há uma consulta anterior. Confira o andamento para recuperar ou encerrar.')}
   }
   return ()=>{vivo.current=false}
  },[chave,permitido,pronto])
  useEffect(()=>{
   if(!ocupado||estado?.estado!=='consultando'||incerto||!tarefa.current?.token)return
   const timer=window.setTimeout(()=>{void executar('consultar')},3500)
   return ()=>window.clearTimeout(timer)
  },[ocupado,estado,incerto])
  const retomar=()=>executar(tarefa.current?.token?'consultar':'recuperar')
  const cancelar=()=>executar('cancelar')
  const exibido=origemEstado===chave?estado:undefined
  const controles=!permitido||!pronto?null:<div className="space-y-2 rounded border border-primary/30 bg-primary/5 p-2 text-xs">
   <div className="flex flex-wrap items-center justify-between gap-2"><strong>Consultar {ROTULOS_CONSULTA_GPT[tipo]} com GPT</strong>
    <div className="ml-auto flex flex-wrap justify-end gap-2">
     {tarefa.current?.token&&<button type="button" className="min-h-9 rounded border px-3 py-2" onClick={()=>void cancelar()}>Encerrar consulta</button>}
     {tarefa.current&&incerto?<button type="button" className="min-h-9 rounded bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={()=>void retomar()}>Conferir andamento</button>:
      !tarefa.current&&<button type="button" disabled={ocupado} className="min-h-9 rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" onClick={()=>void iniciar()}>Consultar com GPT</button>}
    </div>
   </div>
   {!tarefa.current&&<p>A OpenAI receberá nome, nascimento, unidade e documentos para esta consulta. Limite configurado: US$ {(limite/100).toFixed(2).replace('.',',')} por busca. A inclusão depende da sua revisão.</p>}
   {exibido?.aviso&&<p role="status">{exibido.aviso}</p>}
   {erro&&<p role="alert">{erro}</p>}
   {exibido?.autorizacoes?.map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded border bg-background p-2">
    <span>{a.tipo==='origem'?'Permitir consulta em ':'Usar a conta configurada de '}{a.origem}</span>
    <button type="button" disabled={incerto} className="ml-auto min-h-9 rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" onClick={()=>void executar('autorizar',{autorizacao:a.id})}>Autorizar e continuar</button>
   </div>)}
   {exibido?.uso&&<p className="text-muted-foreground">Tokens: entrada {exibido.uso.entrada} · saída {exibido.uso.saida} · total {exibido.uso.total}</p>}
   {!!exibido?.documentos?.length&&<details><summary className="cursor-pointer py-2 font-semibold text-primary">Documentos recebidos ({exibido.documentos.length})</summary>
    {exibido.documentos.map((d,i)=><article key={i} className="space-y-1 border-t py-2"><b>{d.titulo} · {d.data.split('-').reverse().join('/')} {d.hora} · {d.situacao}</b><p className="whitespace-pre-wrap break-words">{d.cabecalho+'\n'+d.texto}</p></article>)}
   </details>}
  </div>
  const visivel=origemResultado===chave?resultado:{itens:[] as T[],leitura:undefined,aviso:undefined}
  return {chave,cnes,pronto:pronto&&permitido,...visivel,ocupado,incompleta:exibido?.estado==='falha',controles,atualizar:retomar}
 }
}
