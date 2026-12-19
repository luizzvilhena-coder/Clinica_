import {RenovarAcessoConsulta} from './renovar-acesso-consulta'
import {parAbdomePelve,jaAdicionado,compactarLaudo,textoParaAdicionar,type Estudo} from '@/lib/portal-imagem'
import {criarConsulta,type LeitoPortal} from './consulta-portais'

type Props=LeitoPortal&{onAdicionar:(e:Estudo,laudo:string,par?:Estudo)=>void}
function ultimosDias(itens:Estudo[]){
 const ordenados=[...itens].sort((a,b)=>(b.data+b.hora).localeCompare(a.data+a.hora))
 const dias=new Set([...new Set(ordenados.map(e=>e.data))].slice(0,5))
 return ordenados.filter(e=>dias.has(e.data))
}
const useImagem=criarConsulta<Estudo>('/api/imagem-mobilemed',r=>({
 itens:ultimosDias(r.estudos),
 aviso:r.listaIncompleta?'A lista de exames de imagem não carregou.':!r.validouUnidade?'Não foi possível conferir a unidade no Mobilemed.':
 r.parcial?'Consulta parcial. Alguns laudos precisam de conferência.':
 r.estudos.length?'':
 r.homonimo?'Nascimento divergente. Nenhum laudo importado.':''
}))
function registrado(s:Props['s'],e:Estudo){
 return jaAdicionado(s.examesImagem,e)
}
export function AvisoImagem(props:LeitoPortal){
 const {itens,aviso,incompleta}=useImagem(props)
 const novos=itens.filter(x=>!registrado(props.s,x))
 const liberados=novos.filter(x=>x.estado==='liberado').length
 const pendentes=novos.filter(x=>x.estado==='pendente').length
 if(!novos.length)return incompleta?<span className="text-xs font-bold text-primary">Imagem · {aviso}</span>:null
 return <span className="text-xs font-bold text-primary">Imagem · {[
  liberados?liberados===1?'Laudo liberado':liberados+' laudos liberados':'',
  pendentes?pendentes===1?'Laudo pendente':pendentes+' laudos pendentes':'',
  novos.some(x=>x.estado==='conferir'&&x.leitura)?'Leitura original disponível':'',
  novos.some(x=>x.estado==='conferir'&&!x.leitura)?'Conferir exame':''
 ].filter(Boolean).join(' · ')}</span>
}
export function PortalImagem(props:Props){
 const {s,onAdicionar}=props
 const {chave,cnes,pronto,itens,ocupado,atualizar,aviso,automatico,alterarAutomatico,podeConsultar,login}=useImagem(props)
 if(!props.numero||!props.setor||!cnes)return null
 const novos=ultimosDias(itens)
 if(!pronto||!podeConsultar&&!novos.length&&!aviso)return null
 return <div key={chave} className="min-w-0 space-y-1 text-xs">
  {podeConsultar&&<div className="flex flex-wrap items-center justify-between gap-1">
   <label className="flex items-center gap-1"><input type="checkbox" checked={automatico} onChange={e=>alterarAutomatico(e.target.checked)}/>Consultar imagens ao abrir o leito</label>
   {!aviso&&<button type="button" disabled={ocupado} className="rounded border px-2 py-1" onClick={atualizar}>Atualizar imagens</button>}
  </div>}
  {aviso&&<div className="flex flex-wrap items-center justify-between gap-1">
   <span role="status">{aviso}</span>
   <button type="button" className="ml-auto min-h-8 rounded border px-2" disabled={ocupado} onClick={atualizar}>Atualizar</button>
  </div>}
  {login&&<RenovarAcessoConsulta/>}
  {novos.map(e=>{
   const rotulo=e.data.split('-').reverse().join('/')+' '+e.hora+' · '+e.tipo+(e.referencia?' · '+e.referencia:'')
   if(registrado(s,e))return <div key={e.id} className="border-t py-1 font-semibold">{rotulo} · Laudo já incluído</div>
   const par=parAbdomePelve(e,novos.filter(x=>!registrado(s,x)))
   const texto=textoParaAdicionar(e)
   const original=compactarLaudo(e.leitura||'')
   if(e.estado==='pendente')return <div key={e.id} className="flex flex-wrap justify-between gap-1 border-t pt-1">
    <span>{rotulo}</span><strong>Exame realizado · Laudo pendente</strong>
   </div>
   return <details key={e.id} className="border-t pt-1">
    <summary className="cursor-pointer py-2">{rotulo} · <strong className="text-primary">{e.estado==='liberado'?'Laudo liberado':original?'Ver laudo original':'Leitura indisponível · Ver motivo'}</strong></summary>
    {e.motivo&&<p>{e.motivo}</p>}
    <div className="whitespace-pre-line break-words rounded bg-background p-2 leading-tight">{texto||original||(!e.motivo&&'O texto do laudo não foi recebido.')}</div>
    {texto&&original&&texto!==original&&<details><summary className="cursor-pointer py-2 text-primary">Ver documento completo</summary><div className="whitespace-pre-line break-words rounded bg-background p-2 leading-tight">{original}</div></details>}
    {par&&<p className="pt-2 font-semibold">Mesmo laudo em {par.tipo}.</p>}
    {texto&&<div className="flex flex-wrap justify-end gap-2 pt-1">
     {par&&<button type="button" className="rounded border border-primary px-3 py-2 font-semibold text-primary" onClick={()=>onAdicionar(e,texto,par)}>Adicionar aos dois</button>}<button type="button" className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={()=>onAdicionar(e,texto)}>Adicionar</button></div>}
   </details>
  })}

 </div>
}
