'use client'
import {dadosConfirmadosGeracaoP6} from '@/lib/dados-geracao-evolucao-p6'
import {guardarContextoLeitoP6} from '@/lib/contexto-leito-p6'
import {ProntuarioMedicoP6} from './prontuario-medico-p6'
import {ultimaEvolucaoProntuarioP6} from '@/lib/prontuario-evolucoes-p6'
import {linhasBundleEvolucaoP6,atualizarBlocoBundleEvolucaoP6,intervaloBundleEvolucaoP6} from '@/lib/bundle-evolucao-p6'
import {historicoEvolucoesP6,historicoAdmissoesP6} from '@/lib/historico-evolucoes-p6'
import {textosComparativosP6,pacienteCadastradoP6,substituirNarrativaEvolucaoP6} from '@/lib/texto-comparativo-p6'
import {modeloExameFisicoP6,textoExameFisicoP6} from '@/lib/modelo-exame-fisico-p6'
import {chaveAutorEvolucaoP6,evolucaoDoAutorP6} from '@/lib/evolucao-por-autor-p6'
import {HistoricoEvolucoesP6,HistoricoAdmissoesP6,TextoComparativoP6} from './texto-comparativo-p6'
import {createPortal} from 'react-dom'
import {useEffect,useId,useMemo,useRef,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {plantaoAtual} from '@/lib/plantao-atual'
import {montarEvolucaoP6,type OpcoesEvolucaoTexto} from './documentos-evolucao-p6'
import {atualizarCabecalhoEvolucaoMedicaP6} from '@/lib/cabecalho-evolucao-p6'
import {evolutionText} from './evolucao-plantao'
import {downloadEvolucaoEditavelPdf} from '@/lib/pdf-evolucao-editavel'
import {ExportarExcelModal} from './exportar-excel-modal'
import {ExportacaoIaClinica} from './exportacao-ia-clinica'
import {DiscussaoChatgpt} from './discussao-chatgpt'
import {usePremium} from './premium-access'
import {textoMetasSemIdentificacaoP6} from '@/lib/metas-ia-p6'
import {rotaSetor,rotuloLeitoP6} from '@/lib/setores-p6'
import {useDicionarioClinicoP6} from '@/lib/dicionario-clinico-cliente-p6'
import {aplicarAliasDicionarioP6,categoriaCadastroP6,canonicoCadastroP6,catalogoCadastroP6,permiteNomeNovoP6,sugerirTermoCadastroP6,chaveCadastroP6,substituirTermoCadastroP6,type AliasClinicoP6} from '@/lib/dicionario-clinico-p6'
import {AjusteFonteEvolucao} from './ajuste-fonte-evolucao'
import './evolucao-acoes-mobile.css'
import {AcoesEvolucaoP6} from './acoes-evolucao-p6'
import {narrativaEvolucaoP6} from '@/lib/narrativa-evolucao-p6'
import {narrativaParaNovaEvolucaoP6} from '@/lib/narrativa-por-area-p6'
import {nomeTopicoTextoEvolucaoP6,blocosTextoEvolucaoP6,alteracoesTextoEvolucaoP6,aplicarRevisoesTextoEvolucaoP6} from '@/lib/edicao-evolucao-p6'
import {contextoLinhaP6,sugestoesTopicosP6,reconhecerLinhaEvolucaoP6,TOPICOS_DIRETOS_P6,pontoVinculoEvolucaoP6,tituloVinculavelP6} from '@/lib/leitor-topicos-evolucao'
import {filtrarSecoesEvolucaoP6,preencherAusenciasEvolucaoP6,gruposEvolucaoP6,idsFolhasEvolucaoP6,todasFolhasEvolucaoP6,exclusoesPadraoEvolucaoP6,exclusoesFolhasEvolucaoP6,ordenarSecoesEvolucaoP6,inserirTitulosGruposEvolucaoP6,salvarConfiguracaoEvolucaoP6,configuracaoEvolucaoDoLeitoP6,configurarEvolucaoDosLeitosP6} from '@/lib/configuracao-evolucao-p6'

const PAUSA_DIGITACAO_MS=1800
const narrativasAutomaticasDaSessao = new Map<string,string>()
const compararNarrativaAutomatica=(texto:string)=>texto.replace(/^[-•*]\s*/,'').trim().toLocaleUpperCase('pt-BR')
function guardarNarrativaAutomaticaP6(paciente:string,texto:string){
 narrativasAutomaticasDaSessao.delete(paciente)
 if(!texto)return
 if(narrativasAutomaticasDaSessao.size>=32){
  const primeira=narrativasAutomaticasDaSessao.keys().next().value
  if(primeira!==undefined)narrativasAutomaticasDaSessao.delete(primeira)
 }
 narrativasAutomaticasDaSessao.set(paciente,compararNarrativaAutomatica(texto))
}

type DiscussaoSalva={id:string;dataHora:string;texto:string;origem:'chatgpt'}
type Dados=LeitoState&{evolucaoRascunhoP6?:string;evolucoesEstruturadasP6?:{evolucao:string;salvoEm?:string;data:string;profissional?:string}[];evolucoesClinicasP6?:{texto:string;data:string}[];discussoesIAP6?:DiscussaoSalva[]}
type Props={contextoFonte?:'atalho'|'card';chaveBundle?:string;cabecalhoCompartilhado?:boolean;s:LeitoState;numero:number;setor:string;profissional:string;hospital?:string;somenteLeitura?:boolean;onVoltar?:()=>void;onEditarIdentificacao?:()=>void;onCompararAdmissao?:(id:string)=>void;comparandoAdmissao?:boolean}

// Preserve the template order, the shared chart fields and active manual revisions.
export function gerarTextoEvolucaoResumo(s:LeitoState,data:string,setor:string,texto:string,premium:boolean,opcoes:OpcoesEvolucaoTexto={}){
 opcoes={incluirBundle:premium,...opcoes}
 let narrativa=narrativaEvolucaoP6(texto)
 if(!narrativa.replace(/[-•*\s]/g,'')&&premium&&setor!=='Pediatria'){
  narrativa='- '+evolutionText(s,data,setor)
  opcoes={...opcoes,controlesNoTextoCorrido:true}
 }
 const configuracao=opcoes.topicosExcluidos??configuracaoEvolucaoDoLeitoP6(s,setor)
 const originais=montarEvolucaoP6(s,data,setor,narrativa,{todosLabs:true,...opcoes,topicosExcluidos:configuracao})
 const secoes=Object.keys(s.revisoesTextoEvolucaoP6||{}).length?aplicarRevisoesTextoEvolucaoP6(s,originais,montarEvolucaoP6(s,data,setor,narrativa),opcoes):originais
 const selecionadas=filtrarSecoesEvolucaoP6(preencherAusenciasEvolucaoP6(secoes,setor),configuracao).filter(sec=>!['NOME COMPLETO:','IDADE:'].includes(sec.heading)&&!(setor==='Enfermaria'&&sec.heading==='ADMISSÕES:'))
 const ordenadas=setor==='Pediatria'?selecionadas:inserirTitulosGruposEvolucaoP6(ordenarSecoesEvolucaoP6(selecionadas))
 return ordenadas.map(sec=>['# '+(sec.heading==='LABORATÓRIO:'?'LABORATÓRIOS:':sec.heading==='GASOMETRIA:'?'GASOMETRIAS:':sec.heading==='AVALIAÇÃO:'?'AVALIAÇÃO DE ESPECIALISTAS:':sec.heading==='SEDAÇÃO:'?'SEDAÇÃO E ANALGESIA:':sec.heading==='HIPÓTESE DIAGNÓSTICA:'?'HIPÓTESE DIAGNÓSTICA':sec.heading).replace(/:\s*$/,''),...(sec.heading==='EVOLUÇÃO:'?narrativa?[narrativa]:[]:sec.lines)].join('\n')).map((bloco,i)=>['HIPÓTESE DIAGNÓSTICA:','EVOLUÇÃO:'].includes(ordenadas[i].heading)?bloco:bloco.replace(/\s*\|\s*/g,'; ')).join('\n\n')
}
export function completarTopicosEvolucao(s:LeitoState,data:string,setor:string,texto:string,opcoes:OpcoesEvolucaoTexto={}){
 return gerarTextoEvolucaoResumo(s,data,setor,texto,false,opcoes)
}

function EvolucaoAParte({texto,onFechar}:{texto:string;onFechar:()=>void}){
 const janela=useRef<HTMLDialogElement>(null)
 const titulo=useId()
 const [aviso,setAviso]=useState('')
 useEffect(()=>{
  const dialog=janela.current
  if(dialog&&!dialog.open)dialog.showModal()
 },[])
 async function copiar(){
  try{
   await navigator.clipboard.writeText(texto)
   setAviso('Evolução copiada.')
  }catch{
   setAviso('Selecione e copie o texto manualmente.')
  }
 }
 return createPortal(
  <dialog ref={janela} data-p6-janela-clinica="evolucao-a-parte" aria-labelledby={titulo} onClose={onFechar}
   className="fixed inset-0 m-auto w-[calc(100%-1rem)] max-w-4xl overflow-hidden rounded-xl border bg-background text-foreground shadow-2xl backdrop:bg-black/60">
   <section className="flex h-[82dvh] min-h-0 flex-col gap-3 p-3">
    <header className="flex shrink-0 items-center justify-between gap-2">
     <h2 id={titulo} className="font-bold">Evolução à parte</h2>
     <button type="button" aria-label="Fechar evolução à parte" className="p6-fechar-clinico" onClick={()=>janela.current?.close()}>×</button>
    </header>
    <textarea aria-label="Texto da evolução à parte" readOnly value={texto} className="min-h-0 flex-1 resize-none rounded border bg-background p-3 text-sm leading-relaxed"/>
    <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2">
     <span role="status" className="text-xs">{aviso}</span>
     <button type="button" className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={()=>void copiar()}>Copiar evolução</button>
    </footer>
   </section>
  </dialog>,document.body)
}

export function EvolucaoCompletaResumo({contextoFonte='atalho',chaveBundle,s,numero,setor,profissional,hospital='',somenteLeitura=false,onVoltar,cabecalhoCompartilhado=false,onEditarIdentificacao,onCompararAdmissao,comparandoAdmissao=false}:Props){
 const premium=usePremium()
 const gerarTextoAtual=(dados:LeitoState,data:string,setorAtual:string,narrativa:string,gerarNarrativa:boolean,opcoes:OpcoesEvolucaoTexto={})=>gerarTextoEvolucaoResumo(dados,data,setorAtual,narrativa,gerarNarrativa,{...opcoes,incluirBundle:premium})
 const [metasPrompt,setMetasPrompt]=useState<{texto:string;identidade:string}|null>(null),[metasSugeridas,setMetasSugeridas]=useState<{texto:string;id?:string;selecionada:boolean}[]>([]),[origemMetas,setOrigemMetas]=useState(''),[bilheteMetas,setBilheteMetas]=useState(''),[metasOcupado,setMetasOcupado]=useState(false),[erroMetas,setErroMetas]=useState('')
 const requisicaoMetas=useRef<AbortController|null>(null),metaIdentidade=useRef('')
 const [escolhendoComparativo,setEscolhendoComparativo]=useState(false)
 const [comparativoLocal,setComparativoLocal]=useState('')
 const [comparativoEmFrente,setComparativoEmFrente]=useState(true)
 const [comparacaoMobile,setComparacaoMobile]=useState(false)
 useEffect(()=>{
  const media=window.matchMedia('(max-width:767px)')
  const atualizar=()=>{const dispositivo=document.documentElement.dataset.p6Dispositivo;setComparacaoMobile(dispositivo==='celular'||dispositivo!=='tablet'&&media.matches)}
  atualizar();media.addEventListener('change',atualizar)
  const observer=new MutationObserver(atualizar);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-p6-dispositivo']})
  return()=>{media.removeEventListener('change',atualizar);observer.disconnect()}
 },[])
 const sairComparacaoParaApp=()=>window.dispatchEvent(new Event('uti:retornar-app'))
 useEffect(()=>{const fechar=()=>{setEscolhendoComparativo(false);setComparativoEmFrente(false)};window.addEventListener('uti:fechar-janelas-trabalho',fechar);return()=>window.removeEventListener('uti:fechar-janelas-trabalho',fechar)},[])
 const [comparacaoNasOpcoes,setComparacaoNasOpcoes]=useState(false)
 const [estiloComparacao,setEstiloComparacao]=useState<Record<string,string>>({})
 const [fonteComparativa,setFonteComparativa]=useState('9.6px')
 const modalComparativo=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  if(!escolhendoComparativo&&(!comparativoLocal||!comparativoEmFrente))return
  const anterior=document.activeElement
  modalComparativo.current?.focus({preventScroll:true})
  return()=>{if(anterior instanceof HTMLElement&&anterior.isConnected)anterior.focus({preventScroll:true})}
 },[escolhendoComparativo,comparativoLocal,comparativoEmFrente])
 const [dataSalvar,setDataSalvar]=useState(plantaoAtual().data)
 const registro=s as Dados
 const salvas=useMemo(()=>[...(registro.evolucoesEstruturadasP6||[])].sort((a,b)=>(a.salvoEm||a.data).localeCompare(b.salvoEm||b.data)),[registro.evolucoesEstruturadasP6])
 const ultimaReferencia=[...salvas,...Object.values(s.evolucoesRecentesP6||{})].sort((a,b)=>(a.salvoEm||a.data).localeCompare(b.salvoEm||b.data)).at(-1)
 const chaveAutor=chaveAutorEvolucaoP6(profissional)
 const {texto:origemBruta,completo}=evolucaoDoAutorP6(s,profissional,plantaoAtual().data)
 const origemDocumento=completo?origemBruta:undefined
 const origemNarrativa=useMemo(()=>narrativaEvolucaoP6(origemBruta),[origemBruta])
 const [excluidos,setExcluidos]=useState<string[]>(()=>exclusoesPadraoEvolucaoP6(setor))
 const [escopoConfig,setEscopoConfig]=useState<'leito'|'todos'>('leito'),[salvandoConfig,setSalvandoConfig]=useState(false),[erroConfig,setErroConfig]=useState('')
 const [rascunhoConfig,setRascunhoConfig]=useState<string[]>(()=>exclusoesPadraoEvolucaoP6(setor))
 const [gruposConfigAbertos,setGruposConfigAbertos]=useState<string[]>([])
 const alternarGrupoConfig=(id:string)=>setGruposConfigAbertos(ant=>ant.includes(id)?ant.filter(x=>x!==id):[...ant,id])
 useEffect(()=>{setExcluidos(configuracaoEvolucaoDoLeitoP6(s,setor));const atualizar=(ev:Event)=>{const d=(ev as CustomEvent<{setor:string;excluidos:string[]}>).detail;if(d?.setor===setor)setExcluidos(configuracaoEvolucaoDoLeitoP6(s,setor))};window.addEventListener('uti:configuracao-evolucao',atualizar);return()=>window.removeEventListener('uti:configuracao-evolucao',atualizar)},[setor,s.configuracaoEvolucaoP6])
 const origem=useMemo(()=>{if(origemDocumento!==undefined)return origemDocumento;if(cabecalhoCompartilhado&&!origemBruta.trim())return '';const plantao=plantaoAtual();return atualizarCabecalhoEvolucaoMedicaP6(gerarTextoAtual(s,plantao.data,setor,origemNarrativa,false,{chaveBundle,todosLabs:true,topicosExcluidos:excluidos}),s,plantao.data,setor,numero,plantao.turno,hospital)},[s,setor,numero,hospital,origemNarrativa,origemBruta,origemDocumento,excluidos,chaveBundle,premium,cabecalhoCompartilhado])
 const [texto,setTexto]=useState(origem),[excel,setExcel]=useState<string|null>(null),[fonteExcel,setFonteExcel]=useState('10px'),[aviso,setAviso]=useState(''),[salvando,setSalvando]=useState(false)
 const [evolucaoAParte,setEvolucaoAParte]=useState<{identidade:string;texto:string}|null>(null)
 const [tecladoAberto,setTecladoAberto]=useState(false)
 const [sugestoes,setSugestoes]=useState<string[]>([]),[indiceSugestao,setIndiceSugestao]=useState(0),[leituraLinha,setLeituraLinha]=useState<{ok:boolean;texto:string;aplicado?:boolean}|null>(null)
 const leitorTimer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const [previaLinha,setPreviaLinha]=useState<{topico:string;linha:string;inicio:number;fim:number}|null>(null)
 const dicionario=useDicionarioClinicoP6(!somenteLeitura)
 const [tituloDesconhecido,setTituloDesconhecido]=useState<{linha:string;inicio:number;destino:string;ocupado:boolean;erro:string}|null>(null)
 const [cadastroTermo,setCadastroTermo]=useState<{linha:string;inicio:number;topico:string;termo:string;canonico:string;erro:string;ocupado:boolean}|null>(null)
 const sugestaoAlias=useRef<{linha:string;inicio:number;topico:string;alias:AliasClinicoP6}|null>(null)
 const vinculo=useRef<{topico:string;novoInicio:number|null}|null>(null)
 const cursorDigitado=useRef(-1)
 const cancelado=useRef<{pos:number;texto:string}|null>(null)
 const enterNativo=useRef<(campo:HTMLTextAreaElement)=>boolean>(()=>false)
 const enterLivre=useRef(false)
 const confirmadas=useRef(new Set<string>())
 const naoConfirmados=useRef(new Set<string>())
 const [avisoSaida,setAvisoSaida]=useState(false),[salvandoSaida,setSalvandoSaida]=useState(false),[erroSaida,setErroSaida]=useState('')
 const destinoSaida=useRef<HTMLElement|null>(null),liberarClique=useRef(false),sairComEsc=useRef(false),gravandoSaida=useRef(false)
 const [haPendentes,setHaPendentes]=useState(false)

 const alturaBase=useRef(0)
 const [pdfAberto,setPdfAberto]=useState(false),[pdfDraft,setPdfDraft]=useState(''),[pdfCarregando,setPdfCarregando]=useState(false),[ia,setIa]=useState<'gemini'|'chatgpt'|null>(null)
 const ref=useRef<HTMLTextAreaElement>(null),refComparacao=useRef<HTMLTextAreaElement>(null),pendente=useRef<string|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),montado=useRef(true)
 const bundleAutomatico=useMemo(()=>premium?linhasBundleEvolucaoP6(s,plantaoAtual().data,setor,chaveBundle):[],[s,setor,chaveBundle,premium])
 const bundleAtual=useRef(bundleAutomatico);bundleAtual.current=bundleAutomatico
 const textoAtual=useRef(origem)
 const valorInicial=useRef(origem)
 const baseEdicao=useRef(origem)
 const normalizarAoSair=useRef(false)
 const preservarTexto=useRef(completo)
 const aguardandoEspelho=useRef<string|null>(null)
 const origemAtual=useRef(origemNarrativa);origemAtual.current=origemNarrativa
 const identidade=identidadeCondutas(numero,setor,s)
 useEffect(()=>{const retomar=(ev:Event)=>{const d=(ev as CustomEvent<{identidade:string;id:string}>).detail;if(d?.identidade!==identidade||!ref.current?.closest('.p6-medical-dialog[data-opcao-medica]')||!textosComparativosP6(s).some(r=>r.id===d.id))return;capturarEstiloComparacao();setComparativoLocal(d.id);setComparativoEmFrente(true)};window.addEventListener('uti:retomar-comparacao-opcoes',retomar);return()=>window.removeEventListener('uti:retomar-comparacao-opcoes',retomar)},[identidade,s])
 useEffect(()=>{const raf=requestAnimationFrame(()=>{if(ref.current?.getClientRects().length)guardarContextoLeitoP6(identidade,{evolucao:true,origemEvolucao:ref.current.closest('.p6-medical-dialog[data-opcao-medica]')?'opcoes':'resumo'})});return()=>cancelAnimationFrame(raf)},[identidade])
 metaIdentidade.current=identidade
 useEffect(()=>{setEscolhendoComparativo(false);setComparativoLocal('')},[identidade])
 useEffect(()=>{const restaurar=(ev:Event)=>{const d=(ev as CustomEvent<{identidade:string;id:string;visivel:boolean}>).detail;if(d?.identidade!==identidade||!ref.current?.closest('.p6-evolucao-mobile')||!textosComparativosP6(s).some(e=>e.id===d.id))return;capturarEstiloComparacao();setComparativoLocal(d.id);setComparativoEmFrente(d.visivel)};window.addEventListener('uti:restaurar-comparacao-mobile',restaurar);return()=>window.removeEventListener('uti:restaurar-comparacao-mobile',restaurar)},[identidade,s])
 useEffect(()=>{setMetasPrompt(null);setMetasSugeridas([]);setErroMetas('');setMetasOcupado(false);return()=>requisicaoMetas.current?.abort()},[identidade])
 const espelharCampos=(valor:string)=>{
   for(const campo of [ref.current,refComparacao.current])if(campo&&campo.value!==valor){
    const a=campo.selectionStart,b=campo.selectionEnd
    campo.value=valor;campo.setSelectionRange(Math.min(a,valor.length),Math.min(b,valor.length))
   }
 }
 const aplicarTexto=(valor:string,atualizarBase=true)=>{
   if(atualizarBase)baseEdicao.current=valor
   textoAtual.current=valor
   espelharCampos(valor)
   setTexto(valor)
 }
 useEffect(()=>{
   const viewport=window.visualViewport
   const verificar=()=>{
     if(!window.matchMedia('(max-width: 767px)').matches){setTecladoAberto(false);return}
     const active=document.activeElement
     const editando=active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement || (active instanceof HTMLElement && active.isContentEditable)
     const alturaVisivel=viewport?.height??window.innerHeight
     if(!editando)alturaBase.current=Math.max(alturaBase.current,alturaVisivel)
     const sobreposicao=Math.max(window.innerHeight-alturaVisivel-(viewport?.offsetTop||0),alturaBase.current-alturaVisivel)
     setTecladoAberto(Boolean(editando&&sobreposicao>115))
   }
   viewport?.addEventListener('resize',verificar)
   viewport?.addEventListener('scroll',verificar)
   window.addEventListener('resize',verificar)
   document.addEventListener('focusin',verificar)
   document.addEventListener('focusout',verificar)
   verificar()
   return()=>{viewport?.removeEventListener('resize',verificar);viewport?.removeEventListener('scroll',verificar);window.removeEventListener('resize',verificar);document.removeEventListener('focusin',verificar);document.removeEventListener('focusout',verificar)}
 },[])
 const enviar=(valor:string,salvar=false,base=baseEdicao.current,confirmarLivre=false,aoSalvar?:(ok:boolean)=>void,forcar=false)=>{
   // Todo o texto editado entra no autosave, inclusive títulos/termos desconhecidos.
   const somenteTexto=salvar||preservarTexto.current
   const alteracoes=somenteTexto?{}:alteracoesTextoEvolucaoP6(base,valor)
   if(!salvar&&!forcar&&(somenteTexto?valor===base:!Object.keys(alteracoes).length)){naoConfirmados.current.clear();setHaPendentes(false);return true}
   if(somenteTexto){preservarTexto.current=true;aguardandoEspelho.current=valor}
   let recebido=false
   window.dispatchEvent(new CustomEvent('uti:editar-evolucao-completa',{detail:{numero,setor,identidade,texto:narrativaEvolucaoP6(valor),textoCompleto:valor,dataEvolucao:dataSalvar,alteracoes,salvar,somenteTexto,profissional,recebido:()=>{recebido=true},concluir:(ok:boolean)=>{if(ok&&textoAtual.current===valor){try{localStorage.removeItem('p6-evolucao-nao-confirmada:'+identidade+':'+chaveAutor)}catch{};setAviso(salvar?'Evolução salva no banco.':'Salvo automaticamente.')}else if(!ok){try{localStorage.setItem('p6-evolucao-nao-confirmada:'+identidade+':'+chaveAutor,valor)}catch{};setAviso('Salvamento não confirmado. O rascunho foi preservado.')}aoSalvar?.(ok);if(!montado.current)return;setSalvando(false);if(salvar)setAviso(ok?'Evolução salva no banco.':'Salvamento não confirmado. Mantenha esta janela aberta e tente novamente.')}}}))
   if(recebido){naoConfirmados.current.clear();setHaPendentes(false)}
   return recebido
 }
 // Digitar atualiza somente a caixa local. O prontuário recebe um único
 // snapshot após a pausa, sem bloquear o teclado a cada caractere.
 const enviarRascunho=(valor:string)=>{
   if(!preservarTexto.current){
     const narrativa=narrativaEvolucaoP6(valor)
     aguardandoEspelho.current=narrativa===origemAtual.current?null:narrativa
   }
   if(enviar(valor))baseEdicao.current=valor
   else{pendente.current=valor;setAviso('Alterações ainda não encaminhadas ao leito. Mantenha o editor aberto e tente novamente.')}
 }
 const confirmarRascunho=()=>{
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=null
   if(pendente.current===null)return
   const valor=pendente.current
   try{localStorage.setItem('p6-evolucao-nao-confirmada:'+identidade+':'+chaveAutor,valor)}catch{}
   pendente.current=null
   if(document.documentElement.dataset.p6ResumoPausado!=='true')setTexto(valor)
   enviarRascunho(valor)
 }
 const edicoesTexto=useRef(0)
 const editarTexto=(valor:string)=>{
   edicoesTexto.current++
   if(!preservarTexto.current)valor=atualizarBlocoBundleEvolucaoP6(valor,bundleAtual.current)
   espelharCampos(valor)
   // O textarea nativo mantém o cursor e o texto sem renderizar o editor a cada tecla.
   textoAtual.current=valor
   naoConfirmados.current.add('__RASCUNHO__')
   setHaPendentes(true)
   pendente.current=valor
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=setTimeout(confirmarRascunho,PAUSA_DIGITACAO_MS)
 }
 // A caixa longa nunca é reescrita enquanto o usuário digita. A convenção
 // de maiúsculas é aplicada somente quando termina a edição do campo.
 const concluirEdicao=()=>{
   if(normalizarAoSair.current&&!preservarTexto.current){
     normalizarAoSair.current=false
     const atual=textoAtual.current
     const maiusculo=atual.toLocaleUpperCase('pt-BR')
     if(maiusculo!==atual){
       aplicarTexto(maiusculo,false)
       pendente.current=maiusculo
     }
   }
   confirmarRascunho()
   setTexto(textoAtual.current)
 }
 const flush=()=>{concluirEdicao();window.dispatchEvent(new CustomEvent('uti:sincronizar-resumo',{detail:{numero,setor,identidade}}))}
 const confirmarTopicoTexto=(topico:string)=>{
  const k=nomeTopicoTextoEvolucaoP6(topico),valor=textoAtual.current
  if(naoConfirmados.current.delete('__RASCUNHO__'))for(const chave of Object.keys(alteracoesTextoEvolucaoP6(baseEdicao.current,valor)))naoConfirmados.current.add(chave)
  const alteracoes={[k]:blocosTextoEvolucaoP6(valor)[k]??''}
  let recebido=false
  window.dispatchEvent(new CustomEvent('uti:editar-evolucao-completa',{detail:{numero,setor,identidade,texto:narrativaEvolucaoP6(valor),textoCompleto:valor,dataEvolucao:dataSalvar,alteracoes,salvar:false,profissional,recebido:()=>{recebido=true},concluir:()=>{}}}))
  if(recebido){naoConfirmados.current.delete(k);if(!naoConfirmados.current.size)setHaPendentes(false);baseEdicao.current=valor;window.dispatchEvent(new CustomEvent('uti:sincronizar-resumo',{detail:{numero,setor,identidade}}))}
  return recebido
 }
 const confirmarTextoLivre=()=>{destinoSaida.current=null;sairComEsc.current=false;salvarAntesDeSair()}
 const retomarDestino=()=>{
  setAvisoSaida(false);setErroSaida('')
  const destino=destinoSaida.current;destinoSaida.current=null
  if(sairComEsc.current){sairComEsc.current=false;onVoltar?.();return}
  if(destino?.isConnected){liberarClique.current=true;destino.click();destino.focus()}
 }
 const salvarAntesDeSair=()=>{
  if(salvandoSaida)return
  gravandoSaida.current=true;setSalvandoSaida(true);setAvisoSaida(true);setErroSaida('')
  const valor=textoAtual.current,naoConfirmadosAntes=new Set(naoConfirmados.current)
  try{localStorage.setItem('p6-evolucao-nao-confirmada:'+identidade+':'+chaveAutor,valor)}catch{}
  if(timer.current!==null)clearTimeout(timer.current)
  timer.current=null;pendente.current=null
  const recebido=enviar(valor,true,baseEdicao.current,true,ok=>{gravandoSaida.current=false;setSalvandoSaida(false);if(ok){baseEdicao.current=valor;try{localStorage.removeItem('p6-evolucao-nao-confirmada:'+identidade+':'+chaveAutor)}catch{};retomarDestino()}else{for(const k of naoConfirmadosAntes)naoConfirmados.current.add(k);setHaPendentes(true);setErroSaida('O banco ainda não confirmou. Continue editando ou tente salvar novamente.')}})
  if(!recebido){gravandoSaida.current=false;setSalvandoSaida(false);setErroSaida('Editor do leito indisponível. O texto foi mantido para tentar novamente.')}
 }
 const descartarPendencias=()=>{
  naoConfirmados.current.clear();setHaPendentes(false);setTituloDesconhecido(null);setCadastroTermo(null)
  if(timer.current!==null)clearTimeout(timer.current)
  timer.current=null;pendente.current=null;aplicarTexto(origem)
  try{localStorage.removeItem('p6-evolucao-nao-confirmada:'+identidade+':'+chaveAutor)}catch{}
  retomarDestino()
 }
 useEffect(()=>{
  const temPendencia=()=>naoConfirmados.current.size>0||gravandoSaida.current
  const captura=(e:MouseEvent)=>{
   if(liberarClique.current){liberarClique.current=false;return}
   const alvo=e.target as HTMLElement
   if(alvo.closest('[data-p6-sair-evolucao],.p6-evolucao-voltar'))flush()
   if(!temPendencia()||alvo===ref.current||alvo.closest('[data-p6-confirmar-texto-livre],[data-p6-aviso-edicao],[data-p6-confirmacao-catalogo],.p6-evolucao-vinculo'))return
   if(!alvo.closest('[data-p6-sair-evolucao],.p6-evolucao-voltar'))return
   e.preventDefault();e.stopPropagation();destinoSaida.current=alvo.closest<HTMLElement>('button,a,summary,input,textarea,select')||alvo;setAvisoSaida(true)
  }
  const esc=(e:KeyboardEvent)=>{if((e.key==='Escape'&&e.target===ref.current)&&temPendencia()){e.preventDefault();e.stopPropagation();sairComEsc.current=e.key==='Escape';setAvisoSaida(true)}}
  const antesDeSair=(e:Event)=>{const d=(e as CustomEvent<{setor:string;numero:number}>).detail;if(d&&(d.setor!==setor||d.numero!==numero))return;if(temPendencia()){e.preventDefault();setAvisoSaida(true)}}
  const fecharAba=(e:BeforeUnloadEvent)=>{flush();if(temPendencia()){e.preventDefault();e.returnValue=''}}
  document.addEventListener('click',captura,true);window.addEventListener('keydown',esc,true);window.addEventListener('uti:antes-sair-evolucao',antesDeSair);window.addEventListener('beforeunload',fecharAba)
  return()=>{document.removeEventListener('click',captura,true);window.removeEventListener('keydown',esc,true);window.removeEventListener('uti:antes-sair-evolucao',antesDeSair);window.removeEventListener('beforeunload',fecharAba)}
 },[identidade])
 useEffect(()=>{
  if(somenteLeitura)return
  try{
   const rascunho=localStorage.getItem('p6-evolucao-nao-confirmada:'+identidade+':'+chaveAutor)
   if(rascunho===null||rascunho===origem)return
   preservarTexto.current=true
   aplicarTexto(rascunho,false);editarTexto(rascunho);setAviso('Rascunho recuperado. Salvando automaticamente…')
  }catch{}
 },[identidade])
 const dadosRecentes=()=>{let atual=s;window.dispatchEvent(new CustomEvent('uti:ler-leito-evolucao-diaria',{detail:{numero,setor,receber:(dados:LeitoState)=>{if(identidadeCondutas(numero,setor,dados)===identidade)atual=dados}}}));return atual}
 const fecharVinculo=()=>{setTituloDesconhecido(null);setCadastroTermo(null);sugestaoAlias.current=null;vinculo.current=null;setPreviaLinha(null);setLeituraLinha(null);setSugestoes([]);if(leitorTimer.current!==null)clearTimeout(leitorTimer.current)}
 const inserir=(campo:HTMLTextAreaElement,inicio:number,fim:number,valor:string)=>{const texto=campo.value.slice(0,inicio)+valor+campo.value.slice(fim);campo.value=texto;editarTexto(texto);const pos=inicio+valor.length;cursorDigitado.current=pos;campo.setSelectionRange(pos,pos)}
 const abrirVinculo=(c:ReturnType<typeof contextoLinhaP6>)=>{cancelado.current=null;vinculo.current={topico:c.topico,novoInicio:null};setSugestoes([]);setLeituraLinha(null);setPreviaLinha({...c,linha:''})}
 const atualizarLeitor=(campo:HTMLTextAreaElement,ativar=false)=>{
   const protegido=intervaloBundleEvolucaoP6(campo.value);if(protegido&&campo.selectionStart>=protegido.inicio&&campo.selectionStart<=protegido.fim){fecharVinculo();return}
   if(somenteLeitura)return
   if(cancelado.current?.pos===campo.selectionStart&&cancelado.current.texto===campo.value)return
   cancelado.current=null
   if(campo.selectionStart!==campo.selectionEnd){if(ativar)fecharVinculo();return}
   const c=contextoLinhaP6(campo.value,campo.selectionStart),atual=vinculo.current
   if(!c.linha.trimStart().startsWith('#')&&atual&&atual.novoInicio===c.inicio){
     setPreviaLinha({...c,topico:atual.topico});setCadastroTermo(a=>a&&(a.linha!==c.linha||a.inicio!==c.inicio)?null:a)
     if(leitorTimer.current!==null)clearTimeout(leitorTimer.current)
     if(sugestaoAlias.current?.linha!==c.linha||sugestaoAlias.current?.inicio!==c.inicio)sugestaoAlias.current=null
     const linha=c.linha.trim().replace(/^[-•*]\s*/,'')
     if(!linha||atual.topico==='EVOLUCAO'){setLeituraLinha(null);return}
     const valido=()=>vinculo.current===atual&&ref.current?.value.slice(c.inicio,c.inicio+c.linha.length)===c.linha&&contextoLinhaP6(ref.current!.value,c.inicio).linha===c.linha
     leitorTimer.current=setTimeout(()=>{
       if(!valido())return
       const normalizada=aplicarAliasDicionarioP6(atual.topico,c.linha,dicionario.aliases)
       const leitura=reconhecerLinhaEvolucaoP6(dadosRecentes(),atual.topico,normalizada,plantaoAtual().data,setor,dicionario.aliases)
       setLeituraLinha({ok:!!leitura.estado,texto:leitura.estado?'Reconhecido: '+leitura.descricao+' · Salvamento automático':leitura.descricao})
       if(!leitura.estado&&normalizada===c.linha){
         leitorTimer.current=setTimeout(()=>{if(valido())void sugerirAlias(atual,c)},1100)
       }
     },250)
     return
   }
   if(c.linha.trimStart().startsWith('#')&&campo.selectionStart===c.fim){
     const titulo=tituloVinculavelP6(c.linha,setor)
     if(!titulo){const opcoes=sugestoesTopicosP6(c.linha,setor);fecharVinculo();setSugestoes(opcoes);setIndiceSugestao(0);const termo=c.linha.trim().replace(/^#\s*/,'').replace(/:\s*$/,'').trim();if(termo&&!opcoes.length)setTituloDesconhecido({linha:c.linha,inicio:c.inicio,destino:'',ocupado:false,erro:''});return}
     setTituloDesconhecido(null);setSugestoes([])
   }else if(sugestoes.length)setSugestoes([])
   if(ativar){
     const ponto=pontoVinculoEvolucaoP6(campo.value,campo.selectionStart,setor)
     if(ponto){abrirVinculo(ponto);return}
     fecharVinculo()
   }else if(atual&&atual.novoInicio===null)fecharVinculo()
 }
 const sugerirAlias=async(atual:{topico:string;novoInicio:number|null},c:ReturnType<typeof contextoLinhaP6>)=>{
   const alias=await dicionario.consultar(atual.topico,c.linha)
   if(!alias||vinculo.current!==atual||!ref.current||contextoLinhaP6(ref.current.value,c.inicio).linha!==c.linha)return
   const normalizada=aplicarAliasDicionarioP6(atual.topico,c.linha,[alias])
   if(normalizada===c.linha)return
   const leitura=reconhecerLinhaEvolucaoP6(dadosRecentes(),atual.topico,normalizada,plantaoAtual().data,setor,dicionario.aliases)
   sugestaoAlias.current={linha:c.linha,inicio:c.inicio,topico:atual.topico,alias}
   setLeituraLinha({ok:!!leitura.estado,texto:'Sugestão IA: '+alias.termo+' → '+alias.canonico+(leitura.estado?' · Associação sugerida':'. '+leitura.descricao)})
 }
 const selecionarTopico=(titulo:string)=>{
   const campo=ref.current;if(!campo)return
   const c=contextoLinhaP6(campo.value,campo.selectionStart)
   inserir(campo,c.inicio,c.fim,'# '+titulo);setSugestoes([]);campo.focus()
   const ponto=pontoVinculoEvolucaoP6(campo.value,campo.selectionStart,setor)
   if(ponto)iniciarItem(campo,ponto,ponto.topico)
 }
 const salvarTituloDesconhecido=async()=>{
   const c=tituloDesconhecido,campo=ref.current;if(!c||c.ocupado||!campo||!c.destino||contextoLinhaP6(campo.value,c.inicio).linha!==c.linha)return
   const termo=c.linha.trim().replace(/^#\s*/,'').replace(/:\s*$/,'').trim(),destino=c.destino
   if(!chaveCadastroP6(termo)||!tituloVinculavelP6('# '+destino,setor)){setTituloDesconhecido({...c,erro:'Informe um título reutilizável e um tópico disponível neste setor.'});return}
   setTituloDesconhecido({...c,ocupado:true,erro:''});const alvo=identidade
   try{await dicionario.cadastrar('TOPICOS EVOLUCAO',termo,destino);if(!montado.current||metaIdentidade.current!==alvo||ref.current!==campo||contextoLinhaP6(campo.value,c.inicio).linha!==c.linha)return;campo.setSelectionRange(c.inicio+c.linha.length,c.inicio+c.linha.length);setTituloDesconhecido(null);selecionarTopico(destino)}catch(e){if(metaIdentidade.current===alvo)setTituloDesconhecido(a=>a?.linha===c.linha?{...a,ocupado:false,erro:e instanceof Error?e.message:'Falha no cadastro.'}:a)}
 }
 const iniciarItem=(campo:HTMLTextAreaElement,c:ReturnType<typeof contextoLinhaP6>,topico:string)=>{
   if(leitorTimer.current!==null)clearTimeout(leitorTimer.current)
   sugestaoAlias.current=null
   const prefixo=topico==='HIPOTESE DIAGNOSTICA'&&setor!=='Pediatria'?'':'- '
   inserir(campo,c.fim,c.fim,'\n'+prefixo)
   const proximo=contextoLinhaP6(campo.value,campo.selectionStart)
   vinculo.current={topico,novoInicio:proximo.inicio};setPreviaLinha({...proximo,topico});setLeituraLinha(null)
 }
 const abrirCadastroTermo=()=>{
   const p=previaLinha;if(!p||!categoriaCadastroP6(p.topico))return
   const termo=sugerirTermoCadastroP6(p.linha,p.topico),livre=permiteNomeNovoP6(p.topico)
   setCadastroTermo({...p,termo,canonico:livre&&p.topico!=='DIETA'?termo:'',erro:'',ocupado:false})
   if(leitorTimer.current!==null)clearTimeout(leitorTimer.current)
 }
 const salvarCadastroTermo=async()=>{
   const c=cadastroTermo,campo=ref.current
   if(!c||c.ocupado||!campo||vinculo.current?.topico!==c.topico||contextoLinhaP6(campo.value,c.inicio).linha!==c.linha)return
   const topico=categoriaCadastroP6(c.topico),termo=chaveCadastroP6(c.termo),canonico=canonicoCadastroP6(topico,c.canonico)
   const linha=canonico?substituirTermoCadastroP6(c.linha,c.termo,canonico,c.topico):null
   if(!topico||!termo||!canonico||!linha){setCadastroTermo({...c,erro:'Confira o termo inicial e o nome de catálogo. Não inclua dados do paciente, doses ou datas.'});return}
   const candidato:AliasClinicoP6={topico,termo,canonico,status:'confirmado'}
   const leitura=reconhecerLinhaEvolucaoP6(dadosRecentes(),c.topico,linha,plantaoAtual().data,setor,[candidato,...dicionario.aliases])
   if(!leitura.estado){setCadastroTermo({...c,erro:leitura.descricao+' Corrija a linha antes de cadastrar.'});return}
   setCadastroTermo({...c,ocupado:true,erro:''})
   const alvo=identidade
   try{
    const alias=await dicionario.cadastrar(topico,c.termo,canonico)
    if(metaIdentidade.current!==alvo||!montado.current||ref.current!==campo||vinculo.current?.topico!==c.topico||contextoLinhaP6(campo.value,c.inicio).linha!==c.linha)return
    let aplicado=false
    window.dispatchEvent(new CustomEvent('uti:confirmar-linha-evolucao',{detail:{numero,setor,identidade:alvo,topico:c.topico,linha,aliases:[alias,...dicionario.aliases],concluir:(ok:boolean,msg:string)=>{aplicado=ok;setLeituraLinha({ok,texto:msg,aplicado:ok})}}}))
    if(!aplicado){setCadastroTermo({...c,ocupado:false,erro:'Termo cadastrado. O card ainda não foi atualizado; confira e confirme novamente.'});return}
    confirmadas.current.add(c.linha.replace(/^\s*[-•*]\s*/,'').trim().toLocaleUpperCase('pt-BR'))
    setCadastroTermo(null);campo.focus();iniciarItem(campo,contextoLinhaP6(campo.value,c.inicio),c.topico);setLeituraLinha({ok:true,texto:'Cadastrado e aplicado ao card',aplicado:true})
   }catch(e){setCadastroTermo(a=>a?{...a,ocupado:false,erro:e instanceof Error?e.message:'Falha no cadastro.'}:a)}
 }
 const confirmarLinha=(campo:HTMLTextAreaElement)=>{
   if(somenteLeitura||campo.selectionStart!==campo.selectionEnd)return false
   if(cancelado.current?.pos===campo.selectionStart&&cancelado.current.texto===campo.value)return false
   const c=contextoLinhaP6(campo.value,campo.selectionStart)
   if(campo.selectionStart!==c.fim&&campo.selectionStart!==c.inicio+c.linha.trimEnd().length)return false
   const atual=vinculo.current
   if(atual&&atual.novoInicio===c.inicio){
     const conteudo=c.linha.replace(/^\s*[-•*]\s*/,'').trim()
     if(!conteudo){inserir(campo,c.inicio,c.fim,'\n');fecharVinculo();return true}
     let aplicado=false
     if(TOPICOS_DIRETOS_P6.has(atual.topico)||atual.topico==='ADMISSOES'){aplicado=confirmarTopicoTexto(atual.topico)}
     else{
       const proposta=sugestaoAlias.current
       const alias=proposta?.linha===c.linha&&proposta.inicio===c.inicio&&proposta.topico===atual.topico?proposta.alias:null
       const linhaNormalizada=aplicarAliasDicionarioP6(atual.topico,c.linha,alias?[alias,...dicionario.aliases]:dicionario.aliases)
       const leitura=reconhecerLinhaEvolucaoP6(dadosRecentes(),atual.topico,linhaNormalizada,plantaoAtual().data,setor,dicionario.aliases)
       if(!leitura.estado){flush();setLeituraLinha({ok:false,texto:leitura.descricao+' · Texto preservado na evolução; use o cadastro ou corrija para vincular ao card.'});if(!alias&&linhaNormalizada===c.linha)void sugerirAlias(atual,c);return true}
       flush()
       window.dispatchEvent(new CustomEvent('uti:confirmar-linha-evolucao',{detail:{numero,setor,identidade,topico:atual.topico,linha:linhaNormalizada,aliases:dicionario.aliases,concluir:(ok:boolean,msg:string)=>{aplicado=ok;setLeituraLinha({ok,texto:msg,aplicado:ok})}}}))
       if(aplicado&&alias&&linhaNormalizada!==c.linha)void dicionario.confirmar(alias).then(ok=>{if(!ok)setLeituraLinha({ok:false,texto:'Item aplicado; associação ainda não gravada no dicionário.'})})
     }
     if(!aplicado)return true
     if(!TOPICOS_DIRETOS_P6.has(atual.topico)&&atual.topico!=='ADMISSOES')confirmarTopicoTexto(atual.topico)
     confirmadas.current.add(conteudo.toLocaleUpperCase('pt-BR'))
     iniciarItem(campo,c,atual.topico);setLeituraLinha({ok:true,texto:'Item aplicado ao card',aplicado:true});return true
   }
   const ponto=pontoVinculoEvolucaoP6(campo.value,campo.selectionStart,setor)
   if(!ponto||!atual&&cursorDigitado.current===campo.selectionStart&&!ponto.linha.trimStart().startsWith('#'))return false
   if(atual&&atual.novoInicio!==null&&atual.novoInicio!==c.inicio)fecharVinculo()
   iniciarItem(campo,ponto,ponto.topico);return true
 }
 const tratarEnter=(campo:HTMLTextAreaElement)=>{
   if(somenteLeitura||enterLivre.current)return false
   const c=contextoLinhaP6(campo.value,campo.selectionStart),opcoes=sugestoesTopicosP6(c.linha,setor)
   if(c.linha.trimStart().startsWith('#')&&!tituloVinculavelP6(c.linha,setor)){const termo=c.linha.trim().replace(/^#\s*/,'').replace(/:\s*$/,'').trim(),chave=chaveCadastroP6(termo),alias=dicionario.aliases.find(a=>a.topico==='TOPICOS EVOLUCAO'&&a.status==='confirmado'&&a.termo===chave&&tituloVinculavelP6('# '+a.canonico,setor));if(alias){setTituloDesconhecido(null);selecionarTopico(alias.canonico);return true}if(termo&&!opcoes.length){setTituloDesconhecido({linha:c.linha,inicio:c.inicio,destino:'',ocupado:false,erro:''});return true}}
   if(opcoes.length&&!tituloVinculavelP6(c.linha,setor)&&sugestoes.length){selecionarTopico(sugestoes[indiceSugestao]||opcoes[0]);return true}
   return confirmarLinha(campo)
 }
 enterNativo.current=tratarEnter
 useEffect(()=>{
   const campo=ref.current;if(!campo)return
   const before=(evento:Event)=>{const e=evento as InputEvent;const bloco=preservarTexto.current?null:intervaloBundleEvolucaoP6(campo.value);if(bloco&&campo.selectionStart<=bloco.fim&&campo.selectionEnd>=bloco.inicio){e.preventDefault();setAviso('Bundle de UTI automático: altere as marcações no bundle.');return;}if(!e.isComposing&&e.cancelable&&/^(insertLineBreak|insertParagraph)$/.test(e.inputType)&&enterNativo.current(campo))e.preventDefault()}
   campo.addEventListener('beforeinput',before)
   return()=>campo.removeEventListener('beforeinput',before)
 },[])
 useEffect(()=>{
   if(preservarTexto.current||(cabecalhoCompartilhado&&!textoAtual.current.trim()))return
   const atualizado=atualizarBlocoBundleEvolucaoP6(textoAtual.current,bundleAutomatico)
   if(atualizado!==textoAtual.current){aplicarTexto(atualizado,false);if(pendente.current!==null)pendente.current=atualizado}
 },[bundleAutomatico,cabecalhoCompartilhado])
 useEffect(()=>{
   const espelho=preservarTexto.current?origemDocumento:origemNarrativa
   if(aguardandoEspelho.current===espelho)aguardandoEspelho.current=null
   // Não sobrescrever o texto local por um snapshot anterior em trânsito.
   if(pendente.current===null&&naoConfirmados.current.size===0&&aguardandoEspelho.current===null&&document.activeElement!==ref.current&&document.activeElement!==refComparacao.current){
     if(preservarTexto.current&&origemDocumento===undefined)return
     preservarTexto.current=completo
     aplicarTexto(origem)
   }
 },[origem,origemNarrativa,origemDocumento,completo])
 useEffect(()=>{montado.current=true;const ocultar=()=>{if(document.visibilityState==='hidden')flush()};window.addEventListener('uti:flush-evolucao-completa',flush);window.addEventListener('uti:salvar-tudo',concluirEdicao,true);window.addEventListener('pagehide',flush,true);document.addEventListener('visibilitychange',ocultar,true);return()=>{montado.current=false;flush();window.removeEventListener('uti:flush-evolucao-completa',flush);window.removeEventListener('uti:salvar-tudo',concluirEdicao,true);window.removeEventListener('pagehide',flush,true);document.removeEventListener('visibilitychange',ocultar,true)}},[identidade])
 const [opcoesGeracao,setOpcoesGeracao]=useState(false)
 const abrirConfiguracao=()=>{setEscopoConfig('leito');setErroConfig('');const atual=dadosRecentes();setRascunhoConfig([...configuracaoEvolucaoDoLeitoP6(atual,setor)]);setOpcoesGeracao(true)}
 const marcar=(ids:string[],marcado:boolean)=>setRascunhoConfig(ant=>{const folhas=exclusoesFolhasEvolucaoP6(ant);return marcado?folhas.filter(id=>!ids.includes(id)):[...new Set([...folhas,...ids])]})
 const salvarConfig=async()=>{
  if(somenteLeitura||salvandoConfig)return
  setSalvandoConfig(true);setErroConfig('')
  try{
   const ok=await configurarEvolucaoDosLeitosP6(setor,escopoConfig==='leito'?numero:null,identidade,rascunhoConfig)
   if(!montado.current)return
   if(!ok){setErroConfig('O banco ainda não confirmou a configuração em todos os leitos selecionados. Tente salvar novamente.');return}
   if(escopoConfig==='todos')salvarConfiguracaoEvolucaoP6(setor,rascunhoConfig)
   setExcluidos([...rascunhoConfig]);setOpcoesGeracao(false);setAviso(escopoConfig==='leito'?'Configuração salva só para o leito '+rotuloLeitoP6(setor,numero)+'.':'Configuração salva para todos os leitos deste setor.')
  }catch{if(montado.current)setErroConfig('Não foi possível confirmar a configuração. A seleção foi mantida.')}
  finally{if(montado.current)setSalvandoConfig(false)}
 }
 const fecharMetas=()=>{requisicaoMetas.current?.abort();setMetasPrompt(null);setMetasSugeridas([]);setMetasOcupado(false);setErroMetas('');setOrigemMetas('');setBilheteMetas('')}
 const abrirMetas=()=>{
   if(!premium||somenteLeitura)return
   flush();fecharMetas()
   const atual=dadosRecentes()
   setMetasPrompt({texto:textoMetasSemIdentificacaoP6(textoAtual.current,[atual.nomeCompleto||'',atual.iniciais||'',atual.prontuario||'',atual.dataNascimento||'',profissional]),identidade})
 }
 const consultarMetas=async(complementar=false)=>{
   if(!premium||!metasPrompt||metasPrompt.identidade!==metaIdentidade.current||metasOcupado)return
   requisicaoMetas.current?.abort();const controller=new AbortController();requisicaoMetas.current=controller
   setMetasOcupado(true);setErroMetas('')
   try{
     const r=await fetch(rotaSetor('/api/metas-evolucao-p6',setor),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:complementar?'complementar':'gerar',texto:metasPrompt.texto,setor}),signal:controller.signal})
     const d=await r.json()
     if(controller.signal.aborted||metasPrompt.identidade!==metaIdentidade.current)return
     if(!r.ok)throw Error(d.error||'Não foi possível gerar metas.')
     const novas=(Array.isArray(d.metas)?d.metas:[]).filter((m:{texto?:unknown})=>typeof m.texto==='string').map((m:{texto:string;id?:string})=>({...m,selecionada:true}))
     setMetasSugeridas(novas);setOrigemMetas(d.origem||'');setBilheteMetas(d.bilhete||'')
     if(!novas.length)setErroMetas('Nenhuma meta sugerida com segurança. A evolução foi gerada normalmente.')
   }catch(e){if(!controller.signal.aborted)setErroMetas(e instanceof Error?e.message:'Falha ao gerar metas.')}
   finally{if(requisicaoMetas.current===controller&&!controller.signal.aborted)setMetasOcupado(false)}
 }
 const aplicarMetasSugeridas=async()=>{
   if(!premium||!metasPrompt||metasPrompt.identidade!==metaIdentidade.current||metasOcupado||somenteLeitura)return
   const escolhidas=metasSugeridas.filter(m=>m.selecionada&&m.texto.trim())
   if(!escolhidas.length)return
   setMetasOcupado(true);setErroMetas('')
   let atendido=false
   window.dispatchEvent(new CustomEvent('uti:aplicar-metas-ia-p6',{detail:{numero,setor,identidade:metasPrompt.identidade,metas:escolhidas.map(m=>m.texto),concluir:async(ok:boolean)=>{
     atendido=true
     if(metaIdentidade.current!==metasPrompt.identidade)return
     if(!ok){setMetasOcupado(false);setErroMetas('Não foi possível confirmar o salvamento das metas no banco. Revise o card.');return}
     const plantao=plantaoAtual(),atual=dadosRecentes(),gerado=atualizarCabecalhoEvolucaoMedicaP6(gerarTextoAtual(atual,plantao.data,setor,narrativaEvolucaoP6(textoAtual.current),false,{chaveBundle,todosLabs:true,topicosExcluidos:configuracaoEvolucaoDoLeitoP6(atual,setor).filter(id=>id!=='METAS')}),atual,plantao.data,setor,numero,plantao.turno,hospital)
     aplicarTexto(gerado)
     void navigator.clipboard?.writeText(gerado).catch(()=>{})
     const ids=escolhidas.flatMap(m=>m.id?[m.id]:[])
     if(ids.length&&bilheteMetas)void fetch(rotaSetor('/api/metas-evolucao-p6',setor),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'aprender',bilhete:bilheteMetas,ids,setor})}).catch(()=>{})
     fecharMetas();setAviso('Metas revisadas e salvas no card e na evolução.')
   },recebido:()=>{atendido=true}}}))
   if(!atendido){setMetasOcupado(false);setErroMetas('Editor do leito não disponível. Nenhuma meta foi alterada.')}
 }
 const salvarRegistro=()=>{
   if(somenteLeitura||salvando||!dataSalvar)return
   const valor=textoAtual.current
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=null;pendente.current=null;setSalvando(true)
   const recebido=enviar(valor,true,baseEdicao.current,true,ok=>{
     if(!ok)return
     baseEdicao.current=valor
     try{localStorage.removeItem('p6-evolucao-nao-confirmada:'+identidade+':'+chaveAutor)}catch{}
   })
   if(!recebido){setSalvando(false);setAviso('Editor do leito indisponível. O texto foi mantido; tente salvar novamente.')}
 }
 const confirmarSubstituicao=()=>!textoAtual.current.trim()||window.confirm('Substituir o texto em edição? As evoluções já salvas no histórico serão preservadas.')
 const prepararSubstituicao=()=>{
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=null;pendente.current=null
   naoConfirmados.current.clear();setHaPendentes(false);confirmadas.current.clear();normalizarAoSair.current=false
   preservarTexto.current=false
   fecharVinculo()
   try{localStorage.removeItem('p6-evolucao-nao-confirmada:'+identidade+':'+chaveAutor)}catch{}
 }
 const geracaoEmCurso=useRef(false)
 const gerarEvolucao=async(aParte=false)=>{
   if(somenteLeitura||geracaoEmCurso.current||(aParte&&!premium))return
   geracaoEmCurso.current=true
   const paciente=identidade,textoInicial=textoAtual.current,edicaoInicial=edicoesTexto.current
   setAviso('Confirmando o salvamento dos dados do leito antes de gerar…')
   try{
   const atual=await dadosConfirmadosGeracaoP6(numero,setor,paciente)
   if(!montado.current||metaIdentidade.current!==paciente)return
   if(aParte){
     setEvolucaoAParte({identidade:paciente,texto:evolutionText(atual,plantaoAtual().data,setor)})
     setAviso('')
     return
   }
   if(edicoesTexto.current!==edicaoInicial){setAviso('O texto foi editado durante a confirmação. Ele foi mantido; clique em Gerar evolução novamente.');return}
   if(!confirmarSubstituicao())return
   prepararSubstituicao()
   const plantao=plantaoAtual(),narrativaManual=narrativaEvolucaoP6(textoInicial)
   const permaneceAutomatica=narrativasAutomaticasDaSessao.get(paciente)===compararNarrativaAutomatica(narrativaManual)
   const {narrativa,automatica}=narrativaParaNovaEvolucaoP6({s:atual,data:plantao.data,profissional,premium,narrativaManual,permaneceAutomatica,permiteAutomatica:setor!=='Pediatria'&&pacienteCadastradoP6(atual)})
   const narrativaNova=automatica?evolutionText(atual,plantao.data,setor):narrativa
   const gerado=atualizarCabecalhoEvolucaoMedicaP6(gerarTextoAtual(atual,plantao.data,setor,narrativaNova,false,{chaveBundle,todosLabs:true,controlesNoTextoCorrido:automatica,topicosExcluidos:configuracaoEvolucaoDoLeitoP6(atual,setor)}),atual,plantao.data,setor,numero,plantao.turno,hospital)
   guardarNarrativaAutomaticaP6(paciente,automatica?narrativaEvolucaoP6(gerado):'')
   aplicarTexto(gerado)
   // Atualiza os tópicos estruturados sem apagar a narrativa já escrita.
   aguardandoEspelho.current=narrativaEvolucaoP6(gerado)
   enviar(gerado,false,substituirNarrativaEvolucaoP6(gerado,origemAtual.current),false,undefined,true)
   setAviso('Nova evolução gerada com os dados dos cards. Revise e atualize o exame físico do modelo antes de salvar.')
   ref.current?.focus()
   }catch(erro){if(montado.current&&metaIdentidade.current===paciente)setAviso(erro instanceof Error?erro.message:'Falha ao confirmar os dados. A evolução foi mantida.')}
   finally{geracaoEmCurso.current=false}
 }
 const abrirEvolucaoDoDia=()=>{
   if(somenteLeitura||!premium)return
   if(narrativaEvolucaoP6(textoAtual.current).replace(/[-•*\s]/g,'')&&!window.confirm('Substituir o texto do tópico Evolução pela evolução do dia?'))return
   concluirEdicao()
   const data=plantaoAtual().data,atual=dadosRecentes()
   const narrativa=setor==='Pediatria'?narrativaEvolucaoP6(gerarTextoAtual(atual,data,setor,'',true)):evolutionText(atual,data,setor)
   const anterior=textoAtual.current,gerado=substituirNarrativaEvolucaoP6(anterior,narrativa)
   if(setor!=='Pediatria')guardarNarrativaAutomaticaP6(identidade,narrativaEvolucaoP6(gerado))
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=null;pendente.current=null
   aplicarTexto(gerado,false)
   enviarRascunho(gerado)
   setAviso('Evolução do dia inserida no tópico # EVOLUÇÃO. Revise antes de salvar.')
   if(premium){fecharMetas();setMetasPrompt({texto:textoMetasSemIdentificacaoP6(gerado,[atual.nomeCompleto||'',atual.iniciais||'',atual.prontuario||'',atual.dataNascimento||'',profissional]),identidade})}
   ref.current?.focus()
 }
 const capturarEstiloComparacao=()=>{
  setComparacaoNasOpcoes(!!ref.current?.closest('.p6-medical-dialog[data-opcao-medica]'))
  const raiz=ref.current?.closest<HTMLElement>('.p6-evolucao-completa-resumo')
  if(raiz){let zoom=1;for(let el:HTMLElement|null=raiz;el;el=el.parentElement)zoom*=Number.parseFloat(getComputedStyle(el).zoom)||1
   const estilo=getComputedStyle(raiz),botao=raiz.querySelector<HTMLElement>('.p6-evolucao-voltar'),bs=botao?getComputedStyle(botao):null
   const atalho=Array.from(document.querySelectorAll<HTMLElement>('.p6-resumos-acoes button')).find(e=>e.getClientRects().length>0),alturaAtalho=atalho?.getBoundingClientRect().height||40
   setEstiloComparacao({'--p6-atalho-altura':alturaAtalho+'px','--p6-atalho-fonte':(atalho?parseFloat(getComputedStyle(atalho).fontSize)*alturaAtalho/(atalho.offsetHeight||alturaAtalho):12)+'px','--p6-comparacao-zoom':String(zoom),'--p6-fator-fonte':estilo.getPropertyValue('--p6-fator-fonte')||'1','--p6-comparacao-altura-botao':bs?.height||'44px','--p6-fator-fonte-botao-comparacao':bs?.fontSize||'12px','--p6-comparativo-fonte-texto':getComputedStyle(ref.current!).fontSize})
  }
 }
 const compararAnterior=(id:string)=>{guardarContextoLeitoP6(identidade,{evolucao:true,comparacaoId:id,origem:ref.current?.closest('.p6-medical-dialog[data-opcao-medica]')?'opcoes':'resumo'});capturarEstiloComparacao();setComparativoEmFrente(true);if(!comparacaoMobile&&onCompararAdmissao)onCompararAdmissao(id);else setComparativoLocal(id)}
 const substituirAnterior=(id:string)=>{
  const anterior=textosComparativosP6(s).find(r=>r.id===id)
  if(!anterior||somenteLeitura)return
  const plantao=plantaoAtual(),valor=atualizarCabecalhoEvolucaoMedicaP6(anterior.texto,s,plantao.data,setor,numero,plantao.turno,hospital)
  aplicarTexto(valor,false);editarTexto(valor);setAviso('Evolução anterior aplicada à versão atual. Revise o conteúdo.')
 }
 const voltar=()=>{flush();onVoltar?.()}
 const abrirPdf=()=>{flush();const plantao=plantaoAtual(),atual=dadosRecentes() as Dados;const narrativa=textoAtual.current;const conteudo=gerarTextoAtual(atual,plantao.data,setor,narrativa,premium,{chaveBundle,todosLabs:true,topicosExcluidos:configuracaoEvolucaoDoLeitoP6(atual,setor)});setPdfDraft(atualizarCabecalhoEvolucaoMedicaP6(conteudo,atual,plantao.data,setor,numero,plantao.turno,hospital));setPdfAberto(true)}
 const baixarPdf=async()=>{
   if(pdfCarregando)return
   setPdfCarregando(true)
   try{
     const data=plantaoAtual().data
     await downloadEvolucaoEditavelPdf('evolucao-leito-'+String(numero).padStart(2,'0')+'-'+data+'.pdf',{nome:s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO',leito:numero,data,hospital:hospital||setor,profissional,prontuario:s.prontuario||'',texto:pdfDraft,idade:s.idade,sexo:s.sexo,admissaoHospital:s.admissaoHospital,setor})
     setAviso('PDF aberto no navegador. Alterações no PDF não mudam o prontuário.');setPdfAberto(false)
   }catch(error){console.error('Falha ao gerar PDF editável',error);setAviso('Não foi possível gerar o PDF.')}
   finally{setPdfCarregando(false)}
 }
 const salvarDiscussao=(resposta:string):Promise<boolean>=>new Promise(resolve=>{
    if(somenteLeitura||!resposta.trim()){resolve(false);return}
    window.dispatchEvent(new CustomEvent('uti:salvar-discussao-evolucao',{detail:{numero,setor,identidade,texto:resposta,concluir:resolve}}))
 })

 const dadosIA={...s,evolucaoRascunhoP6:texto}
 return <section data-p6-contexto-fonte={contextoFonte} data-p6-excel="true" data-p6-area={premium?'premium':'normal'} className="p6-evolucao-completa-resumo flex h-full min-h-0 flex-col gap-2 overflow-y-auto rounded-lg border bg-card p-2" aria-label="Evolução do leito">
  <header className="p6-evolucao-cabecalho-texto p6-painel-cabecalho">
   <div className="p6-painel-titulo"><strong>Evolução médica atual</strong>{!cabecalhoCompartilhado&&<span title={s.nomeCompleto}>Leito {rotuloLeitoP6(setor,numero)} · {s.nomeCompleto||'Novo paciente'}</span>}</div>
   <div className="p6-evolucao-meta"><label><span className="sr-only">Data da evolução</span><input type="date" aria-label="Data da evolução" value={dataSalvar} disabled={somenteLeitura||salvando} onChange={e=>setDataSalvar(e.target.value)}/></label>{onEditarIdentificacao&&!somenteLeitura&&<button type="button" aria-label="Editar identificação" onClick={onEditarIdentificacao}>Editar</button>}</div>
  </header>
  <div className="p6-evolucao-toolbar">
   <span className="p6-autosave-status" role="status">{somenteLeitura?'Somente leitura':haPendentes?'Salvando automaticamente…':'Salvamento automático'}</span>
   <div className="p6-evolucao-controles"><AjusteFonteEvolucao chave={'normal-'+contextoFonte} chaveLegada="normal" seletor="[data-p6-digitacao-evolucao]" compacto/><button type="button" onClick={abrirConfiguracao} aria-label="Configurar evolução">⚙</button></div>
  </div>
  {!somenteLeitura&&tituloDesconhecido&&<div data-p6-confirmacao-catalogo className="shrink-0 space-y-1 rounded border border-primary/40 bg-background p-2 text-xs"><b>Hashtag não reconhecida · adicionar ao banco de dados</b><label className="block">Vincular a um tópico existente<select className="block w-full rounded border bg-background p-1" value={tituloDesconhecido.destino} disabled={tituloDesconhecido.ocupado} onChange={e=>setTituloDesconhecido({...tituloDesconhecido,destino:e.target.value})}><option value="">Selecionar tópico</option>{sugestoesTopicosP6('#',setor).map(t=><option key={t}>{t}</option>)}</select></label>{tituloDesconhecido.erro&&<p role="alert">{tituloDesconhecido.erro}</p>}<div className="flex gap-1"><button type="button" disabled={!tituloDesconhecido.destino||tituloDesconhecido.ocupado} className="flex-1 rounded bg-primary px-2 py-1 font-semibold text-primary-foreground" onClick={()=>void salvarTituloDesconhecido()}>{tituloDesconhecido.ocupado?'Salvando…':'Adicionar ao banco de dados'}</button><button type="button" disabled={tituloDesconhecido.ocupado} className="rounded border px-2 py-1" onClick={()=>setTituloDesconhecido(null)}>Cancelar</button></div></div>}
  {sugestoes.length>0&&<div role="listbox" aria-label="Sugestões de tópicos da evolução" className="max-h-36 shrink-0 overflow-auto rounded border border-primary/40 bg-background p-1"><p className="px-2 text-xs text-muted-foreground">↑ ↓ para escolher · Enter para inserir</p>{sugestoes.map((t,i)=><button key={t} type="button" role="option" aria-selected={i===indiceSugestao} onMouseDown={ev=>ev.preventDefault()} onClick={()=>selecionarTopico(t)} className={'block w-full rounded px-2 py-1 text-left text-xs '+(i===indiceSugestao?'bg-primary/15 font-bold text-primary':'')}># {t}</button>)}</div>}
  {leituraLinha&&<div role="status" className={'shrink-0 rounded border px-2 py-1 text-xs '+(leituraLinha.ok?'border-emerald-500 text-emerald-700 dark:text-emerald-400':'border-amber-500 text-amber-700 dark:text-amber-300')}><span className={leituraLinha.ok&&!leituraLinha.aplicado?'animate-pulse font-bold':'font-bold'}>{leituraLinha.aplicado?'✓ Aplicado: ':leituraLinha.ok?'✓ Reconhecido: ':'Texto preservado: '}</span>{leituraLinha.texto}</div>}
  {!somenteLeitura&&previaLinha&&leituraLinha&&!leituraLinha.ok&&categoriaCadastroP6(previaLinha.topico)&&!cadastroTermo&&<button type="button" className="shrink-0 self-end rounded border border-primary px-2 py-1 text-xs font-semibold text-primary" onPointerDown={e=>e.preventDefault()} data-p6-confirmacao-catalogo onClick={abrirCadastroTermo}>+ Adicionar a {previaLinha.topico.toLocaleLowerCase('pt-BR')} / banco de dados</button>}
  {cadastroTermo&&<div data-p6-confirmacao-catalogo className="shrink-0 space-y-1 rounded border border-primary/40 bg-background p-2 text-xs"><b>Adicionar a {cadastroTermo.topico}</b><label className="block">Termo digitado<input className="w-full rounded border bg-background p-1" value={cadastroTermo.termo} disabled={cadastroTermo.ocupado} onChange={e=>setCadastroTermo({...cadastroTermo,termo:e.target.value,erro:''})}/></label><label className="block">Nome no catálogo<input list="p6-cadastro-termos" className="w-full rounded border bg-background p-1" value={cadastroTermo.canonico} disabled={cadastroTermo.ocupado} placeholder={cadastroTermo.topico==='DIETA'?'Ex.: Via Oral TM2':'Nome ou associação correta'} onChange={e=>setCadastroTermo({...cadastroTermo,canonico:e.target.value,erro:''})}/><datalist id="p6-cadastro-termos">{catalogoCadastroP6(cadastroTermo.topico).map(v=><option key={v} value={v}/>)}</datalist></label><p className="text-muted-foreground">Somente nome clínico reutilizável. Sem informações do paciente. As datas e valores continuam no card.</p>{cadastroTermo.erro&&<p role="alert">{cadastroTermo.erro}</p>}<div className="flex gap-1"><button type="button" disabled={cadastroTermo.ocupado} className="flex-1 rounded bg-primary px-2 py-1 font-semibold text-primary-foreground" onClick={()=>void salvarCadastroTermo()}>{cadastroTermo.ocupado?'Salvando…':'Confirmar cadastro e aplicar'}</button><button type="button" disabled={cadastroTermo.ocupado} className="rounded border px-2 py-1" onClick={()=>{setCadastroTermo(null);ref.current?.focus()}}>Cancelar</button></div></div>}
  {previaLinha&&<div className="p6-evolucao-vinculo shrink-0 rounded border border-primary/30 bg-background p-2"><div className="flex items-center justify-between gap-1"><span className="block text-xs font-semibold text-primary">Destino: {previaLinha.topico}</span><button type="button" aria-label="Cancelar vínculo" onPointerDown={e=>e.preventDefault()} onClick={()=>{const campo=ref.current;if(campo){cancelado.current={pos:campo.selectionStart,texto:campo.value};cursorDigitado.current=campo.selectionStart}fecharVinculo();campo?.focus()}}>×</button></div><output aria-label="Prévia do texto no card" className="mt-1 block min-h-7 w-full whitespace-pre-wrap rounded border bg-muted/30 px-2 py-1 text-xs" onPointerDown={e=>{e.preventDefault();ref.current?.focus({preventScroll:true})}}>{previaLinha.linha.replace(/^\s*[-•*]\s*/,'')||'Digite na evolução abaixo.'}</output><p className="text-[10px] text-muted-foreground">Continue na evolução · Salvamento automático e abre outro item · Enter vazio ou X encerra.</p></div>}
  <textarea ref={ref} onFocus={()=>guardarContextoLeitoP6(identidade,{evolucao:true,origemEvolucao:ref.current?.closest('.p6-medical-dialog[data-opcao-medica]')?'opcoes':'resumo'})} aria-label="Editar evolução completa no resumo" readOnly={somenteLeitura} className="min-h-36 w-full flex-1 resize-none rounded border bg-background p-2 text-sm leading-relaxed" defaultValue={valorInicial.current} data-p6-digitacao-evolucao="true" data-p6-evolucao-leito={numero} data-p6-evolucao-setor={setor} spellCheck={true} autoCorrect="on" autoComplete="off" autoCapitalize="characters" style={{textTransform:"uppercase"}} placeholder="Digite a evolução. Use # para inserir tópicos. Salvamento automático." onPaste={e=>{
    if(somenteLeitura||!e.clipboardData.getData('text/plain'))return
    preservarTexto.current=true
    normalizarAoSair.current=false
    fecharVinculo()
  }} onKeyDown={e=>{if(somenteLeitura||e.nativeEvent.isComposing)return;const bloco=preservarTexto.current?null:intervaloBundleEvolucaoP6(e.currentTarget.value);if(bloco&&e.currentTarget.selectionStart<=bloco.fim&&e.currentTarget.selectionEnd>=bloco.inicio&&['Enter','Backspace','Delete'].includes(e.key)){e.preventDefault();setAviso('Bundle de UTI automático: altere as marcações no bundle.');return}if(e.key==='Escape'&&vinculo.current){e.preventDefault();e.stopPropagation();cancelado.current={pos:e.currentTarget.selectionStart,texto:e.currentTarget.value};fecharVinculo();return}if(sugestoes.length&&['ArrowDown','ArrowUp','Escape'].includes(e.key)&&!e.shiftKey){e.preventDefault();e.stopPropagation();if(e.key==='Escape')fecharVinculo();else setIndiceSugestao(i=>(i+(e.key==='ArrowDown'?1:-1)+sugestoes.length)%sugestoes.length);return}if(e.key==='ArrowDown'&&!e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&e.currentTarget.selectionStart===e.currentTarget.selectionEnd&&(vinculo.current?.novoInicio==null)&&pontoVinculoEvolucaoP6(e.currentTarget.value,e.currentTarget.selectionStart,setor)){if(confirmarLinha(e.currentTarget)){e.preventDefault();e.stopPropagation();return}}if(e.key==='Enter'){enterLivre.current=e.shiftKey;if(e.shiftKey){fecharVinculo();return}if(tratarEnter(e.currentTarget)){e.preventDefault();e.stopPropagation()}}}} onKeyUp={e=>{if(e.key==='Enter')enterLivre.current=false;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key)&&!sugestoes.length){cursorDigitado.current=-1;atualizarLeitor(e.currentTarget,true)}}} onClick={e=>{cursorDigitado.current=-1;atualizarLeitor(e.currentTarget,true)}} onSelect={e=>{const campo=e.currentTarget;if(campo.value===textoAtual.current&&campo.selectionStart!==cursorDigitado.current&&!sugestoes.length)atualizarLeitor(campo,true)}} onChange={e=>{const entrada=e.nativeEvent as InputEvent;const campo=e.currentTarget;const anterior=textoAtual.current;if(!entrada.isComposing&&!enterLivre.current&&/^(insertLineBreak|insertParagraph)$/.test(entrada.inputType||'')){const pos=campo.selectionStart-1;if(pos>=0&&campo.value===anterior.slice(0,pos)+'\n'+anterior.slice(pos)){const digitado=campo.value;campo.value=anterior;campo.setSelectionRange(pos,pos);if(tratarEnter(campo))return;campo.value=digitado;campo.setSelectionRange(pos+1,pos+1)}}if(!preservarTexto.current&&!entrada.isComposing&&!entrada.inputType?.startsWith('delete')&&(/\s/.test(entrada.data||'')||/insertLineBreak|insertParagraph/.test(entrada.inputType||'')))normalizarAoSair.current=true;cursorDigitado.current=campo.selectionStart;editarTexto(campo.value);atualizarLeitor(campo,false)}} onBlur={flush}/>
  {premium&&metasPrompt&&<section className="shrink-0 rounded border border-primary/30 bg-card p-2 text-xs" aria-label="Gerar metas clínicas">
   <div className="flex items-center justify-between gap-2"><b>Gerar metas do dia?</b><button type="button" className="rounded border px-2 py-1" aria-label="Fechar metas" onClick={fecharMetas}>×</button></div>
   {!origemMetas&&!metasOcupado&&<><p className="my-1 text-muted-foreground">A IA lê somente o texto clínico da evolução para sugerir metas, sem discutir diagnósticos. Identificadores conhecidos são retirados; confira dados sensíveis no texto.</p><div className="flex gap-2"><button type="button" className="rounded border px-3 py-1" onClick={fecharMetas}>Não</button><button type="button" className="rounded bg-primary px-3 py-1 font-semibold text-primary-foreground" onClick={()=>void consultarMetas()}>Sim, gerar metas</button></div></>}
   {metasOcupado&&<p role="status">Processando metas…</p>}
   {origemMetas&&<><p className="my-1 font-medium">{origemMetas==='aprendidas'?'Metas aprendidas · sem consulta à IA':'Metas sugeridas pela IA · revise antes de salvar'}</p><div className="max-h-40 overflow-y-auto">{metasSugeridas.map((m,i)=><label key={i} className="flex items-start gap-2 py-1"><input type="checkbox" checked={m.selecionada} disabled={metasOcupado} onChange={e=>setMetasSugeridas(v=>v.map((x,j)=>i===j?{...x,selecionada:e.target.checked}:x))}/><textarea aria-label={"Revisar meta "+(i+1)} className="min-w-0 flex-1 rounded border bg-background p-1" value={m.texto} disabled={metasOcupado} onChange={e=>setMetasSugeridas(v=>v.map((x,j)=>i===j?{...x,texto:e.target.value,id:undefined}:x))}/></label>)}</div><div className="flex flex-wrap gap-2">{origemMetas==='aprendidas'&&<button type="button" className="rounded border px-2 py-1" disabled={metasOcupado} onClick={()=>void consultarMetas(true)}>Complementar com IA</button>}<button type="button" disabled={metasOcupado||!metasSugeridas.some(m=>m.selecionada)} className="rounded bg-primary px-3 py-1 text-primary-foreground disabled:opacity-50" onClick={()=>void aplicarMetasSugeridas()}>Confirmar metas selecionadas</button></div></>}
   {erroMetas&&<p role="alert" className="mt-1 text-destructive">{erroMetas}</p>}
  </section>}

  <AcoesEvolucaoP6 onComparacao={comparacaoMobile&&comparativoLocal?()=>{flush();setComparativoEmFrente(true)}:undefined} key={identidade} salvando={salvando} tecladoAberto={tecladoAberto} onVoltar={voltar} mostrarVoltar={contextoFonte!=='card'&&!cabecalhoCompartilhado} acoes={[
   {id:'salvar',nome:'Salvar evolução',grupo:'Prontuário',desabilitada:somenteLeitura||salvando||!dataSalvar,executar:salvarRegistro},
   {id:'gerar',nome:'Gerar nova evolução',desabilitada:somenteLeitura,executar:gerarEvolucao},
   {id:'replicar-ultima',nome:'Replicar evolução anterior',desabilitada:somenteLeitura||!ultimaEvolucaoProntuarioP6(s),executar:()=>{flush();const anterior=ultimaEvolucaoProntuarioP6(s);if(anterior)substituirAnterior(anterior.id)}},
   {id:'comparar-evolucoes',nome:'Comparar evoluções',grupo:'Prontuário',executar:()=>{flush();capturarEstiloComparacao();if(ref.current)setFonteComparativa(getComputedStyle(ref.current).fontSize);setComparativoLocal('');setEscolhendoComparativo(true)}},
   {id:'excel',nome:'Exportar para Excel',executar:()=>{flush();if(ref.current)setFonteExcel(getComputedStyle(ref.current).fontSize);setExcel('')}},
   {id:'pdf',nome:'Imprimir PDF',executar:abrirPdf},
   ...(premium?[
    {id:'gerar-a-parte',nome:'Gerar evolução à parte',desabilitada:somenteLeitura,executar:()=>gerarEvolucao(true)},
    {id:'gerar-meta',nome:'Gerar meta',desabilitada:somenteLeitura||metasOcupado,executar:abrirMetas},
    {id:'gemini',nome:ia==='gemini'?'Fechar discussão com Gemini':'Discutir com Gemini',grupo:'Discussão clínica',executar:()=>{flush();setIa(v=>v==='gemini'?null:'gemini')}},
    {id:'chatgpt',nome:ia==='chatgpt'?'Fechar discussão com ChatGPT':'Discutir com ChatGPT',grupo:'Discussão clínica',executar:()=>{flush();setIa(v=>v==='chatgpt'?null:'chatgpt')}},
   ]:[]),
  ]}/>

{premium&&<>
  {ia==='gemini'&&<div className="shrink-0"><ExportacaoIaClinica s={dadosIA} abertoInicial/></div>}
  {ia==='chatgpt'&&<div className="shrink-0"><DiscussaoChatgpt s={dadosIA} abertoInicial onSalvar={salvarDiscussao} historico={registro.discussoesIAP6||[]}/></div>}
  </>}
  {avisoSaida&&<div data-p6-aviso-edicao className="fixed inset-0 z-[16000] flex items-center justify-center bg-black/60 p-3" role="alertdialog" aria-modal="true" aria-label="Alterações não confirmadas"><div className="w-full max-w-md rounded-lg border bg-background p-4 shadow-xl"><strong>Você quer sair sem salvar?</strong><p className="my-3 text-sm">Há alterações ainda não confirmadas. Salve como texto livre para manter a informação na próxima evolução.</p>{erroSaida&&<p role="alert" className="mb-3 text-sm text-destructive">{erroSaida}</p>}<div className="flex flex-wrap justify-end gap-2"><button type="button" disabled={salvandoSaida} className="rounded border px-3 py-2" onClick={()=>{destinoSaida.current=null;sairComEsc.current=false;setAvisoSaida(false);ref.current?.focus()}}>Continuar editando</button><button type="button" disabled={salvandoSaida} className="rounded border px-3 py-2" onClick={descartarPendencias}>Sair sem salvar</button><button type="button" disabled={salvandoSaida} className="rounded border bg-primary px-3 py-2 text-primary-foreground" onClick={salvarAntesDeSair}>{salvandoSaida?'Salvando no banco...':'Salvar e continuar'}</button></div></div></div>}
  {opcoesGeracao&&<div className="p6-clinical-dialog fixed inset-0 z-[13000] flex items-center justify-center bg-black/60 p-2" role="dialog" aria-modal="true" aria-label="Configurar tópicos da evolução" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();if(!salvandoConfig)setOpcoesGeracao(false)}}}>
    <section className="p6-clinical-dialog-panel flex max-h-[90dvh] w-full max-w-lg flex-col gap-2 rounded-lg bg-background p-3">
      <header className="flex shrink-0 items-center justify-between"><h3 className="font-bold">Configurar evolução · {setor}</h3><button type="button" className="p6-fechar-clinico" disabled={salvandoConfig} aria-label="Fechar configuração" onClick={()=>setOpcoesGeracao(false)}>×</button></header>
      <p className="shrink-0 text-xs text-muted-foreground">Marque o card inteiro ou abra a seta para escolher seus subtópicos. A identificação básica do paciente permanece. Não altera os dados dos cards.</p>
      <fieldset disabled={salvandoConfig} className="shrink-0 rounded border p-2 text-sm"><legend className="px-1 font-semibold">Aplicar configuração</legend><label className="flex min-h-9 items-center gap-2"><input type="radio" name="escopo-configuracao-evolucao" checked={escopoConfig==='leito'} onChange={()=>setEscopoConfig('leito')}/>Somente este leito ({rotuloLeitoP6(setor,numero)})</label><label className="flex min-h-9 items-center gap-2"><input type="radio" name="escopo-configuracao-evolucao" checked={escopoConfig==='todos'} onChange={()=>setEscopoConfig('todos')}/>Todos os leitos deste setor</label></fieldset>
      {erroConfig&&<p role="alert" className="shrink-0 text-sm text-destructive">{erroConfig}</p>}
      <div inert={salvandoConfig} className="flex shrink-0 gap-2"><button type="button" className="rounded border px-2 py-1 text-xs" onClick={()=>setRascunhoConfig([])}>Marcar todos</button><button type="button" className="rounded border px-2 py-1 text-xs" onClick={()=>setRascunhoConfig([...todasFolhasEvolucaoP6])}>Desmarcar todos</button><button type="button" className="rounded border px-2 py-1 text-xs" onClick={()=>setRascunhoConfig(exclusoesPadraoEvolucaoP6(setor))}>Restaurar padrão</button></div>
      <div inert={salvandoConfig} className="min-h-0 flex-1 space-y-2 overflow-y-auto">
       {gruposEvolucaoP6.map(g=>({...g,filhos:g.filhos?.filter(i=>(setor==='Pediatria'||i.id!=='ANTECEDENTES FAMILIARES')&&(setor!=='Enfermaria'||i.id!=='ADMISSOES'))})).map(grupo=>{const ids=idsFolhasEvolucaoP6(grupo),aberto=gruposConfigAbertos.includes(grupo.id),marcados=ids.filter(id=>!rascunhoConfig.includes(id)).length;return <fieldset key={grupo.id} className="rounded border p-2">
        <div className="flex items-center gap-2"><input type="checkbox" aria-label={grupo.label+' (todos os subtópicos)'} checked={marcados===ids.length} ref={el=>{if(el)el.indeterminate=marcados>0&&marcados<ids.length}} onChange={ev=>marcar(ids,ev.target.checked)}/><button type="button" aria-expanded={aberto} className="flex min-w-0 flex-1 items-center justify-between gap-1 py-1 text-left text-sm font-semibold" onClick={()=>alternarGrupoConfig(grupo.id)}><span>{grupo.label}</span><span className="shrink-0 text-xs text-muted-foreground">{marcados}/{ids.length} {aberto?'▴':'▾'}</span></button></div>
        {aberto&&<div className="mt-1 space-y-1 border-l pl-4">{grupo.filhos?.map(item=>{const folhas=idsFolhasEvolucaoP6(item),n=folhas.filter(id=>!rascunhoConfig.includes(id)).length,expandido=gruposConfigAbertos.includes(item.id);return <div key={item.id}><div className="flex items-center gap-2"><label className="flex flex-1 items-center gap-2 py-1 text-sm"><input type="checkbox" checked={n===folhas.length} ref={el=>{if(el)el.indeterminate=n>0&&n<folhas.length}} onChange={ev=>marcar(folhas,ev.target.checked)}/>{item.label}</label>{item.filhos?.length?<button type="button" aria-expanded={expandido} aria-label={'Abrir subtópicos de '+item.label} className="px-2 py-1 text-xs" onClick={()=>alternarGrupoConfig(item.id)}>{n}/{folhas.length} {expandido?'▴':'▾'}</button>:null}</div>{expandido&&item.filhos?.length?<div className="grid grid-cols-2 gap-1 pl-4">{item.filhos.map(sub=><label key={sub.id} className="flex items-center gap-2 py-1 text-xs"><input type="checkbox" checked={!rascunhoConfig.includes(sub.id)} onChange={ev=>marcar([sub.id],ev.target.checked)}/>{sub.label}</label>)}</div>:null}</div>})}</div>}
       </fieldset>})}
      </div>
      <footer className="flex shrink-0 justify-end gap-2 border-t pt-2"><button type="button" className="rounded border px-3 py-2" disabled={salvandoConfig} onClick={()=>setOpcoesGeracao(false)}>Cancelar</button><button type="button" className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground" disabled={salvandoConfig} onClick={()=>void salvarConfig()}>{salvandoConfig?'Salvando no banco...':'Salvar configuração'}</button></footer>
    </section></div>}
  {excel!==null&&<ExportarExcelModal inicial={excel} fonte={fonteExcel} onClose={()=>setExcel(null)}/>}
  {premium&&evolucaoAParte?.identidade===identidade&&<EvolucaoAParte texto={evolucaoAParte.texto} onFechar={()=>setEvolucaoAParte(null)}/>}
  {aviso&&<p role="status" className="shrink-0 text-xs">{aviso}</p>}
  {(escolhendoComparativo||comparativoLocal)&&createPortal(<div hidden={!!comparativoLocal&&!comparativoEmFrente} data-p6-comparativo-id={comparativoLocal||undefined} data-p6-comparacao-opcoes={comparacaoNasOpcoes?true:undefined} data-p6-comparacao-leitura={comparativoLocal?true:undefined} data-p6-comparacao-mobile={comparacaoMobile?true:undefined} data-p6-confirmacao-catalogo role="dialog" aria-modal="true" aria-label={comparativoLocal?'Comparação de evoluções':'Comparar evoluções'} ref={modalComparativo} tabIndex={-1} className="p6-comparativo-overlay" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyZ'||e.key.toLowerCase()==='z')){e.preventDefault();e.stopPropagation();sairComparacaoParaApp();return}if(e.key==='Escape'){e.stopPropagation();if(comparativoLocal)sairComparacaoParaApp();else setEscolhendoComparativo(false)}}}>
   <div className={'p6-comparativo-modal p6-evolucao-completa-resumo p6-clinical-ui'+(comparativoLocal?' p6-comparativo-modal-leitura':'')} style={{'--p6-comparativo-fonte-texto':fonteComparativa,...estiloComparacao} as import('react').CSSProperties}>
    {comparativoLocal?<div className="p6-comparativo-pareado"><TextoComparativoP6 atalhoResumo={false} s={s} id={comparativoLocal} onSelecionar={setComparativoLocal} onFechar={sairComparacaoParaApp}/>{!comparacaoMobile&&<section className="p6-comparativo-atual">
      <strong>EVOLUÇÃO ATUAL</strong>
      <textarea ref={refComparacao} aria-label="Evolução atual para comparação" readOnly={somenteLeitura} defaultValue={textoAtual.current} style={{fontSize:fonteComparativa}}
       onChange={e=>{if(!somenteLeitura)editarTexto(e.currentTarget.value)}} onBlur={concluirEdicao}
       onKeyDown={e=>{const bloco=preservarTexto.current?null:intervaloBundleEvolucaoP6(e.currentTarget.value);if(!somenteLeitura&&!e.nativeEvent.isComposing&&bloco&&e.currentTarget.selectionStart<=bloco.fim&&e.currentTarget.selectionEnd>=bloco.inicio&&['Enter','Backspace','Delete'].includes(e.key)){e.preventDefault();setAviso('Bundle de UTI automático: altere as marcações no bundle.')}}}/>
      {!somenteLeitura&&<div className="p6-comparativo-edicao-acoes"><span role="status">{aviso||(haPendentes?'Salvando automaticamente…':'Salvamento automático')}</span><button type="button" disabled={salvando||!dataSalvar} onClick={salvarRegistro}>Salvar evolução atual</button></div>}
     </section>}</div>:<ProntuarioMedicoP6 s={s} comparar onFechar={()=>setEscolhendoComparativo(false)} onComparar={id=>{setEscolhendoComparativo(false);compararAnterior(id)}}/>}


   </div>
  {comparativoLocal&&<footer className="p6-comparacao-atalhos-fixos p6-navegacao-resumos" style={{'--p6-atalho-altura':estiloComparacao['--p6-atalho-altura'],'--p6-atalho-fonte':estiloComparacao['--p6-atalho-fonte']} as import('react').CSSProperties}><nav aria-label="Atalhos da comparação" className="p6-resumos-acoes">{comparacaoMobile&&!somenteLeitura&&<button type="button" data-p6-editar-comparacao onClick={()=>{setComparativoEmFrente(false);requestAnimationFrame(()=>ref.current?.focus({preventScroll:true}))}}>Editar evolução atual</button>}<button type="button" data-p6-sair-evolucao onClick={sairComparacaoParaApp}>Retornar ao app</button><button type="button" onClick={()=>window.dispatchEvent(new Event('uti:consultar-resumo-retorno'))}>Resumo dos leitos</button></nav></footer>}</div>,document.body)}
  {pdfAberto&&<div className="p6-clinical-dialog fixed inset-0 z-[13000] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label="Revisar evolução antes de gerar PDF" onClick={()=>setPdfAberto(false)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setPdfAberto(false)}}}>
    <div onClick={e=>e.stopPropagation()} className="p6-clinical-dialog-panel flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-background p-3 shadow-2xl">
      <header className="p6-clinical-dialog-title flex shrink-0 items-center justify-between gap-2 px-4 py-3"><div><strong>EVOLUÇÃO CLÍNICA — PDF EDITÁVEL</strong><p className="text-xs">{s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO'} · Leito {numero}</p></div><button type="button" aria-label="Fechar PDF da evolução" className="rounded border px-3 py-1" onClick={()=>setPdfAberto(false)}>×</button></header>
      <div className="min-h-0 flex-1 overflow-y-auto p-3"><p className="mb-2 text-xs text-muted-foreground">Revise o texto antes de abrir o PDF no navegador. A fonte será ajustada para até duas folhas.</p><textarea aria-label="Texto para o PDF" rows={18} className="min-h-[50vh] w-full resize-y rounded border bg-background p-3 text-sm leading-relaxed" value={pdfDraft} onChange={e=>setPdfDraft(e.target.value)}/></div>
      <footer className="p6-clinical-dialog-actions flex shrink-0 justify-end gap-2 border-t p-3"><button type="button" className="rounded border px-3 py-2" onClick={()=>setPdfAberto(false)}>Cancelar</button><button type="button" disabled={pdfCarregando||!pdfDraft.trim()} className="rounded bg-primary px-3 py-2 font-bold text-primary-foreground disabled:opacity-50" onClick={()=>void baixarPdf()}>{pdfCarregando?'Gerando…':'Imprimir PDF'}</button></footer>
    </div>
  </div>}
 </section>
}







