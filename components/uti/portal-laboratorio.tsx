import {useRef,useState} from 'react'
import {identidadePortal} from '@/lib/portal-imagem'
import {salvarLabGasoP6,labGasoSalvoP6,type BlocoLabGasoP6} from '@/lib/laboratorio-gasometria-p6'
import type {SectionProps} from './types'
import {criarConsulta,type LeitoPortal} from './consulta-portais'

const situacoes:Record<string,string>={
 'sem-exames':'',
 pendente:'Resultado pendente',
 conferir:'Não foi possível conferir o resultado. Use a leitura manual abaixo.',
 nome:'O nome completo não coincide com o cadastro ou laudo.',
 nascimento:'A data de nascimento não foi localizada ou não coincide com a do leito.',
 duplicado:'Há mais de um cadastro com o mesmo nome e nascimento.',
 cabecalho:'O laudo não mostrou nome e nascimento completos para confirmar a identidade.',
 liberado:'Resultado disponível'
}
type Coleta=BlocoLabGasoP6&{leitura?:string}
const quando=(b:Coleta)=>b.date.split('-').reverse().join('/')+(b.horaColeta?' às '+b.horaColeta:'')
function repetida(s:LeitoPortal['s'],b:Coleta){
 if(labGasoSalvoP6(s,b))return true
 const mesmaHora=(dia:string,hora?:string)=>dia===b.date&&(hora||'')===(b.horaColeta||'')
 const campos=Object.entries(b.values).filter(([,v])=>v!==undefined&&v!=='')
 const laboratorio=!campos.length||s.labHistory?.some(l=>mesmaHora(l.date,l.horaColeta)&&campos.every(([k,v])=>
  k==='outrosExames'?(b.values.outrosExames||[]).every(e=>l.values.outrosExames?.some(x=>x.nome===e.nome&&x.valor===e.valor)):
  l.values[k as keyof typeof l.values]===v))
 return !!laboratorio&&(b.gasometrias||[]).every(g=>s.gasometriasP6?.some(x=>mesmaHora(x.data,x.horaColeta)&&x.tipo===g.tipo&&JSON.stringify(x.valores)===JSON.stringify(g.valores)&&JSON.stringify(x.complementares)===JSON.stringify(g.complementares)))
}
const useLab=criarConsulta<Coleta>('/api/lab-diagnogest',r=>({itens:r.blocos,leitura:r.leitura,aviso:[r.leitura&&r.estado==='conferir'?'Resumo automático indisponível. Abra a leitura original.':situacoes[r.estado]??'Consulta incompleta.',r.estado==='liberado'&&r.pendentes?'Há exames pendentes.':'',r.incompletos?'Alguns exames precisam de conferência.':'',r.historicoParcial?'Histórico parcial. Não foi possível conferir todos os pedidos anteriores.':''].filter(Boolean).join(' ')}))
export function AvisoLab(props:LeitoPortal){
 const {itens,aviso}=useLab(props)
 const novo=itens.some(b=>!repetida(props.s,b))
 if(!novo&&aviso!==situacoes.pendente)return null
 return <span className="text-xs font-bold text-primary">Laboratório · {aviso}</span>
}
export function PortalLaboratorio(props:LeitoPortal&Pick<SectionProps,'update'|'confirmarSalvamento'>){
 const {s,update,confirmarSalvamento}=props
 const {cnes,atualizar,leitura,itens,pronto,ocupado,aviso,identidade,chave}=useLab(props)
 const gravando=useRef(false)
 const [status,definir]=useState({chave:'',texto:'',salvando:false})
 if(!props.numero||!props.setor||!cnes)return null
 async function confirmar(b:BlocoLabGasoP6){
  if(gravando.current||repetida(s,b))return
  gravando.current=true
  definir({chave,texto:'Salvando…',salvando:true})
  update(st=>identidadePortal(st)===identidade&&!repetida(st,b)?salvarLabGasoP6(st,[b]):st)
  const ok=await confirmarSalvamento?.(st=>identidadePortal(st)===identidade&&labGasoSalvoP6(st,b)).catch(()=>false)
  gravando.current=false
  definir({chave,texto:ok?'Coleta de '+quando(b)+' salva.':'Gravação ainda não confirmada.',salvando:false})
 }
 const novos=itens.filter(b=>!repetida(s,b))
 const nota=aviso?.replace(/^Resultado disponível[ ]*/,'')
 if(!pronto||ocupado||(!leitura&&!novos.length&&!nota&&status.chave!==chave))return null
 return <div key={chave} className="space-y-2 text-xs">
  {nota&&<div className="flex flex-wrap items-center justify-between gap-1">
   <strong role="status">{nota}</strong>
   {nota!==situacoes.pendente&&<button type="button" className="ml-auto min-h-8 rounded border px-2" disabled={status.salvando} onClick={atualizar}>Tentar novamente</button>}
  </div>}
  {leitura&&<details className="border-t pt-1"><summary className="cursor-pointer py-2 font-semibold text-primary">Ver leitura original do laboratório</summary>
   <div className="whitespace-pre-wrap break-words rounded bg-background p-2">{leitura}</div>
  </details>}
  {novos.map(b=><details key={b.id} className="border-t pt-1">
   <summary className="cursor-pointer py-1 font-semibold">{quando(b)} · Resultado disponível</summary>
   <p className="whitespace-pre-wrap break-words rounded bg-background p-2">{b.text}</p>
   {b.leitura&&<details><summary className="cursor-pointer py-2 font-semibold text-primary">Ver leitura original do laboratório</summary>
    <div className="whitespace-pre-wrap break-words rounded bg-background p-2">{b.leitura}</div>
   </details>}
   {b.pendencias?.length?<p>Conferir antes de salvar · {b.pendencias.join(', ')}</p>:null}
   {!repetida(s,b)&&<div className="flex justify-end"><button type="button" disabled={status.salvando} className="rounded bg-primary px-3 py-2 text-primary-foreground" onClick={()=>void confirmar(b)}>Salvar coleta de {quando(b)}</button></div>}
  </details>)}
  {status.chave===chave&&<p>{status.texto}</p>}
 </div>
}
