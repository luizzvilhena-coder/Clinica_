'use client'
import {DestinoDocumentoPesquisaP6} from './destino-documento-pesquisa-p6'
import {guardarContextoLeitoP6} from '@/lib/contexto-leito-p6'
import {ProntuarioMedicoP6} from './prontuario-medico-p6'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {OPCOES_LEITO_P6,type OpcaoLeitoP6} from '@/lib/opcoes-leito-p6'
import type {LeitoState} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {numeroFisicoLeito,rotaSetor,rotuloLeitoP6} from '@/lib/setores-p6'
import {CATALOGO_SOLICITACOES_P6} from '@/lib/catalogo-solicitacoes-p6'
import {lerPadroesExamesP6,aplicarPadraoExamesP6,validarPadraoExamesP6,type PadraoExamesP6} from '@/lib/padroes-exames-p6'
import {nomeExameExibicaoP6,criarSolicitacaoMedicaP6,chaveSolicitacaoMedicaP6,normalizarBuscaExameP6,unirCatalogoExamesP6,type ExameCatalogoP6,type SolicitacaoMedicaP6} from '@/lib/solicitacoes-medicas-p6'
import {abrirPdfSolicitacaoP6} from '@/lib/pdf-solicitacoes-p6'
type Props={opcaoInicial?:OpcaoLeitoP6;onFecharJanela?:()=>void;s:LeitoState;numero:number;setor:string;hoje:string;hospital:string;profissional:string;somenteLeitura?:boolean;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>;onClose:()=>void;documentos:ReactNode;evolucao?:ReactNode;prescricao?:ReactNode;ferramentas?:ReactNode;destino?:HTMLElement|null;painelVisivel?:boolean;ativa?:boolean}
function Janela({titulo,paciente,onClose,children,aberta=true,bloqueada=false}:{bloqueada?:boolean;titulo:string;paciente:string;onClose:()=>void;children:ReactNode;aberta?:boolean}){
 const ref=useRef<HTMLDivElement>(null),fechar=useRef(onClose);fechar.current=onClose
 useEffect(()=>{if(!aberta)return;const antes=document.activeElement;ref.current?.focus({preventScroll:true});return()=>{if(antes instanceof HTMLElement&&antes.isConnected)antes.focus({preventScroll:true})}},[aberta])
 return createPortal(<div hidden={!aberta} className="p6-medical-overlay" onClick={e=>{if(e.target===e.currentTarget)fechar.current()}}><div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={titulo} className="p6-medical-dialog p6-clinical-ui" data-documentos={titulo==='Documentos médicos'} data-opcao-medica={titulo} onKeyDown={e=>{
  if(e.key==='Escape'){e.stopPropagation();fechar.current()}
  if(e.key==='Tab'){const itens=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,a[href]')).filter(el=>el.getClientRects().length),primeiro=itens[0],ultimo=itens.at(-1);if(!primeiro){e.preventDefault();return}if(e.shiftKey&&(document.activeElement===primeiro||document.activeElement===ref.current)){e.preventDefault();ultimo?.focus()}else if(!e.shiftKey&&(document.activeElement===ultimo||document.activeElement===ref.current)){e.preventDefault();primeiro.focus()}}
 }}><header className="p6-painel-cabecalho"><strong className="min-w-0 flex-1 whitespace-normal break-words">{titulo}<span className="ml-2 font-normal">{paciente}</span></strong><button data-p6-x type="button" aria-label={'Fechar '+titulo} disabled={bloqueada} onClick={()=>fechar.current()} data-p6-acao="fechar">×</button></header>{children}</div></div>,document.body)
}
export function OpcoesMedicasP6({opcaoInicial,onFecharJanela,s,numero,setor,hoje,hospital,profissional,somenteLeitura=false,update,confirmarSalvamento,onClose,documentos,evolucao,prescricao,ferramentas,destino,painelVisivel=true,ativa=true}:Props){
 const paciente=(s.nomeCompleto||s.iniciais||'Paciente não identificado')+' · '+setor+' · Leito '+rotuloLeitoP6(setor,numero)
 const [janela,setJanela]=useState<OpcaoLeitoP6|null>(null),[busca,setBusca]=useState(''),[catalogo,setCatalogo]=useState(CATALOGO_SOLICITACOES_P6),[fonte,setFonte]=useState('Catálogo local'),[selecionados,setSelecionados]=useState<Record<string,ExameCatalogoP6&{complemento?:string}>>({})
 const [destinoDocumento,setDestinoDocumento]=useState<{id:string;revisao:number}|null>(null)
 const [visitadas,setVisitadas]=useState<Partial<Record<OpcaoLeitoP6,boolean>>>({})
 const abrir=(opcao:OpcaoLeitoP6)=>{if(opcao==='evolucao')guardarContextoLeitoP6(identidadeCondutas(numero,setor,s),{evolucao:true,origemEvolucao:'opcoes'});setVisitadas(v=>({...v,[opcao]:true}));setJanela(opcao)}
 useEffect(()=>{if(!ativa)setJanela(null);else if(opcaoInicial)abrir(opcaoInicial)},[ativa,opcaoInicial])
 useEffect(()=>{const escutar=(e:Event)=>{const d=(e as CustomEvent).detail;if(ativa&&d?.numero===numero&&d?.setor===setor&&OPCOES_LEITO_P6.some(o=>o.id===d.opcao)){if(d.documento)setDestinoDocumento(prev=>({id:d.documento,revisao:(prev?.revisao||0)+1}));if(typeof d.buscaExame==='string')setBusca(d.buscaExame);abrir(d.opcao)}};window.addEventListener('uti:abrir-opcao-medica',escutar);return()=>window.removeEventListener('uti:abrir-opcao-medica',escutar)},[ativa,numero,setor])
 useEffect(()=>{const fechar=()=>setJanela(null);window.addEventListener('uti:fechar-janelas-trabalho',fechar);return()=>window.removeEventListener('uti:fechar-janelas-trabalho',fechar)},[])
 const [data,setData]=useState(hoje),[local,setLocal]=useState(setor),[indicacao,setIndicacao]=useState(''),[manual,setManual]=useState(''),[ocupado,setOcupado]=useState(false),[aviso,setAviso]=useState('')
 const [padroes,setPadroes]=useState<PadraoExamesP6[]>([]),[padraoEscolhido,setPadraoEscolhido]=useState(''),[origemPadrao,setOrigemPadrao]=useState<{tipo:'selecao'}|{tipo:'historico';id:string}|null>(null),[nomePadrao,setNomePadrao]=useState(''),[salvandoPadrao,setSalvandoPadrao]=useState(false),[avisoPadrao,setAvisoPadrao]=useState('')
 const botaoPadrao=useRef<HTMLButtonElement>(null),campoPadrao=useRef<HTMLInputElement>(null),gravandoPadrao=useRef(false),versaoPadroes=useRef(0)
 useEffect(()=>{if(janela==='solicitacoes'&&origemPadrao)campoPadrao.current?.focus({preventScroll:origemPadrao.tipo==='selecao'})},[janela,origemPadrao])
 const identidade=identidadeCondutas(numero,setor,s),refIdentidade=useRef(identidade),montado=useRef(true),impressao=useRef(false),rascunho=useRef<SolicitacaoMedicaP6|null>(null)
 refIdentidade.current=identidade
 useEffect(()=>{montado.current=true;return()=>{montado.current=false}},[])
 useEffect(()=>{
  if(janela!=='solicitacoes')return
  const abort=new AbortController()
  void fetch(rotaSetor('/api/sigtap-exames',setor),{signal:abort.signal}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(!abort.signal.aborted){setCatalogo(unirCatalogoExamesP6(CATALOGO_SOLICITACOES_P6,Array.isArray(d.procedimentos)?d.procedimentos:[]));setFonte('Catálogo local + SIGTAP')}}).catch(()=>{if(!abort.signal.aborted)setFonte('Catálogo local · SIGTAP indisponível no momento')})
  return()=>abort.abort()
 },[janela,setor])
 useEffect(()=>{
  if(janela!=='solicitacoes')return
  const abort=new AbortController(),versao=versaoPadroes.current
  void fetch('/api/padroes-exames',{signal:abort.signal,cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||'Não foi possível consultar os padrões.');return d}).then(d=>{if(!abort.signal.aborted&&versao===versaoPadroes.current)setPadroes(lerPadroesExamesP6(d.padroes))}).catch(e=>{if(!abort.signal.aborted&&versao===versaoPadroes.current)setAvisoPadrao(e instanceof Error?e.message:'Não foi possível consultar os padrões.')})
  return()=>abort.abort()
 },[janela])
 const abrirNomePadrao=(origem:NonNullable<typeof origemPadrao>,botao:HTMLButtonElement)=>{botaoPadrao.current=botao;setOrigemPadrao(origem);setNomePadrao('');setAvisoPadrao('');setAviso('')}
 const nomeExistente=nomePadrao.trim()&&padroes.some(p=>normalizarBuscaExameP6(p.nome)===normalizarBuscaExameP6(nomePadrao))
 const cancelarNomePadrao=()=>{if(gravandoPadrao.current)return;setOrigemPadrao(null);setNomePadrao('');setAvisoPadrao('');requestAnimationFrame(()=>botaoPadrao.current?.focus({preventScroll:true}))}
 const salvarPadrao=async()=>{
  if(!origemPadrao||gravandoPadrao.current||ocupado||somenteLeitura)return
  const exames=origemPadrao.tipo==='historico'?(s.solicitacoesMedicasP6||[]).find(r=>r.id===origemPadrao.id)?.exames:Object.values(selecionados)
  const padrao=validarPadraoExamesP6({nome:nomePadrao,exames})
  if(!padrao){setAvisoPadrao('Informe um nome e selecione exames válidos para o padrão.');return}
  gravandoPadrao.current=true;versaoPadroes.current++;setSalvandoPadrao(true);setAvisoPadrao('')
  try{
   const r=await fetch('/api/padroes-exames',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({padrao})}),d=await r.json()
   if(!r.ok)throw Error(d.error||'Não foi possível salvar o padrão.')
   const salvos=lerPadroesExamesP6(d.padroes),salvo=salvos.find(p=>normalizarBuscaExameP6(p.nome)===normalizarBuscaExameP6(padrao.nome))
   if(!salvo)throw Error('O padrão ainda não foi confirmado. Tente novamente.')
   if(!montado.current)return
   setPadroes(salvos);if(origemPadrao.tipo==='selecao')setPadraoEscolhido(salvo.id);setOrigemPadrao(null);setNomePadrao('');setAvisoPadrao('“'+salvo.nome+'” salvo na sua conta.')
   requestAnimationFrame(()=>botaoPadrao.current?.focus({preventScroll:true}))
  }catch(e){if(montado.current)setAvisoPadrao(e instanceof Error?e.message:'Não foi possível salvar o padrão.')}
  finally{gravandoPadrao.current=false;if(montado.current)setSalvandoPadrao(false)}
 }
 const historico=s.solicitacoesMedicasP6||[],itens=Object.values(selecionados),termos=normalizarBuscaExameP6(busca).split(' ').filter(Boolean)
 const filtrados=catalogo.filter(e=>termos.every(t=>normalizarBuscaExameP6([e.nome,e.grupo,e.subgrupo,e.codigo].join(' ')).includes(t)))
 const grupos=[...new Set(filtrados.map(e=>e.grupo))]
 const escolher=(e:ExameCatalogoP6,marcado:boolean)=>{rascunho.current=null;setSelecionados(prev=>{const novo={...prev};if(marcado)novo[e.id]=e;else delete novo[e.id];return novo})}
 const imprimir=async(registro:SolicitacaoMedicaP6)=>{if(impressao.current)return;setAvisoPadrao('');impressao.current=true;const aba=window.open('about:blank','_blank');if(aba)aba.opener=null;try{await abrirPdfSolicitacaoP6(registro,aba)}catch{if(montado.current)setAviso('Não foi possível abrir o PDF. A solicitação continua salva para reimpressão.')}finally{impressao.current=false}}
 const gerar=async()=>{
  if(ocupado||origemPadrao||gravandoPadrao.current||somenteLeitura||!itens.length)return
  setOcupado(true);setAviso('Salvando solicitação…')
  const aba=window.open('about:blank','_blank');if(aba)aba.opener=null
  const paciente=identidade
  try{
   const registro=rascunho.current||criarSolicitacaoMedicaP6({data,paciente:{nome:s.nomeCompleto||s.iniciais||'',prontuario:s.prontuario||'',setor,leito:String(numeroFisicoLeito(setor,numero)),hospital,nascimento:s.dataNascimento},profissional,localColeta:local.trim()||setor,indicacao},itens,historico)
   rascunho.current=registro
   update(prev=>{if(identidadeCondutas(numero,setor,prev)!==paciente)throw Error('O paciente do leito mudou. Reabra a solicitação.');return {...prev,solicitacoesMedicasP6:[...(prev.solicitacoesMedicasP6||[]).filter(r=>r.id!==registro.id),registro]}})
   const ok=await confirmarSalvamento(atual=>identidadeCondutas(numero,setor,atual)===paciente&&Boolean(atual.solicitacoesMedicasP6?.some(r=>r.id===registro.id&&r.exames.length===registro.exames.length&&chaveSolicitacaoMedicaP6(r)===chaveSolicitacaoMedicaP6(registro)&&r.exames.every((e,i)=>e.nome===registro.exames[i]?.nome))))
   if(!ok)throw Error('O banco ainda não confirmou. A solicitação foi mantida; tente novamente para imprimir.')
   if(!montado.current||refIdentidade.current!==paciente){aba?.close();return}
   await abrirPdfSolicitacaoP6(registro,aba)
   setAviso('Solicitação salva. PDF aberto para impressão.');setSelecionados({});setPadraoEscolhido('');rascunho.current=null
  }catch(e){aba?.close();if(montado.current)setAviso(e instanceof Error?e.message:'Não foi possível salvar a solicitação.')}
  finally{if(montado.current)setOcupado(false)}
 }
 const formularioPadrao=<form className="p6-padrao-exames-nome" aria-label="Salvar seleção como padrão" onSubmit={e=>{e.preventDefault();void salvarPadrao()}} data-p6-acoes="campo">
     <label>Nome do padrão<input ref={campoPadrao} aria-label="Nome do padrão de exames" maxLength={80} placeholder="Ex.: Rotina UTI" value={nomePadrao} onChange={e=>setNomePadrao(e.target.value)} disabled={salvandoPadrao}/></label>
     <button type="button" disabled={salvandoPadrao} onClick={cancelarNomePadrao} data-p6-acao="cancelar">Cancelar</button>
     <button type="submit" disabled={salvandoPadrao||!nomePadrao.trim()||somenteLeitura} data-p6-acao="principal">{salvandoPadrao?'Salvando…':nomeExistente?'Atualizar padrão':'Salvar'}</button>
    </form>
 const fechar=()=>{if(!ocupado&&!salvandoPadrao){setJanela(null);onFecharJanela?.()}}
 const lista=<div hidden={!painelVisivel} className="p6-opcoes-painel-persistente"><header className="p6-painel-cabecalho"><strong>Opções</strong><button data-p6-x type="button" aria-label="Recolher opções médicas" onClick={()=>{setJanela(null);onClose()}} data-p6-acao="fechar">×</button></header><div className="p6-opcoes-medicas-lista">{OPCOES_LEITO_P6.map((o,i)=><button key={o.id} type="button" onClick={()=>abrir(o.id)}><span>{i+1}</span><div><strong>{o.titulo}</strong></div></button>)}</div></div>
 return <>
  {destino?createPortal(lista,destino):painelVisivel?lista:null}
  {visitadas.prontuario&&<Janela paciente={paciente} aberta={ativa&&janela==='prontuario'} titulo="Prontuário médico" onClose={fechar}><div className="p6-medical-dialog-body"><div className="p6-opcoes-editor"><ProntuarioMedicoP6 key={identidade} s={s}/></div></div></Janela>}
  {(['evolucao','prescricao','ferramentas'] as const).map(id=>visitadas[id]&&<Janela paciente={paciente} key={id} titulo={OPCOES_LEITO_P6.find(o=>o.id===id)!.titulo} aberta={ativa&&janela===id} onClose={fechar}><div className="p6-medical-dialog-body"><div className="p6-opcoes-editor"><fieldset disabled={somenteLeitura} className="min-w-0">{id==='evolucao'?evolucao:id==='prescricao'?prescricao:ferramentas}</fieldset></div></div></Janela>)}
  {visitadas.documentos&&<Janela paciente={paciente} aberta={ativa&&janela==='documentos'} titulo="Documentos médicos" onClose={fechar}><div className="p6-medical-dialog-body"><div className="p6-documentos-conteudo"><DestinoDocumentoPesquisaP6.Provider value={destinoDocumento}>{documentos}</DestinoDocumentoPesquisaP6.Provider></div></div></Janela>}
  {visitadas.solicitacoes&&<Janela paciente={paciente} aberta={ativa&&janela==='solicitacoes'} titulo="Solicitações médicas" bloqueada={ocupado||salvandoPadrao} onClose={fechar}>
   <div className="p6-medical-dialog-body"><div className="p6-solicitacoes-conteudo">
    <p className="p6-medical-paciente"><strong>{s.nomeCompleto||s.iniciais||'Paciente não identificado'}</strong><span>{setor} · Leito {rotuloLeitoP6(setor,numero)} · Prontuário {s.prontuario||'não informado'}</span></p>
    <section className="p6-padroes-exames" aria-label="Padrões de exames">
     <div className="p6-padroes-exames-acoes"><label>Padrão salvo<select aria-label="Usar padrão de exames" value={padraoEscolhido} disabled={ocupado||salvandoPadrao} onChange={e=>{const id=e.target.value;setPadraoEscolhido(id);const p=padroes.find(p=>p.id===id);if(p){rascunho.current=null;setSelecionados(atuais=>aplicarPadraoExamesP6(atuais,p));setBusca('');setAvisoPadrao(p.nome+': exames selecionados para revisão.')}}}><option value="">Selecionar padrão…</option>{padroes.map(p=><option key={p.id} value={p.id}>{p.nome} · {p.exames.length} exames</option>)}</select></label></div>
    </section>
    <div className="p6-solicitacao-campos"><label>Data<input type="date" value={data} disabled={ocupado} onChange={e=>{setData(e.target.value);rascunho.current=null}}/></label><label>Local de coleta / realização<input value={local} disabled={ocupado} onChange={e=>{setLocal(e.target.value);rascunho.current=null}}/></label></div>
    <label className="p6-solicitacao-indicacao">Indicação clínica / observações<textarea rows={2} value={indicacao} disabled={ocupado} onChange={e=>{setIndicacao(e.target.value);rascunho.current=null}}/></label>
    <label className="p6-solicitacao-busca">Buscar exame<input type="search" value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Nome, região, abreviação ou código SUS…"/></label>
    <p className="p6-catalogo-fonte">{fonte} · {catalogo.length} exames</p>
    <fieldset disabled={ocupado||somenteLeitura} className="p6-catalogo-grupos">
     {grupos.map(grupo=><details key={grupo} open={termos.length?true:undefined}><summary>{grupo}<span>{filtrados.filter(e=>e.grupo===grupo).length}</span></summary>{[...new Set(filtrados.filter(e=>e.grupo===grupo).map(e=>e.subgrupo||'Exames'))].map(sub=><details key={sub} className="p6-catalogo-subgrupo" open={termos.length?true:undefined}><summary>{sub}</summary><div className="p6-catalogo-exames">{filtrados.filter(e=>e.grupo===grupo&&(e.subgrupo||'Exames')===sub).map(e=><label key={e.id}><input type="checkbox" checked={!!selecionados[e.id]} onChange={ev=>escolher(e,ev.target.checked)}/><span>{nomeExameExibicaoP6(e.nome)}</span></label>)}</div></details>)}</details>)}
     {!filtrados.length&&<p>Nenhum exame encontrado. Você pode acrescentar o nome abaixo.</p>}
     <div className="p6-exame-manual"><label>Outro exame<input value={manual} onChange={e=>setManual(e.target.value)} placeholder="Nome completo do exame"/></label><button type="button" disabled={!manual.trim()} onClick={()=>{const e={id:'manual-'+crypto.randomUUID(),nome:manual.trim(),grupo:'Outros exames',subgrupo:'Adicionados manualmente'};escolher(e,true);setManual('')}} data-p6-acao="incluir">Adicionar</button></div>
    </fieldset>
    {itens.length>0&&<section className="p6-exames-selecionados"><h3>Selecionados ({itens.length})</h3>{itens.map(e=><div key={e.id}><div><strong>{nomeExameExibicaoP6(e.nome)}</strong><button data-p6-x type="button" disabled={ocupado} aria-label={'Remover '+e.nome+' da seleção'} onClick={()=>escolher(e,false)} data-p6-acao="remover">×</button></div><input aria-label={'Complemento de '+e.nome} disabled={ocupado} placeholder="Lado, contraste, material, amostras ou observações (opcional)" value={e.complemento||''} onChange={ev=>{const complemento=ev.target.value;rascunho.current=null;setSelecionados(prev=>({...prev,[e.id]:{...prev[e.id],complemento}}))}}/></div>)}</section>}
    {historico.length>0&&<details className="p6-solicitacoes-historico"><summary>Solicitações salvas ({historico.length})</summary>{[...historico].reverse().map(r=><article key={r.id}><strong>{r.data.split('-').reverse().join('/')} · {r.exames.length} exame(s)</strong><small>{r.profissional}</small><ul>{r.exames.map(e=><li key={e.id}>{nomeExameExibicaoP6(e.nome)}</li>)}</ul><code>Chave da solicitação: {chaveSolicitacaoMedicaP6(r)}</code><div className="p6-solicitacao-historico-acoes" data-p6-acoes="linha">
     <button type="button" onClick={()=>void imprimir(r)} data-p6-acao="documento">Imprimir</button>
     <button type="button" disabled={ocupado||salvandoPadrao||somenteLeitura||!r.exames.length} aria-expanded={origemPadrao?.tipo==='historico'&&origemPadrao.id===r.id} onClick={e=>{if(origemPadrao?.tipo==='historico'&&origemPadrao.id===r.id)cancelarNomePadrao();else abrirNomePadrao({tipo:'historico',id:r.id},e.currentTarget)}} data-p6-acao="secundaria">Salvar padrão</button>
    </div>{origemPadrao?.tipo==='historico'&&origemPadrao.id===r.id&&formularioPadrao}</article>)}</details>}
   </div></div>
   <footer className="p6-medical-dialog-footer p6-solicitacoes-rodape">
    {origemPadrao?.tipo==='selecao'&&formularioPadrao}
    <span role="status">{avisoPadrao||aviso}</span>
    <div className="p6-solicitacoes-botoes" hidden={origemPadrao?.tipo==='selecao'} data-p6-acoes="linha">
     <button type="button" aria-expanded={origemPadrao?.tipo==='selecao'} disabled={!itens.length||ocupado||salvandoPadrao||somenteLeitura} onClick={e=>{if(origemPadrao?.tipo==='selecao')cancelarNomePadrao();else abrirNomePadrao({tipo:'selecao'},e.currentTarget)}} data-p6-acao="secundaria">Salvar padrão</button>
     <button type="button" className="p6-acao-primaria" disabled={ocupado||!!origemPadrao||salvandoPadrao||somenteLeitura||!itens.length||!data||!(s.nomeCompleto||s.iniciais)} onClick={()=>{setAvisoPadrao('');void gerar()}} data-p6-acao="principal">{ocupado?'Salvando…':`Gerar solicitação (${itens.length})`}</button>
    </div>
   </footer>
  </Janela>}
 </>
}
