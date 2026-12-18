import {useEffect,useRef,useState} from 'react'
import {identidadePortal,incorporarEstudos,pacienteValido,unidadePlantao,type Estudo} from '@/lib/portal-imagem'
import {rotaSetor} from '@/lib/setores-p6'
import type {SectionProps} from './types'

type Props=Pick<SectionProps,'s'|'update'|'numero'|'setor'|'hospital'>
const mensagens:Record<string,string>={
 conectar:'Conecte sua conta desta unidade para consultar os exames.',
 leito:'Confira se o nome e o nascimento estão salvos neste leito.',
 ocupado:'Há uma consulta recente. Aguarde alguns segundos.',
 portal:'Não foi possível ler o portal. Confira o acesso e tente novamente.',
 acesso:'Consulta disponível com acesso profissional.',
 dados:'Confira os dados informados.'
}
export function PortalImagem(props:Props){
 const cnes=unidadePlantao(props.hospital||'')
 if(!props.numero||!props.setor||!cnes)return null
 const identidade=identidadePortal(props.s)
 return <Painel key={[cnes,props.setor,props.numero,identidade].join('|')} {...props} identidade={identidade} cnes={cnes}/>
}
function Painel({s,update,numero,setor,identidade,cnes}:Props&{identidade:string;cnes:string}){
 const ref=useRef<HTMLDivElement>(null)
 const requisicao=useRef<AbortController|null>(null),atualizar=useRef(update)
 atualizar.current=update
 const [aviso,setAviso]=useState(''),[estudos,setEstudos]=useState<Estudo[]>([])
 const [conectar,setConectar]=useState(false),[form,setForm]=useState(false),[ocupado,setOcupado]=useState(false)
 const pronto=pacienteValido(s)
 const nome=cnes==='2694778'?'PS do Guamá':'Mário Pinotti'
 async function consultar(dados?:{usuario:string;senha:string}|{sair:true}){
  if(!pronto||requisicao.current)return
  if(!navigator.onLine&&!dados){setAviso('Sem internet. Os registros salvos continuam disponíveis.');return}
  const ctrl=new AbortController()
  requisicao.current=ctrl
  setOcupado(true)
  setAviso('Consultando o Mobilemed…')
  try{
   const res=await fetch(rotaSetor('/api/imagem-mobilemed',setor!),{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:ctrl.signal,
    body:JSON.stringify({numero,cnes,identidade,...dados})})
   const r=await res.json()
   if(ctrl.signal.aborted)return
   if(r.erro||!res.ok){
    setAviso(mensagens[r.erro]||'Consulta indisponível.')
    setConectar(r.erro==='conectar'||r.erro==='portal')
    if(r.erro==='conectar'){setEstudos([]);setForm(false)}
    return
   }
   setForm(false)
   setConectar(!r.validouUnidade)
   const lista:Estudo[]=r.estudos
   setEstudos(lista)
   if(lista.some(e=>e.estado==='liberado'))atualizar.current(st=>incorporarEstudos(st,identidade,lista))
   const periodo=r.dias?' · últimos '+r.dias+' dias':''
   setAviso(!r.validouUnidade?'Não foi possível confirmar a unidade no portal. Confira a conta.':
    r.parcial?'Consulta parcial. Confira os exames sem conclusão no portal.':
    lista.length?'Consulta concluída'+periodo:r.homonimo?'Nascimento divergente. Nenhum laudo importado.':'Nenhum exame compatível'+periodo)
  }catch{if(!ctrl.signal.aborted)setAviso('Falha de conexão. Tente novamente.')}
  finally{if(requisicao.current===ctrl){requisicao.current=null;setOcupado(false)}}
 }
 const consulta=useRef(consultar)
 consulta.current=consultar
 useEffect(()=>{
  const el=ref.current
  if(!el||!pronto)return
  let visivel=false
  const verificar=()=>{
   const estaVisivel=el.getClientRects().length>0&&!el.closest('details:not([open])')&&document.visibilityState==='visible'
   if(estaVisivel&&!visivel)void consulta.current()
   visivel=estaVisivel
  }
  const rede=()=>{if(visivel)void consulta.current()}
  const paineis:Element[]=[]
  for(let pai=el.parentElement;pai;pai=pai.parentElement)if(pai.tagName==='DETAILS')paineis.push(pai)
  paineis.forEach(p=>p.addEventListener('toggle',verificar))
  window.addEventListener('online',rede)
  document.addEventListener('visibilitychange',verificar)
  const observador=new ResizeObserver(verificar)
  observador.observe(el)
  verificar()
  return ()=>{
   paineis.forEach(p=>p.removeEventListener('toggle',verificar))
   window.removeEventListener('online',rede)
   document.removeEventListener('visibilitychange',verificar)
   observador.disconnect()
   requisicao.current?.abort()
   requisicao.current=null
  }
 },[pronto])
 const estilo='min-h-8 rounded border px-2 text-xs font-semibold disabled:opacity-50'
 return <div ref={ref} className="min-w-0 space-y-1 rounded-lg border border-primary/20 bg-primary/5 p-2 text-xs">
  <div className="flex flex-wrap items-center justify-between gap-1">
   <strong className="text-primary">Mobilemed · {nome}</strong>
   {pronto&&<div className="ml-auto flex flex-wrap justify-end gap-1">
    {!conectar&&aviso&&!ocupado&&<button type="button" className={estilo} onClick={()=>void consultar({sair:true})}>Desconectar</button>}
    {conectar?<button type="button" disabled={ocupado} className={estilo} onClick={()=>setForm(!form)}>{form?'Cancelar':'Conectar'}</button>:
     <button type="button" disabled={ocupado} className={estilo} onClick={()=>void consultar()}>Atualizar</button>}
   </div>}
  </div>
  <p aria-live="polite">{pronto?aviso:'Informe o nome completo e a data de nascimento para conferir a identidade.'}</p>
  {form&&<form className="space-y-2" onSubmit={e=>{
   e.preventDefault();e.stopPropagation()
   const f=new FormData(e.currentTarget)
   e.currentTarget.reset()
   void consultar({usuario:String(f.get('usuario')),senha:String(f.get('senha'))})
  }}>
   <p>Use sua conta Mobilemed de {nome}. O eClinic envia o acesso ao portal pelo servidor e o mantém cifrado neste navegador por até 12 horas ou até você sair.</p>
   <input type="email" required name="usuario" autoComplete="off" placeholder="E-mail do Mobilemed" aria-label="E-mail do Mobilemed" className="min-h-9 w-full rounded border bg-background px-2"/>
   <input type="password" required name="senha" autoComplete="off" placeholder="Senha do Mobilemed" aria-label="Senha do Mobilemed" className="min-h-9 w-full rounded border bg-background px-2"/>
   <div className="flex justify-end"><button disabled={ocupado} type="submit" className={estilo+' bg-primary text-primary-foreground'}>Conectar e consultar</button></div>
  </form>}
  {estudos.map(e=><div key={e.id} className="flex flex-wrap justify-between gap-1 border-t pt-1">
   <span>{e.data.split('-').reverse().join('/')} {e.hora} · {e.tipo}</span>
   <strong>{e.estado==='pendente'?'Laudo pendente':e.estado==='liberado'?'Laudo liberado':'Conferir no portal'}</strong>
  </div>)}
  <div className="flex justify-end"><a className="underline" href="https://laudos.mobilemed.com.br/login" target="_blank" rel="noreferrer">Abrir Mobilemed</a></div>
 </div>
}
