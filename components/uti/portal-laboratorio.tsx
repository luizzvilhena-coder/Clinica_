import {RenovarAcessoConsulta} from './renovar-acesso-consulta'
import {labGasoSalvoP6,type BlocoLabGasoP6} from '@/lib/laboratorio-gasometria-p6'
import {criarConsulta,type LeitoPortal} from './consulta-portais'

export const situacoes:Record<string,string>={
 'sem-exames':'',
 pendente:'Resultado pendente',
 conferir:'A leitura do resultado não foi concluída.',
 nomeCadastro:'A busca não encontrou o nome completo na lista do laboratório.',
 nascimentoCadastro:'Cadastro localizado, mas a data de nascimento não confere.',
 nome:'O nome no cabeçalho do laudo não confere com o do leito.',
 nascimento:'A data de nascimento não foi localizada ou não coincide com a do leito.',
 duplicado:'Há mais de um cadastro com o mesmo nome e nascimento.',
 cabecalho:'O laudo não mostrou nome e nascimento completos para confirmar a identidade.',
 liberado:'Resultado disponível'
}
type Coleta=BlocoLabGasoP6&{leitura?:string;situacaoPortal?:'pendente'|'incompleto';pedido?:boolean;exame?:string}
function ultimosDias(itens:Coleta[]){
 const ordenados=[...itens].sort((a,b)=>(b.date+(b.horaColeta||'')).localeCompare(a.date+(a.horaColeta||'')))
 const dias=new Set([...new Set(ordenados.map(b=>b.date))].slice(0,5))
 return ordenados.filter(b=>dias.has(b.date))
}
const quando=(b:Coleta)=>b.date.split('-').reverse().join('/')+(b.horaColeta?' às '+b.horaColeta:'')
function repetida(s:LeitoPortal['s'],b:Coleta){
 if(b.situacaoPortal)return false
 if(labGasoSalvoP6(s,b)||s.labHistory?.some(x=>x.id===b.id||x.partesColeta?.some(p=>p.id===b.id)))return true
 const mesmaHora=(dia:string,hora?:string)=>dia===b.date&&(hora||'')===(b.horaColeta||'')
 const campos=Object.entries(b.values).filter(([,v])=>v!==undefined&&v!=='')
 const laboratorio=!campos.length||s.labHistory?.some(l=>mesmaHora(l.date,l.horaColeta)&&campos.every(([k,v])=>
  k==='outrosExames'?(b.values.outrosExames||[]).every(e=>l.values.outrosExames?.some(x=>x.nome===e.nome&&x.valor===e.valor)):
  l.values[k as keyof typeof l.values]===v))
 return !!laboratorio&&(b.gasometrias||[]).every(g=>s.gasometriasP6?.some(x=>mesmaHora(x.data,x.horaColeta)&&x.tipo===g.tipo&&JSON.stringify(x.valores)===JSON.stringify(g.valores)&&JSON.stringify(x.complementares)===JSON.stringify(g.complementares)))
}
const motivos:Record<string,string>={
 abrirFiltros:'Não encontrei o botão Exibir filtros na ficha do paciente.',
 campoProcedimento:'Não identifiquei a caixa ao lado de Procedimento.',
 valorProcedimento:'A caixa de Procedimento não manteve o texto CULT.',
 envioProcedimento:'Não consegui concluir o preenchimento e o envio com Enter.',
 retornoProcedimento:'Enviei CULT com Enter, mas não consegui ler a resposta do filtro.',

 listaCultura:'Filtro CULT indisponível. Busca feita pelos códigos visíveis na ficha.',
 codigos:'Não foi possível reabrir a lista de códigos após o filtro CULT.',
 leitura:'O laudo abriu, mas a leitura não foi confirmada.',lista:'A lista de pedidos anteriores não carregou.',abertura:'Não foi possível abrir um dos pedidos.',
 bloqueado:'Há pedido sem acesso ao resultado.',troca:'O portal não mudou para o pedido anterior.',
 tempo:'Terminou o tempo de consulta dos pedidos anteriores.'
}
export function avisoHistorico(r:any){
 const mensagens=(r.falhas||[]).filter((k:string)=>k!==r.estado||r.blocos.length).map((k:string)=>motivos[k]||situacoes[k]).filter(Boolean)
 if(mensagens.length)return mensagens.join(' ')
 return r.historicoParcial?'Um ou mais pedidos não puderam ser lidos.':''
}
const useLab=criarConsulta<Coleta>('/api/lab-diagnogest',r=>({itens:ultimosDias([...r.blocos,...(r.andamentos||[])]),leitura:r.leitura,aviso:[r.leitura&&r.estado==='conferir'?'Resumo automático indisponível. Abra a leitura original.':situacoes[r.estado]??'Consulta incompleta.',r.estado==='liberado'&&r.pendentes?'Há exames pendentes.':'',r.incompletos?'Alguns exames precisam de conferência.':'',avisoHistorico(r)].filter(Boolean).join(' ')}))
export function AvisoLab(props:LeitoPortal){
 const {itens,aviso,incompleta}=useLab(props)
 const novo=itens.some(b=>!repetida(props.s,b))
 if(!novo&&!incompleta&&aviso!==situacoes.pendente)return null
 return <span className="text-xs font-bold text-primary">Laboratório · {aviso}</span>
}
export function PortalLaboratorio(props:LeitoPortal&{onAdicionar:(b:BlocoLabGasoP6)=>void;ocupadoEditor:boolean}){
 const {s,onAdicionar,ocupadoEditor}=props
 const {cnes,atualizar,leitura,itens,pronto,ocupado,aviso,chave,automatico,alterarAutomatico,podeConsultar,login}=useLab(props)
 if(!props.numero||!props.setor||!cnes)return null
 // Agrupar só os avisos idênticos na tela. Cada pedido conserva seu marcador de retomada.
 const avisos=new Set<string>()
 const novos=ultimosDias(itens).filter(b=>{
  if(b.situacaoPortal!=='incompleto')return true
  const chave=JSON.stringify([b.date,b.horaColeta,b.pedido,b.exame])
  if(avisos.has(chave))return false
  avisos.add(chave)
  return true
 })
 const nota=aviso?.replace(/^Resultado disponível[ ]*/,'')
 if(!pronto||!podeConsultar&&!novos.length&&!nota)return null
 return <div key={chave} className="space-y-2 text-xs">
  {podeConsultar&&<div className="flex flex-wrap items-center justify-between gap-1">
   <label className="flex items-center gap-1"><input type="checkbox" checked={automatico} onChange={e=>alterarAutomatico(e.target.checked)}/>Consultar laboratório e culturas ao abrir o leito</label>
   {!nota&&<button type="button" disabled={ocupadoEditor||ocupado} className="rounded border px-2 py-1" onClick={atualizar}>Atualizar laboratório</button>}
  </div>}
  {nota&&<div className="flex flex-wrap items-center justify-between gap-1">
   <strong role="status">{nota}</strong>
   {!ocupado&&<button type="button" className="ml-auto min-h-8 rounded border px-2" disabled={ocupadoEditor||ocupado} onClick={atualizar}>Atualizar</button>}
  </div>}
  {login&&<RenovarAcessoConsulta/>}
  {leitura&&<details className="border-t pt-1"><summary className="cursor-pointer py-2 font-semibold text-primary">Ver leitura original do laboratório</summary>
   <div className="whitespace-pre-wrap break-words rounded bg-background p-2">{leitura}</div>
  </details>}
  {novos.map(b=>b.situacaoPortal?<div key={b.id} className="border-t py-1 font-semibold">
   Laboratório · {b.pedido?'Pedido de ':''}{quando(b)}{b.exame?' · '+b.exame:''} · {b.situacaoPortal==='pendente'?'Resultado pendente':'O pedido não abriu no laboratório'}
  </div>:<details key={b.id} className="border-t pt-1">
   <summary className="cursor-pointer py-1 font-semibold">Laboratório · {quando(b)} · Resultado disponível{repetida(s,b)?' · Já incluído':''}</summary>
   <p className="whitespace-pre-wrap break-words rounded bg-background p-2">{b.text}</p>
   {b.leitura&&<details><summary className="cursor-pointer py-2 font-semibold text-primary">Ver leitura original do laboratório</summary>
    <div className="whitespace-pre-wrap break-words rounded bg-background p-2">{b.leitura}</div>
   </details>}
   {b.pendencias?.length?<p>Conferir antes de salvar · {b.pendencias.join(', ')}</p>:null}
   {!repetida(s,b)&&<div className="flex justify-end"><button type="button" disabled={ocupadoEditor} className="rounded bg-primary px-3 py-2 text-primary-foreground" onClick={()=>onAdicionar(b)}>Adicionar</button></div>}
  </details>)}

 </div>
}
