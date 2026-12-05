'use client'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import type {LeitoState} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {numeroFisicoLeito,rotaSetor,rotuloLeitoP6} from '@/lib/setores-p6'
import {CATALOGO_SOLICITACOES_P6} from '@/lib/catalogo-solicitacoes-p6'
import {criarSolicitacaoMedicaP6,normalizarBuscaExameP6,unirCatalogoExamesP6,type ExameCatalogoP6,type SolicitacaoMedicaP6} from '@/lib/solicitacoes-medicas-p6'
import {abrirPdfSolicitacaoP6} from '@/lib/pdf-solicitacoes-p6'
type Props={s:LeitoState;numero:number;setor:string;hoje:string;hospital:string;profissional:string;somenteLeitura?:boolean;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>;onClose:()=>void;documentos:ReactNode}
function Janela({titulo,onClose,children}:{titulo:string;onClose:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDivElement>(null),fechar=useRef(onClose);fechar.current=onClose
 useEffect(()=>{const antes=document.activeElement;ref.current?.focus();return()=>{if(antes instanceof HTMLElement&&antes.isConnected)antes.focus()}},[])
 return createPortal(<div className="p6-medical-overlay" onClick={e=>{if(e.target===e.currentTarget)fechar.current()}}><div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={titulo} className="p6-medical-dialog" onKeyDown={e=>{
  if(e.key==='Escape'){e.stopPropagation();fechar.current()}
  if(e.key==='Tab'){const itens=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,a[href]')).filter(el=>el.getClientRects().length),primeiro=itens[0],ultimo=itens.at(-1);if(!primeiro){e.preventDefault();return}if(e.shiftKey&&(document.activeElement===primeiro||document.activeElement===ref.current)){e.preventDefault();ultimo?.focus()}else if(!e.shiftKey&&(document.activeElement===ultimo||document.activeElement===ref.current)){e.preventDefault();primeiro.focus()}}
 }}><header className="p6-painel-cabecalho"><strong>{titulo}</strong><button type="button" aria-label={'Fechar '+titulo} onClick={()=>fechar.current()}>×</button></header>{children}</div></div>,document.body)
}
export function OpcoesMedicasP6({s,numero,setor,hoje,hospital,profissional,somenteLeitura=false,update,confirmarSalvamento,onClose,documentos}:Props){
 const [janela,setJanela]=useState<'solicitacoes'|'documentos'|null>(null),[busca,setBusca]=useState(''),[catalogo,setCatalogo]=useState(CATALOGO_SOLICITACOES_P6),[fonte,setFonte]=useState('Catálogo local'),[selecionados,setSelecionados]=useState<Record<string,ExameCatalogoP6&{complemento?:string}>>({})
 const [data,setData]=useState(hoje),[local,setLocal]=useState(setor),[indicacao,setIndicacao]=useState(''),[manual,setManual]=useState(''),[ocupado,setOcupado]=useState(false),[aviso,setAviso]=useState('')
 const identidade=identidadeCondutas(numero,setor,s),refIdentidade=useRef(identidade),montado=useRef(true),impressao=useRef(false),rascunho=useRef<SolicitacaoMedicaP6|null>(null)
 refIdentidade.current=identidade
 useEffect(()=>{montado.current=true;return()=>{montado.current=false}},[])
 useEffect(()=>{
  if(janela!=='solicitacoes')return
  const abort=new AbortController()
  void fetch(rotaSetor('/api/sigtap-exames',setor),{signal:abort.signal}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(!abort.signal.aborted){setCatalogo(unirCatalogoExamesP6(CATALOGO_SOLICITACOES_P6,Array.isArray(d.procedimentos)?d.procedimentos:[]));setFonte('Catálogo local + SIGTAP')}}).catch(()=>{if(!abort.signal.aborted)setFonte('Catálogo local · SIGTAP indisponível no momento')})
  return()=>abort.abort()
 },[janela,setor])
 const historico=s.solicitacoesMedicasP6||[],itens=Object.values(selecionados),termos=normalizarBuscaExameP6(busca).split(' ').filter(Boolean)
 const filtrados=catalogo.filter(e=>termos.every(t=>normalizarBuscaExameP6([e.nome,e.grupo,e.subgrupo,e.codigo].join(' ')).includes(t)))
 const grupos=[...new Set(filtrados.map(e=>e.grupo))]
 const escolher=(e:ExameCatalogoP6,marcado:boolean)=>{rascunho.current=null;setSelecionados(prev=>{const novo={...prev};if(marcado)novo[e.id]=e;else delete novo[e.id];return novo})}
 const imprimir=async(registro:SolicitacaoMedicaP6)=>{if(impressao.current)return;impressao.current=true;const aba=window.open('about:blank','_blank');if(aba)aba.opener=null;try{await abrirPdfSolicitacaoP6(registro,aba)}catch{if(montado.current)setAviso('Não foi possível abrir o PDF. A solicitação continua salva para reimpressão.')}finally{impressao.current=false}}
 const gerar=async()=>{
  if(ocupado||somenteLeitura||!itens.length)return
  setOcupado(true);setAviso('Salvando solicitação…')
  const aba=window.open('about:blank','_blank');if(aba)aba.opener=null
  const paciente=identidade
  try{
   const registro=rascunho.current||criarSolicitacaoMedicaP6({data,paciente:{nome:s.nomeCompleto||s.iniciais||'',prontuario:s.prontuario||'',setor,leito:String(numeroFisicoLeito(setor,numero)),hospital,nascimento:s.dataNascimento},profissional,localColeta:local.trim()||setor,indicacao},itens,historico)
   rascunho.current=registro
   update(prev=>{if(identidadeCondutas(numero,setor,prev)!==paciente)throw Error('O paciente do leito mudou. Reabra a solicitação.');return {...prev,solicitacoesMedicasP6:[...(prev.solicitacoesMedicasP6||[]).filter(r=>r.id!==registro.id),registro]}})
   const ok=await confirmarSalvamento(atual=>identidadeCondutas(numero,setor,atual)===paciente&&Boolean(atual.solicitacoesMedicasP6?.some(r=>r.id===registro.id&&r.exames.length===registro.exames.length&&r.exames.every((e,i)=>e.chave===registro.exames[i]?.chave))))
   if(!ok)throw Error('O banco ainda não confirmou. A solicitação foi mantida; tente novamente para imprimir.')
   if(!montado.current||refIdentidade.current!==paciente){aba?.close();return}
   await abrirPdfSolicitacaoP6(registro,aba)
   setAviso('Solicitação salva. PDF aberto para impressão.');setSelecionados({});rascunho.current=null
  }catch(e){aba?.close();if(montado.current)setAviso(e instanceof Error?e.message:'Não foi possível salvar a solicitação.')}
  finally{if(montado.current)setOcupado(false)}
 }
 const fechar=()=>{if(!ocupado)setJanela(null)}
 return <>
  <header className="p6-painel-cabecalho"><strong>Opções</strong><button type="button" aria-label="Recolher opções médicas" onClick={onClose}>×</button></header>
  <div className="p6-opcoes-medicas-lista"><button type="button" onClick={()=>setJanela('solicitacoes')}><span>1</span><div><strong>Solicitações médicas</strong><small>Selecionar e imprimir exames</small></div></button><button type="button" onClick={()=>setJanela('documentos')}><span>2</span><div><strong>Documentos médicos</strong><small>Formulários e impressos</small></div></button></div>
  {janela==='documentos'&&<Janela titulo="Documentos médicos" onClose={fechar}><div className="p6-medical-dialog-body">{documentos}</div></Janela>}
  {janela==='solicitacoes'&&<Janela titulo="Solicitações médicas" onClose={fechar}>
   <div className="p6-medical-dialog-body">
    <p className="p6-medical-paciente"><strong>{s.nomeCompleto||s.iniciais||'Paciente não identificado'}</strong><span>{setor} · Leito {rotuloLeitoP6(setor,numero)} · Prontuário {s.prontuario||'não informado'}</span></p>
    <div className="p6-solicitacao-campos"><label>Data<input type="date" value={data} disabled={ocupado} onChange={e=>{setData(e.target.value);rascunho.current=null}}/></label><label>Local de coleta / realização<input value={local} disabled={ocupado} onChange={e=>{setLocal(e.target.value);rascunho.current=null}}/></label></div>
    <label className="p6-solicitacao-indicacao">Indicação clínica / observações<textarea rows={2} value={indicacao} disabled={ocupado} onChange={e=>{setIndicacao(e.target.value);rascunho.current=null}}/></label>
    <label className="p6-solicitacao-busca">Buscar exame<input type="search" value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Nome, região, abreviação ou código SUS…"/></label>
    <p className="p6-catalogo-fonte">{fonte} · {catalogo.length} exames</p>
    <fieldset disabled={ocupado||somenteLeitura} className="p6-catalogo-grupos">
     {grupos.map(grupo=><details key={grupo} open={termos.length?true:undefined}><summary>{grupo}<span>{filtrados.filter(e=>e.grupo===grupo).length}</span></summary>{[...new Set(filtrados.filter(e=>e.grupo===grupo).map(e=>e.subgrupo||'Exames'))].map(sub=><details key={sub} className="p6-catalogo-subgrupo" open={termos.length?true:undefined}><summary>{sub}</summary><div className="p6-catalogo-exames">{filtrados.filter(e=>e.grupo===grupo&&(e.subgrupo||'Exames')===sub).map(e=><label key={e.id}><input type="checkbox" checked={!!selecionados[e.id]} onChange={ev=>escolher(e,ev.target.checked)}/><span>{e.nome}</span></label>)}</div></details>)}</details>)}
     {!filtrados.length&&<p>Nenhum exame encontrado. Você pode acrescentar o nome abaixo.</p>}
     <div className="p6-exame-manual"><label>Outro exame<input value={manual} onChange={e=>setManual(e.target.value)} placeholder="Nome completo do exame"/></label><button type="button" disabled={!manual.trim()} onClick={()=>{const e={id:'manual-'+crypto.randomUUID(),nome:manual.trim(),grupo:'Outros exames',subgrupo:'Adicionados manualmente'};escolher(e,true);setManual('')}}>Adicionar</button></div>
    </fieldset>
    {itens.length>0&&<section className="p6-exames-selecionados"><h3>Selecionados ({itens.length})</h3>{itens.map(e=><div key={e.id}><div><strong>{e.nome}</strong><button type="button" disabled={ocupado} aria-label={'Remover '+e.nome+' da seleção'} onClick={()=>escolher(e,false)}>×</button></div><input aria-label={'Complemento de '+e.nome} disabled={ocupado} placeholder="Lado, contraste, material, amostras ou observações (opcional)" value={e.complemento||''} onChange={ev=>{const complemento=ev.target.value;rascunho.current=null;setSelecionados(prev=>({...prev,[e.id]:{...prev[e.id],complemento}}))}}/></div>)}</section>}
    {historico.length>0&&<details className="p6-solicitacoes-historico"><summary>Solicitações salvas ({historico.length})</summary>{[...historico].reverse().map(r=><article key={r.id}><strong>{r.data.split('-').reverse().join('/')} · {r.exames.length} exame(s)</strong><small>{r.profissional}</small><ul>{r.exames.map(e=><li key={e.chave}>{e.nome}<code>{e.chave}</code></li>)}</ul><button type="button" onClick={()=>void imprimir(r)}>Reimprimir</button></article>)}</details>}
   </div>
   <footer className="p6-medical-dialog-footer"><span role="status">{aviso}</span><button type="button" disabled={ocupado} onClick={fechar}>Fechar</button><button type="button" className="p6-acao-primaria" disabled={ocupado||somenteLeitura||!itens.length||!data||!(s.nomeCompleto||s.iniciais)} onClick={()=>void gerar()}>{ocupado?'Salvando…':`Gerar solicitação (${itens.length})`}</button></footer>
  </Janela>}
 </>
}
