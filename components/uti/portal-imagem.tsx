import {useState} from 'react'
import {identidadePortal,incorporarEstudos,normalizar,type Estudo} from '@/lib/portal-imagem'
import {criarConsulta,type LeitoPortal} from './consulta-portais'
import type {SectionProps} from './types'

type Props=LeitoPortal&Pick<SectionProps,'update'|'confirmarSalvamento'>
const useImagem=criarConsulta<Estudo>('/api/imagem-mobilemed',r=>({
 itens:r.estudos,
 aviso:!r.validouUnidade?'Não foi possível conferir a unidade no Mobilemed.':
 r.parcial?'Consulta parcial. Alguns laudos precisam de conferência.':
 r.estudos.length?(r.dias?'Últimos '+r.dias+' dias':'Consulta concluída'):
 r.homonimo?'Nascimento divergente. Nenhum laudo importado.':'Nenhum exame compatível no período consultado.'
}))
function registrado(s:Props['s'],e:Estudo){
 return s.examesImagem?.some(x=>x.id===e.id||(x.data===e.data&&normalizar(x.tipo)===normalizar(e.tipo)&&normalizar(x.laudo||'')===normalizar(e.conclusao||'')&&!!e.conclusao))
}
export function AvisoImagem(props:LeitoPortal){
 const {itens}=useImagem(props)
 const novos=itens.filter(x=>!registrado(props.s,x))
 const liberados=novos.filter(x=>x.estado==='liberado').length
 const pendentes=novos.filter(x=>x.estado==='pendente').length
 if(!novos.length)return null
 return <span className="text-xs font-bold text-primary">Imagem · {[
  liberados?liberados===1?'Laudo liberado':liberados+' laudos liberados':'',
  pendentes?pendentes===1?'Laudo pendente':pendentes+' laudos pendentes':'',
  novos.some(x=>x.estado==='conferir')?'Conferir exame':''
 ].filter(Boolean).join(' · ')}</span>
}
export function PortalImagem(props:Props){
 const {s,update,confirmarSalvamento}=props
 const {chave,cnes,pronto,identidade,itens,ocupado,atualizar,aviso}=useImagem(props)
 const [salvo,setSalvo]=useState<{chave:string;texto:string;ocupado?:boolean}>()
 if(!props.numero||!props.setor||!cnes)return null
 const mensagem=salvo?.chave===chave?salvo:undefined
 async function confirmar(e:Estudo){
  if(mensagem?.ocupado||registrado(s,e))return
  setSalvo({chave,texto:'Salvando…',ocupado:true})
  update(st=>incorporarEstudos(st,identidade,[e]))
  const ok=await confirmarSalvamento?.(st=>identidadePortal(st)===identidade&&!!st.examesImagem?.some(x=>x.id===e.id&&x.laudo===e.conclusao)).catch(()=>false)
  setSalvo({chave,texto:ok?'Laudo salvo.':'Gravação no banco ainda não confirmada.'})
 }
 return <div key={chave} className="min-w-0 space-y-1 rounded-lg border border-primary/20 bg-primary/5 p-2 text-xs">
  <div className="flex flex-wrap items-center justify-between gap-1">
   <strong className="text-primary">Imagem · {cnes==='2694778'?'PS do Guamá':'Mário Pinotti'}</strong>
   {pronto&&<button type="button" disabled={ocupado||mensagem?.ocupado} className="min-h-8 rounded border px-2 font-semibold disabled:opacity-50" onClick={atualizar}>Atualizar</button>}
  </div>
  <p aria-live="polite">{aviso}</p>
  {itens.map(e=>{
   const rotulo=e.data.split('-').reverse().join('/')+' '+e.hora+' · '+e.tipo
   if(e.estado!=='liberado'||!e.conclusao||registrado(s,e))return <div key={e.id} className="flex flex-wrap justify-between gap-1 border-t pt-1">
    <span>{rotulo}</span><strong>{registrado(s,e)?'Já registrado':e.estado==='pendente'?'Exame realizado · Laudo pendente':'Conferir leitura'}</strong>
   </div>
   return <details key={e.id} className="border-t pt-1"><summary className="cursor-pointer py-2">{rotulo} · <strong className="text-primary">Laudo liberado</strong></summary>
    <div className="whitespace-pre-wrap break-words rounded bg-background p-2"><b>Conclusão</b>{'\n'}{e.conclusao}</div>
    <div className="flex justify-end pt-1"><button type="button" className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground" disabled={mensagem?.ocupado} onClick={()=>void confirmar(e)}>Confirmar laudo</button></div>
   </details>
  })}
  <p role="status">{mensagem?.texto}</p>
 </div>
}
