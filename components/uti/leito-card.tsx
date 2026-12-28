'use client'
import {AVALIACAO_ENFERMARIA_P6,topicosDoSetorP6} from '@/lib/avaliacao-enfermaria-p6'
import {aplicarEventoEliminacoesP6,type EventoEliminacoesP6} from '@/lib/funcoes-eliminacoes-p6'
import {PESQUISA_MEDICA_P6,correspondePesquisaMedicaP6} from '@/lib/pesquisa-medica-p6'
import {OxigenioEnfermariaP6,NeurologiaEnfermariaP6} from './suportes-enfermaria-p6'
import {abrirOpcaoLeitoP6} from '@/lib/opcoes-leito-p6'
import {HdaAdmissoesP6} from './hda-admissoes-p6'
import {chaveAutorEvolucaoP6} from '@/lib/evolucao-por-autor-p6'
import './topicos-clinicos-layout.css'
import {preservarRegistrosMedicosP6} from '@/lib/preservar-registros-medicos-p6'
import {plantaoAtual} from '@/lib/plantao-atual'
import {CabecalhoPacienteLateral} from './cabecalho-paciente-lateral'
import {EvolucaoCompletaResumo,gerarBaseCardsEvolucaoP6} from './evolucao-completa-resumo'
import {atualizarEvolucaoConfirmadaP6} from '@/lib/evolucao-confirmada-p6'
import {mudouSoBundleAutomaticoP6} from '@/lib/atualizacao-evolucao-p6'
import {EvolucaoAtualP6} from './evolucao-atual-p6'
import {pacienteCadastradoP6} from '@/lib/texto-comparativo-p6'
import type {PedidoConfiguracaoEvolucaoP6} from '@/lib/configuracao-evolucao-p6'
import {exclusoesFolhasEvolucaoP6} from '@/lib/configuracao-evolucao-p6'
import {rolarCardSuave} from '@/lib/rolagem-cards'
import {createPortal} from 'react-dom'
import dynamic from 'next/dynamic'
import { sincronizarCamposTexto } from './campo-texto-fluido'
import type {PedidoDadosGeracaoP6} from '@/lib/dados-geracao-evolucao-p6'
import {marcarAlteracoesResumoP6} from '@/lib/carimbos-resumo-p6'
import { useHistoricoCards } from './historico-cards'
import { PreviasCompactas } from './cartoes-resumo-clinico'
import { TITULO_ESPECIALISTAS_P6 } from '@/lib/especialidades-p6'
import { setorTemPrescricaoP6, numeroFisicoLeito, rotaSetor, rotuloLeitoP6, setorP6 } from '@/lib/setores-p6'

import {OpcoesMedicasP6} from './opcoes-medicas-p6'
import { PesquisaDoLeito } from './pesquisa-do-leito'
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type TouchEvent as ReactTouchEvent } from 'react'
import { JanelaClinicaP6 } from './janela-clinica-p6'
import { EditorIdentificacaoResumoP6 } from './editor-identificacao-resumo-p6'
import { ChevronDown, Syringe, Bug, BookOpen, Clock, UserRound, ChartNoAxesColumn, ClipboardPen, Brain, HeartPulse, GitFork, Pill, ShieldPlus, ShieldCheck, Droplets, Activity, FlaskConical, ScanLine, Stethoscope, ClockAlert, ListChecks, ClipboardCheck, Flag, Target, FileText } from 'lucide-react'
import {
  PROBLEMAS,
  atbsFinalizando,
  computeAutoProblems,
  createLeito,
  isProblemaAtivo,
  procedimentoAmanha,
  reconcileProblems,
  atualizarPrescricaoManual,
  type LeitoState,
} from '@/lib/uti'
import { AtalhoErrorBoundary } from './atalho-error-boundary'
import { Desfecho } from './sections/desfecho'
import { EvolucaoClinicaP6 } from './sections/evolucao-clinica-p6'
import { DocumentosProntuarioP6 } from './documentos-prontuario-p6'
import {lerLeitoEmLoteP6,invalidarLeitosEmLoteP6,sincronizacaoEmPausaP6} from '@/lib/leitura-leitos-em-lote-p6'
import { loadLeito, removeLeito, saveLeito } from '@/lib/leito-storage'
import { aplicarEvolucaoDiaria, type EdicaoEvolucaoDiaria } from '@/lib/evolucao-diaria'
import {validarEdicaoClearanceP6,type EdicaoClearanceP6} from '@/lib/dados-clearance-p6'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {narrativaEvolucaoP6} from '@/lib/narrativa-evolucao-p6'
import {revisoesAtivasEvolucaoP6,type AlteracoesTextoEvolucaoP6} from '@/lib/edicao-evolucao-p6'
import {montarEvolucaoP6} from './documentos-evolucao-p6'
import {RevisoesTextoEvolucao} from './revisoes-texto-evolucao'
import { mesclarAlteracoesLocais } from '@/lib/mesclar-alteracoes-leito'
import { comVersoesAnterioresP6 } from '@/lib/versoes-evolucao-p6'
import { cacheIncompativelP6, geracaoInvalidaEdicoesLeitoP6, leitoOcupado, mudouPaciente, reconciliarSnapshot } from '@/lib/sincronizacao-leito'
import { mesmoConteudo,mesmoConteudoClinico,respostaLeitoComPrazoP6 } from '@/lib/confirmar-salvamento'
import { cn } from '@/lib/utils'
import type { JustificativaSaps3 } from '@/lib/uti'
import { abrirSapsDoLeito, identidadeSaps, perguntarSaps, sapsRequerJustificativa } from './saps3-justificativa'
import { Saps3, pontuacaoSaps3 } from './sections/saps3'
import { Identificacao } from './sections/identificacao'
import {AvisoGlicemicoLeito} from './protocolo-glicemico'
import type {ResumoPerfilP6} from '@/lib/perfil-paciente-p6'
import { ImportarProntuarioP6 } from './importar-prontuario-p6'
import {guardarTextoCadastro} from '@/lib/arquivo-cadastro'
import { HistoricoTextosOriginais } from './historico-textos-originais'
import { lerCadastroLocal } from '@/lib/cadastro-local'
import { identificacaoDivergente,podeComplementarIdentificacao } from '@/lib/identidade-prontuario'
import {agruparPacientesHistorico} from '@/lib/historico-pacientes'
import { ProfilaxiasAtb, Terapias } from './sections/terapias'
import { SuportesIntensivosEditor } from './suportes-intensivos-editor'
import {alertasTopicosP6} from './pendencias-alertas-p6'
import { Controles } from './sections/controles'
import { alternarControlesSemAlteracoes } from '@/lib/controles-sem-alteracoes'
import {SeletorCartoesP6} from './faixa-cartoes-p6'
import { AvaliacaoBeiraLeito } from './avaliacao-beira-leito'
import { Laboratorio } from './sections/laboratorio'
import { Gasometria } from './sections/gasometria'
import { ExamesImagem } from './sections/exames-imagem'
import {PlanilhaVinculadaP6} from './planilha-vinculada-p6'
import { BundleUti } from './sections/bundle-uti'
import { ITENS_BUNDLE, usaBundleUti } from '@/lib/bundle-uti'
import { CamIcu } from './sections/cam-icu'
import { Prescricao } from './sections/prescricao'
import {medicacoesPassagemP6,type PreparoPassagemP6} from '@/lib/prescricao-passagem-p6'
import { EscoresDoLeito } from './protocolos-avancados/EscoresDoLeito'
import {aplicarAcaoProblemaP6,type AcaoProblemaAtivoP6} from '@/lib/problemas-ativos-p6'
import { AvaliacaoPreviaEspecialistas, Condutas, Metas, Pendencias, Problemas } from './sections/problemas'
import { PediatriaDose } from './pediatria-modulos'
import { PediatriaVisual } from './pediatria-visual'
import { PediatriaHidratacao } from './pediatria-hidratacao'
import { PediatriaInfusoes } from './pediatria-infusoes'
import { PediatriaSalina3 } from './pediatria-salina3'

const FluxosClinicosP6 = dynamic(() => import('./fluxos-clinicos-p6').then(m => m.FluxosClinicosP6), {loading:()=> <p className="p-3">Abrindo fluxos clínicos…</p>})
const CondutasEspecificas = dynamic(() => import('./condutas-especificas').then(m => m.CondutasEspecificas), {loading:()=> <p className="p-3">Abrindo condutas específicas…</p>})

const BUSCA_TOPICOS_P6 = [
  ...PESQUISA_MEDICA_P6.filter(item=>!['evolucao','prescricao'].includes(item.id)),
  {label:'Evolução médica', id:'18'},
  {label:'Suporte de O2 e ventilatório — O2, IOT, TQT, VM, modo e parâmetros', id:'2'},
  {label:'Sedação e Avaliação neurológica — sedação, RASS, BPS e Glasgow', id:'3'},
  {label:'Drogas vasoativas e Choque — DVA, noradrenalina, vasopressina, dose e vazão', id:'4'},
  {label:'Cateteres e dispositivos', id:'5'},
  {label:'Dieta e Hidratação — dieta, água, hidratação venosa, restrição e balanço', id:'6'},
  ...ITENS_BUNDLE.filter(([id])=>id!=='6'&&id!=='9').map(([id,label])=>({id,label:'Bundle de UTI — '+label})),
  {label:'Controles e Sinais vitais — FC, PA, FR, Sat, temperatura, diurese, glicemia, BH, taquicardia, bradicardia, hipertensão, hipotensão', id:'7'},
  {label:'Laboratório e Culturas — hemograma, creatinina, sódio, potássio, culturas e coleta', id:'8'},
  {label:'Gasometria — pH, PCO₂, PO₂, bicarbonato e BE', id:'gasometria'},
  {label:'Profilaxias — TEV e LAMG', id:'9'},
  {label:'Antimicrobianos atuais — esquemas em uso', id:'21'},
  {label:'Prescrição — medicamentos, horários, diluições, SOS e ACM', id:'10'},
  {label:'Condutas específicas — doenças, tratamentos, doses, vias, intervalos e diluições', id:'condutas-especificas'},
  {label:'Escores clínicos', id:'escores'},
  {label:'Critérios diagnósticos', id:'criterios'},
  {label:TITULO_ESPECIALISTAS_P6+' — nefro, cardio, neuro, cirurgia, vascular e outras especialidades', id:'11'},
  {label:'Exames de imagem — RX, TC, ultrassom e laudos', id:'17'},
  {label:'Problemas ativos — diagnóstico, instabilidade e problemas manejados', id:'12'},
  {label:'Pendências — exames, culturas, laudos, avaliações e procedimentos', id:'13'},
  {label:'Condutas — texto livre', id:'14'},
  {label:'Metas — objetivos do plantão', id:'15'},
  {label:'Desfecho — transferência, alta, óbito e encerramento', id:'16'},
] as const

const normalizaBusca=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')

// Dados importados de versões anteriores podem conter apenas a identificação.
// Completar a estrutura antes de renderizar evita erro em .map/.filter nos tópicos.
function leitoTemPendencias(dados:LeitoState){
 const alerts=alertasTopicosP6(dados)
 return Object.keys(alerts).length>0 || !dados.nomeCompleto?.trim() || !dados.prontuario?.trim() || !dados.dataNascimento?.trim() || !dados.diag?.trim()
}

function normalizarLeito(dados:Partial<LeitoState>|null|undefined):LeitoState {
 const base=createLeito()
 if(!dados || typeof dados!=='object')return base
 const merged={...base,...dados}
 for(const key of ['atbs','atbsPrev','prescManual','prescOcultos','labHistory','fcAfericoes','paAfericoes','outrasCulturas','condutas','vmHistoricoP6','p6ControlesHistorico','metasHistoricoP6'] as const){
  if(!Array.isArray((merged as any)[key]))(merged as any)[key]=(base as any)[key]||[]
 }
 merged.vmParametrosP6={
  fio2:'',peep:'',volumeCorrente:'',frequencia:'',pressaoSuporte:'',pressaoInspiratoria:'',pressaoPico:'',pressaoPlato:'',relacaoIE:'',volumeMinuto:'',
  ...(base.vmParametrosP6||{}),...(dados.vmParametrosP6||{}),
 }
 for(const key of ['dva','sedo','culturas','pendencias','problemas','gaso','tc','probOverride','probResolvido','confirmacoes','desfecho','checkout'] as const){
  const value=(merged as any)[key]
  if(value===null||typeof value!=='object'||Array.isArray(value))(merged as any)[key]=(base as any)[key]
 }
 return merged
}

export function posicionarNoLeito(alvo:HTMLElement,incluirCabecalho=true,preservarContexto=true){
  rolarCardSuave(alvo,preservarContexto)
}

type LeitoCardProps = { destinoOpcoes?:HTMLElement|null;resumoAberto?:boolean;opcoesAberto?:boolean;onResumo?:()=>void;onOpcoes?:()=>void; leitosDocumentos?:Record<number,LeitoState>; perfilResumo?:ResumoPerfilP6; onPerfilEditar?:(leito:number)=>void; onAvisoGlicemia?:(leito:number)=>void; mobileTopicSummaries?:Record<string,{label:string;kind:string}[]>; premium?:boolean; somenteLeitura?:boolean; numero: number; hoje: string; hospital: string; profissional: string; turno: string; setor: string; active?: boolean; onToggle?: (n:number)=>void; onJump?: (n:number)=>void; initialData?: LeitoState }

export function LeitoCard(props: LeitoCardProps) {
  const callbacks = useRef({ onToggle: props.onToggle, onJump: props.onJump, onPerfilEditar: props.onPerfilEditar, onAvisoGlicemia: props.onAvisoGlicemia })
  callbacks.current = { onToggle: props.onToggle, onJump: props.onJump, onPerfilEditar: props.onPerfilEditar, onAvisoGlicemia: props.onAvisoGlicemia }
  const onToggle = useCallback((n: number) => callbacks.current.onToggle?.(n), [])
  const onJump = useCallback((n: number) => callbacks.current.onJump?.(n), [])
  const onPerfilEditar = useCallback((n:number)=>callbacks.current.onPerfilEditar?.(n),[])
  const onAvisoGlicemia=useCallback((n:number)=>callbacks.current.onAvisoGlicemia?.(n),[])
  return <LeitoCardMemo {...props} onAvisoGlicemia={props.onAvisoGlicemia?onAvisoGlicemia:undefined} onToggle={props.onToggle ? onToggle : undefined}
    onJump={props.onJump ? onJump : undefined} onPerfilEditar={props.onPerfilEditar ? onPerfilEditar : undefined}/>
}
const LeitoCardMemo = memo(LeitoCardConteudo)

