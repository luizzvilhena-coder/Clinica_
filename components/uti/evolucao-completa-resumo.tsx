'use client'
import {Settings} from 'lucide-react'
import {linhasDispositivosEvolucaoP6} from '@/lib/controles-dispositivos-p6'
import {acrescentarDispositivosAusentesP6,atualizarEvolucaoIncrementalP6,sincronizarBlocoBundleP6,mudouSoBundleAutomaticoP6} from '@/lib/atualizacao-evolucao-p6'
import {linhasBundleEvolucaoP6,atualizarBlocoBundleEvolucaoP6} from '@/lib/bundle-evolucao-p6'
import {dadosConfirmadosGeracaoP6} from '@/lib/dados-geracao-evolucao-p6'
import {guardarContextoLeitoP6} from '@/lib/contexto-leito-p6'
import {ProntuarioMedicoP6} from './prontuario-medico-p6'
import {ultimaEvolucaoProntuarioP6} from '@/lib/prontuario-evolucoes-p6'
import {historicoEvolucoesP6,historicoAdmissoesP6} from '@/lib/historico-evolucoes-p6'
import {textosComparativosP6,substituirNarrativaEvolucaoP6} from '@/lib/texto-comparativo-p6'
import {CopiaLocalEvolucaoP6,VersoesAnterioresP6,removerRascunhoConfirmadoP6} from './copia-local-evolucao-p6'
import {chaveAutorEvolucaoP6,evolucaoDoAutorP6} from '@/lib/evolucao-por-autor-p6'
import {HistoricoEvolucoesP6,HistoricoAdmissoesP6,TextoComparativoP6} from './texto-comparativo-p6'
import {createPortal} from 'react-dom'
import {useEffect,useId,useMemo,useRef,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {plantaoAtual} from '@/lib/plantao-atual'
import {montarEvolucaoP6,type OpcoesEvolucaoTexto} from './documentos-evolucao-p6'
import {atualizarCabecalhoEvolucaoMedicaP6} from '@/lib/cabecalho-evolucao-p6'
import {narrativaAutomaticaP6} from './evolucao-plantao'
import {downloadEvolucaoEditavelPdf} from '@/lib/pdf-evolucao-editavel'
import {ExportarExcelModal} from './exportar-excel-modal'
import {ExportacaoIaClinica} from './exportacao-ia-clinica'
import {DiscussaoChatgpt} from './discussao-chatgpt'
import {usePremium} from './premium-access'
import {textoMetasSemIdentificacaoP6} from '@/lib/metas-ia-p6'
import {rotaSetor,rotuloLeitoP6} from '@/lib/setores-p6'
import {AjusteFonteEvolucao} from './ajuste-fonte-evolucao'
import './evolucao-acoes-mobile.css'
import {AcoesEvolucaoP6} from './acoes-evolucao-p6'
import {narrativaEvolucaoP6} from '@/lib/narrativa-evolucao-p6'
import {aplicarRevisoesTextoEvolucaoP6} from '@/lib/edicao-evolucao-p6'
import {filtrarSecoesEvolucaoP6,preencherAusenciasEvolucaoP6,gruposEvolucaoP6,idsFolhasEvolucaoP6,todasFolhasEvolucaoP6,exclusoesPadraoEvolucaoP6,exclusoesFolhasEvolucaoP6,ordenarSecoesEvolucaoP6,inserirTitulosGruposEvolucaoP6,salvarConfiguracaoEvolucaoP6,configuracaoEvolucaoDoLeitoP6,configurarEvolucaoDosLeitosP6} from '@/lib/configuracao-evolucao-p6'

const PAUSA_DIGITACAO_MS=1800

type DiscussaoSalva={id:string;dataHora:string;texto:string;origem:'chatgpt'}
type Dados=LeitoState&{evolucaoRascunhoP6?:string;evolucoesEstruturadasP6?:{evolucao:string;salvoEm?:string;data:string;profissional?:string}[];evolucoesClinicasP6?:{texto:string;data:string}[];discussoesIAP6?:DiscussaoSalva[]}
type Props={contextoFonte?:'atalho'|'card';chaveBundle?:string;cabecalhoCompartilhado?:boolean;s:LeitoState;numero:number;setor:string;profissional:string;hospital?:string;somenteLeitura?:boolean;onVoltar?:()=>void;onEditarIdentificacao?:()=>void;onCompararAdmissao?:(id:string)=>void;comparandoAdmissao?:boolean}

// Preserve the template order, the shared chart fields and active manual revisions.
export function gerarTextoEvolucaoResumo(s:LeitoState,data:string,setor:string,texto:string,premium:boolean,opcoes:OpcoesEvolucaoTexto={}){
 opcoes={incluirBundle:premium,...opcoes}
 let narrativa=narrativaEvolucaoP6(texto)
 if(!narrativa.replace(/[-•*\s]/g,'')&&premium&&setor!=='Pediatria'){
  narrativa=narrativaAutomaticaP6(s,data,setor)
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
export function gerarBaseCardsEvolucaoP6(dados:LeitoState,data:string,setor:string,numero:number,hospital:string,premium:boolean,chaveBundle?:string){
 const corrido=premium&&setor!=='Pediatria',fonte={...dados,revisoesTextoEvolucaoP6:undefined}
 // A referência para comparar os cards precisa refletir os dados atuais.
 // O texto do editor é preservado separadamente na atualização incremental.
 const narrativa=corrido?narrativaAutomaticaP6(fonte,data,setor):fonte.evolucaoRascunhoP6??''
 return atualizarCabecalhoEvolucaoMedicaP6(gerarTextoEvolucaoResumo(fonte,data,setor,narrativa,false,{incluirBundle:premium,chaveBundle,todosLabs:true,controlesNoTextoCorrido:corrido,topicosExcluidos:configuracaoEvolucaoDoLeitoP6(fonte,setor)}),fonte,data,setor,numero,plantaoAtual().turno,hospital)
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
   await navigator.clipboard.writeText(texto.toLocaleUpperCase('pt-BR'))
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
     <button data-p6-x type="button" aria-label="Fechar evolução à parte" className="p6-fechar-clinico" onClick={()=>janela.current?.close()} data-p6-acao="fechar">×</button>
    </header>
    <textarea aria-label="Texto da evolução à parte" readOnly value={texto} className="min-h-0 flex-1 resize-none rounded border bg-background p-3 text-sm leading-relaxed"/>
    <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2">
     <span role="status" className="text-xs">{aviso}</span>
     <button type="button" className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={()=>void copiar()} data-p6-acao="secundaria">Copiar evolução</button>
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
 const origemNarrativa=useMemo(()=>narrativaEvolucaoP6(origemBruta||String(s.evolucaoRascunhoP6??'')),[origemBruta,s.evolucaoRascunhoP6])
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
 const naoConfirmados=useRef(new Set<string>())
 const [avisoSaida,setAvisoSaida]=useState(false),[salvandoSaida,setSalvandoSaida]=useState(false),[erroSaida,setErroSaida]=useState('')
 const destinoSaida=useRef<HTMLElement|null>(null),liberarClique=useRef(false),sairComEsc=useRef(false),gravandoSaida=useRef(false)
 const [haPendentes,setHaPendentes]=useState(false)
 const [falhaEnvio,setFalhaEnvio]=useState(false)

 const alturaBase=useRef(0)
 const [pdfAberto,setPdfAberto]=useState(false),[pdfDraft,setPdfDraft]=useState(''),[pdfCarregando,setPdfCarregando]=useState(false),[ia,setIa]=useState<'gemini'|'chatgpt'|null>(null)
 const ref=useRef<HTMLTextAreaElement>(null),refComparacao=useRef<HTMLTextAreaElement>(null),pendente=useRef<string|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),montado=useRef(true)
 const textoAtual=useRef(origem)
 const valorInicial=useRef(origem)
 const baseEdicao=useRef(origem)
 const aguardandoEspelho=useRef<string|null>(null)
 const edicaoAtiva=useRef(false),conflitoRemoto=useRef(false)
 const origemAtual=useRef(origemNarrativa);origemAtual.current=origemNarrativa
 const fonteInicial=useRef(s)
 const baseGerada=useRef(s.evolucoesRecentesP6?.[chaveAutor]?.baseGerada)
 const gerarDosCards=(dados:LeitoState)=>{
   return gerarBaseCardsEvolucaoP6(dados,plantaoAtual().data,setor,numero,hospital,premium,chaveBundle)
 }
 const identidade=identidadeCondutas(numero,setor,s)
 useEffect(()=>{const retomar=(ev:Event)=>{const d=(ev as CustomEvent<{identidade:string;id:string}>).detail;if(d?.identidade!==identidade||!ref.current?.closest('.p6-medical-dialog[data-opcao-medica]')||!textosComparativosP6(s).some(r=>r.id===d.id))return;capturarEstiloComparacao();setComparativoLocal(d.id);setComparativoEmFrente(true)};window.addEventListener('uti:retomar-comparacao-opcoes',retomar);return()=>window.removeEventListener('uti:retomar-comparacao-opcoes',retomar)},[identidade,s])
 useEffect(()=>{const raf=requestAnimationFrame(()=>{if(ref.current?.getClientRects().length)guardarContextoLeitoP6(identidade,{evolucao:true,origemEvolucao:ref.current.closest('.p6-medical-dialog[data-opcao-medica]')?'opcoes':'resumo'})});return()=>cancelAnimationFrame(raf)},[identidade])
 metaIdentidade.current=identidade
 useEffect(()=>{setEscolhendoComparativo(false);setComparativoLocal('')},[identidade])
 useEffect(()=>{const restaurar=(ev:Event)=>{const d=(ev as CustomEvent<{identidade:string;id:string;visivel:boolean}>).detail;if(d?.identidade!==identidade||!ref.current?.closest('.p6-evolucao-mobile')||!textosComparativosP6(s).some(e=>e.id===d.id))return;capturarEstiloComparacao();setComparativoLocal(d.id);setComparativoEmFrente(d.visivel)};window.addEventListener('uti:restaurar-comparacao-mobile',restaurar);return()=>window.removeEventListener('uti:restaurar-comparacao-mobile',restaurar)},[identidade,s])
 useEffect(()=>{setMetasPrompt(null);setMetasSugeridas([]);setErroMetas('');setMetasOcupado(false);return()=>requisicaoMetas.current?.abort()},[identidade])
 const chaveLocal='p6-evolucao-nao-confirmada:'+identidade+':'+chaveAutor
 const envioAtual=useRef(0)
 const conferirRetomada=useRef<((dados:LeitoState)=>void)|null>(null)
 const [revisaoCopia,setRevisaoCopia]=useState(0)
 const espelharCampos=(valor:string)=>{
   for(const campo of [ref.current,refComparacao.current])if(campo&&campo.value!==valor){
    const a=campo.selectionStart,b=campo.selectionEnd,anterior=campo.value,rolagem=campo.scrollTop
    const delta=valor.length-anterior.length
    const pos=(i:number)=>Math.min(valor.length,i>0&&i+delta>=0&&anterior.slice(i)===valor.slice(i+delta)&&anterior.slice(0,i)!==valor.slice(0,i)?i+delta:i)
    campo.value=valor;campo.setSelectionRange(pos(a),pos(b));campo.scrollTop=rolagem
   }
 }
 const aplicarTexto=(valor:string,atualizarBase=true)=>{
   if(atualizarBase)baseEdicao.current=valor
   textoAtual.current=valor
   espelharCampos(valor)
   setTexto(valor)
 }
 useEffect(()=>{
   envioAtual.current++;conferirRetomada.current=null
   fonteInicial.current=s
   setAviso('');setSalvando(false);setFalhaEnvio(false)
   baseGerada.current=s.evolucoesRecentesP6?.[chaveAutor]?.baseGerada
   aguardandoEspelho.current=null;edicaoAtiva.current=false;conflitoRemoto.current=false
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=null;pendente.current=null;naoConfirmados.current.clear();setHaPendentes(false)
   aplicarTexto(origem)
 },[identidade,chaveAutor])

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
 const enviar=(valor:string,salvar=false,base=baseEdicao.current,aoSalvar?:(ok:boolean)=>void,forcar=false)=>{
   const atuais=dadosRecentes()
   const salva=evolucaoDoAutorP6(atuais,profissional,dataSalvar)
   const anterior=evolucaoDoAutorP6(fonteInicial.current,profissional,dataSalvar)
   if(!forcar&&!salvar&&salva.completo&&salva.texto!==anterior.texto&&salva.texto!==base&&salva.texto!==valor&&
      !mudouSoBundleAutomaticoP6(fonteInicial.current.evolucoesRecentesP6?.[chaveAutor],atuais.evolucoesRecentesP6?.[chaveAutor])){
    // Conflito suspende o envio automático, nunca troca o que está no teclado.
    // Salvar evolução é a decisão explícita de manter esta versão.
    try{localStorage.setItem(chaveLocal,valor)}catch{}
    conflitoRemoto.current=true
    pendente.current=valor
    naoConfirmados.current.add('__RASCUNHO__')
    setHaPendentes(true);setSalvando(false);setFalhaEnvio(true)
    setAviso('Há outra versão no banco. Seu texto foi mantido aqui. Use Salvar evolução para confirmar sua edição.')
    aoSalvar?.(false)
    return false
   }
   conflitoRemoto.current=false
   baseGerada.current??=gerarDosCards(fonteInicial.current)
   const atualizado=atualizarEvolucaoIncrementalP6(valor,baseGerada.current,gerarDosCards(atuais))
   baseGerada.current=atualizado.base
   if(atualizado.texto!==valor){valor=atualizado.texto;aplicarTexto(valor,false)}
   // Todo o texto editado entra no autosave, inclusive títulos/termos desconhecidos.
   const somenteTexto=true
   const alteracoes={}
   // O evento só encaminha a edição. A confirmação vem do banco, em concluir.
   // Uma tentativa sem recibo exige novo envio até quando o texto voltou à base.
   if(!salvar&&!forcar&&valor===base&&aguardandoEspelho.current===null){
    naoConfirmados.current.clear();setHaPendentes(false);setFalhaEnvio(false)
    return true
   }
   const envio=++envioAtual.current
   conferirRetomada.current=null
   naoConfirmados.current.add('__RASCUNHO__')
   setHaPendentes(true);setFalhaEnvio(false);setAviso('')
   let copiaGravada=false
   try{localStorage.setItem(chaveLocal,valor);copiaGravada=true}catch{}
   aguardandoEspelho.current=valor
   let recebido=false
   window.dispatchEvent(new CustomEvent('uti:editar-evolucao-completa',{detail:{numero,setor,identidade,texto:narrativaEvolucaoP6(valor),textoCompleto:valor,dataEvolucao:dataSalvar,alteracoes,salvar,somenteTexto,baseGerada:baseGerada.current,profissional,recebido:()=>{recebido=true},concluir:(ok:boolean,confere?:(dados:LeitoState)=>boolean)=>{
     if(metaIdentidade.current!==identidade||envio!==envioAtual.current)return
     if(ok){
       baseEdicao.current=valor
       aguardandoEspelho.current=null
       if(pendente.current===null){
         naoConfirmados.current.clear()
         removerRascunhoConfirmadoP6(chaveLocal,valor)
       }
     }
     if(montado.current){
       setSalvando(false)
       if(!ok){
        // Se a rede voltar, só dispensar o rascunho com a prova da mesma gravação.
        if(confere&&pendente.current===null&&textoAtual.current===valor){
         conferirRetomada.current=dados=>{
          if(envio!==envioAtual.current||metaIdentidade.current!==identidade||textoAtual.current!==valor||!confere(dados))return
          conferirRetomada.current=null
          pendente.current=null;aguardandoEspelho.current=null;naoConfirmados.current.clear()
          baseEdicao.current=valor;fonteInicial.current=dados
          removerRascunhoConfirmadoP6(chaveLocal,valor)
          setFalhaEnvio(false);setHaPendentes(false);setAvisoSaida(false)
          setAviso(salvar?'Evolução salva no banco.':'Salvo automaticamente.')
         }
        }
        pendente.current??=textoAtual.current
        naoConfirmados.current.add('__RASCUNHO__')
        setHaPendentes(true);setFalhaEnvio(true)
        if(copiaGravada)setRevisaoCopia(v=>v+1)
        setAviso(copiaGravada?'Salvamento não confirmado. Seu texto permanece no editor e no rascunho deste aparelho.':'Salvamento não confirmado. Seu texto permanece no editor; armazenamento local indisponível.')
       }else if(pendente.current===null&&!naoConfirmados.current.size){
        setHaPendentes(false);setFalhaEnvio(false)
        if(!gravandoSaida.current)setAvisoSaida(false)
        receberDocumento(dadosRecentes())
        setAviso(salvar?'Evolução salva no banco.':'Salvo automaticamente.')
       }
     }
     aoSalvar?.(ok)
   }}}))
   if(recebido)fonteInicial.current=dadosRecentes()
   else{
    pendente.current??=textoAtual.current
    setHaPendentes(true);setFalhaEnvio(true)
   }
   return recebido
 }
 // Digitar atualiza somente a caixa local. O prontuário recebe um único
 // snapshot após a pausa, sem bloquear o teclado a cada caractere.
 const enviarRascunho=(valor:string)=>{
   if(!enviar(valor)&&!conflitoRemoto.current)setAviso('Alterações ainda não encaminhadas ao leito. Mantenha o editor aberto e tente novamente.')
 }
 const confirmarRascunho=()=>{
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=null
   if(pendente.current===null)return
   const valor=pendente.current
   pendente.current=null
   if(document.documentElement.dataset.p6ResumoPausado!=='true')setTexto(valor)
   enviarRascunho(valor)
 }
 const editarTexto=(valor:string)=>{
   conferirRetomada.current=null
   espelharCampos(valor)
   // O textarea nativo mantém o cursor e o texto sem renderizar o editor a cada tecla.
   textoAtual.current=valor
   edicaoAtiva.current=true
   try{localStorage.setItem(chaveLocal,valor)}catch{}
   if(!naoConfirmados.current.size)setAviso('')
   naoConfirmados.current.add('__RASCUNHO__')
   setHaPendentes(true)
   pendente.current=valor
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=setTimeout(confirmarRascunho,PAUSA_DIGITACAO_MS)
 }
 // A caixa longa nunca é reescrita enquanto o usuário digita. A convenção
 // de maiúsculas é aplicada somente quando termina a edição do campo.
 const concluirEdicao=()=>{
   confirmarRascunho()
   setTexto(textoAtual.current)
 }
 const flush=()=>{concluirEdicao();window.dispatchEvent(new CustomEvent('uti:sincronizar-resumo',{detail:{numero,setor,identidade}}))}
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
  if(timer.current!==null)clearTimeout(timer.current)
  timer.current=null;pendente.current=null
  const recebido=enviar(valor,true,baseEdicao.current,ok=>{gravandoSaida.current=false;setSalvandoSaida(false);if(ok){baseEdicao.current=textoAtual.current;retomarDestino()}else{for(const k of naoConfirmadosAntes)naoConfirmados.current.add(k);setHaPendentes(true);setErroSaida('O banco ainda não confirmou. Continue editando ou tente salvar novamente.')}})
  if(!recebido){gravandoSaida.current=false;setSalvandoSaida(false);setErroSaida('Editor do leito indisponível. O texto foi mantido para tentar novamente.')}
 }
 const descartarPendencias=()=>{
  envioAtual.current++;aguardandoEspelho.current=null;setFalhaEnvio(false);setSalvando(false)
  naoConfirmados.current.clear();setHaPendentes(false)
  if(timer.current!==null)clearTimeout(timer.current)
  removerRascunhoConfirmadoP6(chaveLocal,textoAtual.current)
  timer.current=null;pendente.current=null;aplicarTexto(origem)
  retomarDestino()
 }
 useEffect(()=>{
  const temPendencia=()=>naoConfirmados.current.size>0||gravandoSaida.current
  const captura=(e:MouseEvent)=>{
   if(liberarClique.current){liberarClique.current=false;return}
   const alvo=e.target as HTMLElement
   if(alvo.closest('[data-p6-sair-evolucao],.p6-evolucao-voltar'))flush()
   if(!temPendencia()||alvo===ref.current||alvo.closest('[data-p6-aviso-edicao]'))return
   if(!alvo.closest('[data-p6-sair-evolucao],.p6-evolucao-voltar'))return
   e.preventDefault();e.stopPropagation();destinoSaida.current=alvo.closest<HTMLElement>('button,a,summary,input,textarea,select')||alvo;setAvisoSaida(true)
  }
  const esc=(e:KeyboardEvent)=>{if((e.key==='Escape'&&e.target===ref.current)&&temPendencia()){e.preventDefault();e.stopPropagation();sairComEsc.current=e.key==='Escape';setAvisoSaida(true)}}
  const antesDeSair=(e:Event)=>{const d=(e as CustomEvent<{setor:string;numero:number}>).detail;if(d&&(d.setor!==setor||d.numero!==numero))return;if(temPendencia()){e.preventDefault();setAvisoSaida(true)}}
  const fecharAba=(e:BeforeUnloadEvent)=>{flush();if(temPendencia()){e.preventDefault();e.returnValue=''}}
  document.addEventListener('click',captura,true);window.addEventListener('keydown',esc,true);window.addEventListener('uti:antes-sair-evolucao',antesDeSair);window.addEventListener('beforeunload',fecharAba)
  return()=>{document.removeEventListener('click',captura,true);window.removeEventListener('keydown',esc,true);window.removeEventListener('uti:antes-sair-evolucao',antesDeSair);window.removeEventListener('beforeunload',fecharAba)}
 },[identidade])
 const dadosRecentes=()=>{let atual=s;window.dispatchEvent(new CustomEvent('uti:ler-leito-evolucao-diaria',{detail:{numero,setor,receber:(dados:LeitoState)=>{if(identidadeCondutas(numero,setor,dados)===identidade)atual=dados}}}));return atual}
 // Foco sozinho não é edição. O cursor é preservado por espelharCampos.
 const receberDocumento=(dados:LeitoState)=>{
   const data=plantaoAtual().data
   const documento=evolucaoDoAutorP6(dados,profissional,data)
   const recente=dados.evolucoesRecentesP6?.[chaveAutor]
   const emEdicao=edicaoAtiva.current||pendente.current!==null||naoConfirmados.current.size>0||
    (aguardandoEspelho.current!==null&&aguardandoEspelho.current!==documento.texto)
   const podeProjetar=premium&&dataSalvar===data&&(setor==='Sala Vermelha'||/^UTI(?:\s|$)/.test(setor))
   const projetar=(texto:string,base:string|undefined)=>{
    if(!podeProjetar)return {texto,base,conflito:false}
    const linhas=linhasBundleEvolucaoP6(dados,data,setor,chaveBundle)
    const novo=atualizarBlocoBundleEvolucaoP6('',linhas).trim().replace(/\s*\|\s*/g,'; ')
    if(!texto.trim()&&!emEdicao&&!documento.completo&&novo){
     const previa=gerarDosCards(dados)
     return {texto:previa,base:previa,conflito:false}
    }
    if(!base&&!novo&&!texto.includes('# BUNDLE DE UTI'))return {texto,base,conflito:false}
    return sincronizarBlocoBundleP6(texto,base??gerarDosCards(fonteInicial.current),novo)
   }
   if(emEdicao){
    // Não substituir o rascunho pelo documento do servidor. O temporizador
    // deve enviar o mesmo bloco que o profissional já vê no campo.
    const r=projetar(textoAtual.current,baseGerada.current)
    baseGerada.current=r.base
    if(r.texto!==textoAtual.current){
     if(pendente.current!==null)pendente.current=r.texto
     aplicarTexto(r.texto,false)
    }
    if(r.conflito)setAviso('Bundle atualizado. Confira o trecho que você editou manualmente.')
    return
   }
   if(!documento.completo&&!podeProjetar)return
   const r=projetar(documento.completo?documento.texto:textoAtual.current,
    recente?.data===data?recente.baseGerada:baseGerada.current)
   aguardandoEspelho.current=null
   fonteInicial.current=dados
   baseGerada.current=r.base
   if(r.texto!==textoAtual.current){
    setRevisaoCopia(v=>v+1)
    aplicarTexto(r.texto)
    setAviso('Evolução atualizada.')
    setHaPendentes(false)
   }
   if(r.conflito)setAviso('Bundle atualizado. Confira o trecho que você editou manualmente.')
 }
 useEffect(()=>{
  const receber=(ev:Event)=>{
   const d=(ev as CustomEvent<{numero:number;setor:string;dados:LeitoState}>).detail
   if(d?.numero!==numero||d.setor!==setor||!d.dados||identidadeCondutas(numero,setor,d.dados)!==identidade)return
   receberDocumento(d.dados)
  }
  const conferir=(ev:Event)=>{
   if(!conferirRetomada.current)return
   const d=(ev as CustomEvent<{numero:number;setor:string;dados:LeitoState}>).detail
   if(d?.numero===numero&&d.setor===setor&&d.dados&&identidadeCondutas(numero,setor,d.dados)===identidade)conferirRetomada.current(d.dados)
  }
  window.addEventListener('uti:leito-banco-confirmado',conferir)
  window.addEventListener('uti:leito-state-updated',receber)
  return()=>{window.removeEventListener('uti:leito-state-updated',receber);window.removeEventListener('uti:leito-banco-confirmado',conferir)}
 },[identidade,chaveAutor,numero,setor,chaveBundle,premium,dataSalvar])
 useEffect(()=>{
   receberDocumento(dadosRecentes())
 },[identidade,chaveAutor,origemDocumento,s.evolucoesRecentesP6,s.bundleUtiP6,chaveBundle,premium,dataSalvar])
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
     void navigator.clipboard?.writeText(gerado.toLocaleUpperCase('pt-BR')).catch(()=>{})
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
   const recebido=enviar(valor,true,baseEdicao.current,ok=>{
     if(!ok)return
     if(pendente.current===null)baseEdicao.current=textoAtual.current
   })
   if(!recebido){setSalvando(false);setAviso('Editor do leito indisponível. O texto foi mantido; tente salvar novamente.')}
 }
 const geracaoEmCurso=useRef(false)
 const gerarEvolucao=async(aParte=false)=>{
   if(somenteLeitura||geracaoEmCurso.current||(aParte&&!premium))return
   geracaoEmCurso.current=true
   const paciente=identidade,textoAoIniciar=textoAtual.current
   try{
     const atual=await dadosConfirmadosGeracaoP6(numero,setor,paciente,dadosRecentes())
     if(!montado.current||metaIdentidade.current!==paciente)return
     if(!aParte&&textoAtual.current!==textoAoIniciar){
       setAviso('A evolução mudou durante a geração. O texto foi mantido.')
       return
     }
     if(aParte){
       setEvolucaoAParte({identidade:paciente,texto:narrativaAutomaticaP6(atual,plantaoAtual().data,setor)})
       return
     }
     const novo=gerarDosCards(atual)
     const base=baseGerada.current??gerarDosCards(fonteInicial.current)
     const resultado=atualizarEvolucaoIncrementalP6(textoAtual.current,base,novo,premium&&setor!=='Pediatria')
     resultado.texto=acrescentarDispositivosAusentesP6(resultado.texto,linhasDispositivosEvolucaoP6(atual))
     if(timer.current!==null)clearTimeout(timer.current)
     timer.current=null;pendente.current=null
     baseGerada.current=resultado.base
       aplicarTexto(resultado.texto)
     aguardandoEspelho.current=resultado.texto
     enviar(resultado.texto,false,baseEdicao.current,undefined,true)
     setAviso(resultado.conflitos.length
       ? 'Dados atualizados. Edições manuais preservadas nos trechos com conflito: '+resultado.conflitos.join(', ')+'. Confira esses trechos.'
       : 'Evolução atualizada com as mudanças dos cards. Suas edições foram preservadas.')
     ref.current?.focus()
   }catch(erro){if(montado.current&&metaIdentidade.current===paciente)setAviso(erro instanceof Error?erro.message:'Não foi possível ler os dados atuais. O texto foi preservado.')}
   finally{geracaoEmCurso.current=false}
 }
 const abrirEvolucaoDoDia=()=>{
   if(somenteLeitura||!premium)return
   if(narrativaEvolucaoP6(textoAtual.current).replace(/[-•*\s]/g,'')&&!window.confirm('Substituir o texto do tópico Evolução pela evolução do dia?'))return
   concluirEdicao()
   const data=plantaoAtual().data,atual=dadosRecentes()
   const narrativa=setor==='Pediatria'?narrativaEvolucaoP6(gerarTextoAtual(atual,data,setor,'',true)):narrativaAutomaticaP6(atual,data,setor)
   const anterior=textoAtual.current,gerado=substituirNarrativaEvolucaoP6(anterior,narrativa)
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
 const abrirPdf=()=>{flush();setPdfDraft(textoAtual.current);setPdfAberto(true)}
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
   <div className="p6-evolucao-meta"><label><span className="sr-only">Data da evolução</span><input type="date" aria-label="Data da evolução" value={dataSalvar} disabled={somenteLeitura||salvando} onChange={e=>setDataSalvar(e.target.value)}/></label>{onEditarIdentificacao&&!somenteLeitura&&<button type="button" aria-label="Editar identificação" onClick={onEditarIdentificacao} data-p6-acao="editar">Editar</button>}</div>
  </header>
  <div className="p6-evolucao-toolbar">
   <span className="p6-autosave-status" role="status">{somenteLeitura?'Somente leitura':falhaEnvio?'Salvamento não confirmado':haPendentes?'Aguardando confirmação do banco…':'Salvamento automático'}</span>
   <div className="p6-evolucao-controles"><AjusteFonteEvolucao chave={'normal-'+contextoFonte} chaveLegada="normal" seletor="[data-p6-digitacao-evolucao]" compacto/><button type="button" onClick={abrirConfiguracao} aria-label="Configurar evolução" data-p6-acao="editar-icone" data-p6-engrenagem><Settings aria-hidden="true"/></button></div>
  </div>
  {!somenteLeitura&&chaveAutor!==chaveAutorEvolucaoP6('')&&<VersoesAnterioresP6 key={chaveLocal} versoes={s.versoesEvolucaoP6?.[chaveAutor]}/>}
  {!somenteLeitura&&<CopiaLocalEvolucaoP6 key={chaveLocal+':'+revisaoCopia} chave={chaveLocal} atual={texto}/>}
  <textarea ref={ref} onFocus={()=>guardarContextoLeitoP6(identidade,{evolucao:true,origemEvolucao:ref.current?.closest('.p6-medical-dialog[data-opcao-medica]')?'opcoes':'resumo'})}
    aria-label="Editar evolução completa no resumo" readOnly={somenteLeitura}
    className="min-h-36 w-full flex-1 resize-none rounded border bg-background p-2 text-sm leading-relaxed"
    defaultValue={valorInicial.current} data-p6-digitacao-evolucao="true" data-p6-evolucao-leito={numero} data-p6-evolucao-setor={setor}
    lang="pt-BR" spellCheck={true} autoCorrect="on" autoCapitalize="sentences" autoComplete="off"
    placeholder="Digite a evolução livre. Salvamento automático." onChange={e=>editarTexto(e.currentTarget.value)} onBlur={()=>{edicaoAtiva.current=false;flush()}}/>
  {premium&&metasPrompt&&<section className="shrink-0 rounded border border-primary/30 bg-card p-2 text-xs" aria-label="Gerar metas clínicas">
   <div className="flex items-center justify-between gap-2"><b>Gerar metas do dia?</b><button data-p6-x type="button" className="rounded border px-2 py-1" aria-label="Fechar metas" onClick={fecharMetas} data-p6-acao="fechar">×</button></div>
   {!origemMetas&&!metasOcupado&&<><p className="my-1 text-muted-foreground">A IA lê somente o texto clínico da evolução para sugerir metas, sem discutir diagnósticos. Identificadores conhecidos são retirados; confira dados sensíveis no texto.</p><div className="flex gap-2" data-p6-acoes="linha"><button type="button" className="rounded border px-3 py-1" onClick={fecharMetas} data-p6-acao="cancelar">Não</button><button type="button" className="rounded bg-primary px-3 py-1 font-semibold text-primary-foreground" onClick={()=>void consultarMetas()} data-p6-acao="principal">Sim, gerar metas</button></div></>}
   {metasOcupado&&<p role="status">Processando metas…</p>}
   {origemMetas&&<><p className="my-1 font-medium">{origemMetas==='aprendidas'?'Metas aprendidas · sem consulta à IA':'Metas sugeridas pela IA · revise antes de salvar'}</p><div className="max-h-40 overflow-y-auto">{metasSugeridas.map((m,i)=><label key={i} className="flex items-start gap-2 py-1"><input type="checkbox" checked={m.selecionada} disabled={metasOcupado} onChange={e=>setMetasSugeridas(v=>v.map((x,j)=>i===j?{...x,selecionada:e.target.checked}:x))}/><textarea aria-label={"Revisar meta "+(i+1)} className="min-w-0 flex-1 rounded border bg-background p-1" value={m.texto} disabled={metasOcupado} onChange={e=>setMetasSugeridas(v=>v.map((x,j)=>i===j?{...x,texto:e.target.value,id:undefined}:x))}/></label>)}</div><div className="flex flex-wrap gap-2" data-p6-acoes="linha">{origemMetas==='aprendidas'&&<button type="button" className="rounded border px-2 py-1" disabled={metasOcupado} onClick={()=>void consultarMetas(true)} data-p6-acao="secundaria">Complementar com IA</button>}<button type="button" disabled={metasOcupado||!metasSugeridas.some(m=>m.selecionada)} className="rounded bg-primary px-3 py-1 text-primary-foreground disabled:opacity-50" onClick={()=>void aplicarMetasSugeridas()} data-p6-acao="principal">Confirmar metas selecionadas</button></div></>}
   {erroMetas&&<p role="alert" className="mt-1 text-destructive">{erroMetas}</p>}
  </section>}

  <AcoesEvolucaoP6 onComparacao={comparacaoMobile&&comparativoLocal?()=>{flush();setComparativoEmFrente(true)}:undefined} key={identidade} salvando={salvando} tecladoAberto={tecladoAberto} onVoltar={voltar} mostrarVoltar={contextoFonte!=='card'&&!cabecalhoCompartilhado} acoes={[
   {id:'salvar',nome:'Salvar evolução',grupo:'Prontuário',desabilitada:somenteLeitura||salvando||!dataSalvar,executar:salvarRegistro},
   {id:'gerar',nome:'Gerar nova evolução',permiteDuranteSalvamento:true,desabilitada:somenteLeitura,executar:gerarEvolucao},
   {id:'replicar-ultima',nome:'Replicar evolução anterior',desabilitada:somenteLeitura||!ultimaEvolucaoProntuarioP6(s),executar:()=>{flush();const anterior=ultimaEvolucaoProntuarioP6(s);if(anterior)substituirAnterior(anterior.id)}},
   {id:'comparar-evolucoes',nome:'Comparar evoluções',grupo:'Prontuário',executar:()=>{flush();capturarEstiloComparacao();if(ref.current)setFonteComparativa(getComputedStyle(ref.current).fontSize);setComparativoLocal('');setEscolhendoComparativo(true)}},
   {id:'excel',nome:'Exportar para Excel',executar:()=>{flush();if(ref.current)setFonteExcel(getComputedStyle(ref.current).fontSize);setExcel('')}},
   {id:'pdf',nome:'Imprimir PDF',executar:abrirPdf},
   ...(premium?[
    {id:'gerar-a-parte',nome:'Gerar evolução à parte',permiteDuranteSalvamento:true,desabilitada:somenteLeitura,executar:()=>gerarEvolucao(true)},
    {id:'gerar-meta',nome:'Gerar meta',desabilitada:somenteLeitura||metasOcupado,executar:abrirMetas},
    {id:'gemini',nome:ia==='gemini'?'Fechar discussão com Gemini':'Discutir com Gemini',grupo:'Discussão clínica',executar:()=>{flush();setIa(v=>v==='gemini'?null:'gemini')}},
    {id:'chatgpt',nome:ia==='chatgpt'?'Fechar discussão com ChatGPT':'Discutir com ChatGPT',grupo:'Discussão clínica',executar:()=>{flush();setIa(v=>v==='chatgpt'?null:'chatgpt')}},
   ]:[]),
  ]}/>

{premium&&<>
  {ia==='gemini'&&<div className="shrink-0"><ExportacaoIaClinica s={dadosIA} abertoInicial/></div>}
  {ia==='chatgpt'&&<div className="shrink-0"><DiscussaoChatgpt s={dadosIA} abertoInicial onSalvar={salvarDiscussao} historico={registro.discussoesIAP6||[]}/></div>}
  </>}
  {avisoSaida&&<div data-p6-aviso-edicao className="fixed inset-0 z-[16000] flex items-center justify-center bg-black/60 p-3" role="alertdialog" aria-modal="true" aria-label="Alterações não confirmadas"><div className="w-full max-w-md rounded-lg border bg-background p-4 shadow-xl"><strong>Você quer sair sem salvar?</strong><p className="my-3 text-sm">Há alterações ainda não confirmadas. Salve como texto livre para manter a informação na próxima evolução.</p>{erroSaida&&<p role="alert" className="mb-3 text-sm text-destructive">{erroSaida}</p>}<div className="flex flex-wrap justify-end gap-2" data-p6-acoes="linha"><button type="button" disabled={salvandoSaida} className="rounded border px-3 py-2" onClick={()=>{destinoSaida.current=null;sairComEsc.current=false;setAvisoSaida(false);ref.current?.focus()}} data-p6-acao="cancelar">Continuar editando</button><button type="button" disabled={salvandoSaida} className="rounded border px-3 py-2" onClick={descartarPendencias} data-p6-acao="perigo">Sair sem salvar</button><button type="button" disabled={salvandoSaida} className="rounded border bg-primary px-3 py-2 text-primary-foreground" onClick={salvarAntesDeSair} data-p6-acao="principal">{salvandoSaida?'Salvando no banco...':'Salvar e continuar'}</button></div></div></div>}
  {opcoesGeracao&&<div className="p6-clinical-dialog fixed inset-0 z-[13000] flex items-center justify-center bg-black/60 p-2" role="dialog" aria-modal="true" aria-label="Configurar tópicos da evolução" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();if(!salvandoConfig)setOpcoesGeracao(false)}}}>
    <section className="p6-clinical-dialog-panel flex max-h-[90dvh] w-full max-w-lg flex-col gap-2 rounded-lg bg-background p-3">
      <header className="flex shrink-0 items-center justify-between"><h3 className="font-bold">Configurar evolução · {setor}</h3><button data-p6-x type="button" className="p6-fechar-clinico" disabled={salvandoConfig} aria-label="Fechar configuração" onClick={()=>setOpcoesGeracao(false)} data-p6-acao="fechar">×</button></header>
      <p className="shrink-0 text-xs text-muted-foreground">Marque o card inteiro ou abra a seta para escolher seus subtópicos. A identificação básica do paciente permanece. Não altera os dados dos cards.</p>
      <fieldset disabled={salvandoConfig} className="shrink-0 rounded border p-2 text-sm"><legend className="px-1 font-semibold">Aplicar configuração</legend><label className="flex min-h-9 items-center gap-2"><input type="radio" name="escopo-configuracao-evolucao" checked={escopoConfig==='leito'} onChange={()=>setEscopoConfig('leito')}/>Somente este leito ({rotuloLeitoP6(setor,numero)})</label><label className="flex min-h-9 items-center gap-2"><input type="radio" name="escopo-configuracao-evolucao" checked={escopoConfig==='todos'} onChange={()=>setEscopoConfig('todos')}/>Todos os leitos deste setor</label></fieldset>
      {erroConfig&&<p role="alert" className="shrink-0 text-sm text-destructive">{erroConfig}</p>}
      <div inert={salvandoConfig} className="flex shrink-0 gap-2" data-p6-acoes="linha"><button type="button" className="rounded border px-2 py-1 text-xs" onClick={()=>setRascunhoConfig([])} data-p6-acao="secundaria">Marcar todos</button><button type="button" className="rounded border px-2 py-1 text-xs" onClick={()=>setRascunhoConfig([...todasFolhasEvolucaoP6])} data-p6-acao="secundaria">Desmarcar todos</button><button type="button" className="rounded border px-2 py-1 text-xs" onClick={()=>setRascunhoConfig(exclusoesPadraoEvolucaoP6(setor))} data-p6-acao="secundaria">Restaurar padrão</button></div>
      <div inert={salvandoConfig} className="min-h-0 flex-1 space-y-2 overflow-y-auto">
       {gruposEvolucaoP6.map(g=>({...g,filhos:g.filhos?.filter(i=>(setor==='Pediatria'||i.id!=='ANTECEDENTES FAMILIARES')&&(setor!=='Enfermaria'||i.id!=='ADMISSOES'))})).map(grupo=>{const ids=idsFolhasEvolucaoP6(grupo),aberto=gruposConfigAbertos.includes(grupo.id),marcados=ids.filter(id=>!rascunhoConfig.includes(id)).length;return <fieldset key={grupo.id} className="rounded border p-2">
        <div className="flex items-center gap-2"><input type="checkbox" aria-label={grupo.label+' (todos os subtópicos)'} checked={marcados===ids.length} ref={el=>{if(el)el.indeterminate=marcados>0&&marcados<ids.length}} onChange={ev=>marcar(ids,ev.target.checked)}/><button type="button" aria-expanded={aberto} className="flex min-w-0 flex-1 items-center justify-between gap-1 py-1 text-left text-sm font-semibold" onClick={()=>alternarGrupoConfig(grupo.id)}><span>{grupo.label}</span><span className="shrink-0 text-xs text-muted-foreground">{marcados}/{ids.length} {aberto?'▴':'▾'}</span></button></div>
        {aberto&&<div className="mt-1 space-y-1 border-l pl-4">{grupo.filhos?.map(item=>{const folhas=idsFolhasEvolucaoP6(item),n=folhas.filter(id=>!rascunhoConfig.includes(id)).length,expandido=gruposConfigAbertos.includes(item.id);return <div key={item.id}><div className="flex items-center gap-2"><label className="flex flex-1 items-center gap-2 py-1 text-sm"><input type="checkbox" checked={n===folhas.length} ref={el=>{if(el)el.indeterminate=n>0&&n<folhas.length}} onChange={ev=>marcar(folhas,ev.target.checked)}/>{item.label}</label>{item.filhos?.length?<button type="button" aria-expanded={expandido} aria-label={'Abrir subtópicos de '+item.label} className="px-2 py-1 text-xs" onClick={()=>alternarGrupoConfig(item.id)}>{n}/{folhas.length} {expandido?'▴':'▾'}</button>:null}</div>{expandido&&item.filhos?.length?<div className="grid grid-cols-2 gap-1 pl-4">{item.filhos.map(sub=><label key={sub.id} className="flex items-center gap-2 py-1 text-xs"><input type="checkbox" checked={!rascunhoConfig.includes(sub.id)} onChange={ev=>marcar([sub.id],ev.target.checked)}/>{sub.label}</label>)}</div>:null}</div>})}</div>}
       </fieldset>})}
      </div>
      <footer className="flex shrink-0 justify-end gap-2 border-t pt-2" data-p6-acoes="linha"><button type="button" className="rounded border px-3 py-2" disabled={salvandoConfig} onClick={()=>setOpcoesGeracao(false)} data-p6-acao="cancelar">Cancelar</button><button type="button" className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground" disabled={salvandoConfig} onClick={()=>void salvarConfig()} data-p6-acao="principal">{salvandoConfig?'Salvando no banco...':'Salvar configuração'}</button></footer>
    </section></div>}
  {excel!==null&&<ExportarExcelModal inicial={excel} fonte={fonteExcel} onClose={()=>setExcel(null)}/>}
  {premium&&evolucaoAParte?.identidade===identidade&&<EvolucaoAParte texto={evolucaoAParte.texto} onFechar={()=>setEvolucaoAParte(null)}/>}
  {aviso&&<p role="status" className="shrink-0 text-xs">{aviso}</p>}
  {(escolhendoComparativo||comparativoLocal)&&createPortal(<div hidden={!!comparativoLocal&&!comparativoEmFrente} data-p6-comparativo-id={comparativoLocal||undefined} data-p6-comparacao-opcoes={comparacaoNasOpcoes?true:undefined} data-p6-comparacao-leitura={comparativoLocal?true:undefined} data-p6-comparacao-mobile={comparacaoMobile?true:undefined} data-p6-confirmacao-catalogo role="dialog" aria-modal="true" aria-label={comparativoLocal?'Comparação de evoluções':'Comparar evoluções'} ref={modalComparativo} tabIndex={-1} className="p6-comparativo-overlay" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyZ'||e.key.toLowerCase()==='z')){e.preventDefault();e.stopPropagation();sairComparacaoParaApp();return}if(e.key==='Escape'){e.stopPropagation();if(comparativoLocal)sairComparacaoParaApp();else setEscolhendoComparativo(false)}}}>
   <div className={'p6-comparativo-modal p6-evolucao-completa-resumo p6-clinical-ui'+(comparativoLocal?' p6-comparativo-modal-leitura':'')} style={{'--p6-comparativo-fonte-texto':fonteComparativa,...estiloComparacao} as import('react').CSSProperties}>
    {comparativoLocal?<div className="p6-comparativo-pareado"><TextoComparativoP6 atalhoResumo={false} s={s} id={comparativoLocal} onSelecionar={setComparativoLocal} onFechar={sairComparacaoParaApp}/>{!comparacaoMobile&&<section className="p6-comparativo-atual">
      <strong>EVOLUÇÃO ATUAL</strong>
      <textarea lang="pt-BR" spellCheck={true} autoCorrect="on" autoCapitalize="sentences" ref={refComparacao} aria-label="Evolução atual para comparação" readOnly={somenteLeitura} defaultValue={textoAtual.current} style={{fontSize:fonteComparativa}}
       onChange={e=>{if(!somenteLeitura)editarTexto(e.currentTarget.value)}} onBlur={()=>{edicaoAtiva.current=false;concluirEdicao()}}
       />
      {!somenteLeitura&&<div className="p6-comparativo-edicao-acoes"><span role="status">{aviso||(haPendentes?'Salvando automaticamente…':'Salvamento automático')}</span><button type="button" disabled={salvando||!dataSalvar} onClick={salvarRegistro} data-p6-acao="principal">Salvar evolução atual</button></div>}
     </section>}</div>:<ProntuarioMedicoP6 s={s} comparar onFechar={()=>setEscolhendoComparativo(false)} onComparar={id=>{setEscolhendoComparativo(false);compararAnterior(id)}}/>}


   </div>
  {comparativoLocal&&<footer className="p6-comparacao-atalhos-fixos p6-navegacao-resumos" style={{'--p6-atalho-altura':estiloComparacao['--p6-atalho-altura'],'--p6-atalho-fonte':estiloComparacao['--p6-atalho-fonte']} as import('react').CSSProperties}><nav aria-label="Atalhos da comparação" className="p6-resumos-acoes">{comparacaoMobile&&!somenteLeitura&&<button type="button" data-p6-editar-comparacao onClick={()=>{setComparativoEmFrente(false);requestAnimationFrame(()=>ref.current?.focus({preventScroll:true}))}} data-p6-acao="editar">Editar evolução atual</button>}<button type="button" data-p6-sair-evolucao onClick={sairComparacaoParaApp}>Retornar ao app</button><button type="button" onClick={()=>window.dispatchEvent(new Event('uti:consultar-resumo-retorno'))}>Resumo dos leitos</button></nav></footer>}</div>,document.body)}
  {pdfAberto&&<div className="p6-clinical-dialog fixed inset-0 z-[13000] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label="Revisar evolução antes de gerar PDF" onClick={()=>setPdfAberto(false)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setPdfAberto(false)}}}>
    <div onClick={e=>e.stopPropagation()} className="p6-clinical-dialog-panel flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-background p-3 shadow-2xl">
      <header className="p6-clinical-dialog-title flex shrink-0 items-center justify-between gap-2 px-4 py-3"><div><strong>EVOLUÇÃO CLÍNICA — PDF EDITÁVEL</strong><p className="text-xs">{s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO'} · Leito {numero}</p></div><button data-p6-x type="button" aria-label="Fechar PDF da evolução" className="rounded border px-3 py-1" onClick={()=>setPdfAberto(false)} data-p6-acao="fechar">×</button></header>
      <div className="min-h-0 flex-1 overflow-y-auto p-3"><p className="mb-2 text-xs text-muted-foreground">Revise o texto antes de abrir o PDF no navegador. A fonte será ajustada para até duas folhas.</p><textarea aria-label="Texto para o PDF" rows={18} className="min-h-[50vh] w-full resize-y rounded border bg-background p-3 text-sm leading-relaxed" value={pdfDraft} onChange={e=>setPdfDraft(e.target.value)}/></div>
      <footer className="p6-clinical-dialog-actions flex shrink-0 justify-end gap-2 border-t p-3" data-p6-acoes="linha"><button type="button" className="rounded border px-3 py-2" onClick={()=>setPdfAberto(false)} data-p6-acao="cancelar">Cancelar</button><button type="button" disabled={pdfCarregando||!pdfDraft.trim()} className="rounded bg-primary px-3 py-2 font-bold text-primary-foreground disabled:opacity-50" onClick={()=>void baixarPdf()} data-p6-acao="documento">{pdfCarregando?'Gerando…':'Imprimir PDF'}</button></footer>
    </div>
  </div>}
 </section>
}







