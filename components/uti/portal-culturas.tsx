import {useEffect,useRef,useState} from 'react'
import type {AmostraPortal} from '@/lib/culturas-diagnogest'
import {identidadePortal} from '@/lib/portal-imagem'
import {CULTURAS,type LeitoState,type ColetaCulturaP6} from '@/lib/uti'
import {criarConsulta,type LeitoPortal} from './consulta-portais'
import {avisoHistorico,situacoes} from './portal-laboratorio'
import type {SectionProps} from './types'

const useCulturas=criarConsulta<AmostraPortal>('/api/lab-diagnogest?culturas=1',r=>{
 const qtd=r.blocos.length||0
 const resumo=qtd?(qtd===1?'1 registro encontrado':qtd+' registros encontrados'):
 r.pedidos?'Nenhuma cultura reconhecida nos documentos lidos.':r.estado==='sem-exames'?r.falhas?.length&&!r.listaVisivel?'Consulta incompleta.':r.listaVisivel?'Nenhuma cultura localizada na lista visível.':'Nenhum pedido encontrado.':r.estado==='pendente'?'Há pedido pendente sem identificação da cultura.':situacoes[r.estado]||'Não foi possível consultar as culturas.'
 return {itens:r.blocos,aviso:[r.filtro?'Filtro CULT ·':'',resumo,avisoHistorico(r)].filter(Boolean).join(' ')}
})
function anterior(s:LeitoState,id:string){
 for(const [tipo,grupo] of Object.entries(s.culturas||{})){
  const coleta=grupo.coletas?.find(c=>c.id===id)
  if(coleta)return {tipo,coleta}
 }
}
type Props=LeitoPortal&Pick<SectionProps,'update'|'confirmarSalvamento'>
const campo='block w-full min-w-0 rounded border bg-background p-2 text-sm'
const botao='rounded bg-primary px-3 py-2 font-bold text-primary-foreground disabled:opacity-50'
export function PortalCulturas(props:Props){
 const {s,update,confirmarSalvamento}=props
 const {itens,identidade,chave,cnes,pronto,ocupado,atualizar,aviso}=useCulturas(props)
 const [edicao,editar]=useState<AmostraPortal>()
 const [mensagem,avisar]=useState('')
 const [salvando,gravar]=useState(false)
 const form=useRef<HTMLDivElement>(null)
 useEffect(()=>{editar(undefined);avisar('');gravar(false)},[chave])
 if(!props.numero||!props.setor||!cnes||!pronto||!aviso&&!edicao&&!mensagem)return null
 const alterar=(v:Partial<AmostraPortal>)=>editar(atual=>atual?{...atual,...v}:atual)
 const revisar=(a:AmostraPortal)=>{
  if(edicao&&!window.confirm('Descartar a edição em andamento?'))return
  editar({...a,tipo:a.tipo.includes('conferir')||a.tipo==='Antibiograma separado'?'':a.tipo})
  avisar('')
  requestAnimationFrame(()=>form.current?.scrollIntoView({block:'center'}))
 }
 async function salvar(a:AmostraPortal){
  if(salvando||!a.tipo.trim()||(!a.data&&!(a.amostraPendente&&a.estado==='Pendente'))||a.estado==='Conferir'||a.estado!=='Pendente'&&!a.detalhe.trim())return
  const pendente=a.estado==='Pendente'
  const aguardando=pendente&&a.amostraPendente&&!a.data
  const c:ColetaCulturaP6={id:a.id,on:true,data:a.data,hora:aguardando?'':a.hora,solicitacao:a.solicitacao,amostra:a.amostra.trim(),material:a.material.trim(),coletaConfirmada:!aguardando,pendente,detalhe:aguardando?'Amostra pendente':a.detalhe.trim(),sensibilidade:a.sensibilidade.trim(),resultadoData:a.resultadoData}
  const tipo=a.tipo.trim()
  gravar(true);avisar('Salvando…')
  update(st=>{
   if(identidadePortal(st)!==identidade)return st
   const antes=anterior(st,a.id)
   if(antes&&(!antes.coleta.pendente||pendente))return st
   const culturas={...st.culturas}
   if(antes)culturas[antes.tipo]={...culturas[antes.tipo],coletas:culturas[antes.tipo].coletas?.filter(x=>x.id!==c.id)}
   const grupo=culturas[tipo]||{on:false,data:'',detalhe:''}
   culturas[tipo]={...grupo,coletas:[...(grupo.coletas||[]),c]}
   return {...st,culturas}
  })
  const ok=await confirmarSalvamento?.(st=>identidadePortal(st)===identidade&&!!st.culturas[tipo]?.coletas?.some(x=>x.id===c.id&&x.data===c.data&&x.pendente===pendente&&x.detalhe===c.detalhe&&x.sensibilidade===c.sensibilidade)).catch(()=>false)
  gravar(false);avisar(ok?'Cultura registrada.':'Gravação ainda não confirmada.')
  if(ok)editar(undefined)
 }
 return <div className="min-w-0 space-y-2 text-xs">
  <div className="flex flex-wrap items-center gap-2"><b>Culturas · pesquisa por procedimento</b>
   <button type="button" className="ml-auto rounded border px-2 py-1" disabled={ocupado||salvando} onClick={atualizar}>Atualizar</button>
  </div>
  <p role="status">{aviso}</p>
  {itens.map(a=>{
   const registro=anterior(s,a.id)
   if(registro&&(!registro.coleta.pendente||a.estado==='Pendente'))return null
   const situacao=a.amostraPendente?'Amostra pendente':a.situacao||a.estado
   const quando=a.data?a.data.split('-').reverse().join('/'):a.solicitacao?'Solicitada em '+a.solicitacao.split('-').reverse().join('/'):''
   return <details key={a.id} className="rounded border bg-background p-2">
    <summary className="cursor-pointer font-semibold">{[a.tipo,a.material,a.amostra,quando,a.hora,situacao].filter(Boolean).join(' · ')}</summary>
    {a.situacao&&a.situacao!==situacao&&<p>{a.situacao}</p>}
    {a.resultadoData&&<div>Liberado em {a.resultadoData.split('-').reverse().join('/')}</div>}
    {a.detalhe&&<p className="py-1">{a.detalhe}</p>}
    {a.sensibilidade&&<div className="whitespace-pre-wrap break-words">{a.sensibilidade}</div>}
    <details><summary className="cursor-pointer py-2 text-primary">Ver leitura original</summary><div className="whitespace-pre-wrap break-words">{a.leitura}</div></details>
    <div className="flex justify-end"><button type="button" disabled={salvando} className={botao} onClick={()=>revisar(a)}>{registro?'Atualizar resultado':'Adicionar'}</button></div>
   </details>
  })}
  {edicao&&<div ref={form} className="space-y-2 rounded border bg-background p-2">
   {edicao.amostraPendente&&<b>Amostra pendente. Deixe a coleta em branco enquanto aguarda a amostra.</b>}
   <div className="grid grid-cols-2 gap-2">
    {(edicao.amostraPendente||edicao.solicitacao)&&<label>Solicitação<input className={campo} type="date" value={edicao.solicitacao||''} onChange={e=>alterar({solicitacao:e.target.value})}/></label>}
    <label>Cultura<select className={campo} value={edicao.tipo} onChange={e=>alterar({tipo:e.target.value})}><option value="">Confira o tipo</option>{CULTURAS.map(t=><option key={t}>{t}</option>)}</select></label>
    <label>Material / local<input className={campo} value={edicao.material} onChange={e=>alterar({material:e.target.value})}/></label>
    <label>Amostra<input className={campo} value={edicao.amostra} onChange={e=>alterar({amostra:e.target.value})}/></label>
    <label>Coleta<input className={campo} type="date" value={edicao.data} onChange={e=>alterar({data:e.target.value})}/></label>
    <label>Horário<input className={campo} type="time" value={edicao.hora} onChange={e=>alterar({hora:e.target.value})}/></label>
    <label>Liberação<input className={campo} type="date" value={edicao.resultadoData} onChange={e=>alterar({resultadoData:e.target.value})}/></label>
   </div>
   <label className="block">Situação<select className={campo} value={edicao.estado} onChange={e=>alterar({estado:e.target.value as AmostraPortal['estado']})}><option>Conferir</option><option>Pendente</option><option>Resultado disponível</option></select></label>
   <label className="block">Patógeno / resultado<textarea rows={2} className={campo} value={edicao.detalhe} onChange={e=>alterar({detalhe:e.target.value})}/></label>
   <label className="block">Antibiograma / sensibilidade<textarea rows={5} className={campo} value={edicao.sensibilidade} onChange={e=>alterar({sensibilidade:e.target.value})}/></label>
   <div className="flex justify-end gap-2">
    <button type="button" className="rounded border px-3" disabled={salvando} onClick={()=>editar(undefined)}>Cancelar</button>
    <button type="button" className={botao} disabled={salvando||!edicao.tipo||(!edicao.data&&!(edicao.amostraPendente&&edicao.estado==='Pendente'))||edicao.estado==='Conferir'||edicao.estado!=='Pendente'&&!edicao.detalhe.trim()||!!anterior(s,edicao.id)&&edicao.estado==='Pendente'} onClick={()=>void salvar(edicao)}>Salvar alterações</button>
   </div>
  </div>}
  <p role="status">{mensagem}</p>
 </div>
}