function LeitoCardConteudo({ destinoOpcoes,resumoAberto,opcoesAberto,onResumo,onOpcoes,numero, hoje, hospital, profissional, turno, setor, active, onToggle, onJump, premium, somenteLeitura=false, initialData, mobileTopicSummaries,perfilResumo,onPerfilEditar,leitosDocumentos,onAvisoGlicemia }: LeitoCardProps) {
  const bundleAtivo=!!premium&&usaBundleUti(setor)
  const avaliacaoIntensiva=usaBundleUti(setor)
  const [fluxosAbertos,setFluxosAbertos]=useState(false)
  const [condutasEspecificasAberta,setCondutasEspecificasAberta]=useState(false)
  const [s, setState] = useState<LeitoState>(()=>normalizarLeito(initialData))
  const [grupoMobile,setGrupoMobile]=useState<'exames'|'plano'|'suporte'|'bundle'|'ferramentas'|null>(null)
  const [localOpen, setLocalOpen] = useState(false)
  const open = active ?? localOpen
  const rootRef = useRef<HTMLElement | null>(null)
  useHistoricoCards(rootRef, open, numero)

  useEffect(() => {
    if (!open) return
    const grid = rootRef.current?.querySelector<HTMLElement>('.p6-grupos-mobile')
    if (!grid) return
    const alternar = () => {
      const cards = Array.from(grid.querySelectorAll<HTMLElement>(':scope > details[data-topico-leito], :scope > .p6-grupo-card'))
      cards.forEach(card => delete card.dataset.tomCard)
      cards.filter(card => getComputedStyle(card).display !== 'none')
        .sort((a, b) => Number(getComputedStyle(a).order) - Number(getComputedStyle(b).order))
        .forEach((card, index) => { card.dataset.tomCard = index % 2 === 0 ? 'azul' : 'branco' })
    }
    alternar()
    const observer = new MutationObserver(alternar)
    observer.observe(grid, {childList:true})
    return () => {
      observer.disconnect()
    }
  }, [open, setor])
  useEffect(() => {
    if (!open) return
    const grid = rootRef.current?.querySelector('.p6-topics-grid')
    if (!grid) return

    const observer = new MutationObserver(mudancas => {
      let ultimoFechado: Element | undefined
      for (const mudanca of mudancas) {
        const card = mudanca.target
        if (!(card instanceof HTMLElement)) continue

        const fechouDetalhe = mudanca.attributeName === 'open'
          && card instanceof HTMLDetailsElement && mudanca.oldValue !== null && !card.open
        const fechouGrupo = mudanca.attributeName === 'data-expandido'
          && card.matches('.p6-grupo-card') && mudanca.oldValue === 'true' && card.dataset.expandido !== 'true'
        const fechouProntuario = mudanca.attributeName === 'aria-pressed'
          && card.matches('.p6-subtopico-prontuario') && mudanca.oldValue === 'true' && card.getAttribute('aria-pressed') !== 'true'
        if (!fechouDetalhe && !fechouGrupo && !fechouProntuario) continue

        const cabecalho = fechouProntuario
          ? card
          : card.querySelector(':scope > summary, :scope > .p6-grupo-cabecalho')
        if (cabecalho?.getClientRects().length) ultimoFechado = card
      }
      if (!ultimoFechado) return
      grid.closest('.p6-nextpep-shell')?.querySelectorAll('.p6-last-open')
        .forEach(card => card.classList.remove('p6-last-open'))
      ultimoFechado.classList.add('p6-last-open')
    })
    observer.observe(grid, {
      subtree: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['open', 'data-expandido', 'aria-pressed'],
    })
    return () => observer.disconnect()
  }, [open])

  const touchStartRef = useRef<{x:number;y:number}|null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [seletorTopicos, setSeletorTopicos] = useState(false)
  const [buscaTopico,setBuscaTopico]=useState('')
  const [buscaIndex,setBuscaIndex]=useState(0)
  const [topicosColunas,setTopicosColunas]=useState<1|2|3|4>(3)
  const toggle = () => active === undefined ? setLocalOpen((o) => !o) : onToggle?.(numero)
  const previaCompacta=(id:string)=><PreviasCompactas itens={mobileTopicSummaries?.[id]||[]}/>
  const mobileBadges=(id:string)=>{const items=mobileTopicSummaries?.[id]||[];const colors:Record<string,string>={sedacao:'border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-700 dark:bg-violet-950/70 dark:text-violet-100',dva:'border-red-300 bg-red-100 text-red-950 dark:border-red-700 dark:bg-red-950/70 dark:text-red-100',dispositivos:'border-yellow-300 bg-yellow-100 text-yellow-950 dark:border-yellow-700 dark:bg-yellow-950/70 dark:text-yellow-100',dieta:'border-blue-300 bg-blue-100 text-blue-950 dark:border-blue-700 dark:bg-blue-950/70 dark:text-blue-100',atb:'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100',oxigenio:'border-cyan-300 bg-cyan-100 text-cyan-950 dark:border-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-100',
 controles:'border-rose-300 bg-rose-100 text-rose-950 dark:border-rose-700 dark:bg-rose-950/70 dark:text-rose-100', laboratorio:'border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-100', imagem:'border-sky-300 bg-sky-100 text-sky-950 dark:border-sky-700 dark:bg-sky-950/70 dark:text-sky-100', especialista:'border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-700 dark:bg-violet-950/70 dark:text-violet-100', problema:'border-orange-300 bg-orange-100 text-orange-950 dark:border-orange-700 dark:bg-orange-950/70 dark:text-orange-100', pendencia:'border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-100', prescricao:'border-blue-300 bg-blue-100 text-blue-950 dark:border-blue-700 dark:bg-blue-950/70 dark:text-blue-100',saps:'border-primary/30 bg-primary/10 text-primary dark:border-primary/50 dark:bg-primary/20 dark:text-primary-foreground',profilaxiaSim:'border-emerald-300 bg-emerald-100 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-100',profilaxiaNao:'border-red-300 bg-red-100 text-red-950 dark:border-red-700 dark:bg-red-950/70 dark:text-red-100'};return items.length?<span data-p6-previa-copiavel className="ml-2 inline-flex max-w-full flex-wrap gap-1 align-middle lg:hidden">{items.map((item,i)=><span key={id+'-mobile-summary-'+i} className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${colors[item.kind]||'border-primary/30 bg-primary/10 text-primary'}`}>{item.label}</span>)}</span>:<span data-p6-previa-copiavel className="ml-2 text-xs font-normal italic text-muted-foreground lg:hidden">Aguardando...</span>}
  const closeCascade = useCallback(() => {
    if (!open) return
    if (seletorTopicos) { setSeletorTopicos(false); return }
    const root=rootRef.current
    if (!root) return
    const abertos=Array.from(root.querySelectorAll<HTMLDetailsElement>('details[open]'))
    if (abertos.length) {
      const profundidade=(element:HTMLElement)=>{let level=0,parent=element.parentElement;while(parent&&parent!==root){if(parent instanceof HTMLDetailsElement)level++;parent=parent.parentElement}return level}
      const maisInterno=abertos.reduce((maisProfundo,item)=>profundidade(item)>=profundidade(maisProfundo)?item:maisProfundo)
      maisInterno.open=false
      root.querySelectorAll('[data-p6-fechar-origem]').forEach(el=>el.remove())
      return
    }
    toggle()
  },[open,seletorTopicos,toggle])
  const touchStart=(event:ReactTouchEvent)=>{if(!open||(event.target as Element).closest('[data-p6-no-swipe]')){touchStartRef.current=null;return}const touch=event.changedTouches[0];touchStartRef.current={x:touch.clientX,y:touch.clientY}}
  const touchEnd=(event:ReactTouchEvent)=>{const start=touchStartRef.current;touchStartRef.current=null;if(!start||!open)return;const touch=event.changedTouches[0];const dx=touch.clientX-start.x;const dy=touch.clientY-start.y;if(dx>72&&Math.abs(dx)>Math.abs(dy)*1.25)closeCascade()}
  useEffect(()=>{
    const root=rootRef.current
    if(!root)return
    const alertas=alertasTopicosP6(s)
    root.querySelectorAll<HTMLDetailsElement>('details[id*="-topico-"]').forEach(details=>{
      const summary=details.querySelector<HTMLElement>(':scope > summary')
      if(!summary)return
      const id=details.id
      const pending = (
        (id.endsWith('-topico-1') && (!s.nomeCompleto?.trim() || !s.prontuario?.trim() || !s.dataNascimento?.trim() || !s.diag?.trim())) ||
        (id.endsWith('-topico-saps3') && Boolean((s.nomeCompleto?.trim()||s.iniciais?.trim()||s.prontuario?.trim()||s.diag?.trim()||s.admissaoHospital?.trim()||s.fc?.trim()||s.pa?.trim()||s.temp?.trim()) && pontuacaoSaps3(s)===null)) ||
        (id.endsWith('-topico-2') && (!s.confirmacoes?.o2 || setor!=='Enfermaria'&&!bundleAtivo&&!s.confirmacoes?.cabeceira)) ||
        (id.endsWith('-topico-4') && !s.confirmacoes?.dva) ||
        (id.endsWith('-topico-7') && (!s.fc?.trim() || !s.pa?.trim() || !s.temp?.trim() || !s.confirmacoes?.hd || !s.confirmacoes?.evac || !s.confirmacoes?.glicemia)) ||
        (id.endsWith('-topico-21') && !s.confirmacoes?.atb) ||
        (id.endsWith('-topico-8') && Object.keys(alertas).length>0) ||
        Object.keys(alertas).length>0 && (id.includes('-topico-13') || id.includes('-topico-14') || id.includes('-topico-15'))
      )
      const old=summary.querySelector<HTMLElement>('[data-p6-topic-star]')
      if(old)old.remove()
      if(pending){
        const star=document.createElement('span')
        star.dataset.p6TopicStar='true'
        star.className='ml-1 font-bold text-red-600'
        star.title='Preenchimento pendente neste tópico'
        star.textContent='*'
        summary.appendChild(star)
      }
    })
  },[s,setor,bundleAtivo])
  useEffect(()=>{
    const fecharEmCascata=(e:KeyboardEvent)=>{
      if(e.key!=='Escape'||!open||e.defaultPrevented)return
      const root=rootRef.current
      const alvo=e.target instanceof Element ? e.target : document.activeElement
      if(!root||!root.contains(alvo))return
      if(alvo?.closest('[role="combobox"][aria-expanded="true"], [data-p6-pesquisa-inline], [data-p6-cabecalho-leito], .p6-grupo-cabecalho, details[data-topico-leito] > summary'))return
      e.preventDefault()
      e.stopPropagation()
      if(seletorTopicos){setSeletorTopicos(false);return}
      const abertos=Array.from(root.querySelectorAll<HTMLDetailsElement>('details[open]'))
      const profundidade=(element:HTMLElement)=>{let level=0,parent=element.parentElement;while(parent&&parent!==root){if(parent instanceof HTMLDetailsElement)level++;parent=parent.parentElement}return level}
      if(abertos.length){
        const maisInterno=abertos.reduce((maisProfundo,item)=>profundidade(item)>=profundidade(maisProfundo)?item:maisProfundo)
        maisInterno.open=false
        maisInterno.querySelector<HTMLElement>(':scope > summary')?.focus({preventScroll:true})
        return
      }
      toggle()
      window.requestAnimationFrame(()=>root.querySelector<HTMLButtonElement>('h2 button')?.focus({preventScroll:true}))
    }
    window.addEventListener('keydown',fecharEmCascata,true)
    return()=>window.removeEventListener('keydown',fecharEmCascata,true)
  },[open,seletorTopicos,active,onToggle,numero])
  // Cada leito começa com os cards recolhidos ao ser aberto.
  useEffect(()=>{
    if(!open)return
    const root=rootRef.current
    root?.querySelectorAll<HTMLDetailsElement>('details[id*="-topico-"]').forEach(details=>{details.open=false})
    root?.querySelectorAll<HTMLDetailsElement>('#leito-'+numero+'-topico-saps3 details').forEach(details=>{details.open=false})

    setGrupoMobile(null)
    if (root) posicionarNoLeito(root, false)
  },[open])
  const [historico,setHistorico]=useState<{id:string;iniciais:string;nomeCompleto:string;dataNascimento:string;prontuario?:string;idade:string;hospital:string;data_plantao:string;turno:string;salvo_em?:string}[]>([])
  const [historicoId,setHistoricoId]=useState('')
  const [historicoCarregando,setHistoricoCarregando]=useState(false)
  const [historicoVersaoFixa,setHistoricoVersaoFixa]=useState(false)
  const pacientesHistorico=agruparPacientesHistorico(historico)
  const pacienteHistorico=pacientesHistorico.find(grupo=>grupo.versoes.some(v=>v.id===historicoId))
  const [historicoErro,setHistoricoErro]=useState('')
  const [limpezaAviso,setLimpezaAviso]=useState('')
  const [limpando,setLimpando]=useState(false)
  const [historicoAviso,setHistoricoAviso]=useState('')
  const [arquivando,setArquivando]=useState(false)
  const [acaoPainel,setAcaoPainel]=useState<'novo'|'historico'|'admissao'|'evolucao'|null>(null)
  const [novoNome,setNovoNome]=useState('')
  const [novoNascimento,setNovoNascimento]=useState('')
  const [novaIdade,setNovaIdade]=useState('')
  const idadeIdentifica = /^UTI 2(?: - |$)/.test(setorP6(setor)??'')
  const [novoDiagnostico,setNovoDiagnostico]=useState('')
  const [novoTexto,setNovoTexto]=useState('')
  const [arquivoCadastroAviso,setArquivoCadastroAviso]=useState('')
  const [arquivoCadastroSalvando,setArquivoCadastroSalvando]=useState(false)
  const novoLido=lerCadastroLocal(novoTexto, Number(hoje.slice(0,4)) || undefined)
  const idadeCadastro = (novaIdade || novoLido.idade || '').trim()
  const idadeValida = /^\d{1,3}$/.test(idadeCadastro) && Number(idadeCadastro) <= 130

  const [syncStatus, setSyncStatus] = useState<'carregando'|'salvo'|'pendente'|'erro'>('carregando')
  const [modifiedAt, setModifiedAt] = useState(0)
  const versionRef = useRef(0)
  const serverSnapshotRef = useRef<LeitoState|null>(null)
  const generationRef = useRef<number|null>(null)
  // Uma gravação por leito. Confirmações simultâneas aguardam a mesma resposta.
  const sendingRef = useRef<Promise<boolean>|null>(null)
  const reciboRef = useRef<{seq:number;versao:number;geracao:number|null;dados:LeitoState;arquivado:boolean}|null>(null)
  const leituraConfirmacaoRef = useRef<Promise<{dados?:LeitoState;versao:number;geracao:number}|false|null>|null>(null)
  const limpandoRef = useRef(false)
  const revisaoLimpezaRef = useRef(0)
  const readyRef = useRef(false)
  const retryRef = useRef(0)
  const recuperarSubstituindoRef = useRef(false)
  const ultimoErroGravacao = useRef('')
  const [syncErro,setSyncErro] = useState('')
  const editSeqRef = useRef(0)
  const dirtyRef = useRef(false)
  const stateRef = useRef(s)
  const cacheRestauradoRef = useRef(false)
  const rascunhoIsoladoRef=useRef(false)
  const snapshotIsoladoRef=useRef<{salvoEm:number|null;modificado:number}|null>(null)

  const receberSnapshot = useCallback((remote:{dados?:Partial<LeitoState>|null;versao:number;geracao:number;saved_at?:number|null;updated_at?:string|null}, preservarEdicoes=true, retomarAba=false) => {
    const remoto=normalizarLeito(remote.dados)
    const base=serverSnapshotRef.current
    const geracaoInvalida=geracaoInvalidaEdicoesLeitoP6(setor,generationRef.current,versionRef.current,base,Number(remote.geracao),Number(remote.versao),remoto)
    // Ao retomar uma aba desatualizada, conservar a edição local em resgate
    // e priorizar o banco somente nos campos alterados nos dois aparelhos.
    const baseAntiga=retomarAba&&!!base&&dirtyRef.current&&remote.versao>versionRef.current
    const resultado=reconciliarSnapshot(base,stateRef.current,remoto,
      preservarEdicoes&&dirtyRef.current,geracaoInvalida,cacheRestauradoRef.current||baseAntiga)
    const storageKey=(chave:string)=>(setor==='UTI'?'uti-painel:'+chave+'-':'uti-painel:'+setor+':'+chave+'-')+numero
    try{
      if(resultado.resgatar&&leitoOcupado(stateRef.current))localStorage.setItem(storageKey('resgate'),JSON.stringify({dados:stateRef.current,em:Date.now(),motivo:'atualizacao_remota'}))
      if(resultado.pendente)localStorage.setItem(storageKey('pending'),'1')
      else localStorage.removeItem(storageKey('pending'))
      localStorage.setItem(storageKey('server-base'),JSON.stringify(remoto))
    }catch{}
    generationRef.current=Number(remote.geracao)
    versionRef.current=Number(remote.versao)||0
    serverSnapshotRef.current=remoto
    readyRef.current=true
    dirtyRef.current=resultado.pendente
    cacheRestauradoRef.current=false
    recuperarSubstituindoRef.current=false
    editSeqRef.current++
    const anterior=stateRef.current
    stateRef.current=resultado.dados
    if(document.documentElement.dataset.p6ResumoPausado==='true'){
      // O editor da engrenagem recebe o estado do card, mesmo atrás do resumo.
      const mudouEvolucao=anterior.evolucaoRascunhoP6!==resultado.dados.evolucaoRascunhoP6||
        !mesmoConteudo(anterior.evolucoesRecentesP6,resultado.dados.evolucoesRecentesP6)||
        !mesmoConteudo(anterior.evolucaoAtualComparativaP6,resultado.dados.evolucaoAtualComparativaP6)
      const atualizarResumo=mudouEvolucao||mudouPaciente(anterior,resultado.dados)||
        !mesmoConteudo(anterior.bundleUtiP6,resultado.dados.bundleUtiP6)||
        !mesmoConteudo(anterior.p6Integracoes,resultado.dados.p6Integracoes)||
        !mesmoConteudo(anterior.labHistory,resultado.dados.labHistory)||
        !mesmoConteudo(anterior.condutas,resultado.dados.condutas)||
        !mesmoConteudo(anterior.exportarCondutaP6,resultado.dados.exportarCondutaP6)||
        !mesmoConteudo(anterior.versoesEvolucaoP6,resultado.dados.versoesEvolucaoP6)
      if(atualizarResumo){
        setState(resultado.dados)
      }
      rascunhoIsoladoRef.current=true
      const salvoEm=remote.dados?Number(remote.saved_at)||Date.now():resultado.pendente?Date.now():null
      snapshotIsoladoRef.current={salvoEm,modificado:resultado.pendente?Date.now():remote.updated_at?new Date(remote.updated_at).getTime():salvoEm||0}
      if(salvoEm!==null)saveLeito(numero,resultado.dados,salvoEm,setor)
      else removeLeito(numero,setor)
      window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:resultado.dados,salvoEm,forcarResumo:atualizarResumo}}))
      return
    }
    setState(resultado.dados)
    const salvoEm=remote.dados?Number(remote.saved_at)||Date.now():resultado.pendente?Date.now():null
    setSavedAt(salvoEm)
    if(salvoEm!==null)saveLeito(numero,resultado.dados,salvoEm,setor)
    else removeLeito(numero,setor)
    if(resultado.pendente)setModifiedAt(prev=>Math.max(Date.now(),prev+1))
    else{
      const modificado=remote.updated_at?new Date(remote.updated_at).getTime():salvoEm||0
      setModifiedAt(modificado)
      try{if(modificado)localStorage.setItem(storageKey('modified'),String(modificado));else localStorage.removeItem(storageKey('modified'))}catch{}
    }
    setSyncErro('')
    setSyncStatus(resultado.pendente?'pendente':'salvo')
  },[numero,setor])

  useEffect(() => {
    let cancelled=false,consultando=false,ultimaConsulta=0,erroLeitura=false
    const prefixo=setor==='UTI'?'uti-painel:':'uti-painel:'+setor+':'
    let pendente=false
    try{pendente=localStorage.getItem(prefixo+'pending-'+numero)==='1'}catch{}
    const stored=pendente?loadLeito(numero,setor):null
    serverSnapshotRef.current=initialData?normalizarLeito(initialData):null
    if(stored){
      const local=normalizarLeito(stored.data)
      let base:LeitoState|null=null
      try{
        const raw=localStorage.getItem(prefixo+'server-base-'+numero)
        if(raw)base=normalizarLeito(JSON.parse(raw))
      }catch{}
      // Nunca montar a ficha pendente de um ocupante anterior, nem por um instante.
      if(cacheIncompativelP6(base,local)||initialData&&mudouPaciente(base,initialData)){
        try{
          localStorage.setItem(prefixo+'resgate-'+numero,JSON.stringify({dados:local,em:Date.now(),motivo:'cache_incompativel'}))
          localStorage.removeItem(prefixo+'pending-'+numero)
        }catch{}
      }else{
        serverSnapshotRef.current=base
        stateRef.current=local;setState(local)
        setSavedAt(stored.savedAt)
        setModifiedAt(stored.savedAt)
        dirtyRef.current=true;cacheRestauradoRef.current=true
        setSyncStatus('pendente')
      }
    }
    const pull=async(retomarAba=false)=>{
      if(cancelled||(consultando&&!retomarAba)||limpandoRef.current||sendingRef.current||sincronizacaoEmPausaP6())return
      consultando=true
      const consulta=++ultimaConsulta
      const revisao=revisaoLimpezaRef.current
      const edicaoAoIniciar=editSeqRef.current
      const versaoAoIniciar=versionRef.current,geracaoAoIniciar=generationRef.current
      try{
        const remote=await lerLeitoEmLoteP6(rotaSetor('/api/leito?numero='+numero,setor),numero,retomarAba)
        if(consulta!==ultimaConsulta||sincronizacaoEmPausaP6()||cancelled||sendingRef.current||limpandoRef.current||revisao!==revisaoLimpezaRef.current||versaoAoIniciar!==versionRef.current||geracaoAoIniciar!==generationRef.current)return
        if(!Number.isSafeInteger(remote.versao)||!Number.isSafeInteger(remote.geracao))throw Error('Resposta incompleta ao sincronizar o leito')
        if(remote.dados&&remote.versao>=versionRef.current&&(!readyRef.current||generationRef.current===remote.geracao)){
          window.dispatchEvent(new CustomEvent('uti:leito-banco-confirmado',{detail:{numero,setor,dados:remote.dados}}))
        }
        if(erroLeitura&&!dirtyRef.current){setSyncErro('');setSyncStatus('salvo')}
        erroLeitura=false
        const mesmaGeracao=generationRef.current===Number(remote.geracao)
        if(readyRef.current&&mesmaGeracao&&remote.dados&&remote.versao<=versionRef.current&&!mudouPaciente(serverSnapshotRef.current,remote.dados))return
        if(readyRef.current&&mesmaGeracao&&!remote.dados&&remote.versao===versionRef.current&&!dirtyRef.current&&!leitoOcupado(stateRef.current))return
        receberSnapshot(remote,true,retomarAba&&edicaoAoIniciar===editSeqRef.current)
      }catch(e){
        if(cancelled||consulta!==ultimaConsulta||sincronizacaoEmPausaP6()||revisao!==revisaoLimpezaRef.current)return
        if(e instanceof Error&&e.name==='AbortError')return
        erroLeitura=true
        setSyncErro(e instanceof Error?e.message:'Não foi possível consultar o banco')
        setSyncStatus('erro')
      }finally{if(consulta===ultimaConsulta)consultando=false}
    }
    void pull()
    // Consultas agrupadas por setor; não atualizar a interface durante a digitação.
    let poll:number|undefined
    let retomarTimer:number|undefined
    const consultarPeriodico=()=>{if(document.visibilityState==='visible'&&!sincronizacaoEmPausaP6())void pull()}
    const aoGravar=(e:Event)=>{if((e as CustomEvent<string>).detail===setor)consultarPeriodico()}
    window.addEventListener('uti:reler-setor',aoGravar)
    const inicioPoll=window.setTimeout(()=>{
      consultarPeriodico()
      poll=window.setInterval(consultarPeriodico,3000)
    },3000+numero*80)
    const retomar=()=>{window.clearTimeout(retomarTimer);retomarTimer=window.setTimeout(consultarPeriodico,numero*80)}
    window.addEventListener('uti:retomar-painel',retomar)
    const onFocus=()=>{if(document.visibilityState==='visible'){void pull(true)}}
    window.addEventListener('focus',onFocus)
    window.addEventListener('online',onFocus)
    window.addEventListener('pageshow',onFocus)
    document.addEventListener('visibilitychange',onFocus)
    return()=>{cancelled=true;window.removeEventListener('uti:reler-setor',aoGravar);window.clearTimeout(inicioPoll);window.clearTimeout(retomarTimer);window.removeEventListener('uti:retomar-painel',retomar);if(poll!==undefined)window.clearInterval(poll);window.removeEventListener('focus',onFocus);window.removeEventListener('online',onFocus);window.removeEventListener('pageshow',onFocus);document.removeEventListener('visibilitychange',onFocus)}
  },[numero,setor,receberSnapshot])

  const sincronizarLeito = useCallback(async (duranteLimpeza=false):Promise<boolean>=>{
    sincronizarCamposTexto()
    if(!dirtyRef.current)return true
    if(somenteLeitura)return false
    if(sendingRef.current)return sendingRef.current
    if(limpandoRef.current&&!duranteLimpeza)return false
    reciboRef.current=null
    const enviar=async()=>{
      let seq=editSeqRef.current
      try{
        const leitura=await respostaLeitoComPrazoP6(signal=>fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store',signal}))
        if(!leitura.ok)throw Error('Não foi possível consultar a versão atual do leito ('+leitura.status+')')
        const remote=leitura.dados
        if(!Number.isSafeInteger(remote?.geracao)||!Number.isSafeInteger(remote?.versao)||remote.versao<0||remote.geracao<0)
          throw Error('Resposta incompleta do banco; nenhuma substituição realizada.')
        const versao=Number(remote.versao)
        const remoto=normalizarLeito(remote.dados)
        const base=serverSnapshotRef.current
        if(geracaoInvalidaEdicoesLeitoP6(setor,generationRef.current,versionRef.current,base,Number(remote.geracao),versao,remoto)){
          receberSnapshot(remote,false)
          return false
        }
        generationRef.current=Number(remote.geracao)
        if(seq!==editSeqRef.current)return false
        if((base&&mudouPaciente(base,remote.dados))||(!base&&leitoOcupado(remote.dados))||
          (cacheRestauradoRef.current&&cacheIncompativelP6(base,stateRef.current))){
          receberSnapshot(remote,false)
          return false
        }
        if(recuperarSubstituindoRef.current&&leitoOcupado(remote.dados)&&mudouPaciente(stateRef.current,remote.dados))
          throw Error('Libere o leito ocupado antes de recuperar outro paciente.')
        if(!recuperarSubstituindoRef.current&&base&&(cacheRestauradoRef.current||versao!==versionRef.current)){
          const mesclado=mesclarAlteracoesLocais(base,stateRef.current,remoto,cacheRestauradoRef.current)
          stateRef.current=mesclado
          if(document.documentElement.dataset.p6ResumoPausado==='true')rascunhoIsoladoRef.current=true
          else setState(mesclado)
          seq=++editSeqRef.current
        }
        cacheRestauradoRef.current=false
        versionRef.current=versao
        serverSnapshotRef.current=remoto
        readyRef.current=true
        let snapshot=stateRef.current
        snapshot=atualizarEvolucaoConfirmadaP6(remoto,snapshot,chaveAutorEvolucaoP6(profissional),hoje,dados=>gerarBaseCardsEvolucaoP6(dados,hoje,setor,numero,hospital,!!premium,hoje+':'+turno))
        snapshot=comVersoesAnterioresP6(remoto,snapshot)
        if(snapshot!==stateRef.current){
          stateRef.current=snapshot
          if(document.documentElement.dataset.p6ResumoPausado==='true')rascunhoIsoladoRef.current=true
          else setState(snapshot)
        }
        if(!mesmoConteudo(snapshot.condutas||[],remote.dados?.condutas||[])){
          snapshot={...snapshot,_edicaoCondutasP6:{nonce:crypto.randomUUID(),contexto:JSON.parse(identidadeCondutas(numero,setor,snapshot))}} as LeitoState
          stateRef.current=snapshot
          if(document.documentElement.dataset.p6ResumoPausado==='true')rascunhoIsoladoRef.current=true
          else setState(snapshot)
        }
        const body=JSON.stringify({numero,dados:snapshot,savedAt:Date.now(),versao,geracao:generationRef.current,hospital,data:hoje,turno})
        const gravacao=await respostaLeitoComPrazoP6(signal=>fetch(rotaSetor('/api/leito',setor),{
          method:'PUT',signal,keepalive:document.visibilityState==='hidden'&&new Blob([body]).size<50000,headers:{'content-type':'application/json'},body
        }))
        if(!gravacao.ok){
          const info=gravacao.dados
          if(gravacao.status===409) {
            // Outro dispositivo gravou antes. Na próxima tentativa, mesclar novamente.
            setSyncStatus('pendente')
            throw Error('Conflito de versão com outra aba; tentando novamente sem descartar as alterações.')
          }
          throw Error(String(info?.error||'Falha ao salvar ('+gravacao.status+')'))
        }
        const result=gravacao.dados
        if(!result?.ok || !Number.isSafeInteger(Number(result.versao)) || Number(result.versao)<=versao)
          throw Error('O banco não confirmou a gravação.')
        invalidarLeitosEmLoteP6()
        versionRef.current=Number(result.versao)
        const enviado:LeitoState=result.conteudoConfirmado===true?JSON.parse(body).dados:snapshot
        serverSnapshotRef.current=enviado
        if(result.conteudoConfirmado===true){
          reciboRef.current={seq,versao:Number(result.versao),geracao:generationRef.current,dados:enviado,arquivado:result.historicoSincronizado===true}
        }
        // A confirmação do banco continua válida se o aparelho recusar o cache.
        const prefixo=setor==='UTI'?'uti-painel:':'uti-painel:'+setor+':'
        try{
          if(seq===editSeqRef.current)localStorage.removeItem(prefixo+'pending-'+numero)
          localStorage.setItem(prefixo+'server-base-'+numero,JSON.stringify(enviado))
        }catch{}
        const hora=Date.now()
        window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:stateRef.current,salvoEm:seq===editSeqRef.current?hora:undefined,forcarResumo:true}}))
        if(document.documentElement.dataset.p6ResumoPausado==='true'){
          rascunhoIsoladoRef.current=true
          snapshotIsoladoRef.current={salvoEm:hora,modificado:hora}
        }else setSavedAt(hora)
        retryRef.current=0
        recuperarSubstituindoRef.current=false
        setSyncErro('')
        if(seq===editSeqRef.current){
          dirtyRef.current=false
          if(result.conteudoConfirmado===true)window.dispatchEvent(new CustomEvent('uti:leito-banco-confirmado',{detail:{numero,setor,dados:enviado}}))
          try{localStorage.setItem(prefixo+'modified-'+numero,String(hora))}catch{}
          setSyncStatus('salvo')
        }else setSyncStatus('pendente')
        return true
      }catch(e){
        const msg=e instanceof Error?e.message:'Erro desconhecido ao gravar'
        ultimoErroGravacao.current=msg
        setSyncErro(msg)
        setSyncStatus('erro')
        retryRef.current++
        return false
      }finally{
        // Reagendar imediatamente só se houve uma nova edição durante a requisição.
        // Falhas comuns aguardam a próxima tentativa automática.
        if(dirtyRef.current && seq!==editSeqRef.current)setModifiedAt(prev=>Math.max(Date.now(),prev+1))
      }
    }
    const envio=enviar().finally(()=>{sendingRef.current=null})
    sendingRef.current=envio
    return envio
  },[numero,hospital,hoje,turno,setor,receberSnapshot,profissional,premium,somenteLeitura])

  useEffect(()=>{
    if(savedAt===null||modifiedAt===0)return
    const persistirLocal=()=>{
      try{
        saveLeito(numero,stateRef.current,savedAt,setor)
        localStorage.setItem((setor==='UTI'?'uti-painel:modified-':'uti-painel:'+setor+':modified-')+numero,String(modifiedAt))
      }catch{}
    }
    const localTimer=window.setTimeout(persistirLocal,300)
    const aoSair=()=>{persistirLocal();if(dirtyRef.current)void sincronizarLeito()}
    const aoOcultar=()=>{if(document.visibilityState==='hidden'){persistirLocal();if(dirtyRef.current)void sincronizarLeito()}}
    // Um clique em Confirmar também tira o foco do campo. Deixar o clique incluir
    // seus dados antes de iniciar um segundo envio automático.
    let timerFoco:number|undefined
    const aoDeixarCampo=()=>{
      if(!dirtyRef.current)return
      window.clearTimeout(timerFoco)
      timerFoco=window.setTimeout(()=>{if(dirtyRef.current){persistirLocal();void sincronizarLeito()}},120)
    }
    document.addEventListener('focusout',aoDeixarCampo)
    window.addEventListener('pagehide',aoSair)
    document.addEventListener('visibilitychange',aoOcultar)
    // Envio após uma pausa; nenhuma requisição bloqueia uma tecla.
    const remotoTimer=dirtyRef.current?window.setTimeout(()=>{void sincronizarLeito()},1800):undefined
    return()=>{
      window.clearTimeout(localTimer)
      window.clearTimeout(remotoTimer)
      window.clearTimeout(timerFoco)
      document.removeEventListener('focusout',aoDeixarCampo)
      window.removeEventListener('pagehide',aoSair)
      document.removeEventListener('visibilitychange',aoOcultar)
    }
  },[numero,s,savedAt,modifiedAt,sincronizarLeito,setor])

  useEffect(()=>{
    return ()=>{
      if(dirtyRef.current)saveLeito(numero,stateRef.current,Date.now(),setor)
    }
  },[numero,setor])

  useEffect(()=>{
    if(!dirtyRef.current)return
    const tentarNovamente=()=>{
      if(dirtyRef.current&&!sendingRef.current&&!limpandoRef.current&&!somenteLeitura)void sincronizarLeito()
    }
    const retry=window.setInterval(tentarNovamente,15000)
    const aoRetomar=()=>{if(document.visibilityState==='visible')tentarNovamente()}
    window.addEventListener('online',tentarNovamente)
    window.addEventListener('focus',aoRetomar)
    document.addEventListener('visibilitychange',aoRetomar)
    return()=>{window.clearInterval(retry);window.removeEventListener('online',tentarNovamente);window.removeEventListener('focus',aoRetomar);document.removeEventListener('visibilitychange',aoRetomar)}
  },[numero,modifiedAt,savedAt,sincronizarLeito,syncStatus,somenteLeitura])

  // Leitura de volta do banco: o botão geral nunca confunde cache com salvamento.
  const confirmarLeitoNoBanco=useCallback(async ():Promise<boolean>=>{
    const limite=Date.now()+21000
    while(Date.now()<limite){
      if((dirtyRef.current&&readyRef.current)||sendingRef.current){
        const ok=await (sendingRef.current||sincronizarLeito())
        const recibo=reciboRef.current
        if(ok&&setor==='UTI'&&recibo?.arquivado&&!dirtyRef.current&&recibo.seq===editSeqRef.current&&
          recibo.versao===versionRef.current&&recibo.geracao===generationRef.current&&
          mesmoConteudo(recibo.dados,stateRef.current))return true
      }
      if(readyRef.current && !dirtyRef.current && !sendingRef.current){
        try{
          const response=await fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store'})
          if(response.ok){
            const remoto=await response.json()
            const corresponde=remoto?.dados
              ? mesmoConteudo(normalizarLeito(remoto.dados),stateRef.current)
              : savedAt===null && !stateRef.current.nomeCompleto?.trim()
            if(corresponde && Number(remoto.versao||0)>=versionRef.current){
              if(remoto?.dados?.nomeCompleto?.trim()){
                const arquivo=await fetch(rotaSetor('/api/historico',setor),{
                  method:'POST',headers:{'content-type':'application/json'},
                  body:JSON.stringify({numero,dados:remoto.dados,hospital,data_plantao:hoje,turno})
                })
                if(!arquivo.ok)return false
              }
              return true
            }
          }
        }catch{}
      }
      await new Promise<void>(resolve=>window.setTimeout(resolve,650))
    }
    return false
  },[numero,savedAt,hospital,hoje,turno,setor,sincronizarLeito])


  useEffect(()=>{
    if(!readyRef.current&&!dirtyRef.current)return
    const timer=window.setTimeout(()=>window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{
      detail:{numero,setor,dados:stateRef.current,salvoEm:savedAt}
    })),200)
    return()=>window.clearTimeout(timer)
  },[numero,setor,s,savedAt])
  const clear = useCallback(async () => {
    if(somenteLeitura)return
    sincronizarCamposTexto()
    if(limpandoRef.current)return
    if(!stateRef.current.nomeCompleto?.trim()){setLimpezaAviso('Informe o nome completo antes de limpar o leito.');return}
    if(generationRef.current===null||!readyRef.current){setLimpezaAviso('Aguarde a conexão com o banco antes de limpar.');return}
    const paciente=stateRef.current
    limpandoRef.current=true
    revisaoLimpezaRef.current++
    setLimpando(true);setLimpezaAviso('Arquivando o paciente…')
    setHistoricoErro('');setSyncStatus('pendente')
    try{
      const limite=Date.now()+12000
      while(sendingRef.current&&Date.now()<limite)await new Promise<void>(resolve=>window.setTimeout(resolve,150))
      if(sendingRef.current)throw Error('O salvamento anterior ainda está em andamento. Tente novamente em instantes.')
      for(let tentativa=0;tentativa<3;tentativa++){
        if(dirtyRef.current&&!(await sincronizarLeito(true)))throw Error('Não foi possível confirmar os dados atuais. Confira o leito atualizado antes de liberá-lo.')
        const leitura=await fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store'})
        if(!leitura.ok)throw Error('Não foi possível conferir o leito antes de liberar.')
        const remoto=await leitura.json()
        if(!remoto.dados){receberSnapshot(remoto,false);return}
        if(Number(remoto.geracao)!==generationRef.current||mudouPaciente(paciente,remoto.dados)){
          receberSnapshot(remoto,false)
          throw Error('O paciente deste leito mudou em outro dispositivo. O prontuário atual foi atualizado; confira antes de liberar.')
        }
        if(dirtyRef.current)continue
        const qs=new URLSearchParams({numero:String(numero),versao:String(remoto.versao),geracao:String(remoto.geracao),hospital,data:hoje,turno})
        const response=await fetch(rotaSetor('/api/leito?'+qs.toString(),setor),{method:'DELETE'})
        const liberado=await response.json().catch(()=>({}))
        if(response.status===409)continue
        if(!response.ok||liberado.ok!==true)throw Error(liberado.error||'Não foi possível confirmar a liberação do leito.')
        invalidarLeitosEmLoteP6()
        receberSnapshot({dados:null,versao:Number(liberado.versao)||0,geracao:Number(liberado.geracao)||Number(remoto.geracao)},false)
        setLimpezaAviso('Leito liberado. Limpeza confirmada no banco.')
        try{await listarHistorico()}catch{setHistoricoErro('Leito liberado. Não foi possível atualizar a lista do histórico agora.')}
        return
      }
      throw Error('O leito continua sendo editado em outro dispositivo. Aguarde a sincronização e tente novamente.')
    }catch(e){setSyncStatus('erro');setLimpezaAviso(e instanceof Error?e.message:'Falha ao limpar leito')}
    finally{
      revisaoLimpezaRef.current++
      limpandoRef.current=false
      setLimpando(false)
    }
  },[numero,hospital,hoje,turno,sincronizarLeito,receberSnapshot,setor,somenteLeitura])

  const update = useCallback((fn: (s: LeitoState) => LeitoState, restaurarIntegral=false) => {
    // Read-only mode keeps navigation available while blocking all mutations.
    if(somenteLeitura||limpandoRef.current)return
    setLimpezaAviso('')
    // A alteração permanece recuperável mesmo ao trocar de preview.
    const anterior=stateRef.current
    const proximo=preservarRegistrosMedicosP6(anterior,fn(anterior))
    let atualizado=restaurarIntegral?proximo:marcarAlteracoesResumoP6(anterior,reconcileProblems(anterior,proximo))
    if(!restaurarIntegral&&atualizado.revisoesTextoEvolucaoP6&&Object.keys(atualizado.revisoesTextoEvolucaoP6).length){
      const revisoes=Object.fromEntries(revisoesAtivasEvolucaoP6(atualizado,montarEvolucaoP6(atualizado,hoje,setor)))
      atualizado={...atualizado,revisoesTextoEvolucaoP6:Object.keys(revisoes).length?revisoes:undefined}
    }
    if(!dirtyRef.current)try{localStorage.setItem((setor==='UTI'?'uti-painel:pending-':'uti-painel:'+setor+':pending-')+numero,'1')}catch{}
    stateRef.current=atualizado
    setState(atualizado)
    setSavedAt((prev) => prev ?? Date.now())
    setModifiedAt(Date.now())
    dirtyRef.current=true
    editSeqRef.current++
    setSyncStatus('pendente')
    if(anterior.bundleUtiP6!==atualizado.bundleUtiP6||anterior.p6Integracoes!==atualizado.p6Integracoes||
       anterior.lamgSim!==atualizado.lamgSim||anterior.lamgTxt!==atualizado.lamgTxt||anterior.tevSim!==atualizado.tevSim||anterior.tevTxt!==atualizado.tevTxt||anterior.atbSim!==atualizado.atbSim||anterior.atbPrevSim!==atualizado.atbPrevSim||anterior.atbs!==atualizado.atbs||anterior.atbsPrev!==atualizado.atbsPrev||anterior.prescOcultos!==atualizado.prescOcultos||anterior.condutas!==atualizado.condutas){
      window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:atualizado}}))
    }
  }, [numero,setor,hoje,somenteLeitura])
  const adicionarJustificativa = useCallback((registro: JustificativaSaps3)=>{
    update(dados=>({...dados,saps3Justificativas:[...(dados.saps3Justificativas||[]),registro]}))
  },[update])
  useEffect(()=>{
    const listener=(event:Event)=>{
      const detalhe=(event as CustomEvent<{numero:number;concluir:(ok:boolean)=>void;justificativa?:JustificativaSaps3;identidade?:string}>).detail
      if(!detalhe||detalhe.numero!==numero||typeof detalhe.concluir!=='function')return
      if(detalhe.justificativa){
        if(detalhe.identidade!==identidadeSaps(stateRef.current)){detalhe.concluir(false);return}
        adicionarJustificativa(detalhe.justificativa)
      }
      void confirmarLeitoNoBanco().then(detalhe.concluir).catch(()=>detalhe.concluir(false))
    }
    window.addEventListener('uti:salvar-tudo',listener)
    return()=>window.removeEventListener('uti:salvar-tudo',listener)
  },[numero,confirmarLeitoNoBanco,adicionarJustificativa])
  const confirmarSalvamento = useCallback(async (confere:(dados:LeitoState)=>boolean):Promise<boolean>=>{
    if(somenteLeitura||limpandoRef.current)return false
    sincronizarCamposTexto()
    const solicitado=editSeqRef.current,limite=Date.now()+18000
    const paciente=identidadeCondutas(numero,setor,stateRef.current)
    const mesmoLeito=()=>!limpandoRef.current&&identidadeCondutas(numero,setor,stateRef.current)===paciente
    const corresponde=(dados?:LeitoState)=>!!dados&&identidadeCondutas(numero,setor,dados)===paciente&&confere(dados)
    while(Date.now()<limite&&mesmoLeito()){
      if(dirtyRef.current||sendingRef.current){
        const seq=editSeqRef.current
        const ok=await (sendingRef.current||sincronizarLeito())
        if(!mesmoLeito())return false
        const recibo=reciboRef.current
        if(ok&&recibo&&recibo.seq>=solicitado&&recibo.versao===versionRef.current&&
          recibo.geracao===generationRef.current&&corresponde(recibo.dados))return true
        // Quem clicou durante o envio anterior não precisa esperar o próximo temporizador.
        if(dirtyRef.current&&(ok||sendingRef.current||seq!==editSeqRef.current))continue
      }
      // API antiga, gravação sem comprovação ou dados já salvos: conferir diretamente no banco.
      if(!leituraConfirmacaoRef.current){
        if(Date.now()>=limite)return false
        leituraConfirmacaoRef.current=respostaLeitoComPrazoP6(signal=>fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store',signal}),Math.min(12000,limite-Date.now()))
          .then(r=>r.ok?r.dados:r.status===401||r.status===403?false:null).catch(()=>null).finally(()=>{leituraConfirmacaoRef.current=null})
      }
      const banco=await leituraConfirmacaoRef.current
      if(banco===false||!mesmoLeito())return false
      if(banco&&Number(banco.versao)>=versionRef.current&&Number(banco.geracao)===generationRef.current&&corresponde(banco.dados))return true
      await new Promise<void>(resolve=>window.setTimeout(resolve,600))
    }
    return false
  },[numero,sincronizarLeito,setor,somenteLeitura])
  useEffect(()=>{
    const configurar=(ev:Event)=>{
      const d=(ev as CustomEvent<PedidoConfiguracaoEvolucaoP6>).detail
      if(!d||d.setor!==setor||d.numero!==null&&d.numero!==numero)return
      d.recebido(numero)
      const contexto=identidadeCondutas(numero,setor,stateRef.current)
      if(somenteLeitura||limpandoRef.current||d.numero!==null&&d.identidade!==contexto){d.concluir(numero,false);return}
      const configuracao={excluidos:exclusoesFolhasEvolucaoP6(d.excluidos)}
      update(st=>identidadeCondutas(numero,setor,st)!==contexto?st:{...st,configuracaoEvolucaoP6:configuracao})
      window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:stateRef.current,forcarResumo:true}}))
      void confirmarSalvamento(dados=>identidadeCondutas(numero,setor,dados)===contexto&&mesmoConteudo(dados.configuracaoEvolucaoP6,configuracao)).then(ok=>d.concluir(numero,ok)).catch(()=>d.concluir(numero,false))
    }
    window.addEventListener('uti:configurar-evolucao-leitos',configurar)
    return()=>window.removeEventListener('uti:configurar-evolucao-leitos',configurar)
  },[numero,setor,somenteLeitura,update,confirmarSalvamento])
  useEffect(()=>{
    const preencher=(ev:Event)=>{
      const d=(ev as CustomEvent<{numero:number;setor:string;identidade:string;campos:EdicaoClearanceP6;concluir:(ok:boolean)=>void}>).detail
      if(!d||d.numero!==numero||d.setor!==setor)return
      const {identidade}=d
      if(somenteLeitura||limpandoRef.current||setor==='Pediatria'||identidade!==identidadeCondutas(numero,setor,stateRef.current)||!d.campos){d.concluir(false);return}
      const {campos}=validarEdicaoClearanceP6(d.campos)
      if(!campos){d.concluir(false);return}
      update(st=>({...st,...campos}))
      window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:stateRef.current,forcarResumo:true}}))
      void confirmarSalvamento(st=>identidadeCondutas(numero,setor,st)===identidade&&Object.entries(campos).every(([chave,valor])=>st[chave as keyof typeof campos]===valor)).then(d.concluir).catch(()=>d.concluir(false))
    }
    window.addEventListener('uti:preencher-clearance',preencher)
    return()=>window.removeEventListener('uti:preencher-clearance',preencher)
  },[numero,setor,somenteLeitura,update,confirmarSalvamento])

  useEffect(()=>{
    const prepararPassagem=(evento:Event)=>{
      const d=(evento as CustomEvent<PreparoPassagemP6>).detail
      if(d?.setor!==setor||somenteLeitura||!dirtyRef.current)return
      const base=serverSnapshotRef.current
      const linhas=medicacoesPassagemP6(stateRef.current)
      if(mesmoConteudo(linhas,base?medicacoesPassagemP6(base):[]))return
      const confirmar=async()=>{
        // Uma gravação anterior pode ter começado antes da última edição.
        if(sendingRef.current)await sendingRef.current
        if(limpandoRef.current)return false
        if(dirtyRef.current&&!await sincronizarLeito())return false
        return !dirtyRef.current&&!!serverSnapshotRef.current&&
          mesmoConteudo(linhas,medicacoesPassagemP6(serverSnapshotRef.current))
      }
      d.aguardar(numero,confirmar())
    }
    window.addEventListener('uti:preparar-passagem',prepararPassagem)
    return()=>window.removeEventListener('uti:preparar-passagem',prepararPassagem)
  },[numero,setor,somenteLeitura,sincronizarLeito])

  useEffect(()=>{
    const publicarRascunho=()=>{
      if(!rascunhoIsoladoRef.current)return
      rascunhoIsoladoRef.current=false
      const agora=Date.now(),snapshot=snapshotIsoladoRef.current
      snapshotIsoladoRef.current=null
      const salvoEm=snapshot?snapshot.salvoEm:savedAt??agora
      setState(stateRef.current);setSavedAt(salvoEm);setModifiedAt(dirtyRef.current?agora:snapshot?.modificado??agora);setSyncStatus(dirtyRef.current?'pendente':'salvo')
      if(!dirtyRef.current)setSyncErro('')
      window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:stateRef.current,salvoEm}}))
    }
    const checkpoint=(event:Event)=>{
      const d=(event as CustomEvent<{numero:number;setor:string}>).detail
      if(d?.numero!==numero||d.setor!==setor||limpandoRef.current)return
      publicarRascunho()
      if(dirtyRef.current){
        const agora=Date.now()
        saveLeito(numero,stateRef.current,agora,setor)
        try{localStorage.setItem((setor==='UTI'?'uti-painel:pending-':'uti-painel:'+setor+':pending-')+numero,'1');localStorage.setItem((setor==='UTI'?'uti-painel:modified-':'uti-painel:'+setor+':modified-')+numero,String(agora))}catch{}
        window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:stateRef.current,forcarResumo:true}}))
        void sincronizarLeito()
      }
    }
    const sincronizar=(event:Event)=>{
      const d=(event as CustomEvent<{numero:number;setor:string;identidade:string}>).detail
      if(d?.numero!==numero||d.setor!==setor||d.identidade!==identidadeCondutas(numero,setor,stateRef.current))return
      publicarRascunho()
      if(dirtyRef.current)void sincronizarLeito()
    }
    let retomarTimer:number|undefined
    const retomar=()=>{
      publicarRascunho()
      window.clearTimeout(retomarTimer)
      if(dirtyRef.current)retomarTimer=window.setTimeout(()=>{if(document.documentElement.dataset.p6ResumoPausado!=='true'&&dirtyRef.current)void sincronizarLeito()},numero*350)
    }
    window.addEventListener('uti:checkpoint-edicoes',checkpoint)
    window.addEventListener('uti:sincronizar-resumo',sincronizar)
    window.addEventListener('uti:retomar-painel',retomar)
    return()=>{window.clearTimeout(retomarTimer);window.removeEventListener('uti:checkpoint-edicoes',checkpoint);window.removeEventListener('uti:sincronizar-resumo',sincronizar);window.removeEventListener('uti:retomar-painel',retomar)}
  },[numero,setor,sincronizarLeito,savedAt])
  useEffect(()=>{
    const aplicarPerfil=(ev:Event)=>{
      const d=(ev as CustomEvent<{numero:number;setor:string;perfil:LeitoState['perfilPacienteP6']|null;identificacao:string;concluir:(ok:boolean)=>void}>).detail
      if(!d||d.numero!==numero||d.setor!==setor||typeof d.concluir!=='function')return
      if(somenteLeitura||stateRef.current.nomeCompleto?.trim()!==d.identificacao.trim()){d.concluir(false);return}
      update(atual=>({...atual,perfilPacienteP6:d.perfil||undefined}))
      void confirmarSalvamento(atual=>(atual.perfilPacienteP6?.categoria||'')===(d.perfil?.categoria||'')&&
        (atual.perfilPacienteP6?.ordem||0)===(d.perfil?.ordem||0)).then(d.concluir).catch(()=>d.concluir(false))
    }
    window.addEventListener('uti:perfil-paciente-atualizar',aplicarPerfil)
    return()=>window.removeEventListener('uti:perfil-paciente-atualizar',aplicarPerfil)
  },[numero,setor,somenteLeitura,update,confirmarSalvamento])
  const set = useCallback((patch: Partial<LeitoState>) => update((p) => ({ ...p, ...patch })), [update])

  const salvarArquivoCadastro=async(excluirId?:string)=>{
    if(somenteLeitura||arquivoCadastroSalvando||!stateRef.current.nomeCompleto?.trim()||(!excluirId&&!novoTexto.trim()))return
    const identidade=identidadeCondutas(numero,setor,stateRef.current),textoOriginal=novoTexto
    setArquivoCadastroSalvando(true);setArquivoCadastroAviso('Salvando...')
    try{
      update(prev=>identidadeCondutas(numero,setor,prev)!==identidade?prev:excluirId?{...prev,importacoesOriginaisP6:(prev.importacoesOriginaisP6||[]).filter(item=>item.id!==excluirId)}:guardarTextoCadastro(prev,textoOriginal))
      const ok=await confirmarSalvamento(dados=>identidadeCondutas(numero,setor,dados)===identidade&&(excluirId?!(dados.importacoesOriginaisP6||[]).some(item=>item.id===excluirId):(dados.importacoesOriginaisP6||[]).some(item=>item.texto===textoOriginal)))
      setArquivoCadastroAviso(ok?(excluirId?'Importação original excluída. Os dados aplicados foram mantidos.':'Texto original salvo no banco.'): 'Salvamento ainda não confirmado. Mantenha o texto e tente novamente.')
    }catch{setArquivoCadastroAviso('Não foi possível confirmar o salvamento. Mantenha o texto e tente novamente.')}
    finally{setArquivoCadastroSalvando(false)}
  }
  const iniciarNovoPaciente = async (nomeInformado:string,nascimentoInformado:string,diagnosticoInformado:string) => {
    if(somenteLeitura)return
    const nome = nomeInformado.trim().toLocaleUpperCase('pt-BR')
    const nascimentoBruto = nascimentoInformado.trim()
    const diagnostico = diagnosticoInformado.trim().toLocaleUpperCase('pt-BR')
    if (!nome || (idadeIdentifica ? !idadeValida : (!nascimentoBruto && !novoLido.idade))) return
    const nascimentoMatch = nascimentoBruto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
    const nascimento = nascimentoMatch ? nascimentoMatch[3] + '-' + nascimentoMatch[2] + '-' + nascimentoMatch[1] : nascimentoBruto
    if (nascimento && (!/^\d{4}-\d{2}-\d{2}$/.test(nascimento) || Number.isNaN(Date.parse(nascimento + 'T12:00:00')))) {
      window.alert('Data de nascimento inválida. Use DD/MM/AAAA ou AAAA-MM-DD.')
      return
    }
    if (generationRef.current === null || !readyRef.current) {
      window.alert('Aguarde a conexão com o banco para conferir o leito.')
      return
    }

    const identidade = { nomeCompleto: nome, dataNascimento: nascimento, prontuario: novoLido.prontuario, idade: idadeIdentifica?idadeCadastro:novoLido.idade }
    const outraIdentificacao=(dados:LeitoState)=>identificacaoDivergente(dados,identidade)&&!podeComplementarIdentificacao(dados,identidade)
    const avisoOutroPaciente = 'O leito já tem um prontuário com outra identificação. Use outro leito ou transfira o paciente atual antes de cadastrar.'
    const atual = stateRef.current
    if (outraIdentificacao(atual)) {
      window.alert(avisoOutroPaciente)
      return
    }
    try {
      const resposta = await fetch(rotaSetor('/api/leito?numero=' + numero, setor), { cache:'no-store' })
      if (!resposta.ok) throw Error('Não foi possível conferir o leito no banco.')
      const remoto = await resposta.json()
      if (remoto.dados && outraIdentificacao(remoto.dados)) throw Error(avisoOutroPaciente)
      if (Number(remoto.geracao) !== generationRef.current || Number(remoto.versao || 0) !== versionRef.current) {
        throw Error('O leito mudou no banco. Confira o prontuário atual e tente novamente.')
      }
    } catch (erro) {
      window.alert(erro instanceof Error ? erro.message : 'Não foi possível conferir o leito no banco.')
      return
    }

    const atualizando = Boolean(atual.nomeCompleto?.trim())
    if (!atualizando) {
      let registros = historico
      try {
        const resposta = await fetch(rotaSetor('/api/historico?numero=' + numero, setor), { cache:'no-store' })
        if (resposta.ok) {
          const dados = await resposta.json()
          if (Array.isArray(dados)) registros = dados
        }
      } catch {}
      const duplicado = registros.some(registro =>
        Boolean(registro.nomeCompleto) && !identificacaoDivergente(
          { nomeCompleto: registro.nomeCompleto, dataNascimento: registro.dataNascimento }, identidade
        )
      )
      if (duplicado) {
        window.alert('Já existe um prontuário com esta identificação no histórico. Confira em Consultar histórico.')
        return
      }
    }

    const titulo = atualizando ? 'Atualizar identificação do paciente neste leito?' : 'Confirmar a identificação do paciente neste leito?'
    if (!window.confirm(titulo + '\n\nNome: ' + nome
      + '\nNascimento: ' + (nascimento ? nascimento.split('-').reverse().join('/') : 'Não informado · idade: ' + novoLido.idade)
      + (diagnostico ? '\nDiagnóstico: ' + diagnostico : '')
      + (novoLido.procedencia ? '\nProcedência: ' + novoLido.procedencia : '')
      + '\n\nOs dados já preenchidos no leito serão preservados. Confirme que pertencem a este paciente.')) return

    const antesDeAtualizar = stateRef.current
    if (outraIdentificacao(antesDeAtualizar)) {
      window.alert(avisoOutroPaciente)
      return
    }
    const dataNascimento = nascimento || antesDeAtualizar.dataNascimento
    const hojeData = new Date()
    const nascimentoData = new Date(dataNascimento + 'T12:00:00')
    let idade = Number(idadeIdentifica ? idadeCadastro : novoLido.idade)
    if (!idadeIdentifica && !Number.isNaN(nascimentoData.getTime())) {
      idade = hojeData.getFullYear() - nascimentoData.getFullYear()
      if (hojeData.getMonth() < nascimentoData.getMonth()
        || (hojeData.getMonth() === nascimentoData.getMonth() && hojeData.getDate() < nascimentoData.getDate())) idade--
    }
    const campos: Partial<LeitoState> = {
      nomeCompleto: nome,
      ...(novoLido.nomeMae?{nomeMae:novoLido.nomeMae}:{}),
      ...(novoLido.cartaoSus?{cartaoSus:novoLido.cartaoSus}:{}),
      iniciais: antesDeAtualizar.iniciais || nome.split(/\s+/).slice(0,2).map(parte=>parte[0]).join(''),
      ...(dataNascimento ? { dataNascimento } : {}),
      idade: String(Math.max(0, idade)),
      ...(diagnostico ? { diag: diagnostico } : {}),
      ...(novoLido.admissao && (!antesDeAtualizar.admissaoHospital || novoLido.admissaoExplicita)
        ? { admissaoHospital: novoLido.admissao } : {}),
      ...(novoLido.procedencia ? { procedencia: novoLido.procedencia } : {}),
      ...(novoLido.prontuario ? { prontuario: novoLido.prontuario } : {}),
      ...(novoLido.sexo ? { sexo: novoLido.sexo } : {}),
    }
    update(prev => guardarTextoCadastro({ ...prev, ...campos },novoTexto))
    setHistoricoAviso('SALVANDO IDENTIFICAÇÃO NO BANCO...')
    const confirmado = await confirmarSalvamento(dados =>
      Object.entries(campos).every(([campo,valor]) => dados[campo as keyof LeitoState] === valor)&&(!novoTexto.trim()||(dados.importacoesOriginaisP6||[]).some(item=>item.texto===novoTexto))
    )
    if (!confirmado) {
      setHistoricoErro('A identificação está visível nesta aba e ainda aguarda confirmação no banco.')
      setHistoricoAviso('IDENTIFICAÇÃO PENDENTE DE SALVAMENTO')
      return
    }
    setHistoricoErro('')
    setHistoricoAviso('IDENTIFICAÇÃO SALVA NO BANCO')
    setAcaoPainel(null);setNovoNome('');setNovoNascimento('');setNovaIdade('');setNovoDiagnostico('');setNovoTexto('')
    document.getElementById('leito-' + numero + '-topico-1')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const sugestoesBusca=(()=>{const q=normalizaBusca(buscaTopico.trim());if(!q)return []
    const leitos=Array.from({length:10},(_,i)=>({label:'Leito '+rotuloLeitoP6(setor,i+1),id:'__leito-'+(i+1)})).filter(item=>normalizaBusca(item.label).includes(q))
    const paciente=s.nomeCompleto?.trim()&&normalizaBusca('Paciente '+s.nomeCompleto).includes(q)?[{label:'Paciente '+s.nomeCompleto,id:'__leito-'+numero}]:[]
    const topicos=topicosDoSetorP6(BUSCA_TOPICOS_P6,setor).filter(item=>(item.id!=='condutas-especificas'||Boolean(premium))&&(!item.label.startsWith('Bundle de UTI')||bundleAtivo)&&(item.id!=='10'||setorTemPrescricaoP6(setor))&&correspondePesquisaMedicaP6(item,buscaTopico))
    return [...leitos,...paciente,...topicos].slice(0,8)
  })()
  const abrirResultadoBusca=(item:{label:string;id:string})=>{
    if(abrirOpcaoLeitoP6(numero,setor,item.id)){setSeletorTopicos(false);return}
    setBuscaTopico(item.label)
    setBuscaIndex(0)
    if(item.id.startsWith('__leito-')){const alvo=Number(item.id.slice(9));setSeletorTopicos(false);if(alvo!==numero&&onJump)onJump(alvo);else document.getElementById('leito-'+alvo)?.scrollIntoView({behavior:'smooth',block:'start'});return}
    const el=document.getElementById('leito-'+numero+'-topico-'+item.id) as HTMLDetailsElement|null
    if(!el)return
    setSeletorTopicos(false)
    el.open=true
    window.setTimeout(()=>{el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('ring-2','ring-primary','bg-primary/10');window.setTimeout(()=>el.classList.remove('ring-2','ring-primary','bg-primary/10'),1800)},40)
  }


  useEffect(()=>{
    const editarExportacao=(evento:Event)=>{
      const d=(evento as CustomEvent<{numero:number;setor:string;identidade:string;texto:string;confirmar:boolean;concluir:(ok:boolean)=>void}>).detail
      if(d?.numero!==numero||d.setor!==setor)return
      if(somenteLeitura||typeof d.texto!=='string'||identidadeCondutas(numero,setor,stateRef.current)!==d.identidade){d.concluir(false);return}
      update(atual=>identidadeCondutas(numero,setor,atual)===d.identidade?{...atual,exportarCondutaP6:{texto:d.texto,atualizadoEm:new Date().toISOString()}} as LeitoState:atual)
      if(d.confirmar)void confirmarSalvamento(atual=>identidadeCondutas(numero,setor,atual)===d.identidade&&(atual as LeitoState&{exportarCondutaP6?:{texto:string}}).exportarCondutaP6?.texto===d.texto).then(d.concluir).catch(()=>d.concluir(false))
    }
    window.addEventListener('uti:editar-exportar-conduta',editarExportacao)
    return()=>window.removeEventListener('uti:editar-exportar-conduta',editarExportacao)
  },[numero,setor,update,confirmarSalvamento,somenteLeitura])

  useEffect(()=>{
    const adicionar=(evento:Event)=>{
      const d=(evento as CustomEvent<{numero:number;setor:string;identidade:string;texto:string;data:string;profissional?:string;recebido:()=>void;concluir:(ok:boolean,id:string)=>void}>).detail
      if(d?.numero!==numero||d.setor!==setor)return
      d.recebido()
      if(somenteLeitura||limpandoRef.current||identidadeCondutas(numero,setor,stateRef.current)!==d.identidade||!d.texto.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(d.data)){d.concluir(false,'');return}
      const registro=stateRef.current.evolucoesComparativasP6?.find(e=>e.texto===d.texto&&e.data===d.data&&(e.profissional||'')===(d.profissional||''))||{id:crypto.randomUUID(),texto:d.texto,data:d.data,profissional:d.profissional,salvoEm:new Date().toISOString()}
      update(atual=>identidadeCondutas(numero,setor,atual)===d.identidade?{...atual,evolucoesComparativasP6:[...(atual.evolucoesComparativasP6||[]).filter(e=>e.id!==registro.id),registro]}:atual)
      void confirmarSalvamento(atual=>identidadeCondutas(numero,setor,atual)===d.identidade&&Boolean(atual.evolucoesComparativasP6?.some(e=>e.id===registro.id&&e.texto===registro.texto))).then(ok=>{if(ok)window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:stateRef.current,forcarResumo:true}}));d.concluir(ok,'evolucao-colada:'+registro.id)}).catch(()=>d.concluir(false,''))
    }
    window.addEventListener('uti:adicionar-evolucao-comparativa',adicionar)
    return()=>window.removeEventListener('uti:adicionar-evolucao-comparativa',adicionar)
  },[numero,setor,update,confirmarSalvamento,somenteLeitura])

  useEffect(()=>{
    const editar=(evento:Event)=>{
      const d=(evento as CustomEvent<{numero:number;setor:string;identidade:string;texto:string;textoCompleto?:string;dataEvolucao?:string;alteracoes?:AlteracoesTextoEvolucaoP6;salvar:boolean;somenteTexto?:boolean;baseGerada?:string;profissional:string;recebido?:()=>void;concluir:(ok:boolean,confere?:(dados:LeitoState)=>boolean)=>void}>).detail
      if(d?.numero!==numero||d.setor!==setor)return
      if(somenteLeitura||limpandoRef.current||identidadeCondutas(numero,setor,stateRef.current)!==d.identidade){d.concluir(false);return}
      d.recebido?.()
      const chaveAutor=chaveAutorEvolucaoP6(d.profissional||'')
      const recente=typeof d.textoCompleto==='string'?{id:stateRef.current.evolucoesRecentesP6?.[chaveAutor]?.id||crypto.randomUUID(),texto:d.textoCompleto,data:d.dataEvolucao||plantaoAtual().data,salvoEm:new Date().toISOString(),profissional:d.profissional||'Profissional não informado',baseGerada:d.baseGerada??stateRef.current.evolucoesRecentesP6?.[chaveAutor]?.baseGerada}:null
      const recentes=(atual:LeitoState)=>recente?{...(atual.evolucoesRecentesP6||{}),[chaveAutor]:recente}:atual.evolucoesRecentesP6
      const narrativa=narrativaEvolucaoP6(d.texto)
      const documentoConfirmado=(atual:LeitoState)=>{
        const salvo=atual.evolucoesRecentesP6?.[chaveAutor]
        return identidadeCondutas(numero,setor,atual)===d.identidade&&
          atual.evolucaoRascunhoP6===narrativa&&(!recente||salvo?.texto===recente.texto&&salvo.data===recente.data||
            mudouSoBundleAutomaticoP6(recente,salvo))
      }
      const conferirDocumento=(confere:(dados:LeitoState)=>boolean)=>{
        void confirmarSalvamento(confere).then(ok=>{
          if(ok)window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:stateRef.current,forcarResumo:true}}))
          d.concluir(ok,confere)
        }).catch(()=>d.concluir(false,confere))
      }
      if(!dirtyRef.current&&!sendingRef.current&&readyRef.current&&!d.salvar&&documentoConfirmado(stateRef.current)&&(!d.baseGerada||stateRef.current.evolucoesRecentesP6?.[chaveAutor]?.baseGerada===d.baseGerada)){
        // O estado local pode refletir uma tentativa anterior sem confirmação.
        conferirDocumento(documentoConfirmado)
        return
      }
      if(!d.salvar&&!limpandoRef.current&&document.documentElement.dataset.p6ResumoPausado==='true'){
        // Checkpoint recuperável, sem setState e sem recalcular o painel.
        const agora=Date.now()
        stateRef.current={...stateRef.current,evolucaoRascunhoP6:narrativa,evolucoesRecentesP6:recentes(stateRef.current)} as LeitoState
        dirtyRef.current=true;editSeqRef.current++;rascunhoIsoladoRef.current=true
        saveLeito(numero,stateRef.current,agora,setor)
        try{localStorage.setItem((setor==='UTI'?'uti-painel:pending-':'uti-painel:'+setor+':pending-')+numero,'1');localStorage.setItem((setor==='UTI'?'uti-painel:modified-':'uti-painel:'+setor+':modified-')+numero,String(agora))}catch{}
        conferirDocumento(documentoConfirmado)
        return
      }
      const id=d.salvar?crypto.randomUUID():'',salvoEm=d.salvar?new Date().toISOString():'',data=d.dataEvolucao&&/^\d{4}-\d{2}-\d{2}$/.test(d.dataEvolucao)?d.dataEvolucao:plantaoAtual().data
      update(atual=>{
        if(identidadeCondutas(numero,setor,atual)!==d.identidade)return atual
        const registro=atual as LeitoState&{hdaP6?:string;evolucoesEstruturadasP6?:Array<Record<string,unknown>>}
        const atualizado={...atual,evolucaoRascunhoP6:narrativa}
        return {...atualizado,evolucoesRecentesP6:recentes(atualizado),...(d.salvar?{evolucaoRascunhoP6:narrativa,evolucoesEstruturadasP6:[...(registro.evolucoesEstruturadasP6||[]),{id,data,salvoEm,evolucao:narrativa,textoCompleto:d.textoCompleto,hda:(atualizado as typeof registro).hdaP6||'',exameFisico:'',profissional:d.profissional}]}:{})} as LeitoState
      },true)
      // Conferir apenas este documento e, no salvamento explícito, o id criado.
      conferirDocumento(atual=>documentoConfirmado(atual)&&(!d.salvar||Boolean((atual as LeitoState&{evolucoesEstruturadasP6?:{id?:string;evolucao:string;textoCompleto?:string}[]}).evolucoesEstruturadasP6?.some(x=>x.id===id&&x.evolucao===narrativa&&x.textoCompleto===d.textoCompleto))))
    }
    window.addEventListener('uti:editar-evolucao-completa',editar)
    return()=>window.removeEventListener('uti:editar-evolucao-completa',editar)
  },[numero,setor,hoje,update,confirmarSalvamento,somenteLeitura,sincronizarLeito])
  useEffect(()=>{
    const aplicarMetas=(evento:Event)=>{
      const d=(evento as CustomEvent<{numero:number;setor:string;identidade:string;metas:string[];recebido:()=>void;concluir:(ok:boolean)=>void}>).detail
      if(d?.numero!==numero||d.setor!==setor)return
      d.recebido?.()
      if(somenteLeitura||limpandoRef.current||identidadeCondutas(numero,setor,stateRef.current)!==d.identidade||!Array.isArray(d.metas)){d.concluir(false);return}
      const metas=d.metas.filter(v=>typeof v==='string'&&v.trim()&&v.length<=350).map(v=>v.trim()).slice(0,12)
      const chave=(v:string)=>v.trim().toLocaleUpperCase('pt-BR')
      if(!metas.length){d.concluir(false);return}
      update(atual=>identidadeCondutas(numero,setor,atual)!==d.identidade?atual:{...atual,metas:Array.from(new Map([...(atual.metas||[]).filter(Boolean),...metas].map(v=>[chave(v),v])).values())})
      window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:stateRef.current,forcarResumo:true}}))
      void confirmarSalvamento(atual=>identidadeCondutas(numero,setor,atual)===d.identidade&&metas.every(m=>(atual.metas||[]).some(v=>chave(v)===chave(m)))).then(d.concluir).catch(()=>d.concluir(false))
    }
    window.addEventListener('uti:aplicar-metas-ia-p6',aplicarMetas)
    return()=>window.removeEventListener('uti:aplicar-metas-ia-p6',aplicarMetas)
  },[numero,setor,somenteLeitura,update,confirmarSalvamento])
  useEffect(()=>{
    const salvarDiscussao=(evento:Event)=>{
      const d=(evento as CustomEvent<{numero:number;setor:string;identidade:string;texto:string;concluir:(ok:boolean)=>void}>).detail
      if(d?.numero!==numero||d.setor!==setor)return
      if(somenteLeitura||!d.texto?.trim()||identidadeCondutas(numero,setor,stateRef.current)!==d.identidade){d.concluir?.(false);return}
      const id=crypto.randomUUID(),dataHora=new Date().toISOString()
      update(atual=>identidadeCondutas(numero,setor,atual)!==d.identidade?atual:{...atual,discussoesIAP6:[...(atual.discussoesIAP6||[]),{id,dataHora,texto:d.texto,origem:'chatgpt' as const}]})
      void confirmarSalvamento(atual=>identidadeCondutas(numero,setor,atual)===d.identidade&&Boolean(atual.discussoesIAP6?.some(item=>item.id===id&&item.texto===d.texto))).then(ok=>d.concluir?.(ok)).catch(()=>d.concluir?.(false))
    }
    window.addEventListener('uti:salvar-discussao-evolucao',salvarDiscussao)
    return()=>window.removeEventListener('uti:salvar-discussao-evolucao',salvarDiscussao)
  },[numero,setor,update,confirmarSalvamento,somenteLeitura])

  useEffect(()=>{
    const ler=(event:Event)=>{
      const d=(event as CustomEvent<{numero:number;setor:string;receber:(dados:LeitoState)=>void}>).detail
      if(d?.numero===numero&&d.setor===setor)d.receber?.(stateRef.current)
    }
    let ativo=true
    const prepararGeracao=(event:Event)=>{
      const d=(event as CustomEvent<PedidoDadosGeracaoP6>).detail
      if(d?.numero!==numero||d.setor!==setor)return
      d.recebido()
      const mesmoPaciente=()=>ativo&&identidadeCondutas(numero,setor,stateRef.current)===d.identidade
      if(!mesmoPaciente()){d.concluir(undefined,'O paciente deste leito mudou. Reabra a evolução antes de gerar.');return}
      try{
        window.dispatchEvent(new CustomEvent('uti:flush-condutas-paciente',{detail:{identidade:d.identidade}}))
        sincronizarCamposTexto()
        if(!mesmoPaciente()){d.concluir(undefined,'O paciente deste leito mudou. Reabra a evolução antes de gerar.');return}
        d.concluir(stateRef.current)
      }catch{d.concluir(stateRef.current)}
    }
    const salvar=(event:Event)=>{
      const d=(event as CustomEvent<EdicaoEvolucaoDiaria>).detail
      if(d?.numero!==numero||d.setor!==setor)return
      const proximo=aplicarEvolucaoDiaria(stateRef.current,numero,setor,d)
      if(somenteLeitura||proximo===stateRef.current){d.concluir?.(false);return}
      update(atual=>aplicarEvolucaoDiaria(atual,numero,setor,d))
      if(d.confirmar)void confirmarSalvamento(atual=>identidadeCondutas(numero,setor,atual)===d.identidade&&atual.evolucaoDiariaP6?.atualizadoEm===d.registro.atualizadoEm&&atual.evolucaoDiariaP6?.texto===d.registro.texto).then(ok=>d.concluir?.(ok)).catch(()=>d.concluir?.(false))
      else d.concluir?.(true)
    }
    window.addEventListener('uti:ler-leito-evolucao-diaria',ler)
    window.addEventListener('uti:preparar-geracao-evolucao',prepararGeracao)
    window.addEventListener('uti:salvar-evolucao-diaria',salvar)
    return()=>{ativo=false;window.removeEventListener('uti:preparar-geracao-evolucao',prepararGeracao);window.removeEventListener('uti:ler-leito-evolucao-diaria',ler);window.removeEventListener('uti:salvar-evolucao-diaria',salvar)}
  },[numero,setor,update,confirmarSalvamento,somenteLeitura])

  useEffect(() => {
    const receberCondutas = (event: Event) => {
      const detalhe = (event as CustomEvent<{ numero: number; setor:string; identidade:string; condutas: string[] }>).detail
      if (somenteLeitura||detalhe?.numero !== numero || detalhe.setor!==setor || detalhe.identidade!==identidadeCondutas(numero,setor,stateRef.current) || !Array.isArray(detalhe.condutas)) return
      update((anterior) => ({ ...anterior, condutas: detalhe.condutas,condutasAtualizadasEmP6:new Date().toISOString() }))
      if(document.documentElement.dataset.p6ResumoPausado==='true')void sincronizarLeito()
    }
    window.addEventListener('uti:condutas-popup', receberCondutas)
    return () => window.removeEventListener('uti:condutas-popup', receberCondutas)
  }, [numero, setor, update,somenteLeitura,sincronizarLeito])

  useEffect(()=>{
    const editarCampo=(event:Event)=>{
      const detalhe=(event as CustomEvent<{numero:number;chave:keyof LeitoState;valor:unknown}>).detail
      if(detalhe?.numero!==numero||!detalhe.chave)return
      if(detalhe.chave==='prescManual'&&Array.isArray(detalhe.valor)){
        update(anterior=>atualizarPrescricaoManual(anterior,detalhe.valor as string[]))
        return
      }
      update(anterior=>({...anterior,[detalhe.chave]:detalhe.valor}))
    }
    window.addEventListener('uti:guia-editar-leito',editarCampo)
    return()=>window.removeEventListener('uti:guia-editar-leito',editarCampo)
  },[numero,update])

  useEffect(()=>{
    const editarComponenteOriginal=(ev:Event)=>{
      const detalhe=(ev as CustomEvent<{numero:number;transformar:(s:LeitoState)=>LeitoState}>).detail;
      if(detalhe?.numero!==numero||typeof detalhe.transformar!=='function')return;
      update(detalhe.transformar);
    };
    window.addEventListener('uti:guia-atualizar-leito',editarComponenteOriginal);
    return()=>window.removeEventListener('uti:guia-atualizar-leito',editarComponenteOriginal);
  },[numero,update])

  useEffect(()=>{
    const agir=(ev:Event)=>{
      const d=(ev as CustomEvent<{numero:number;setor:string;identidade:string;acao:AcaoProblemaAtivoP6}>).detail
      if(!d||d.numero!==numero||d.setor!==setor||somenteLeitura||!d.acao||!d.identidade)return
      update(st=>d.identidade===identidadeCondutas(numero,setor,st)?aplicarAcaoProblemaP6(st,setor,d.acao):st)
    }
    window.addEventListener('uti:problema-ativo',agir)
    return()=>window.removeEventListener('uti:problema-ativo',agir)
  },[numero,setor,somenteLeitura,update])
  useEffect(()=>{const alternar=(ev:Event)=>{const d=(ev as CustomEvent<{numero:number;setor:string;identidade:string}>).detail;if(!d||d.numero!==numero||d.setor!==setor||somenteLeitura||d.identidade!==identidadeCondutas(numero,setor,stateRef.current))return;update(st=>alternarControlesSemAlteracoes(st,hoje))};window.addEventListener('uti:controles-sem-alteracoes',alternar);return()=>window.removeEventListener('uti:controles-sem-alteracoes',alternar)},[numero,setor,hoje,somenteLeitura,update])
  useEffect(()=>{const alterar=(ev:Event)=>{const d=(ev as CustomEvent<EventoEliminacoesP6>).detail;if(!d||somenteLeitura||d.setor!==setor||d.numero!==numero||d.identidade!==identidadeCondutas(numero,setor,stateRef.current))return;update(st=>aplicarEventoEliminacoesP6(st,d,numero,setor))};window.addEventListener('uti:funcoes-eliminacoes',alterar);return()=>window.removeEventListener('uti:funcoes-eliminacoes',alterar)},[numero,setor,somenteLeitura,update])
  useEffect(()=>{const confirmar=(ev:Event)=>{const d=(ev as CustomEvent<{numero:number;nome:string;data:string}>).detail;if(!d||d.numero!==numero||!d.data)return;update(st=>({...st,culturas:{...st.culturas,[d.nome]:{...(st.culturas[d.nome]||{on:true,detalhe:'',data:''}),on:true,data:d.data,coletaConfirmada:true}},p6Pendencias:(st.p6Pendencias||[]).map(p=>p.id==='cultura:'+d.nome?{...p,nome:('AGUARDA RESULTADO DE '+d.nome).toLocaleUpperCase('pt-BR')}:p)}))};window.addEventListener('uti:confirmar-coleta',confirmar);return()=>window.removeEventListener('uti:confirmar-coleta',confirmar)},[numero,update])
  useEffect(()=>{const resolver=(ev:Event)=>{const d=(ev as CustomEvent<{numero:number;id:string;texto:string;tipo:string;data:string;especialidade:string}>).detail;if(!d||d.numero!==numero)return;update(st=>{const next={...st,p6Pendencias:(st.p6Pendencias||[]).map(p=>p.id===d.id?{...p,status:'Concluída',detalhe:d.texto}:p),pendencias:d.id.startsWith('legado:')?{...st.pendencias,[d.id.slice(7)]:false}:st.pendencias};if(d.tipo==='imagem')next.examesImagem=(st.examesImagem||[]).map(ex=>('imagem:'+ex.id===d.id)?{...ex,laudo:d.texto}:ex);if(d.tipo==='especialista'&&d.especialidade){next.avaliacaoPreviaEspecialistas={...st.avaliacaoPreviaEspecialistas,[d.especialidade]:true};next.avaliacaoPreviaDetalhes={...st.avaliacaoPreviaDetalhes,[d.especialidade]:{data:d.data,conduta:d.texto}}}if(d.tipo==='cultura'&&d.especialidade&&st.culturas?.[d.especialidade])next.culturas={...st.culturas,[d.especialidade]:{...st.culturas[d.especialidade],on:true,data:d.data,detalhe:d.texto}};return next})};window.addEventListener('uti:resolver-pendencia',resolver);return()=>window.removeEventListener('uti:resolver-pendencia',resolver)},[numero,update])
  const listarHistorico=async()=>{
    // Consultar prontuários arquivados é somente leitura: jamais bloquear
    // por uma edição pendente no leito nem tentar salvar antes da consulta.
    const r=await fetch(rotaSetor('/api/historico?numero='+numero,setor),{cache:'no-store'})
    if(!r.ok){
      const corpo=await r.json().catch(()=>({}))
      throw Error(corpo?.error||'Histórico indisponível ('+r.status+')')
    }
    const registros=await r.json()
    if(!Array.isArray(registros))throw Error('Resposta inválida ao consultar histórico')
    setHistorico(registros)
    setHistoricoId(anterior=>registros.some(item=>item.id===anterior)?anterior:'')
    setHistoricoErro('')
  }
  const consultarHistorico=async()=>{
    const painel=document.getElementById(bodyId)?.querySelector<HTMLDetailsElement>('[data-p6-historico-pacientes]')
    if(painel)painel.open=true
    setHistoricoCarregando(true);setHistoricoErro('')
    try{await listarHistorico();painel?.scrollIntoView({behavior:'smooth',block:'nearest'})}
    catch(e){setHistoricoErro(e instanceof Error?e.message:'Histórico indisponível')}
    finally{setHistoricoCarregando(false)}
  }
  const confirmarSaps=async(acao:'salvar'|'limpar')=>{
    if(somenteLeitura)return false
    const dados=stateRef.current
    if(!sapsRequerJustificativa(dados,setor))return true
    const escolha=await perguntarSaps(numero,profissional,acao)
    if(escolha.tipo==='abrir'){abrirSapsDoLeito(numero);return false}
    if(escolha.tipo==='cancelar'||identidadeSaps(dados)!==identidadeSaps(stateRef.current))return false
    adicionarJustificativa(escolha.registro)
    if(acao==='limpar'&&!(await confirmarSalvamento(atual=>atual.saps3Justificativas?.some(j=>j.id===escolha.registro.id)===true))){
      setHistoricoErro('A justificativa ainda não foi confirmada no banco. O leito foi preservado.')
      setLimpezaAviso('Não foi possível confirmar a justificativa no banco. Aguarde a conexão e tente novamente.')
      return false
    }
    return true
  }
  const arquivar=async()=>{
    if(somenteLeitura)return
    setHistoricoErro('');setHistoricoAviso('')
    if(!s.nomeCompleto?.trim()){setHistoricoErro('Informe o nome completo antes de salvar.');return}
    if(idadeIdentifica && !/^\d{1,3}$/.test(s.idade?.trim()||'')){setHistoricoErro('Informe a idade em anos antes de salvar.');return}
    setArquivando(true)
    try{
      if(!(await confirmarSaps('salvar')))return
      if(!(await confirmarLeitoNoBanco()))
        throw Error('A alteração mais recente ainda não foi confirmada no Supabase')
      const r=await fetch(rotaSetor('/api/historico',setor),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({numero,dados:stateRef.current,hospital,data_plantao:hoje,turno})})
      if(!r.ok){const body=await r.json().catch(()=>({}));throw Error(body?.error||'Não foi possível salvar no histórico')}
      await listarHistorico()
      setHistoricoAviso('PRONTUÁRIO SALVO NO HISTÓRICO DO BANCO')
    }catch(e){setHistoricoErro(e instanceof Error?e.message:'Falha ao arquivar')}
    finally{setArquivando(false)}
  }
  const recuperar=async()=>{
    if(somenteLeitura)return
    if(!historicoId)return
    setHistoricoErro('')
    try{
      // A leitura do histórico não depende do salvamento do paciente atual.
      const r=await fetch(rotaSetor('/api/historico?numero='+numero+'&id='+encodeURIComponent(historicoId)+(historicoVersaoFixa?'&versao=1':''),setor),{cache:'no-store'})
      if(!r.ok){
        const body=await r.json().catch(()=>({}))
        throw Error(body?.error||'Não foi possível recuperar paciente ('+r.status+')')
      }
      const data=await r.json()
      if(!data?.dados || typeof data.dados!=='object' || Array.isArray(data.dados))
        throw Error('Prontuário recuperado sem dados válidos. Nenhuma alteração realizada.')
      const recuperado=normalizarLeito(data.dados as Partial<LeitoState>)
      const paciente=recuperado.nomeCompleto?.trim()||'o prontuário selecionado'
      // Dupla confirmação explícita. Cancelar qualquer etapa preserva o leito.
      if(!window.confirm('CONFIRMAR RECUPERAÇÃO\\n\\nDeseja recuperar '+paciente+(historicoVersaoFixa?' — versão arquivada selecionada':' — dados mais recentes disponíveis')+' no leito '+rotuloLeitoP6(setor,numero)+'?'))return
      if(!window.confirm('ATENÇÃO: DESCARTAR MUDANÇAS ATUAIS?\\n\\nAo continuar, o conteúdo exibido neste leito será substituído pelo prontuário recuperado. As alterações atuais não salvas serão descartadas.\\n\\nConfirmar substituição?'))return
      // Uma única atualização; o autosave normal confirmará o novo estado no banco.
      // Não alterar nem apagar o registro original da tabela de histórico.
      sincronizarCamposTexto()
      if(sendingRef.current||limpandoRef.current||!readyRef.current)throw Error('Aguarde a sincronização atual do leito e toque em Recuperar novamente.')
      const destino=await fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store'})
      if(!destino.ok)throw Error('Não foi possível conferir o leito de destino ('+destino.status+').')
      const remoto=await destino.json()
      if(leitoOcupado(remoto.dados)&&mudouPaciente(recuperado,remoto.dados))throw Error('O leito está ocupado por outro paciente. Escolha um leito livre para recuperar o prontuário.')
      if(sendingRef.current||limpandoRef.current||Number(remoto.versao)!==versionRef.current||Number(remoto.geracao)!==generationRef.current)throw Error('O leito está sendo atualizado. Confira o destino e tente novamente.')
      ultimoErroGravacao.current=''
      recuperarSubstituindoRef.current=true
      update(()=>recuperado,true)
      setHistoricoAviso('RECUPERAÇÃO CONFIRMADA — SALVANDO NO SUPABASE...')
      const gravado=await sincronizarLeito()
      if(gravado){
        const resposta=await fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store'})
        const banco=resposta.ok?await resposta.json():null
        // O nonce autoriza a escrita das condutas e muda a cada gravação.
        // Compare todos os campos clínicos, inclusive a lista completa de condutas.
        const conteudoClinico=(dados:LeitoState)=>{
          const copia={...dados} as LeitoState & {_edicaoCondutasP6?:unknown}
          delete copia._edicaoCondutasP6
          return copia
        }
        if(banco?.dados && mesmoConteudo(conteudoClinico(normalizarLeito(banco.dados)),conteudoClinico(recuperado))){
          setHistoricoAviso('PACIENTE RECUPERADO E CONFIRMADO NO BANCO')
          return
        }
      }
      setHistoricoAviso('RECUPERAÇÃO VISÍVEL NESTA ABA, MAS NÃO CONFIRMADA NO BANCO')
      setHistoricoErro(ultimoErroGravacao.current || 'O conteúdo lido do banco ainda não corresponde ao prontuário recuperado. Mantenha esta aba aberta. O histórico foi preservado.')
    }catch(e){setHistoricoErro(e instanceof Error?e.message:'Falha ao recuperar')}
  }

  const auto = useMemo(()=>computeAutoProblems(s),[s])
  const ativos = PROBLEMAS.filter((p) => isProblemaAtivo(s, p.k, auto) && !s.probResolvido[p.k]).length
  const sangramento = isProblemaAtivo(s, 'sangramento', auto) && !s.probResolvido.sangramento
  const nomeCabecalho=s.nomeCompleto?.trim()||''
  const hdCabecalho=(s.diag||'').split(/[\n;|]+/)[0].replace(/^\s*(?:\d+[.)-]|[-•])\s*/,'').trim()
  const idadeInformada=(s.idade||'').trim()
  const idadeCabecalho=idadeInformada
    ? (/anos?\b/i.test(idadeInformada)?idadeInformada:idadeInformada+' anos')
    : (()=>{
        const nascimento=s.dataNascimento||''
        if(!/^\d{4}-\d{2}-\d{2}$/.test(nascimento)||!/^\d{4}-\d{2}-\d{2}$/.test(hoje))return ''
        const [ano,mes,dia]=nascimento.split('-').map(Number)
        const [anoHoje,mesHoje,diaHoje]=hoje.split('-').map(Number)
        const idade=anoHoje-ano-((mesHoje<mes||(mesHoje===mes&&diaHoje<dia))?1:0)
        return idade>=0&&idade<=130?idade+' anos':''
      })()
  const comorbidadesCabecalho=(s.antecedentes||'').trim()
  const alergiasCabecalho=(s.alergias||'').trim()
  const label = `LEITO ${rotuloLeitoP6(setor,numero)}${s.nomeCompleto?.trim() ? ' — ' + s.nomeCompleto.trim() : ''}`
  const saps3Pontos=pontuacaoSaps3(s)
  const sapsCadastroIniciado=Boolean(s.nomeCompleto?.trim()||s.iniciais?.trim()||s.prontuario?.trim()||s.diag?.trim()||s.admissaoHospital?.trim()||s.fc?.trim()||s.pa?.trim()||s.temp?.trim())
  const sapsPendente=sapsCadastroIniciado&&saps3Pontos===null
  const mortalidadeSaps3=saps3Pontos===null?null:(100/(1+Math.exp(-(-20.9447434+Math.log(saps3Pontos+1)*4.894223)))).toFixed(1).replace('.',',')
  const bodyId = `leito-body-${numero}`
  const [editorIdentificacao,setEditorIdentificacao]=useState<{identidade:string;base:LeitoState;escala:number}|null>(null)
  const [prescricaoResumoAberta,setPrescricaoResumoAberta]=useState(false)
  const [janelas,setJanelas]=useState<Record<string,{identidade:string;escala:number;alvo?:HTMLElement;origemResumo?:boolean}>>({})
  const identidadeAtualEditor=identidadeCondutas(numero,setor,s)
  useEffect(()=>{setJanelas({});setPrescricaoResumoAberta(false)},[identidadeAtualEditor])
  useEffect(()=>{const trocar=(event:Event)=>{const d=(event as CustomEvent<{numero:number;setor:string}>).detail;if(!d||d.setor!==setor||d.numero===numero||(!Object.keys(janelas).length&&!editorIdentificacao&&!prescricaoResumoAberta))return;window.dispatchEvent(new CustomEvent('uti:flush-condutas-paciente',{detail:{identidade:identidadeCondutas(numero,setor,stateRef.current)}}));sincronizarCamposTexto();if(dirtyRef.current)void sincronizarLeito();setJanelas({});setEditorIdentificacao(null);setPrescricaoResumoAberta(false)};window.addEventListener('uti:trocar-leito-resumo',trocar);return()=>window.removeEventListener('uti:trocar-leito-resumo',trocar)},[numero,setor,janelas,editorIdentificacao,prescricaoResumoAberta])
  useEffect(()=>{const fechar=(event:Event)=>{const d=(event as CustomEvent<{numero:number;setor:string}>).detail;if(d?.numero!==numero||d.setor!==setor)return;window.dispatchEvent(new CustomEvent('uti:flush-condutas-paciente',{detail:{identidade:identidadeCondutas(numero,setor,stateRef.current)}}));sincronizarCamposTexto();if(dirtyRef.current)void sincronizarLeito();setJanelas(v=>Object.fromEntries(Object.entries(v).filter(([,j])=>!j.alvo)))};window.addEventListener('uti:fechar-editores-bundle',fechar);return()=>window.removeEventListener('uti:fechar-editores-bundle',fechar)},[numero,setor])
  useEffect(()=>{const abrir=(event:Event)=>{const d=(event as CustomEvent<{numero:number;setor:string;topico:string;identidade:string;escala?:number;alvo?:HTMLElement}>).detail;if(d?.numero!==numero||d.setor!==setor||d.identidade!==identidadeCondutas(numero,setor,stateRef.current)||somenteLeitura||![...ITENS_BUNDLE.map(([id])=>id),'7','8','13','12','10','culturas','11','17','14','suportes'].includes(d.topico))return;if(d.topico==='10'&&!d.alvo){setPrescricaoResumoAberta(true);return}const escala=Math.min(1.5,Math.max(.3,(d.escala||100)/100));if(d.alvo?.isConnected){const alvo=d.alvo;window.dispatchEvent(new CustomEvent('uti:flush-condutas-paciente',{detail:{identidade:d.identidade}}));sincronizarCamposTexto();if(dirtyRef.current)void sincronizarLeito();setJanelas(v=>{const fechar=v[d.topico]?.alvo===alvo;const outras=Object.fromEntries(Object.entries(v).filter(([k,j])=>!j.alvo&&k!==d.topico));return fechar?outras:{...outras,[d.topico]:{identidade:d.identidade,escala,alvo}}})}else setJanelas(v=>({...v,[d.topico]:{identidade:d.identidade,escala,origemResumo:true}}))};window.addEventListener('uti:editar-card-resumo',abrir);return()=>window.removeEventListener('uti:editar-card-resumo',abrir)},[numero,setor,somenteLeitura,premium])
  useEffect(()=>{
    const abrir=(event:Event)=>{
      const d=(event as CustomEvent<{numero:number;setor:string;identidade:string;escala?:number}>).detail
      if(d?.numero!==numero||d.setor!==setor||somenteLeitura||limpandoRef.current||d.identidade!==identidadeCondutas(numero,setor,stateRef.current))return
      setEditorIdentificacao({identidade:d.identidade,base:stateRef.current,escala:Math.min(1.5,Math.max(.3,(d.escala||65)/100))})
    }
    window.addEventListener('uti:editar-identificacao-resumo',abrir)
    return()=>window.removeEventListener('uti:editar-identificacao-resumo',abrir)
  },[numero,setor,somenteLeitura])
  useEffect(()=>{setEditorIdentificacao(v=>v&&v.identidade!==identidadeAtualEditor?null:v)},[identidadeAtualEditor])
  const sectionProps = useMemo(()=>({s,set,update,confirmarSalvamento,hoje,numero,hospital,profissional,bundleAtivo,setor,premium}),[s,set,update,confirmarSalvamento,hoje,numero,hospital,profissional,bundleAtivo,setor,premium])
  const alterarGrupoBundle=useCallback((v:boolean)=>setGrupoMobile(v?'bundle':null),[])
  const abrirJanelaClinica=(topico:'10'|'11')=>{
    if(somenteLeitura||limpandoRef.current)return
    const raiz=rootRef.current
    const escala=raiz&&raiz.offsetWidth?raiz.getBoundingClientRect().width/raiz.offsetWidth:.65
    setJanelas(v=>({...v,[topico]:{identidade:identidadeCondutas(numero,setor,stateRef.current),escala:Math.min(1.5,Math.max(.3,escala))}}))
  }
  const prescricaoEstavel=useMemo(()=> <Prescricao {...sectionProps}/>,[sectionProps])
  // Manter o editor e o rascunho quando só muda a navegação do painel.
  const editorDocumentos=useMemo(()=>{
    const leitosFisicos=leitosDocumentos?Object.fromEntries(Object.entries(leitosDocumentos)
      .map(([n,dados])=>[numeroFisicoLeito(setor,Number(n)),dados])):undefined
    return <DocumentosProntuarioP6 setor={setor} leitosDocumentos={leitosFisicos}
      s={s} update={update} confirmarSalvamento={confirmarSalvamento}
      numero={numeroFisicoLeito(setor,numero)} hoje={hoje} hospital={hospital} profissional={profissional}/>
  },[leitosDocumentos,setor,s,update,confirmarSalvamento,numero,hoje,hospital,profissional])
  const opcoesVisitadas=useRef(false);if(open||prescricaoResumoAberta)opcoesVisitadas.current=true
  const editorPrescricao=<div data-p6-editor-opcao="prescricao">{setor==='Pediatria'&&<><AtalhoErrorBoundary inline nome="Prescrição" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el)el.open=false}}><PediatriaDose s={s} update={update} readonly={somenteLeitura}/></AtalhoErrorBoundary><AtalhoErrorBoundary inline nome="Prescrição" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el)el.open=false}}><PediatriaSalina3 s={s} update={update} readonly={somenteLeitura}/></AtalhoErrorBoundary><AtalhoErrorBoundary inline nome="Prescrição" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el)el.open=false}}><PediatriaInfusoes s={s}/></AtalhoErrorBoundary></>}<AtalhoErrorBoundary inline nome="Prescrição" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el)el.open=false}}>{prescricaoEstavel}</AtalhoErrorBoundary></div>
  const editorEvolucao=<div data-p6-editor-opcao="evolucao" className="p6-evolucao-opcoes-completa"><EvolucaoCompletaResumo s={s} numero={numero} setor={setor} profissional={profissional} hospital={hospital} somenteLeitura={somenteLeitura}/></div>
  const vincularFerramentas=useCallback((painel:HTMLDivElement|null)=>{
    if(!painel)return
    const recolherOutras=(evento:Event)=>{
      const ficha=evento.target
      if(!(ficha instanceof HTMLDetailsElement)||!ficha.open||ficha.parentElement!==painel)return
      for(const outra of painel.children){
        if(outra!==ficha&&outra instanceof HTMLDetailsElement)outra.open=false
      }
    }
    painel.addEventListener('toggle',recolherOutras,true)
    return ()=>painel.removeEventListener('toggle',recolherOutras,true)
  },[])
  const editorFerramentas=<div className="p6-ferramentas-clinicas p6-ferramentas-opcoes" data-expandido="true" ref={vincularFerramentas}>          <EscoresDoLeito onAbrirGrupo={()=>setGrupoMobile('ferramentas')} dados={s} update={update} confirmarSalvamento={confirmarSalvamento} somenteLeitura={somenteLeitura} key={s.prontuario+'|'+s.nomeCompleto+'|'+s.dataNascimento+'|'+s.admissaoHospital} contexto={[s.diag,s.diagSecundaria,(s as LeitoState&{hdaP6?:string}).hdaP6].filter(Boolean).join('\n')} numero={numero} setor={setor} posicao={218} sapsPendente={sapsPendente} fichaSaps={setor!=='Enfermaria'&&setor!=='Pediatria'&&<details data-topico-leito="true" id={`leito-${numero}-topico-saps3`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><ChartNoAxesColumn aria-hidden="true" size={18} color="#0891b2" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">SAPS 3</span></span></summary><div className="px-3 pb-3"><AtalhoErrorBoundary inline nome="SAPS 3" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-saps3') as HTMLDetailsElement|null;if(el)el.open=false}}><Saps3 s={s} set={set}/></AtalhoErrorBoundary></div></details>}/>

          {premium&&<details data-topico-leito="true" data-posicao-topico="219" data-mobile-grupo="ferramentas" data-faixa-topico="false" style={{'--posicao-topico':219} as CSSProperties} id={`leito-${numero}-topico-condutas-especificas`} onToggle={e=>{if(e.target===e.currentTarget){setCondutasEspecificasAberta(e.currentTarget.open);if(e.currentTarget.open)setGrupoMobile('ferramentas')}}} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background">
            <summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><ClipboardCheck aria-hidden="true" size={18} className="mr-2 inline-block shrink-0 text-blue-600"/><span className="p6-topic-label">Condutas específicas</span></span><ChevronDown size={16} aria-hidden="true" className="p6-ferramenta-seta shrink-0"/></summary>
            {condutasEspecificasAberta&&<AtalhoErrorBoundary inline nome="Condutas específicas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-condutas-especificas') as HTMLDetailsElement|null;if(el)el.open=false}}><CondutasEspecificas key={identidadeAtualEditor} idade={s.idade} setor={setor} s={s}/></AtalhoErrorBoundary>}
          </details>}
          {premium&&setor!=='Pediatria'&&s.idadeUnidadePediatria!=='meses'&&!(parseInt(idadeCabecalho,10)<18)&&
            <details data-topico-leito="true" data-posicao-topico="220" data-mobile-grupo="ferramentas" data-faixa-topico="false" style={{'--posicao-topico':220} as CSSProperties}
              id={`leito-${numero}-topico-fluxos-clinicos`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"
              onToggle={e=>{if(e.target===e.currentTarget){setFluxosAbertos(e.currentTarget.open);if(e.currentTarget.open)setGrupoMobile('ferramentas')}}}>
              <summary className="cursor-pointer px-3 py-3 text-base font-semibold">
                <span className="p6-topic-topline">
                  <span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span>
                  <GitFork aria-hidden="true" size={18} className="mr-2 inline-block shrink-0 text-blue-600"/>
                  <span className="p6-topic-label">Fluxos clínicos</span>
                </span>
                <ChevronDown size={16} aria-hidden="true" className="p6-ferramenta-seta shrink-0"/>
              </summary>
              {fluxosAbertos&&<AtalhoErrorBoundary inline nome="Fluxos clínicos" key={identidadeAtualEditor} onClose={()=>{
                const el=document.getElementById('leito-'+numero+'-topico-fluxos-clinicos') as HTMLDetailsElement|null
                if(el)el.open=false
              }}><FluxosClinicosP6/></AtalhoErrorBoundary>}
            </details>}
</div>
  const procAmanha = procedimentoAmanha(s, hoje)
  const trocaAtb = atbsFinalizando(s, hoje).length > 0

  // A identificação permanece no card central ao abrir ou recolher os painéis.
  const destinoCabecalho:HTMLElement|null=null
  const cabecalhoNaLateral=Boolean(destinoCabecalho&&open)
  const cabecalhoPaciente=cabecalhoNaLateral?<CabecalhoPacienteLateral nome={nomeCabecalho||s.iniciais||'Leito livre'} idade={idadeCabecalho} diagnostico={hdCabecalho} perfil={perfilResumo} temPaciente={Boolean(s.nomeCompleto?.trim())} somenteLeitura={somenteLeitura} naoSalvo={syncStatus==='erro'} bodyId={bodyId} onRecolher={toggle} onPerfil={()=>onPerfilEditar?.(numero)} aviso={onAvisoGlicemia?<AvisoGlicemicoLeito s={s} numero={numero} onAbrir={()=>onAvisoGlicemia(numero)}/>:undefined}/>: (
      <h2 className={cn('p6-leito-heading relative flex w-full items-center gap-1.5',cabecalhoNaLateral?'p-0':'p-1.5',open&&'p6-leito-heading-active')}>
        <button type="button" aria-expanded={open} data-p6-cabecalho-leito aria-controls={bodyId}
          onClick={event=>{
            event.currentTarget.focus({preventScroll:true})
            if((event.target as HTMLElement).closest('[data-leito-numero]')){
              if(onJump)onJump(numero);else toggle()
              return
            }
            toggle()
          }}
          className={cn('p6-cabecalho-compacto grid min-h-[58px] min-w-0 flex-1 items-center gap-2 py-2 text-left transition-colors',cabecalhoNaLateral?'grid-cols-[minmax(0,1fr)_auto] bg-transparent px-0':'grid-cols-[auto_minmax(0,1fr)_auto] rounded-lg px-2',!cabecalhoNaLateral&&(open?'bg-primary/10':'bg-white'))}
          aria-label={open?'Recolher '+label:'Abrir '+label}>
          {!cabecalhoNaLateral&&<span data-leito-numero="true" className="flex w-9 shrink-0 items-center justify-center text-2xl font-black tabular-nums text-blue-700 sm:w-11 sm:text-3xl" aria-hidden="true">{rotuloLeitoP6(setor,numero)}</span>}
          <span className="flex min-w-0 flex-col items-start justify-center gap-0.5 text-left">
            <span className="w-full break-words text-left text-sm font-extrabold leading-tight tracking-wide sm:text-base" title={nomeCabecalho}>{nomeCabecalho||s.iniciais||'Leito livre'}</span>
            {idadeCabecalho&&<span className="w-full text-left text-[11px] font-semibold leading-tight sm:text-xs">{idadeCabecalho}</span>}
            {hdCabecalho&&<span className="w-full truncate text-left text-[10px] font-normal leading-tight text-slate-600 sm:text-[11px]" title={'Hipótese diagnóstica: '+s.diag}>HD: {hdCabecalho}</span>}
            {syncStatus==='erro'&&<span className="text-[9px] font-bold text-red-700">NÃO SALVO</span>}
          </span>
          <ChevronDown className={cn('size-4 shrink-0 text-blue-700 transition-transform',open&&'rotate-180')} aria-hidden="true"/>
        </button>
        <div className="p6-perfil-aviso flex shrink-0 flex-col items-center gap-1">{s.nomeCompleto?.trim()&&(perfilResumo?
          <button type="button" disabled={somenteLeitura} onClick={()=>onPerfilEditar?.(numero)}
            aria-label={'Editar perfil do paciente: '+perfilResumo.rotulo+(perfilResumo.ordemGrupo?' '+perfilResumo.ordemGrupo:' · ordem pendente')}
            title={perfilResumo.rotulo+(perfilResumo.ordemGrupo?' · prioridade geral '+perfilResumo.ordemGeral:' · ordem pendente; clique para definir')}
            className="p6-perfil-paciente-botao flex shrink-0 flex-col items-center justify-center rounded-lg border-2 px-1 py-0.5 font-extrabold shadow-sm disabled:opacity-75"
            style={{borderColor:perfilResumo.categoria==='instavel'?'#b91c1c':perfilResumo.categoria==='observacao'?'#eab308':'#16a34a',backgroundColor:perfilResumo.categoria==='instavel'?'#ef4444':perfilResumo.categoria==='observacao'?'#facc15':'#22c55e',color:'#111827'}}>
            <span className="text-base font-black leading-none tabular-nums sm:text-xl">{perfilResumo.ordemGeral??'—'}</span>
            <span className="max-w-[74px] truncate text-[9px] leading-tight">{perfilResumo.rotulo}</span>
          </button>:
          <button type="button" disabled={somenteLeitura} onClick={()=>onPerfilEditar?.(numero)} title="Classificar o perfil deste paciente"
            aria-label={'Adicionar perfil do paciente no leito '+rotuloLeitoP6(setor,numero)}
            className="p6-perfil-paciente-botao flex shrink-0 flex-col items-center justify-center rounded-lg border border-sky-400 bg-sky-100 px-1 py-0.5 text-sky-900 disabled:opacity-60">
            <span className="text-[11px] font-extrabold">Perfil +</span><span className="text-[9px] font-semibold">paciente</span>
          </button>)}{onAvisoGlicemia&&<AvisoGlicemicoLeito s={s} numero={numero} onAbrir={()=>onAvisoGlicemia(numero)}/>}</div>
      </h2>
  )
  return (
    <article ref={rootRef} data-p6-viewer={somenteLeitura?'true':'false'} onTouchStart={touchStart} onTouchEnd={touchEnd} id={`leito-${numero}`} className={cn('nextpep-clinical-section p6-nextpep-shell scroll-mt-4 overflow-visible rounded-lg border border-border bg-card shadow-sm',!open&&'min-h-12 lg:min-h-[72px]')}>
      {destinoCabecalho&&open?createPortal(cabecalhoPaciente,destinoCabecalho):cabecalhoPaciente}

      {opcoesVisitadas.current&&<OpcoesMedicasP6 opcaoInicial={prescricaoResumoAberta?'prescricao':undefined} onFecharJanela={()=>setPrescricaoResumoAberta(false)} ativa={open||prescricaoResumoAberta} destino={destinoOpcoes} painelVisivel={!!open&&!!opcoesAberto} evolucao={editorEvolucao} prescricao={editorPrescricao} ferramentas={editorFerramentas} key={identidadeCondutas(numero,setor,s)} s={s} numero={numero} setor={setor} hoje={hoje} hospital={hospital} profissional={profissional} somenteLeitura={somenteLeitura} update={update} confirmarSalvamento={confirmarSalvamento} onClose={()=>onOpcoes?.()} documentos={editorDocumentos}/>}
      {open && <PesquisaDoLeito setor={setor} numero={numero} bodyId={bodyId} resumoAberto={resumoAberto} opcoesAberto={opcoesAberto} onResumo={onResumo} onOpcoes={onOpcoes} />}
      <fieldset aria-disabled={somenteLeitura||undefined} id={bodyId} hidden={!open} className="p6-bed-responsive p-2 text-sm font-normal [&_label]:!text-sm [&_label]:!font-bold [&_input]:!text-sm [&_input]:!font-normal  [&_textarea]:!text-sm [&_textarea]:!font-normal  [&_select]:!text-sm [&_select]:!font-normal  [&_p]:!text-sm [&_button]:!text-sm [&_button]:!font-normal [&_button]:!italic [&_span]:!text-sm sm:p-3" data-p6-acoes="bloco">
        {setor==='UTI'&&<PlanilhaVinculadaP6 dados={s.planilhaClinicaP6}/>}
        
        <div onClickCapture={evento => {
          const target = evento.target as HTMLElement
          if(somenteLeitura){
            const control=target.closest('button,input,textarea,select,[contenteditable="true"]')
            const permitido=target.closest('summary,button.p6-grupo-cabecalho,[data-p6-readonly-nav]')
            if(control&&!permitido){evento.preventDefault();evento.stopPropagation();return}
          }
          if(target.closest('[data-p6-espelho-cartao],[data-p6-exame-laudo] > summary'))return
          const grid = evento.currentTarget
          
          
          const grupo = target.closest<HTMLButtonElement>('button.p6-grupo-cabecalho')
          if (grupo) {
            // Cliques gerados por Enter/Espaço usam rolagem do teclado, não
            // uma restauração de posição em dois frames que desfazia a seta.
            // A abertura usa a rolagem suave comum a todos os cards.
            if (grupo.getAttribute('aria-expanded') === 'true') return
            grid.querySelectorAll<HTMLDetailsElement>('details[data-topico-leito][open]').forEach(card => { card.open = false })
            return
          }
          const titulo = target.closest<HTMLElement>('summary')
          const topico = titulo?.parentElement
          if (!titulo || !(topico instanceof HTMLDetailsElement)) return
          
          if (topico.open) return
          if (!topico.hasAttribute('data-topico-leito')) {
            topico.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(irmao => { irmao.open = false })
            return
          }
          if (!topico.dataset.mobileGrupo && topico.parentElement === grid) setGrupoMobile(null)
          grid.querySelectorAll<HTMLDetailsElement>('details[data-topico-leito][open]').forEach(card => {
            if (card !== topico && !card.contains(topico)) card.open = false
          })
          grid.querySelectorAll('[data-p6-fechar-origem]').forEach(node => node.remove())
        }} onChangeCapture={evento=>{if(somenteLeitura){evento.preventDefault();evento.stopPropagation()}}} onInputCapture={evento=>{if(somenteLeitura){evento.preventDefault();evento.stopPropagation()}}} onKeyDownCapture={evento=>{if(somenteLeitura&&!(evento.target as HTMLElement).closest('summary,.p6-faixa-cartoes [data-p6-readonly-nav]')){evento.preventDefault();evento.stopPropagation()}}} data-grupo-mobile={grupoMobile??undefined} data-topic-columns={topicosColunas} style={{"--p6-topic-count":topicosColunas} as CSSProperties} className={cn("p6-topics-grid p6-grupos-mobile lg:!grid-cols-1 mx-auto grid w-full min-w-0 max-w-none gap-2 pb-3 [&>*]:min-w-0 [&_input]:min-w-0 [&_select]:min-w-0 [&_.grid]:min-w-0 [&>details[open]]:col-span-full [&>details[open]]:row-start-auto",topicosColunas===1?"grid-cols-1 md:grid-cols-1":topicosColunas===3?"grid-cols-1 md:grid-cols-3":topicosColunas===4?"grid-cols-1 md:grid-cols-4":"grid-cols-1 md:grid-cols-2")}>

          <section className="p6-grupo-card min-w-0 rounded-lg border border-border bg-background" data-grupo-card="exames" data-expandido={grupoMobile==='exames'} style={{'--posicao-topico':41} as CSSProperties}>
            <button type="button" aria-expanded={grupoMobile==='exames'} aria-controls={`leito-${numero}-grupo-exames`}
              className="p6-grupo-cabecalho w-full cursor-pointer px-3 py-3 text-left text-base font-semibold"
              onClick={e=>{
                e.currentTarget.closest('.p6-topics-grid')?.querySelectorAll<HTMLDetailsElement>('details[data-mobile-grupo][open]').forEach(topico=>{topico.open=false})
                setGrupoMobile(grupoMobile==='exames'?null:'exames')
              }}>
              <span className="p6-topic-topline">
              <span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span>
              <FlaskConical aria-hidden="true" size={18} className="mr-2 inline-block shrink-0 align-text-bottom text-primary"/>
              <span className="p6-topic-label">Exames complementares</span>
              </span>
              <ChevronDown aria-hidden="true" className={cn('size-4 shrink-0',grupoMobile==='exames'&&'rotate-180')}/>
            </button>
            <div className="p6-grupo-subtopicos" id={`leito-${numero}-grupo-exames`}>
              <SeletorCartoesP6 tipo="exames" rotulo="Exames complementares"/>
              <details data-topico-leito="true" data-posicao-topico="110" data-faixa-topico="true" style={{'--posicao-topico':110} as CSSProperties} data-mobile-grupo="exames" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('exames')}} id={`leito-${numero}-topico-8`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true">{alertasTopicosP6(s)['8']?.length>0&&<span className="p6-topic-alert text-red-600 font-black" title={alertasTopicosP6(s)['8'].join(' • ')}>*</span>}</span><FlaskConical aria-hidden="true" size={18} color="#0d9488" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Laboratório{mobileBadges('8')}</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Laboratório e culturas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-8') as HTMLDetailsElement|null;if(el)el.open=false}}><Laboratorio {...sectionProps} parte="separado" /></AtalhoErrorBoundary></div></details>
              <details data-topico-leito="true" data-posicao-topico="120" data-faixa-topico="false" style={{'--posicao-topico':120} as CSSProperties} data-mobile-grupo="exames" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('exames')}} id={`leito-${numero}-topico-gasometria`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background">
            <summary className="cursor-pointer px-3 py-3 text-base font-semibold">
              <span className="p6-topic-topline">
                <span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span>
                <Syringe aria-hidden="true" size={18} color="#0d9488" className="mr-2 inline-block align-text-bottom shrink-0"/>
                <span className="p6-topic-label">Gasometria</span>
              </span>
            <ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary>
            <AtalhoErrorBoundary inline nome="Gasometria" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-gasometria') as HTMLDetailsElement|null;if(el)el.open=false}}><Gasometria {...sectionProps}/></AtalhoErrorBoundary>
          </details>
              <details data-topico-leito="true" data-posicao-topico="125" data-faixa-topico="false" style={{'--posicao-topico':125} as CSSProperties} data-mobile-grupo="exames" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('exames')}} id={`leito-${numero}-topico-culturas`} className="min-w-0 scroll-mt-24 rounded-lg border bg-background">
            <summary className="cursor-pointer px-3 py-2 font-semibold"><span className="p6-topic-topline"><Bug aria-hidden="true" size={18} color="#0d9488" className="mr-2 inline-block align-text-bottom shrink-0"/><span className="p6-topic-label">Culturas</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary>
            <AtalhoErrorBoundary inline nome="Culturas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-culturas') as HTMLDetailsElement|null;if(el)el.open=false}}>
              <Laboratorio {...sectionProps} parte="culturas"/>
            </AtalhoErrorBoundary>
          </details>
              <details data-topico-leito="true" data-posicao-topico="160" data-faixa-topico="false" style={{'--posicao-topico':160} as CSSProperties} data-mobile-grupo="exames" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('exames')}} id={`leito-${numero}-topico-17`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true">{alertasTopicosP6(s)['17']?.length>0&&<span className="p6-topic-alert text-red-600 font-black" title={alertasTopicosP6(s)['17'].join(' • ')}>*</span>}</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mr-2 inline-block align-text-bottom shrink-0"><path d="M12 4v16M8 5c-2 0-3 1-3 3s3 3 7 3 7-1 7-3-1-3-3-3M7 10c-2 0-2 3 1 4l4 1 4-1c3-1 3-4 1-4M8 14c-1 2 1 4 4 4s5-2 4-4M9 20l3-2 3 2"/></svg><span className="p6-topic-label">Exames de imagem{mobileBadges('17')}</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-2 pb-2"><AtalhoErrorBoundary inline nome="Exames de imagem" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-17') as HTMLDetailsElement|null;if(el)el.open=false}}><ExamesImagem {...sectionProps}/></AtalhoErrorBoundary></div></details>
            </div>
          </section>
          <section className="p6-grupo-card min-w-0 rounded-lg border border-border bg-background" data-grupo-card="plano" data-expandido={grupoMobile==='plano'} style={{'--posicao-topico':201} as CSSProperties}>
            <button type="button" aria-expanded={grupoMobile==='plano'} aria-controls={`leito-${numero}-grupo-plano`}
              className="p6-grupo-cabecalho w-full cursor-pointer px-3 py-3 text-left text-base font-semibold"
              onClick={e=>{
                e.currentTarget.closest('.p6-topics-grid')?.querySelectorAll<HTMLDetailsElement>('details[data-mobile-grupo][open]').forEach(topico=>{topico.open=false})
                setGrupoMobile(grupoMobile==='plano'?null:'plano')
              }}>
              <span className="p6-topic-topline">
              <span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span>
              <Target aria-hidden="true" size={18} className="mr-2 inline-block shrink-0 align-text-bottom text-primary"/>
              <span className="p6-topic-label">Plano do plantão</span>
              </span>
              <ChevronDown aria-hidden="true" className={cn('size-4 shrink-0',grupoMobile==='plano'&&'rotate-180')}/>
            </button>
            <div className="p6-grupo-subtopicos" id={`leito-${numero}-grupo-plano`}>
              <SeletorCartoesP6 tipo="plano" rotulo="Plano do plantão"/>
              <details data-topico-leito="true" data-posicao-topico="170" data-faixa-topico="false" style={{'--posicao-topico':170} as CSSProperties} data-mobile-grupo="plano" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('plano')}} id={`leito-${numero}-topico-12`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><ListChecks aria-hidden="true" size={18} color="#ea580c" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Problemas ativos{mobileBadges('12')}</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Problemas ativos" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-12') as HTMLDetailsElement|null;if(el)el.open=false}}><Problemas {...sectionProps} setor={setor} /></AtalhoErrorBoundary></div></details>
              <details data-topico-leito="true" data-posicao-topico="180" data-faixa-topico="true" style={{'--posicao-topico':180} as CSSProperties} data-mobile-grupo="plano" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('plano')}} id={`leito-${numero}-topico-13`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true">{alertasTopicosP6(s)['13']?.length>0&&<span className="p6-topic-alert text-red-600 font-black" title={alertasTopicosP6(s)['13'].join(' • ')}>*</span>}</span><ClockAlert aria-hidden="true" size={18} color="#d97706" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Pendências{mobileBadges('13')}</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Pendências" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-13') as HTMLDetailsElement|null;if(el)el.open=false}}><Pendencias {...sectionProps} /></AtalhoErrorBoundary></div></details>
              <details data-topico-leito="true" data-posicao-topico="190" data-faixa-topico="true" style={{'--posicao-topico':190} as CSSProperties} data-mobile-grupo="plano" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('plano')}} id={`leito-${numero}-topico-14`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><ClipboardCheck aria-hidden="true" size={18} color="#16a34a" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Condutas</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Condutas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-14') as HTMLDetailsElement|null;if(el)el.open=false}}><Condutas {...sectionProps} setor={setor} /></AtalhoErrorBoundary></div></details>
              <details data-topico-leito="true" data-posicao-topico="210" data-faixa-topico="false" style={{'--posicao-topico':210} as CSSProperties} data-mobile-grupo="plano" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('plano')}} id={`leito-${numero}-topico-15`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Target aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom" /><span className="p6-topic-label">Metas</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-2 pb-2"><AtalhoErrorBoundary inline nome="Metas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-15') as HTMLDetailsElement|null;if(el)el.open=false}}><Metas {...sectionProps} /></AtalhoErrorBoundary></div></details>
            </div>
          </section>

          <details data-topico-leito="true" data-posicao-topico="10" data-faixa-topico="false" style={{'--posicao-topico':10} as CSSProperties} id={`leito-${numero}-topico-1`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="p6-topic-number mr-3 inline-flex items-center justify-center text-3xl font-black leading-none text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><UserRound aria-hidden="true" size={18} color="#64748b" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Identificação</span></span></summary><div className="px-1 pb-2">        <div className="p6-history-panel w-full min-w-0 mb-2 rounded-md border p-2 text-xs">
          <div className="p6-patient-actions grid grid-cols-2 gap-2" data-p6-acoes="linha">
            <button type="button" aria-pressed={acaoPainel==='novo'} onClick={() => setAcaoPainel(acaoPainel==='novo'?null:'novo')} className="flex min-w-0 min-h-16 flex-row flex-wrap items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-400 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-amber-950 shadow-sm transition hover:bg-amber-500" data-p6-acao="secundaria"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="7" r="3.5"/><path d="M2.5 20c.4-4 2.8-6 6.5-6s6.1 2 6.5 6M18 8v8M14 12h8"/></svg><span>Novo paciente</span></button>
            <button type="button" aria-pressed={acaoPainel==='historico'} disabled={historicoCarregando} onClick={() => { if(acaoPainel==='historico'){setAcaoPainel(null);return} setAcaoPainel('historico');void consultarHistorico() }} className="flex min-w-0 min-h-16 flex-row flex-wrap items-center justify-center gap-2 rounded-xl border border-sky-600/30 bg-sky-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50" data-p6-acao="secundaria"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg><span>Consultar histórico</span></button>
            <button data-p6-import type="button" aria-pressed={acaoPainel==='admissao'} onClick={() => setAcaoPainel(acaoPainel==='admissao'?null:'admissao')} className={cn("flex min-w-0 min-h-16 flex-row flex-wrap items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-violet-700",!s.importacoesOriginaisP6?.length&&acaoPainel!=='admissao'&&"motion-safe:animate-pulse")} data-p6-acao="secundaria"><span>Importar admissão</span></button>
            <button type="button" disabled={arquivando} onClick={() => void arquivar()} className="p6-salvar-prontuario flex min-w-0 min-h-16 flex-row flex-wrap items-center justify-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50" data-p6-acao="principal"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 4h12l3 3v13H4V4z"/><path d="M8 4v6h8V4M8 20v-6h8v6"/></svg><span>Salvar prontuário</span></button>
          </div>
          {acaoPainel==='novo'&&<div className="mt-2 rounded-lg border bg-background p-3">
            <p className="mb-2 text-xs font-bold">Novo prontuário — preenchimento local</p>
            <textarea aria-label="Texto do novo paciente" rows={7} value={novoTexto} onChange={e=>{setNovoTexto(e.target.value);setNovoNome('');setNovoNascimento('');setNovoDiagnostico('')}} className="min-h-40 w-full rounded-md border bg-background p-3 text-sm" placeholder={"Cole as informações básicas: nome, nascimento ou idade, admissão, diagnóstico e procedência."}/>
            {idadeIdentifica&&<label className="mt-2 block text-sm">Idade em anos<input type="number" inputMode="numeric" min={0} max={130} step={1} value={novaIdade || novoLido.idade || ''} onChange={e=>setNovaIdade(e.target.value)} className="mt-1 block w-full rounded border bg-background p-2"/></label>}
            {novoLido.nome&&<p className="mt-2 text-xs text-muted-foreground">{novoLido.nome}{novoLido.idade&&' · '+novoLido.idade+' anos'}{novoLido.nascimento&&' · Nascimento: '+novoLido.nascimento.split('-').reverse().join('/')}{novoLido.prontuario&&' · Prontuário: '+novoLido.prontuario}{novoLido.cartaoSus&&' · CNS: '+novoLido.cartaoSus}{novoLido.admissao&&' · DIH: '+novoLido.admissao.split('-').reverse().join('/')}{novoLido.procedencia&&' · Procedência: '+novoLido.procedencia}{!novoLido.nascimento&&' · Nascimento não informado'}</p>}
            <div className="mt-2 flex flex-wrap justify-end gap-2" data-p6-acoes="linha"><button type="button" className="rounded-md border px-3 py-2 text-xs font-semibold" onClick={()=>setAcaoPainel(null)} data-p6-acao="cancelar">Cancelar</button>{s.nomeCompleto?.trim()&&<button type="button" disabled={somenteLeitura||arquivoCadastroSalvando||!novoTexto.trim()} className="rounded-md border px-3 py-2 text-xs font-semibold disabled:opacity-50" onClick={()=>void salvarArquivoCadastro()} data-p6-acao="principal">Salvar texto original</button>}<button type="button" className="rounded-md bg-amber-500 px-3 py-2 text-xs font-bold text-amber-950" onClick={()=>{const nome=(novoNome||novoLido.nome).trim(),nascimento=(novoNascimento||novoLido.nascimento).trim();if(!nome||(idadeIdentifica ? !idadeValida : (!nascimento&&!novoLido.idade))){window.alert(idadeIdentifica?'Informe o nome completo e a idade em anos.':'Informe o nome completo e a data de nascimento ou a idade em anos.');return}void iniciarNovoPaciente(nome,nascimento,novoDiagnostico||novoLido.diagnostico)}} data-p6-acao="secundaria">{s.nomeCompleto?.trim()?'Atualizar identificação':'Criar prontuário'}</button></div>
            {arquivoCadastroAviso&&<p role="status" className="mt-2 text-xs">{arquivoCadastroAviso}</p>}
            <HistoricoTextosOriginais s={s} update={somenteLeitura?undefined:update} registros={s.importacoesOriginaisP6} onUse={registro=>{setNovoTexto(registro.texto);setNovoNome('');setNovoNascimento('');setNovoDiagnostico('');setArquivoCadastroAviso('')}} onDelete={somenteLeitura||arquivoCadastroSalvando?undefined:id=>{if(window.confirm('Excluir esta importação original? Os dados do prontuário continuarão intactos.'))void salvarArquivoCadastro(id)}}/>
          </div>}
          {acaoPainel==='historico'&&<div className="mt-2">
            <HistoricoTextosOriginais s={s} update={update} registros={s.importacoesOriginaisP6} onDelete={id=>{
              if(!window.confirm('Excluir esta importação original? Os dados do prontuário continuarão intactos.'))return
              update(prev=>({...prev,importacoesOriginaisP6:(prev.importacoesOriginaisP6||[]).filter(item=>item.id!==id)}))
            }}/>
            {historicoErro&&<p role="alert" className="mb-1 rounded border border-red-500/50 p-2 text-destructive">{historicoErro}</p>}
            {historicoAviso&&<p role="status" className="mb-1 rounded border border-emerald-600 p-2 font-bold text-emerald-800">{historicoAviso}</p>}
            <details data-p6-historico-pacientes open className="rounded-md border bg-background p-2">
              <summary className="cursor-pointer select-none text-xs font-semibold">Pacientes que já passaram por este leito ({pacientesHistorico.length})</summary>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <a href={rotaSetor("/historico/"+numero,setor)} className="inline-flex h-8 items-center rounded-md border px-3 py-1 font-semibold">Administrar histórico</a>
              </div>
              <div className="p6-history-patient-picker mt-2 flex min-w-0 flex-wrap items-center gap-2" data-p6-acoes="campo">
                <select aria-label="Paciente anterior" className="h-11 min-w-0 flex-[1_1_230px] max-w-full rounded-md border bg-background px-2 py-1" value={pacienteHistorico?.chave||''} onChange={e=>{const grupo=pacientesHistorico.find(x=>x.chave===e.target.value);setHistoricoId(grupo?.paciente.id||'');setHistoricoVersaoFixa(Boolean(grupo?.identificacaoDivergente))}}><option value="">Nenhum / paciente novo</option>{pacientesHistorico.map(grupo=><option key={grupo.chave} value={grupo.chave}>{grupo.paciente.nomeCompleto||grupo.paciente.iniciais||'Sem nome'} — {grupo.identificacaoDivergente?'Identificação divergente — confira os registros':grupo.paciente.dataNascimento||'Nascimento não informado'} · {grupo.versoes.length} registro(s)</option>)}</select>
                <button type="button" className="h-11 min-w-[100px] shrink-0 rounded-md border border-emerald-500/50 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-700 disabled:opacity-45 dark:text-emerald-300" disabled={!historicoId} onClick={()=>void recuperar()} data-p6-acao="secundaria">Recuperar</button>
              </div>
              {pacienteHistorico?.identificacaoDivergente&&<p role="alert" className="mt-2 rounded border border-amber-500/50 p-2 text-xs text-amber-800">Este nome aparece com datas de nascimento ou prontuários diferentes. Confira o registro escolhido antes de recuperar; nenhum dado foi unido ou excluído.</p>}
              {!historicoCarregando&&historico.length===0&&!historicoErro&&<p className="mt-2 text-xs text-muted-foreground">Nenhum paciente arquivado disponível neste leito.</p>}
            </details>
          </div>}
          {acaoPainel==='evolucao'&&pacienteCadastradoP6(s)&&<div className="mt-2 rounded-lg border bg-background p-3"><EvolucaoAtualP6 key={identidadeCondutas(numero,setor,s)} s={s} numero={numero} setor={setor} update={update} confirmarSalvamento={confirmarSalvamento} somenteLeitura={somenteLeitura}/></div>}
          {acaoPainel==='admissao'&&<div className="mt-2 rounded-lg border bg-background p-2"><ImportarProntuarioP6 setor={setor} confirmarSalvamento={confirmarSalvamento} s={s} update={update}/></div>}
        </div>
<AtalhoErrorBoundary inline nome="Identificação" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-1') as HTMLDetailsElement|null;if(el)el.open=false}}><Identificacao {...sectionProps} pediatria={setor==='Pediatria'} onPerfilEditar={()=>onPerfilEditar?.(numero)} /></AtalhoErrorBoundary>
</div></details>

          <details data-topico-leito="true" data-posicao-topico="20" data-faixa-topico="false" style={{'--posicao-topico':20} as CSSProperties} id={`leito-${numero}-topico-hda`} className="p6-prontuario-secao min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><BookOpen aria-hidden="true" size={18} color="#0d9488" className="mr-2 inline-block align-text-bottom shrink-0"/><span className="p6-topic-label">História da doença atual e evolução</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta shrink-0 transition-transform"/></summary><AtalhoErrorBoundary inline nome="História da doença atual e evolução" onClose={()=>{const el=document.getElementById(`leito-${numero}-topico-hda`) as HTMLDetailsElement|null;if(el)el.open=false}}><HdaAdmissoesP6 key={identidadeCondutas(numero,setor,s)} s={s} update={update} confirmarSalvamento={confirmarSalvamento} hoje={hoje} setor={setor} somenteLeitura={somenteLeitura}/></AtalhoErrorBoundary></details>

          {setor==='Pediatria'&&<details data-topico-leito="true" data-posicao-topico="30" data-faixa-topico="true" style={{'--posicao-topico':30} as CSSProperties} id={`leito-${numero}-topico-pediatria`} className="min-w-0 scroll-mt-24 rounded-lg border border-rose-200 bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold text-rose-800 dark:text-rose-200"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-rose-100 px-1.5 py-0.5 text-xs font-bold text-rose-800">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-label">Avaliação pediátrica</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Pediatria" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-pediatria') as HTMLDetailsElement|null;if(el)el.open=false}}><PediatriaVisual s={s} update={update} readonly={somenteLeitura}/></AtalhoErrorBoundary></div></details>}

          <section className="p6-grupo-card min-w-0 rounded-lg border border-border bg-background" data-grupo-card="suporte" data-expandido={grupoMobile==='suporte'} style={{'--posicao-topico':45} as CSSProperties}>
            <button type="button" aria-expanded={grupoMobile==='suporte'} aria-controls={`leito-${numero}-grupo-suporte`}
              className="p6-grupo-cabecalho w-full cursor-pointer px-3 py-3 text-left text-base font-semibold"
              onClick={e=>{
                e.currentTarget.closest('.p6-topics-grid')?.querySelectorAll<HTMLDetailsElement>('details[data-mobile-grupo][open]').forEach(topico=>{topico.open=false})
                setGrupoMobile(grupoMobile==='suporte'?null:'suporte')
              }}>
              <span className="p6-topic-topline">
                <span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span>
                <HeartPulse aria-hidden="true" size={18} className="mr-2 inline-block shrink-0 text-primary"/>
                 <span className="p6-topic-label">{setor==='Enfermaria'?AVALIACAO_ENFERMARIA_P6.titulo:'Avaliação à beira-leito · Suportes intensivos'}</span>
              </span>
              <ChevronDown aria-hidden="true" className={cn('p6-card-seta size-4 shrink-0',grupoMobile==='suporte'&&'rotate-180')}/>
            </button>
             <div className="p6-grupo-subtopicos" id={`leito-${numero}-grupo-suporte`}>
           {avaliacaoIntensiva&&<AtalhoErrorBoundary inline nome="Suportes intensivos" onClose={()=>setGrupoMobile(null)}><AvaliacaoBeiraLeito {...sectionProps} bundleAtivo={bundleAtivo} onAbrir={()=>setGrupoMobile('suporte')}/></AtalhoErrorBoundary>}
           {!avaliacaoIntensiva&&<>
          <SeletorCartoesP6 tipo="suportes" rotulo={setor==='Enfermaria'?AVALIACAO_ENFERMARIA_P6.titulo:'Suportes intensivos'}/>
          <details data-topico-leito="true" data-posicao-topico="50" data-faixa-topico="false" style={{'--posicao-topico':50} as CSSProperties} data-mobile-grupo="suporte" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('suporte')}} id={`leito-${numero}-topico-2`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mr-2 inline-block align-text-bottom shrink-0"><path d="M12 3v9M12 7l-2 3M12 7l2 3"/><path d="M10 10c-2-3-4-3-5-1-2 3-3 7-2 10 1 3 6 3 8 0l1-7M14 10c2-3 4-3 5-1 2 3 3 7 2 10-1 3-6 3-8 0l-1-7"/></svg><span className="p6-topic-label">{setor==='Enfermaria'?AVALIACAO_ENFERMARIA_P6.oxigenio:'Suporte de O₂ e ventilatório'}{mobileBadges('2')}</span></span></summary><div className="px-1 pb-2">{setor==='Enfermaria'?<OxigenioEnfermariaP6 {...sectionProps}/>:<AtalhoErrorBoundary inline nome="Suporte de O₂" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-2') as HTMLDetailsElement|null;if(el)el.open=false}}><Terapias {...sectionProps} bundleAtivo={bundleAtivo} part="oxigenio" pediatria={setor==='Pediatria'} /></AtalhoErrorBoundary>}</div></details>
          <details data-topico-leito="true" data-posicao-topico="60" data-faixa-topico="true" style={{'--posicao-topico':60} as CSSProperties} data-mobile-grupo="suporte" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('suporte')}} id={`leito-${numero}-topico-3`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Brain aria-hidden="true" size={18} color="#9333ea" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">{setor==='Enfermaria'?AVALIACAO_ENFERMARIA_P6.neurologia:'Sedação e Avaliação neurológica'}{mobileBadges('3')}</span></span></summary><div className="px-1 pb-2">{setor==='Enfermaria'?<NeurologiaEnfermariaP6 {...sectionProps}/>:<><AtalhoErrorBoundary inline nome="Sedação e neurologia" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-3') as HTMLDetailsElement|null;if(el)el.open=false}}><Terapias {...sectionProps} bundleAtivo={bundleAtivo} part="sedacao" pediatria={setor==="Pediatria"} /></AtalhoErrorBoundary><AtalhoErrorBoundary inline nome="Sedação e neurologia" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-3') as HTMLDetailsElement|null;if(el)el.open=false}}>{!bundleAtivo&&<CamIcu {...sectionProps}/>}</AtalhoErrorBoundary></>}</div></details>
          {setor!=='Enfermaria'&&<details data-topico-leito="true" data-posicao-topico="70" data-faixa-topico="true" style={{'--posicao-topico':70} as CSSProperties} data-mobile-grupo="suporte" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('suporte')}} id={`leito-${numero}-topico-4`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><HeartPulse aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Drogas vasoativas e Choque{mobileBadges('4')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Drogas vasoativas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-4') as HTMLDetailsElement|null;if(el)el.open=false}}><Terapias {...sectionProps} part="dva" /></AtalhoErrorBoundary></div></details>}
          <details data-topico-leito="true" data-posicao-topico="80" data-faixa-topico="false" style={{'--posicao-topico':80} as CSSProperties} data-mobile-grupo="suporte" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)setGrupoMobile('suporte')}} id={`leito-${numero}-topico-5`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><GitFork aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Cateteres e dispositivos{mobileBadges('5')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Dispositivos" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-5') as HTMLDetailsElement|null;if(el)el.open=false}}><Terapias {...sectionProps} bundleAtivo={bundleAtivo} part="dispositivos" /></AtalhoErrorBoundary></div></details>
            </>}
            </div>
          </section>
          <details data-topico-leito="true" data-posicao-topico="90" data-faixa-topico="true" style={{'--posicao-topico':90} as CSSProperties} id={`leito-${numero}-topico-7`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Activity aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Controles e Sinais vitais</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Controles e sinais vitais" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-7') as HTMLDetailsElement|null;if(el)el.open=false}}><Controles {...sectionProps} pediatria={setor==='Pediatria'} /></AtalhoErrorBoundary></div></details>

          
          {!bundleAtivo&&setor!=='Enfermaria'&&<details data-topico-leito="true" data-posicao-topico="100" data-faixa-topico="false" style={{'--posicao-topico':100} as CSSProperties} id={`leito-${numero}-topico-6`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Droplets aria-hidden="true" size={18} color="#0891b2" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Dieta e Hidratação{previaCompacta('6')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Hidratação" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-6') as HTMLDetailsElement|null;if(el)el.open=false}}><Terapias {...sectionProps} part="dieta" pediatria={setor==='Pediatria'} /></AtalhoErrorBoundary>{setor==="Pediatria"&&<AtalhoErrorBoundary inline nome="Hidratação" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-6') as HTMLDetailsElement|null;if(el)el.open=false}}><PediatriaHidratacao s={s} update={update} readonly={somenteLeitura}/></AtalhoErrorBoundary>}</div></details>}











          {!bundleAtivo&&setor!=='Enfermaria'&&<details data-topico-leito="true" data-posicao-topico="130" data-faixa-topico="false" style={{'--posicao-topico':130} as CSSProperties} id={`leito-${numero}-topico-9`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><ShieldPlus aria-hidden="true" size={18} color="#7c3aed" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Profilaxias{previaCompacta('9')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Profilaxias" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-9') as HTMLDetailsElement|null;if(el)el.open=false}}><ProfilaxiasAtb {...sectionProps} part="profilaxias" /></AtalhoErrorBoundary></div></details>}
          {!bundleAtivo&&setor!=='Enfermaria'&&<details data-topico-leito="true" data-posicao-topico="140" data-faixa-topico="true" style={{'--posicao-topico':140} as CSSProperties} id={`leito-${numero}-topico-21`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true">{alertasTopicosP6(s)['9']?.length>0&&<span className="p6-topic-alert text-red-600 font-black" title={alertasTopicosP6(s)['9'].join(' • ')}>*</span>}</span><ShieldCheck aria-hidden="true" size={19} color="#059669" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Antimicrobianos{previaCompacta('21')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Antimicrobianos" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-21') as HTMLDetailsElement|null;if(el)el.open=false}}><ProfilaxiasAtb {...sectionProps} bundleAtivo={bundleAtivo} part="atb" /></AtalhoErrorBoundary></div></details>}
          <details data-topico-leito="true" data-posicao-topico="150" data-faixa-topico="true" style={{'--posicao-topico':150} as CSSProperties} id={`leito-${numero}-topico-11`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true">{alertasTopicosP6(s)['11']?.length>0&&<span className="p6-topic-alert text-red-600 font-black" title={alertasTopicosP6(s)['11'].join(' • ')}>*</span>}</span><Stethoscope aria-hidden="true" size={18} color="#7c3aed" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">{TITULO_ESPECIALISTAS_P6}{previaCompacta('11')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Especialistas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-11') as HTMLDetailsElement|null;if(el)el.open=false}}><AvaliacaoPreviaEspecialistas {...sectionProps} setor={setor} /></AtalhoErrorBoundary></div></details>
          
          







          <details data-topico-leito="true" data-posicao-topico="230" data-faixa-topico="true" style={{'--posicao-topico':230} as CSSProperties} id={`leito-${numero}-topico-16`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Flag aria-hidden="true" size={18} color="#64748b" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Desfecho</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Desfecho" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-16') as HTMLDetailsElement|null;if(el)el.open=false}}><Desfecho {...sectionProps} /></AtalhoErrorBoundary></div></details>







        </div>

        <div data-p6-rodape-leito className="mb-2 grid grid-cols-3 gap-1.5">
          <button type="button" data-p6-acao="secundaria" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>↑ Topo da página</button>
          <button
          type="button"
          disabled={limpando}
          onClick={() => {
            if (window.confirm(`Salvar paciente no histórico por 60 dias e limpar todos os dados do ${label}?`)) void confirmarSaps('limpar').then(ok=>{if(ok)void clear()})
          }}
          className={cn("rounded-md border border-red-600 bg-red-50 font-semibold text-red-700 dark:bg-red-950/30 dark:text-red-300",somenteLeitura&&"hidden")} data-p6-acao="perigo"
        >
          {limpando?'Limpando…':'Limpar leito'}
        </button>
          <button type="button" data-p6-acao="secundaria" onClick={()=>{toggle();window.setTimeout(()=>document.getElementById(`leito-${numero}`)?.scrollIntoView({behavior:'smooth',block:'start'}),50)}}>Retrair leito</button>
        </div>
        {limpezaAviso&&<p role="status" className="mt-2 rounded border bg-muted p-2 text-sm">{limpezaAviso}</p>}
      </fieldset>
      {editorIdentificacao&&editorIdentificacao.identidade===identidadeAtualEditor&&!somenteLeitura&&typeof document!=='undefined'&&createPortal(<EditorIdentificacaoResumoP6 base={editorIdentificacao.base} escala={editorIdentificacao.escala} numero={numero} setor={setor} hoje={hoje} onClose={()=>setEditorIdentificacao(null)} onSave={async patch=>{
        if(limpandoRef.current||somenteLeitura||identidadeCondutas(numero,setor,stateRef.current)!==editorIdentificacao.identidade)return false
        update(st=>({...st,...patch}))
        const esperado=stateRef.current,identidade=identidadeCondutas(numero,setor,esperado)
        setEditorIdentificacao(v=>v?{...v,identidade}:v)
        window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,setor,dados:esperado,forcarResumo:true}}))
        return confirmarSalvamento(atual=>identidadeCondutas(numero,setor,atual)===identidade&&Object.keys(patch).every(k=>atual[k as keyof LeitoState]===esperado[k as keyof LeitoState]))
      }}/>,document.body)}
      {!somenteLeitura&&typeof document!=='undefined'&&Object.entries(janelas).filter(([topico,j])=>j.identidade===identidadeAtualEditor&&(!j.alvo||j.alvo.isConnected)).map(([topico,j])=>{
        const fechar=()=>{window.dispatchEvent(new CustomEvent('uti:flush-condutas-paciente',{detail:{identidade:j.identidade}}));sincronizarCamposTexto();void sincronizarLeito();setJanelas(v=>Object.fromEntries(Object.entries(v).filter(([k])=>k!==topico)))}
        const alterar=(fn:(st:LeitoState)=>LeitoState)=>update(st=>identidadeCondutas(numero,setor,st)===j.identidade?fn(st):st)
        const props={...sectionProps,update:alterar,set:(patch:Partial<LeitoState>)=>alterar(st=>({...st,...patch}))}
        const titulo=({'suportes':setor==='Enfermaria'?AVALIACAO_ENFERMARIA_P6.titulo:'Suportes intensivos','7':'Controles e sinais vitais','8':'Laboratório','13':'Pendências ativas','12':'Problemas ativos','10':'Prescrição','culturas':'Culturas','11':'Avaliação de especialistas','17':'Exames de imagem','14':'Condutas'} as Record<string,string>)[topico]||ITENS_BUNDLE.find(([k])=>k===topico)?.[1]||'Editar tópico'
        const alvoFecharBundle=j.alvo?.closest('[data-bundle-resumo-secao]')?.querySelector<HTMLElement>('[data-p6-bundle-fechar-local]')
        const editorBundle=bundleAtivo&&ITENS_BUNDLE.some(([k])=>k===topico)
        const identidadeTitulo='Leito '+rotuloLeitoP6(setor,numero)+(s.nomeCompleto?' — '+s.nomeCompleto:s.iniciais?' — '+s.iniciais:'')
        return createPortal(<JanelaClinicaP6 key={topico} bundle={editorBundle} origemResumo={j.origemResumo} alvoFecharBundle={alvoFecharBundle} embutida={!!j.alvo} topico={topico} escala={j.escala} titulo={editorBundle?titulo:alvoFecharBundle?identidadeTitulo:titulo+' · Leito '+rotuloLeitoP6(setor,numero)+' · '+s.nomeCompleto} onClose={fechar} onSave={async()=>{window.dispatchEvent(new CustomEvent('uti:flush-condutas-paciente',{detail:{identidade:j.identidade}}));sincronizarCamposTexto();const esperado=JSON.parse(JSON.stringify(stateRef.current)) as LeitoState;return confirmarSalvamento(atual=>identidadeCondutas(numero,setor,atual)===j.identidade&&mesmoConteudoClinico(atual,esperado))}}>
          <AtalhoErrorBoundary inline nome={titulo} onClose={fechar}>{bundleAtivo&&ITENS_BUNDLE.some(([k])=>k===topico)?<BundleUti {...props} setor={setor} turno={turno} expandido onExpandir={()=>{}} somenteItem={topico as typeof ITENS_BUNDLE[number][0]} onFecharEdicao={fechar}/>:topico==='6'?<Terapias {...props} part="dieta"/>:topico==='9'?<ProfilaxiasAtb {...props} part="profilaxias"/>:topico==='21'?<ProfilaxiasAtb {...props} part="atb"/>:topico==='suportes'?<SuportesIntensivosEditor {...props} bundleAtivo={bundleAtivo}/>:topico==='7'?<Controles {...props} pediatria={setor==='Pediatria'}/>:topico==='8'?<Laboratorio {...props} parte="separado"/>:topico==='13'?<Pendencias {...props}/>:topico==='12'?<Problemas {...props} setor={setor}/>:topico==='culturas'?<Laboratorio {...props} parte="culturas"/>:topico==='11'?<AvaliacaoPreviaEspecialistas {...props} setor={setor}/>:topico==='17'?<ExamesImagem {...props}/>:topico==='14'?<Condutas {...props} setor={setor}/>:<Prescricao {...props}/>}</AtalhoErrorBoundary>
        </JanelaClinicaP6>,j.alvo||document.body,numero+'-'+topico)
      })}

    </article>
  )
}












