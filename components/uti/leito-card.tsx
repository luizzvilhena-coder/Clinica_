'use client'
import { TITULO_ESPECIALISTAS_P6 } from '@/lib/especialidades-p6'
import { setorTemPrescricaoP6, numeroFisicoLeito, rotaSetor, rotuloLeitoP6, setorP6 } from '@/lib/setores-p6'

import { PesquisaDoLeito } from './pesquisa-do-leito'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type TouchEvent as ReactTouchEvent } from 'react'
import { ChevronDown, Clock, RotateCcw, UserRound, ChartNoAxesColumn, ClipboardPen, Brain, HeartPulse, GitFork, Pill, ShieldPlus, ShieldCheck, Droplets, Activity, FlaskConical, ScanLine, Stethoscope, ClockAlert, ListChecks, ClipboardCheck, Flag, Target, FileText } from 'lucide-react'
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
import { loadLeito, removeLeito, saveLeito } from '@/lib/leito-storage'
import { mesclarAlteracoesLocais } from '@/lib/mesclar-alteracoes-leito'
import { mesmoConteudo } from '@/lib/confirmar-salvamento'
import { cn } from '@/lib/utils'
import type { JustificativaSaps3 } from '@/lib/uti'
import { abrirSapsDoLeito, identidadeSaps, perguntarSaps, sapsRequerJustificativa } from './saps3-justificativa'
import { Saps3, pontuacaoSaps3 } from './sections/saps3'
import { Identificacao } from './sections/identificacao'
import { ImportarProntuarioP6 } from './importar-prontuario-p6'
import { HistoricoTextosOriginais } from './historico-textos-originais'
import { lerCadastroLocal } from '@/lib/cadastro-local'
import { identificacaoDivergente } from '@/lib/identidade-prontuario'
import {agruparPacientesHistorico} from '@/lib/historico-pacientes'
import { ProfilaxiasAtb, Terapias } from './sections/terapias'
import {alertasTopicosP6} from './pendencias-alertas-p6'
import { Controles } from './sections/controles'
import { Laboratorio } from './sections/laboratorio'
import { Gasometria } from './sections/gasometria'
import { ExamesImagem } from './sections/exames-imagem'
import { CamIcu } from './sections/cam-icu'
import { Prescricao } from './sections/prescricao'
import { ProtocolosMacedo } from './protocolos-macedo'
import { EscoresDoLeito } from './protocolos-avancados/EscoresDoLeito'
import { AvaliacaoPreviaEspecialistas, Condutas, Metas, Pendencias, Problemas } from './sections/problemas'
import { PediatriaDose } from './pediatria-modulos'
import { PediatriaVisual } from './pediatria-visual'
import { PediatriaHidratacao } from './pediatria-hidratacao'
import { PediatriaInfusoes } from './pediatria-infusoes'
import { PediatriaSalina3 } from './pediatria-salina3'

const BUSCA_TOPICOS_P6 = [
  {label:'Prontuário — HDA, admissão e evolução', id:'18'},
  {label:'Suporte de O2 e ventilatório — O2, IOT, TQT, VM, modo e parâmetros', id:'2'},
  {label:'Sedação e Avaliação neurológica — sedação, RASS, BPS e Glasgow', id:'3'},
  {label:'Drogas vasoativas e Choque — DVA, noradrenalina, vasopressina, dose e vazão', id:'4'},
  {label:'Cateteres, Dispositivos e Cuidados especiais', id:'5'},
  {label:'Dieta e Hidratação — dieta, água, hidratação venosa, restrição e balanço', id:'6'},
  {label:'Controles e Sinais vitais — FC, PA, FR, Sat, temperatura, diurese, glicemia, BH, taquicardia, bradicardia, hipertensão, hipotensão', id:'7'},
  {label:'Laboratório e Culturas — hemograma, creatinina, sódio, potássio, culturas e coleta', id:'8'},
  {label:'Gasometria — pH, PCO₂, PO₂, bicarbonato e BE', id:'gasometria'},
  {label:'Profilaxias — TEV e LAMG', id:'9'},
  {label:'Antibióticos atuais — esquemas em uso', id:'21'},
  {label:'Prescrição — medicamentos, horários, diluições, SOS e ACM', id:'10'},
  {label:'Escores clínicos', id:'escores'},
  {label:'Critérios diagnósticos', id:'criterios'},
  {label:'Protocolos clínicos — SCA, TEP, sepse, AVC, emergência', id:'protocolos'},
  {label:TITULO_ESPECIALISTAS_P6+' — nefro, cardio, neuro, cirurgia, vascular e outras especialidades', id:'11'},
  {label:'Exames de imagem — RX, TC, ultrassom e laudos', id:'17'},
  {label:'Problemas ativos — diagnóstico, instabilidade e problemas manejados', id:'12'},
  {label:'Pendências — exames, culturas, laudos, avaliações e procedimentos', id:'13'},
  {label:'Condutas — texto livre', id:'14'},
  {label:'Plano de cuidado — metas e objetivos', id:'15'},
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

const leitoOcupado = (dados?: Partial<LeitoState> | null) => Boolean(dados && [dados.nomeCompleto,dados.iniciais,dados.diag].some(v=>v?.trim()))
const mudouPaciente = (base?: Partial<LeitoState> | null, atual?: Partial<LeitoState> | null) => {
  if (!leitoOcupado(base)) return leitoOcupado(atual)
  if (!leitoOcupado(atual)) return true
  const texto=(v?:string)=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim().replace(/\s+/g,' ')
  const nomeA=texto(base?.nomeCompleto), nomeB=texto(atual?.nomeCompleto)
  if(nomeA!==nomeB || (!nomeA && (texto(base?.iniciais)!==texto(atual?.iniciais)||texto(base?.diag)!==texto(atual?.diag))))return true
  return Boolean(base?.dataNascimento&&atual?.dataNascimento&&base.dataNascimento!==atual.dataNascimento ||
    base?.prontuario&&atual?.prontuario&&base.prontuario!==atual.prontuario)
}

export function LeitoCard({ numero, hoje, hospital, profissional, turno, setor, active, onToggle, onJump, premium, somenteLeitura=false, initialData, mobileTopicSummaries }: { mobileTopicSummaries?:Record<string,{label:string;kind:string}[]>; premium?:boolean; somenteLeitura?:boolean; numero: number; hoje: string; hospital: string; profissional: string; turno: string; setor: string; active?: boolean; onToggle?: (n:number)=>void; onJump?: (n:number)=>void; initialData?: LeitoState }) {
  const [s, setState] = useState<LeitoState>(()=>normalizarLeito(initialData))
  const [grupoMobile,setGrupoMobile]=useState<'exames'|'plano'|'suporte'|null>(null)
  const [localOpen, setLocalOpen] = useState(false)
  const open = active ?? localOpen
  const rootRef = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!open) return
    const grid = rootRef.current?.querySelector<HTMLElement>('.p6-grupos-mobile')
    if (!grid) return
    const mobile = window.matchMedia('(max-width: 1023px)')
    const alternar = () => {
      const cards = Array.from(grid.querySelectorAll<HTMLElement>(':scope > details[data-topico-leito], :scope > .p6-grupo-card'))
      cards.forEach(card => delete card.dataset.tomCard)
      if (!mobile.matches) return
      cards.filter(card => getComputedStyle(card).display !== 'none')
        .sort((a, b) => Number(getComputedStyle(a).order) - Number(getComputedStyle(b).order))
        .forEach((card, index) => { card.dataset.tomCard = index % 2 === 0 ? 'azul' : 'branco' })
    }
    alternar()
    const observer = new MutationObserver(alternar)
    observer.observe(grid, {childList:true})
    mobile.addEventListener('change', alternar)
    return () => {
      observer.disconnect()
      mobile.removeEventListener('change', alternar)
    }
  }, [open, setor])
  const touchStartRef = useRef<{x:number;y:number}|null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [seletorTopicos, setSeletorTopicos] = useState(false)
  const [buscaTopico,setBuscaTopico]=useState('')
  const [buscaIndex,setBuscaIndex]=useState(0)
  const [topicosColunas,setTopicosColunas]=useState<1|2|3|4>(3)
  const toggle = () => active === undefined ? setLocalOpen((o) => !o) : onToggle?.(numero)
  const mobileBadges=(id:string)=>{const items=mobileTopicSummaries?.[id]||[];const colors:Record<string,string>={sedacao:'border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-700 dark:bg-violet-950/70 dark:text-violet-100',dva:'border-red-300 bg-red-100 text-red-950 dark:border-red-700 dark:bg-red-950/70 dark:text-red-100',dispositivos:'border-yellow-300 bg-yellow-100 text-yellow-950 dark:border-yellow-700 dark:bg-yellow-950/70 dark:text-yellow-100',dieta:'border-blue-300 bg-blue-100 text-blue-950 dark:border-blue-700 dark:bg-blue-950/70 dark:text-blue-100',atb:'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100',oxigenio:'border-cyan-300 bg-cyan-100 text-cyan-950 dark:border-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-100',
 controles:'border-rose-300 bg-rose-100 text-rose-950 dark:border-rose-700 dark:bg-rose-950/70 dark:text-rose-100', laboratorio:'border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-100', imagem:'border-sky-300 bg-sky-100 text-sky-950 dark:border-sky-700 dark:bg-sky-950/70 dark:text-sky-100', especialista:'border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-700 dark:bg-violet-950/70 dark:text-violet-100', problema:'border-orange-300 bg-orange-100 text-orange-950 dark:border-orange-700 dark:bg-orange-950/70 dark:text-orange-100', pendencia:'border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-100', prescricao:'border-blue-300 bg-blue-100 text-blue-950 dark:border-blue-700 dark:bg-blue-950/70 dark:text-blue-100',saps:'border-primary/30 bg-primary/10 text-primary dark:border-primary/50 dark:bg-primary/20 dark:text-primary-foreground',profilaxiaSim:'border-emerald-300 bg-emerald-100 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-100',profilaxiaNao:'border-red-300 bg-red-100 text-red-950 dark:border-red-700 dark:bg-red-950/70 dark:text-red-100'};return items.length?<span className="ml-2 inline-flex max-w-full flex-wrap gap-1 align-middle lg:hidden">{items.map((item,i)=><span key={id+'-mobile-summary-'+i} className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${colors[item.kind]||'border-primary/30 bg-primary/10 text-primary'}`}>{item.label}</span>)}</span>:<span className="ml-2 text-xs font-normal italic text-muted-foreground lg:hidden">Aguardando...</span>}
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
  const touchStart=(event:ReactTouchEvent)=>{if(!open)return;const touch=event.changedTouches[0];touchStartRef.current={x:touch.clientX,y:touch.clientY}}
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
        (id.endsWith('-topico-2') && (!s.confirmacoes?.o2 || !s.confirmacoes?.cabeceira)) ||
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
  },[s])
  useEffect(()=>{
    const fecharEmCascata=(e:KeyboardEvent)=>{
      if(e.key!=='Escape'||!open)return
      const root=rootRef.current
      if(!root||(!root.contains(e.target as Node)&&!root.contains(document.activeElement)))return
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
  useEffect(()=>{
    const root=rootRef.current
    if(!root)return
    const navegarTopicos=(e:KeyboardEvent)=>{
      if(!open||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
      const alvo=e.target as HTMLElement|null
      const summary=alvo?.closest('summary') as HTMLElement|null
      const topic=summary?.parentElement as HTMLDetailsElement|null
      if(!summary||!topic?.id.startsWith('leito-'+numero+'-topico-'))return
      const grid=topic.closest(".p6-topics-grid")
      if(!grid)return
      const topics=Array.from(grid.querySelectorAll<HTMLDetailsElement>('details[data-posicao-topico]'))
        .filter(item=>item.getClientRects().length>0)
        .sort((a,b)=>Number(getComputedStyle(a).order)-Number(getComputedStyle(b).order))
      const index=topics.indexOf(topic)
      if(index<0)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        e.stopPropagation()
        const destino=Math.max(1,Math.min(10,numero+(e.key==='ArrowRight'?1:-1)))
        if(destino!==numero)onJump?.(destino)
        return
      }
      const delta=e.key==='ArrowDown'?1:-1
      const next=Math.max(0,Math.min(topics.length-1,index+delta))
      if(next===index)return
      e.preventDefault()
      topics.forEach((item,i)=>{item.open=i===next})
      window.dispatchEvent(new CustomEvent('uti:topico-navegado',{detail:{numero,id:topics[next].id.split('-topico-')[1]}}))
      topics[next].querySelector<HTMLElement>(':scope > summary')?.focus({preventScroll:true})
      topics[next].scrollIntoView({behavior:'smooth',block:'nearest'})
    }
    root.addEventListener('keydown',navegarTopicos,true)
    return()=>root.removeEventListener('keydown',navegarTopicos,true)
  },[open,numero,onJump])
  // Abrir um leito não deve reabrir automaticamente o último tópico usado.
  // A abertura de tópicos fica explícita pelo clique, Ir para ou navegação.
  useEffect(()=>{
    if(!open)return
    const root=rootRef.current
    root?.querySelectorAll<HTMLDetailsElement>('details[id*="-topico-"]').forEach(details=>{details.open=false})
    root?.querySelectorAll<HTMLDetailsElement>('#leito-'+numero+'-topico-saps3 details').forEach(details=>{details.open=false})
  },[open])
  useEffect(()=>{
    const root=rootRef.current
    if(!root||!open)return
    const aoAbrir=(e:Event)=>{
      const topic=e.target
      if(!(topic instanceof HTMLDetailsElement)||!topic.open||!topic.id.startsWith(`leito-${numero}-topico-`))return
      window.requestAnimationFrame(()=>{
        const cabecalho=document.querySelector<HTMLElement>('.p6-header')?.getBoundingClientRect().bottom??0
        const barra=document.querySelector<HTMLElement>('nav[aria-label="Selecionar paciente"]')?.getBoundingClientRect().bottom??0
        const topo=window.scrollY+topic.getBoundingClientRect().top-Math.max(cabecalho,barra)-16
        window.scrollTo({top:Math.max(0,topo),behavior:'smooth'})
      })
    }
    root.addEventListener('toggle',aoAbrir,true)
    return()=>root.removeEventListener('toggle',aoAbrir,true)
  },[open,numero])
  useEffect(()=>{
    const root=rootRef.current
    if(!root)return
    const campos=(topic:HTMLDetailsElement)=>{
      const summary=topic.querySelector<HTMLElement>(':scope > summary')
      return Array.from(topic.querySelectorAll<HTMLElement>(':scope > summary,button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(el=>el===summary||el.getClientRects().length>0)
    }
    const navegarCampos=(e:KeyboardEvent)=>{
      if(!open||e.key!=='Tab')return
      const alvo=e.target as HTMLElement|null
      const topic=alvo?.closest(`details[id^="leito-${numero}-topico-"]`) as HTMLDetailsElement|null
      if(!topic||!root.contains(topic))return
      const topics=Array.from(root.querySelectorAll<HTMLDetailsElement>(`details[id^="leito-${numero}-topico-"]`))
      const index=topics.indexOf(topic)
      if(index<0)return
      if(!topic.open){
        topic.open=true
        if(!e.shiftKey){
          e.preventDefault()
          window.requestAnimationFrame(()=>{const primeiro=campos(topic)[1]||campos(topic)[0];primeiro?.focus({preventScroll:true})})
        }
        return
      }
      const lista=campos(topic)
      const pos=alvo?lista.indexOf(alvo):-1
      if(pos<0)return
      const saindoFrente=!e.shiftKey&&pos===lista.length-1
      const saindoTras=e.shiftKey&&pos===0
      if(!saindoFrente&&!saindoTras)return
      const next=index+(e.shiftKey?-1:1)
      if(next<0||next>=topics.length)return
      e.preventDefault()
      topics.forEach((item,i)=>{item.open=i===next})
      const destino=topics[next]
      destino.scrollIntoView({behavior:'smooth',block:'nearest'})
      window.requestAnimationFrame(()=>{
        const destinoCampos=campos(destino)
        const primeiro=e.shiftKey?destinoCampos[destinoCampos.length-1]:destinoCampos[1]||destinoCampos[0]
        primeiro?.focus({preventScroll:true})
      })
    }
    root.addEventListener('keydown',navegarCampos,true)
    return()=>root.removeEventListener('keydown',navegarCampos,true)
  },[open,numero])
  const [historico,setHistorico]=useState<{id:string;iniciais:string;nomeCompleto:string;dataNascimento:string;prontuario?:string;idade:string;hospital:string;data_plantao:string;turno:string;salvo_em?:string}[]>([])
  const [historicoId,setHistoricoId]=useState('')
  const [historicoCarregando,setHistoricoCarregando]=useState(false)
  const [historicoVersaoFixa,setHistoricoVersaoFixa]=useState(false)
  const pacientesHistorico=agruparPacientesHistorico(historico)
  const pacienteHistorico=pacientesHistorico.find(grupo=>grupo.versoes.some(v=>v.id===historicoId))
  const [historicoErro,setHistoricoErro]=useState('')
  const [historicoAviso,setHistoricoAviso]=useState('')
  const [arquivando,setArquivando]=useState(false)
  const [acaoPainel,setAcaoPainel]=useState<'novo'|'historico'|'admissao'|null>(null)
  const [novoNome,setNovoNome]=useState('')
  const [novoNascimento,setNovoNascimento]=useState('')
  const [novaIdade,setNovaIdade]=useState('')
  const idadeIdentifica = /^UTI 2(?: - |$)/.test(setorP6(setor))
  const [novoDiagnostico,setNovoDiagnostico]=useState('')
  const [novoTexto,setNovoTexto]=useState('')
  const novoLido=lerCadastroLocal(novoTexto, Number(hoje.slice(0,4)) || undefined)
  const idadeCadastro = (novaIdade || novoLido.idade || '').trim()
  const idadeValida = /^\d{1,3}$/.test(idadeCadastro) && Number(idadeCadastro) <= 130

  const [syncStatus, setSyncStatus] = useState<'carregando'|'salvo'|'pendente'|'erro'>('carregando')
  const [modifiedAt, setModifiedAt] = useState(0)
  const versionRef = useRef(0)
  const serverSnapshotRef = useRef<LeitoState|null>(null)
  const generationRef = useRef<number|null>(null)
  const sendingRef = useRef(false)
  const readyRef = useRef(false)
  const retryRef = useRef(0)
  const recuperarSubstituindoRef = useRef(false)
  const [syncErro,setSyncErro] = useState('')
  const editSeqRef = useRef(0)
  const dirtyRef = useRef(false)
  const stateRef = useRef(s)
  stateRef.current = s

  useEffect(() => {
    let cancelled = false
    // Quando o painel já entregou o snapshot do Supabase, ele é a fonte
    // inicial. Não deixe um cache local antigo apagar o paciente na tela.
    const pendingFromPreviousPage=localStorage.getItem((setor==='UTI'?'uti-painel:pending-':'uti-painel:'+setor+':pending-')+numero)==='1'
    const stored = !initialData || pendingFromPreviousPage ? loadLeito(numero,setor) : null
    const localModified = Number(localStorage.getItem((setor==='UTI'?'uti-painel:modified-':'uti-painel:'+setor+':modified-')+numero)||stored?.savedAt||0)
    // A cópia local é somente recuperação offline. Se foi editada sem
    // sincronizar, deve ser reconciliada antes de qualquer gravação.
    const pendenteAnterior=pendingFromPreviousPage
    if(stored){
      const local=normalizarLeito(stored.data)
      setState(local);stateRef.current=local
      setSavedAt(stored.savedAt);setModifiedAt(localModified)
      if(pendenteAnterior){dirtyRef.current=true;setSyncStatus('pendente')}
    }
    const pull = async () => {
      // A primeira consulta ainda precisa obter versão e geração quando o
      // usuário edita um leito que já apareceu pelo snapshot inicial/cache.
      if(readyRef.current && (dirtyRef.current || sendingRef.current))return
      try {
        const response=await fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store'})
        if(!response.ok)throw Error('Falha ao consultar Supabase')
        const remote=await response.json()
        if(cancelled)return
        if(generationRef.current!==null && generationRef.current!==Number(remote.geracao)){
          // Não descartar os dados do médico enquanto ainda há alterações pendentes.
          if(dirtyRef.current){setSyncStatus('erro');return}
          generationRef.current=Number(remote.geracao)
          // Guardar a última cópia local antes de aceitar a troca de geração.
          try{const atual=stateRef.current;if(atual?.nomeCompleto?.trim())localStorage.setItem((setor==='UTI'?'uti-painel:resgate-':'uti-painel:'+setor+':resgate-')+numero,JSON.stringify({dados:atual,em:Date.now(),motivo:'geracao'}))}catch{}
          removeLeito(numero,setor)
          localStorage.removeItem((setor==='UTI'?'uti-painel:modified-':'uti-painel:'+setor+':modified-')+numero)
          localStorage.removeItem((setor==='UTI'?'uti-painel:pending-':'uti-painel:'+setor+':pending-')+numero)
          localStorage.removeItem((setor==='UTI'?'uti-painel:server-base-':'uti-painel:'+setor+':server-base-')+numero)
          dirtyRef.current=false
          editSeqRef.current++
          versionRef.current=Number(remote?.versao)||0
          serverSnapshotRef.current=normalizarLeito(remote?.dados)
          setState(normalizarLeito(remote?.dados))
          setSavedAt(remote?.dados?Number(remote.saved_at):null)
          setModifiedAt(remote?.dados?Date.now():0)
          setSyncStatus('salvo')
          return
        }
        generationRef.current=Number(remote.geracao)
        if(cancelled)return
        if(dirtyRef.current || sendingRef.current){
          if(!readyRef.current){

            const remoto=normalizarLeito(remote?.dados)
            let base:LeitoState|null=initialData?normalizarLeito(initialData):null
            try {
              const raw=localStorage.getItem((setor==='UTI'?'uti-painel:server-base-':'uti-painel:'+setor+':server-base-')+numero)
              if(raw)base=normalizarLeito(JSON.parse(raw))
            }catch{}
            if ((base && mudouPaciente(base,remote?.dados)) || (!base && remote?.dados)) {
              setSyncErro('O paciente deste leito mudou. As alterações locais foram preservadas.')
              setSyncStatus('erro')
              return
            }
            versionRef.current=Number(remote?.versao)||0
            if(base && remote?.dados){
              // Só republicar campos modificados localmente desde a última
              // versão confirmada, preservando mudanças de outros dispositivos.
              const merged=mesclarAlteracoesLocais(base,stateRef.current,remoto)
              stateRef.current=merged
              setState(merged)
            }else if(remote?.dados){
              // Se não existe base para reconciliar, não sobrescrever o banco.
              setSyncStatus('erro')
              return
            }
            serverSnapshotRef.current=remoto
            localStorage.setItem((setor==='UTI'?'uti-painel:server-base-':'uti-painel:'+setor+':server-base-')+numero,JSON.stringify(remoto))
            readyRef.current=true
            // A edição feita durante o carregamento pode agora ser gravada.
            setModifiedAt(prev=>Math.max(Date.now(),prev+1))
          }
          return
        }
        const remoteModified=remote?.updated_at?new Date(remote.updated_at).getTime():Number(remote?.saved_at||0)
        const remoteVersion=Number(remote?.versao)||0
        // A versão do servidor é a fonte de verdade. Nunca republique automaticamente
        // um cache antigo de outro dispositivo sobre uma versão mais recente.
        // Consultas de polling podem terminar fora de ordem. Uma resposta
        // antiga não pode desfazer uma prescrição já gravada em versão maior.
        if(readyRef.current && remoteVersion<=versionRef.current)return
        readyRef.current=true
        // Quando não há edição local pendente, o servidor é a fonte de verdade.
        // O cache pode conter uma cópia antiga (inclusive vazia) e não deve
        // impedir que os tópicos do leito sejam preenchidos com o banco.
        if(remote?.dados && !dirtyRef.current && !sendingRef.current){
          versionRef.current=Number(remote.versao)||0
          const remoto=normalizarLeito(remote.dados)
          serverSnapshotRef.current=remoto
          try{const anterior=stateRef.current;if(anterior?.nomeCompleto?.trim()&&JSON.stringify(anterior)!==JSON.stringify(remoto))localStorage.setItem((setor==='UTI'?'uti-painel:resgate-':'uti-painel:'+setor+':resgate-')+numero,JSON.stringify({dados:anterior,em:Date.now(),motivo:'atualizacao_remota'}))}catch{}
          setState(remoto)
          stateRef.current=remoto
          setSavedAt(Number(remote.saved_at))
          setModifiedAt(remoteModified)
          saveLeito(numero,remoto,Number(remote.saved_at),setor)
          localStorage.setItem((setor==='UTI'?'uti-painel:modified-':'uti-painel:'+setor+':modified-')+numero,String(remoteModified))
          localStorage.setItem((setor==='UTI'?'uti-painel:server-base-':'uti-painel:'+setor+':server-base-')+numero,JSON.stringify(remoto))
          localStorage.removeItem((setor==='UTI'?'uti-painel:pending-':'uti-painel:'+setor+':pending-')+numero)
          setSyncStatus('salvo')
        }else{
          versionRef.current=remoteVersion
          serverSnapshotRef.current=normalizarLeito(remote?.dados)
          // Servidor vazio não autoriza ressuscitar um registro do cache.
          if(!remote?.dados && !dirtyRef.current){
            // Uma resposta vazia não deve destruir a última cópia de um paciente.
            if(stateRef.current?.nomeCompleto?.trim()){
              try{localStorage.setItem((setor==='UTI'?'uti-painel:resgate-':'uti-painel:'+setor+':resgate-')+numero,JSON.stringify({dados:stateRef.current,em:Date.now(),motivo:'servidor_vazio'}))}catch{}
              setSyncErro('O banco retornou um leito vazio. Dados locais preservados para resgate; verifique o histórico antes de limpar.');setSyncStatus('erro');return
            }
            removeLeito(numero,setor)
            localStorage.removeItem((setor==='UTI'?'uti-painel:modified-':'uti-painel:'+setor+':modified-')+numero)
            localStorage.removeItem((setor==='UTI'?'uti-painel:pending-':'uti-painel:'+setor+':pending-')+numero)
            localStorage.removeItem((setor==='UTI'?'uti-painel:server-base-':'uti-painel:'+setor+':server-base-')+numero)
            const vazio=createLeito()
            setState(vazio);stateRef.current=vazio
            setSavedAt(null);setModifiedAt(0)
          }
          setSyncStatus('salvo')
        }
      }catch(e){if(!cancelled){setSyncErro(e instanceof Error?e.message:'Não foi possível consultar o banco');setSyncStatus('erro')}}
    }
    void pull()
    const poll=window.setInterval(()=>{void pull()},1500)
    const onFocus=()=>{void pull()}
    window.addEventListener('focus',onFocus)
    document.addEventListener('visibilitychange',onFocus)
    return ()=>{cancelled=true;window.clearInterval(poll);window.removeEventListener('focus',onFocus);document.removeEventListener('visibilitychange',onFocus)}
  },[numero,setor])

  // O mesmo caminho salva autosave, HDA, admissões, exame e recuperação.
  // Consulta a versão real antes do PUT, preservando os dados não sincronizados.
  const sincronizarLeito = useCallback(async ():Promise<boolean>=>{
    if(!dirtyRef.current)return true
    if(sendingRef.current)return false
    sendingRef.current=true
    let seq=editSeqRef.current
    try{
      const leitura=await fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store'})
      if(!leitura.ok)throw Error('Não foi possível consultar a versão atual do leito ('+leitura.status+')')
      const remote=await leitura.json()
      if(!Number.isInteger(Number(remote?.geracao))||!Number.isInteger(Number(remote?.versao)))
        throw Error('Resposta incompleta do banco; nenhuma substituição realizada.')
      if(generationRef.current!==null && generationRef.current!==Number(remote.geracao))
        throw Error('Painel foi reiniciado em outra aba. A cópia local foi preservada; não sobrescrever o banco.')
      generationRef.current=Number(remote.geracao)
      if(seq!==editSeqRef.current)return false
      const versao=Number(remote.versao)
      const remoto=normalizarLeito(remote.dados)
      let base=serverSnapshotRef.current
      if(!base){
        try{
          const raw=localStorage.getItem((setor==='UTI'?'uti-painel:server-base-':'uti-painel:'+setor+':server-base-')+numero)
          if(raw)base=normalizarLeito(JSON.parse(raw))
        }catch{}
      }
      if(mudouPaciente(base,remote?.dados)){
        throw Error('O paciente deste leito mudou. As alterações locais foram preservadas e o prontuário atual não foi sobrescrito.')
      }
      if(recuperarSubstituindoRef.current && leitoOcupado(remote?.dados) && mudouPaciente(stateRef.current,remote?.dados)){
        throw Error('Libere o leito ocupado antes de recuperar outro paciente.')
      }
      if(!recuperarSubstituindoRef.current && versao!==versionRef.current && remote?.dados && base){
        const mesclado=mesclarAlteracoesLocais(base,stateRef.current,remoto)
        stateRef.current=mesclado
        setState(mesclado)
        seq=++editSeqRef.current
      }
      versionRef.current=versao
      serverSnapshotRef.current=remoto
      readyRef.current=true
      const snapshot=stateRef.current
      const gravacao=await fetch(rotaSetor('/api/leito',setor),{
        method:'PUT',headers:{'content-type':'application/json'},
        body:JSON.stringify({numero,dados:snapshot,savedAt:Date.now(),versao,geracao:generationRef.current,hospital,data:hoje,turno})
      })
      if(!gravacao.ok){
        const info=await gravacao.json().catch(()=>({}))
        if(gravacao.status===409) {
          // Outro dispositivo gravou antes. Na próxima tentativa, mesclar novamente.
          setSyncStatus('pendente')
          throw Error('Conflito de versão com outra aba; tentando novamente sem descartar as alterações.')
        }
        throw Error(String(info?.error||'Falha ao salvar ('+gravacao.status+')'))
      }
      const result=await gravacao.json()
      if(!result?.ok || !Number.isFinite(Number(result.versao)))
        throw Error('O banco não confirmou a gravação.')
      versionRef.current=Number(result.versao)
      serverSnapshotRef.current=snapshot
      localStorage.setItem((setor==='UTI'?'uti-painel:server-base-':'uti-painel:'+setor+':server-base-')+numero,JSON.stringify(snapshot))
      const hora=Date.now()
      setSavedAt(hora)
      retryRef.current=0
      recuperarSubstituindoRef.current=false
      setSyncErro('')
      if(seq===editSeqRef.current){
        dirtyRef.current=false
        localStorage.removeItem((setor==='UTI'?'uti-painel:pending-':'uti-painel:'+setor+':pending-')+numero)
        localStorage.setItem((setor==='UTI'?'uti-painel:modified-':'uti-painel:'+setor+':modified-')+numero,String(hora))
        setSyncStatus('salvo')
      }else setSyncStatus('pendente')
      return true
    }catch(e){
      const msg=e instanceof Error?e.message:'Erro desconhecido ao gravar'
      setSyncErro(msg)
      setSyncStatus('erro')
      retryRef.current++
      return false
    }finally{
      sendingRef.current=false
      // Reagendar imediatamente só se houve uma nova edição durante a requisição.
      // Falhas comuns aguardam o intervalo de 4 s, evitando um loop de PUTs.
      if(dirtyRef.current && seq!==editSeqRef.current)setModifiedAt(prev=>Math.max(Date.now(),prev+1))
    }
  },[numero,hospital,hoje,turno,setor])

  useEffect(()=>{
    if(savedAt===null||modifiedAt===0)return
    try{
      saveLeito(numero,s,savedAt,setor)
      localStorage.setItem((setor==='UTI'?'uti-painel:modified-':'uti-painel:'+setor+':modified-')+numero,String(modifiedAt))
    }catch{}
    if(!dirtyRef.current)return
    const timer=window.setTimeout(()=>{void sincronizarLeito()},500)
    return()=>window.clearTimeout(timer)
  },[numero,s,savedAt,modifiedAt,sincronizarLeito])

  useEffect(()=>{
    if(!dirtyRef.current)return
    const retry=window.setInterval(()=>{
      if(dirtyRef.current&&!sendingRef.current)void sincronizarLeito()
    },4000)
    return()=>window.clearInterval(retry)
  },[numero,modifiedAt,savedAt,sincronizarLeito])

  // Leitura de volta do banco: o botão geral nunca confunde cache com salvamento.
  const confirmarLeitoNoBanco=useCallback(async ():Promise<boolean>=>{
    const limite=Date.now()+21000
    while(Date.now()<limite){
      if(dirtyRef.current && readyRef.current && !sendingRef.current)
        setModifiedAt(prev=>Math.max(Date.now(),prev+1))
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
  },[numero,savedAt,hospital,hoje,turno,setor])


  useEffect(()=>{if(!readyRef.current&&!dirtyRef.current)return;window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,dados:s,salvoEm:savedAt}}))},[numero,s,savedAt])
  const clear = useCallback(async () => {
    if(!stateRef.current.nomeCompleto?.trim()){setHistoricoErro('Informe o nome completo antes de limpar o leito.');return}
    if(generationRef.current===null || !readyRef.current){setHistoricoErro('Aguarde a conexão com o banco antes de limpar.');return}
    setHistoricoErro('')
    setSyncStatus('pendente')
    try{
      // Grava qualquer edição pendente antes de arquivar.
      if(dirtyRef.current){
        const save=await fetch(rotaSetor('/api/leito',setor),{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({numero,dados:stateRef.current,savedAt:savedAt??Date.now(),versao:versionRef.current,geracao:generationRef.current,hospital,data:hoje,turno})})
        if(!save.ok)throw Error('Não foi possível salvar os dados atuais. O leito não foi apagado.')
        const result=await save.json()
        if(!result?.ok||!Number.isSafeInteger(Number(result.versao)))throw Error('O banco não confirmou os dados antes de liberar o leito.')
        versionRef.current=Number(result.versao)
        dirtyRef.current=false
      }
      const qs=new URLSearchParams({numero:String(numero),versao:String(versionRef.current),geracao:String(generationRef.current),hospital,data:hoje,turno})
      const response=await fetch(rotaSetor('/api/leito?'+qs.toString(),setor),{method:'DELETE'})
      const liberado=await response.json().catch(()=>({}))
      if(!response.ok||liberado?.ok!==true)throw Error(liberado?.error||'Não foi possível confirmar a liberação do leito.')
      removeLeito(numero,setor)
      localStorage.removeItem((setor==='UTI'?'uti-painel:modified-':'uti-painel:'+setor+':modified-')+numero)
      localStorage.removeItem((setor==='UTI'?'uti-painel:pending-':'uti-painel:'+setor+':pending-')+numero)
      localStorage.removeItem((setor==='UTI'?'uti-painel:server-base-':'uti-painel:'+setor+':server-base-')+numero)
      setState(createLeito())
      stateRef.current=createLeito()
      setSavedAt(null)
      setModifiedAt(0)
      versionRef.current=Number(liberado.versao)||0
      serverSnapshotRef.current=null
      dirtyRef.current=false
      editSeqRef.current++
      setSyncStatus('salvo')
      await listarHistorico()
    }catch(e){setSyncStatus('erro');setHistoricoErro(e instanceof Error?e.message:'Falha ao limpar leito')}
  }, [numero,hospital,hoje,turno,savedAt,setor])

  const update = useCallback((fn: (s: LeitoState) => LeitoState) => {
    // A alteração permanece recuperável mesmo ao trocar de preview.
    const atualizado=reconcileProblems(stateRef.current,fn(stateRef.current))
    try{localStorage.setItem((setor==='UTI'?'uti-painel:pending-':'uti-painel:'+setor+':pending-')+numero,'1')}catch{}
    stateRef.current=atualizado
    setState(atualizado)
    setSavedAt((prev) => prev ?? Date.now())
    setModifiedAt(Date.now())
    dirtyRef.current=true
    editSeqRef.current++
    setSyncStatus('pendente')
  }, [numero,setor])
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
    const limite=Date.now()+18000
    while(Date.now()<limite){
      if(dirtyRef.current && !sendingRef.current)await sincronizarLeito()
      try{
        const resposta=await fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store'})
        if(resposta.ok){
          const banco=await resposta.json()
          if(banco?.dados && confere(banco.dados as LeitoState))return true
        }
      }catch{}
      await new Promise<void>(resolve=>window.setTimeout(resolve,600))
    }
    return false
  },[numero,sincronizarLeito,setor])
  const set = useCallback((patch: Partial<LeitoState>) => update((p) => ({ ...p, ...patch })), [update])

  const iniciarNovoPaciente = async (nomeInformado:string,nascimentoInformado:string,diagnosticoInformado:string) => {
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

    const identidade = { nomeCompleto: nome, dataNascimento: nascimento, prontuario: novoLido.prontuario }
    const avisoOutroPaciente = 'O leito já tem um prontuário com outra identificação. Use outro leito ou transfira o paciente atual antes de cadastrar.'
    const atual = stateRef.current
    if (identificacaoDivergente(atual, identidade)) {
      window.alert(avisoOutroPaciente)
      return
    }
    try {
      const resposta = await fetch(rotaSetor('/api/leito?numero=' + numero, setor), { cache:'no-store' })
      if (!resposta.ok) throw Error('Não foi possível conferir o leito no banco.')
      const remoto = await resposta.json()
      if (remoto.dados && identificacaoDivergente(remoto.dados, identidade)) throw Error(avisoOutroPaciente)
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
    if (identificacaoDivergente(antesDeAtualizar, identidade)) {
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
    update(prev => ({ ...prev, ...campos }))
    setHistoricoAviso('SALVANDO IDENTIFICAÇÃO NO BANCO...')
    const confirmado = await confirmarSalvamento(dados =>
      Object.entries(campos).every(([campo,valor]) => dados[campo as keyof LeitoState] === valor)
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
    const topicos=BUSCA_TOPICOS_P6.filter(item=>(item.id!=='10'||setorTemPrescricaoP6(setor))&&normalizaBusca(item.label).includes(q))
    return [...leitos,...paciente,...topicos].slice(0,8)
  })()
  const abrirResultadoBusca=(item:{label:string;id:string})=>{
    setBuscaTopico(item.label)
    setBuscaIndex(0)
    if(item.id.startsWith('__leito-')){const alvo=Number(item.id.slice(9));setSeletorTopicos(false);if(alvo!==numero&&onJump)onJump(alvo);else document.getElementById('leito-'+alvo)?.scrollIntoView({behavior:'smooth',block:'start'});return}
    const el=document.getElementById('leito-'+numero+'-topico-'+item.id) as HTMLDetailsElement|null
    if(!el)return
    setSeletorTopicos(false)
    el.open=true
    window.setTimeout(()=>{el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('ring-2','ring-primary','bg-primary/10');window.setTimeout(()=>el.classList.remove('ring-2','ring-primary','bg-primary/10'),1800)},40)
  }


  useEffect(() => {
    const receberCondutas = (event: Event) => {
      const detalhe = (event as CustomEvent<{ numero: number; condutas: string[] }>).detail
      if (detalhe?.numero !== numero || !Array.isArray(detalhe.condutas)) return
      update((anterior) => ({ ...anterior, condutas: detalhe.condutas }))
    }
    window.addEventListener('uti:condutas-popup', receberCondutas)
    return () => window.removeEventListener('uti:condutas-popup', receberCondutas)
  }, [numero, update])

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

  useEffect(()=>{const manejar=(ev:Event)=>{const d=(ev as CustomEvent<{numero:number;chave:string;valor:boolean;id?:string}>).detail;if(!d||d.numero!==numero)return;update(st=>d.id?({...st,p6Problemas:(st.p6Problemas||[]).map(p=>p.id===d.id?{...p,status:d.valor?'manejado':'ativo'}:p)}):({...st,probResolvido:{...st.probResolvido,[d.chave]:d.valor}}))};window.addEventListener('uti:problema-manejado',manejar);return()=>window.removeEventListener('uti:problema-manejado',manejar)},[numero,update])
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
    const dados=stateRef.current
    if(!sapsRequerJustificativa(dados,setor))return true
    const escolha=await perguntarSaps(numero,profissional,acao)
    if(escolha.tipo==='abrir'){abrirSapsDoLeito(numero);return false}
    if(escolha.tipo==='cancelar'||identidadeSaps(dados)!==identidadeSaps(stateRef.current))return false
    adicionarJustificativa(escolha.registro)
    if(acao==='limpar'&&!(await confirmarSalvamento(atual=>atual.saps3Justificativas?.some(j=>j.id===escolha.registro.id)===true))){
      setHistoricoErro('A justificativa ainda não foi confirmada no banco. O leito foi preservado.')
      return false
    }
    return true
  }
  const arquivar=async()=>{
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
      recuperarSubstituindoRef.current=true
      update(()=>recuperado)
      setHistoricoAviso('RECUPERAÇÃO CONFIRMADA — SALVANDO NO SUPABASE...')
      const gravado=await sincronizarLeito()
      if(gravado){
        const resposta=await fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store'})
        const banco=resposta.ok?await resposta.json():null
        if(banco?.dados && mesmoConteudo(normalizarLeito(banco.dados),recuperado)){
          setHistoricoAviso('PACIENTE RECUPERADO E CONFIRMADO NO BANCO')
          return
        }
      }
      setHistoricoAviso('RECUPERAÇÃO VISÍVEL NESTA ABA, MAS NÃO CONFIRMADA NO BANCO')
      setHistoricoErro('A gravação não foi confirmada. Preserve esta aba. '+(syncErro||''))
    }catch(e){setHistoricoErro(e instanceof Error?e.message:'Falha ao recuperar')}
  }

  const auto = computeAutoProblems(s)
  const ativos = PROBLEMAS.filter((p) => isProblemaAtivo(s, p.k, auto) && !s.probResolvido[p.k]).length
  const sangramento = isProblemaAtivo(s, 'sangramento', auto) && !s.probResolvido.sangramento
  const nomeCabecalho=s.nomeCompleto?.trim()||''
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
  const sectionProps = { s, set, update, confirmarSalvamento, hoje, numero, hospital, profissional }
  const procAmanha = procedimentoAmanha(s, hoje)
  const trocaAtb = atbsFinalizando(s, hoje).length > 0

  return (
    <article ref={rootRef} data-p6-viewer={somenteLeitura?'true':'false'} onTouchStart={touchStart} onTouchEnd={touchEnd} id={`leito-${numero}`} className={cn('nextpep-clinical-section p6-nextpep-shell scroll-mt-4 overflow-visible rounded-lg border border-border bg-card shadow-sm',!open&&'min-h-12 lg:min-h-[72px]')}>
      <h2 className={cn('p6-leito-heading', open && 'p6-leito-heading-active')}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={(event)=>{
            if((event.target as HTMLElement).closest('[data-leito-numero]')){
              if(onJump) onJump(numero)
              else toggle()
              return
            }
            toggle()
          }}
          className={cn(
            'p6-cabecalho-compacto flex min-h-[72px] w-full min-w-0 items-start gap-2 px-2 py-3 text-left transition-colors sm:gap-3 sm:px-3',
            open ? 'bg-primary text-primary-foreground' : 'rounded-lg',
            !open && (numero % 2 === 1
              ? 'bg-sky-100/80 hover:bg-sky-100 dark:bg-sky-950/70 dark:hover:bg-sky-950'
              : 'bg-white hover:bg-slate-50 dark:bg-card dark:hover:bg-muted'),
          )}
          aria-label={open ? `Recolher ${label}` : `Abrir ${label}`}
        >
          <span
            className={cn(
              'flex shrink-0 items-center justify-center text-2xl font-black tabular-nums sm:text-3xl',
              open ? 'text-primary-foreground' : 'text-primary',
            )}
            aria-hidden="true"
            data-leito-numero="true"
          >
            {rotuloLeitoP6(setor,numero)}
          </span>
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-0">
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0">
              <span className="min-w-0 max-w-full break-words text-sm font-extrabold leading-tight tracking-wide sm:text-lg" title={nomeCabecalho}>{nomeCabecalho||s.iniciais||'Leito livre'}{leitoTemPendencias(s)&&<span className="ml-1 hidden font-bold text-red-600 lg:inline" title="Há campos pendentes neste leito">*</span>}</span>
              {idadeCabecalho&&<span className={cn('shrink-0 text-[11px] font-bold leading-tight sm:text-sm',open?'text-primary-foreground/90':'text-muted-foreground')}>{idadeCabecalho}</span>}
            </span>
            <span className={cn('break-words text-[10px] leading-tight sm:text-xs', open ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
              HD: {s.diag || 'Sem diagnóstico'}<span className="hidden lg:inline">{setor!=='Pediatria'&&saps3Pontos!==null?' · SAPS 3: '+saps3Pontos+(mortalidadeSaps3?' · Mortalidade Brasil: '+mortalidadeSaps3+'%':''):''}</span>
            </span>
            <span className={cn('hidden lg:inline break-words text-[10px] leading-tight sm:text-xs',open?'text-primary-foreground/90':'text-muted-foreground')} title={comorbidadesCabecalho}>Comorbidades: {comorbidadesCabecalho}</span>
            <span className={cn('hidden lg:inline break-words text-[10px] leading-tight sm:text-xs',open?'text-primary-foreground/90':'text-muted-foreground')} title={alergiasCabecalho}>Alergias: {alergiasCabecalho}</span>
          </span>
          <span className={cn('hidden shrink-0 flex-col items-end gap-0.5 lg:flex',syncStatus==='erro'&&'max-lg:flex')}>
            <span aria-live="polite" className={cn('rounded px-1 py-0.5 text-[9px] font-bold',open?'bg-primary-foreground/20 text-primary-foreground':'bg-muted text-muted-foreground',syncStatus==='erro'&&'bg-destructive text-white')} title={syncStatus==='erro'?(syncErro||'Dados sem confirmação no banco. Verifique a conexão.'):syncStatus==='pendente'?'Aguardando gravação no banco.':''}>{syncStatus==='erro'?'NÃO SALVO':syncStatus==='pendente'?'SALVANDO':syncStatus==='carregando'?'CARREGANDO':savedAt!==null?'SALVO NO BANCO':'CONECTADO'}</span>
            {syncStatus==='erro'&&<button type="button" title={syncErro||'Falha ao salvar'} aria-label="Ver motivo da falha e tentar novamente" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-white" onClick={()=>{window.alert('LEITO '+rotuloLeitoP6(setor,numero)+' — NÃO SALVO\\n\\n'+(syncErro||'Falha de comunicação com o banco. Dados locais preservados.')+'\\n\\nO aplicativo tentará salvar novamente. Não feche esta aba.');void sincronizarLeito()}}>!</button>}
            {sangramento&&<span title="Sangramento" aria-label="Sangramento" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">S</span>}
            {procAmanha&&<span title="Procedimento amanhã" aria-label="Procedimento amanhã" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">P</span>}
            {trocaAtb&&<span title="Troca de antibiótico" aria-label="Troca de antibiótico" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">A</span>}
          </span>
          {ativos > 0 && (
            <span
              className={cn(
                'hidden lg:inline rounded-full px-1.5 py-0.5 text-[9px] font-semibold tabular-nums sm:px-2 sm:text-[11px]',
                open ? 'bg-primary-foreground/20' : 'bg-warning/20 text-warning-foreground',
              )}
            >
              <span title={`${ativos} ${ativos===1?'problema':'problemas'} ativos`} aria-label={`${ativos} ${ativos===1?'problema':'problemas'} ativos`}>{ativos}</span>
            </span>
          )}
          <ChevronDown
            className={cn('size-5 shrink-0 transition-transform', open && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
      </h2>

      {open && <PesquisaDoLeito numero={numero} bodyId={bodyId} />}
      <fieldset disabled={somenteLeitura} id={bodyId} hidden={!open} className="p6-bed-responsive p-2 text-sm font-normal [&_label]:!text-sm [&_label]:!font-bold [&_input]:!text-sm [&_input]:!font-normal  [&_textarea]:!text-sm [&_textarea]:!font-normal  [&_select]:!text-sm [&_select]:!font-normal  [&_p]:!text-sm [&_button]:!text-sm [&_button]:!font-normal [&_button]:!italic [&_span]:!text-sm sm:p-3">
        <div onClickCapture={e=>{const target=e.target as HTMLElement;const summary=target.closest('summary');if(!summary)return;const topic=summary.parentElement as HTMLDetailsElement|null;if(!topic?.id.startsWith('leito-'+numero+'-topico-')||topic.open)return;const grid=topic.closest(".p6-topics-grid");if(!grid)return;grid.querySelectorAll<HTMLDetailsElement>('details[data-topico-leito]').forEach(other=>other.classList.remove('p6-last-open'));topic.classList.add('p6-last-open');grid.querySelectorAll<HTMLDetailsElement>('details[data-topico-leito][open]').forEach(other=>{if(other!==topic&&!other.contains(topic))other.open=false});grid.querySelectorAll<HTMLElement>('[data-p6-fechar-origem]').forEach(node=>node.remove());if(window.matchMedia('(max-width: 1023px)').matches){requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!topic.isConnected||!topic.open)return;const sticky=Array.from(document.querySelectorAll<HTMLElement>('[style*=sticky],.sticky')).filter(el=>{const r=el.getBoundingClientRect();return r.top<=8&&r.bottom>8&&r.bottom<window.innerHeight/2});const offset=Math.max(100,...sticky.map(el=>el.getBoundingClientRect().bottom+12));const rect=topic.getBoundingClientRect();if(rect.top<offset||rect.top>offset+120)window.scrollTo({top:Math.max(0,window.scrollY+rect.top-offset),behavior:'instant'})}))}}} data-grupo-mobile={grupoMobile??undefined} data-topic-columns={topicosColunas} style={{"--p6-topic-count":topicosColunas} as CSSProperties} className={cn("p6-topics-grid p6-grupos-mobile lg:!grid-cols-1 mx-auto grid w-full min-w-0 max-w-none gap-2 pb-3 [&>*]:min-w-0 [&_input]:min-w-0 [&_select]:min-w-0 [&_.grid]:min-w-0 [&>details[open]]:col-span-full [&>details[open]]:row-start-auto",topicosColunas===1?"grid-cols-1 md:grid-cols-1":topicosColunas===3?"grid-cols-1 md:grid-cols-3":topicosColunas===4?"grid-cols-1 md:grid-cols-4":"grid-cols-1 md:grid-cols-2")}>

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
              <details data-topico-leito="true" data-posicao-topico="110" data-faixa-topico="true" style={{'--posicao-topico':110} as CSSProperties} data-mobile-grupo="exames" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('exames')}} id={`leito-${numero}-topico-8`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true">{alertasTopicosP6(s)['8']?.length>0&&<span className="p6-topic-alert text-red-600 font-black" title={alertasTopicosP6(s)['8'].join(' • ')}>*</span>}</span><FlaskConical aria-hidden="true" size={18} color="#0d9488" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label"><span className="lg:hidden">Laboratório</span><span className="hidden lg:inline">Laboratório e Culturas</span>{mobileBadges('8')}</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Laboratório e culturas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-8') as HTMLDetailsElement|null;if(el)el.open=false}}><Laboratorio {...sectionProps} parte="separado" /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-8') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
              <details data-topico-leito="true" data-posicao-topico="120" data-faixa-topico="false" style={{'--posicao-topico':120} as CSSProperties} data-mobile-grupo="exames" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('exames')}} id={`leito-${numero}-topico-gasometria`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background">
            <summary className="cursor-pointer px-3 py-3 text-base font-semibold">
              <span className="p6-topic-topline">
                <span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span>
                <Activity aria-hidden="true" size={18} className="mr-2 inline-block shrink-0 text-teal-600"/>
                <span className="p6-topic-label">Gasometria</span>
              </span>
            <ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary>
            <AtalhoErrorBoundary inline nome="Gasometria" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-gasometria') as HTMLDetailsElement|null;if(el)el.open=false}}><Gasometria {...sectionProps}/></AtalhoErrorBoundary>
          </details>
              <details data-topico-leito="true" data-posicao-topico="125" data-faixa-topico="false" style={{'--posicao-topico':125} as CSSProperties} data-mobile-grupo="exames" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('exames')}} id={`leito-${numero}-topico-culturas`} data-mobile-only="true" className="min-w-0 scroll-mt-24 rounded-lg border bg-background lg:hidden">
            <summary className="cursor-pointer px-3 py-2 font-semibold"><span className="p6-topic-topline"><FlaskConical aria-hidden="true" size={18} className="mr-2 shrink-0"/><span className="p6-topic-label">Culturas</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary>
            <AtalhoErrorBoundary inline nome="Culturas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-culturas') as HTMLDetailsElement|null;if(el)el.open=false}}>
              <Laboratorio {...sectionProps} parte="culturas"/>
            </AtalhoErrorBoundary>
          </details>
              <details data-topico-leito="true" data-posicao-topico="160" data-faixa-topico="false" style={{'--posicao-topico':160} as CSSProperties} data-mobile-grupo="exames" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('exames')}} id={`leito-${numero}-topico-17`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true">{alertasTopicosP6(s)['17']?.length>0&&<span className="p6-topic-alert text-red-600 font-black" title={alertasTopicosP6(s)['17'].join(' • ')}>*</span>}</span><ScanLine aria-hidden="true" size={18} color="#0284c7" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Exames de imagem{mobileBadges('17')}</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-2 pb-2"><AtalhoErrorBoundary inline nome="Exames de imagem" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-17') as HTMLDetailsElement|null;if(el)el.open=false}}><ExamesImagem {...sectionProps}/></AtalhoErrorBoundary></div></details>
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
              <ListChecks aria-hidden="true" size={18} className="mr-2 inline-block shrink-0 align-text-bottom text-primary"/>
              <span className="p6-topic-label">Plano do plantão</span>
              </span>
              <ChevronDown aria-hidden="true" className={cn('size-4 shrink-0',grupoMobile==='plano'&&'rotate-180')}/>
            </button>
            <div className="p6-grupo-subtopicos" id={`leito-${numero}-grupo-plano`}>
              <details data-topico-leito="true" data-posicao-topico="170" data-faixa-topico="false" style={{'--posicao-topico':170} as CSSProperties} data-mobile-grupo="plano" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('plano')}} id={`leito-${numero}-topico-12`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><ListChecks aria-hidden="true" size={18} color="#ea580c" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Problemas ativos{mobileBadges('12')}</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Problemas ativos" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-12') as HTMLDetailsElement|null;if(el)el.open=false}}><Problemas {...sectionProps} /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-12') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
              <details data-topico-leito="true" data-posicao-topico="180" data-faixa-topico="true" style={{'--posicao-topico':180} as CSSProperties} data-mobile-grupo="plano" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('plano')}} id={`leito-${numero}-topico-13`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true">{alertasTopicosP6(s)['13']?.length>0&&<span className="p6-topic-alert text-red-600 font-black" title={alertasTopicosP6(s)['13'].join(' • ')}>*</span>}</span><ClockAlert aria-hidden="true" size={18} color="#d97706" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Pendências{mobileBadges('13')}</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Pendências" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-13') as HTMLDetailsElement|null;if(el)el.open=false}}><Pendencias {...sectionProps} /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-13') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
              <details data-topico-leito="true" data-posicao-topico="190" data-faixa-topico="true" style={{'--posicao-topico':190} as CSSProperties} data-mobile-grupo="plano" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('plano')}} id={`leito-${numero}-topico-14`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><ClipboardCheck aria-hidden="true" size={18} color="#16a34a" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Condutas</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Condutas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-14') as HTMLDetailsElement|null;if(el)el.open=false}}><Condutas {...sectionProps} setor={setor} /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-14') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
              <details data-topico-leito="true" data-posicao-topico="210" data-faixa-topico="false" style={{'--posicao-topico':210} as CSSProperties} data-mobile-grupo="plano" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('plano')}} id={`leito-${numero}-topico-15`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Target aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom" /><span className="p6-topic-label">Plano de cuidado</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-2 pb-2"><AtalhoErrorBoundary inline nome="Metas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-15') as HTMLDetailsElement|null;if(el)el.open=false}}><Metas {...sectionProps} /></AtalhoErrorBoundary></div></details>
              <details data-topico-leito="true" data-posicao-topico="150" data-faixa-topico="true" style={{'--posicao-topico':150} as CSSProperties} data-mobile-grupo="plano" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('plano')}} id={`leito-${numero}-topico-11`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true">{alertasTopicosP6(s)['11']?.length>0&&<span className="p6-topic-alert text-red-600 font-black" title={alertasTopicosP6(s)['11'].join(' • ')}>*</span>}</span><Stethoscope aria-hidden="true" size={18} color="#7c3aed" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">{TITULO_ESPECIALISTAS_P6}{mobileBadges('11')}</span></span><ChevronDown size={16} aria-hidden="true" className="p6-subtopico-seta hidden shrink-0 transition-transform motion-reduce:transition-none max-lg:block"/></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Especialistas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-11') as HTMLDetailsElement|null;if(el)el.open=false}}><AvaliacaoPreviaEspecialistas {...sectionProps} /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-11') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
            </div>
          </section>
          <details data-topico-leito="true" data-posicao-topico="10" data-faixa-topico="false" style={{'--posicao-topico':10} as CSSProperties} id={`leito-${numero}-topico-1`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="p6-topic-number mr-3 inline-flex items-center justify-center text-3xl font-black leading-none text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><UserRound aria-hidden="true" size={18} color="#64748b" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Identificação</span></span></summary><div className="px-1 pb-2">        <div className="p6-history-panel w-full min-w-0 mb-2 rounded-md border p-2 text-xs">
          <div className="p6-patient-actions grid grid-cols-2 gap-2">
            <button type="button" disabled={arquivando} onClick={() => void arquivar()} className="flex min-w-0 min-h-16 flex-row flex-wrap items-center justify-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 4h12l3 3v13H4V4z"/><path d="M8 4v6h8V4M8 20v-6h8v6"/></svg><span>Salvar prontuário</span></button>
            <button type="button" onClick={() => setAcaoPainel(acaoPainel==='novo'?null:'novo')} className="flex min-w-0 min-h-16 flex-row flex-wrap items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-400 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-amber-950 shadow-sm transition hover:bg-amber-500"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="7" r="3.5"/><path d="M2.5 20c.4-4 2.8-6 6.5-6s6.1 2 6.5 6M18 8v8M14 12h8"/></svg><span>Novo paciente</span></button>
            <button type="button" disabled={historicoCarregando} onClick={() => { if(acaoPainel==='historico'){setAcaoPainel(null);return} setAcaoPainel('historico');void consultarHistorico() }} className="flex min-w-0 min-h-16 flex-row flex-wrap items-center justify-center gap-2 rounded-xl border border-sky-600/30 bg-sky-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg><span>Consultar histórico</span></button>
            <button data-p6-import type="button" onClick={() => setAcaoPainel(acaoPainel==='admissao'?null:'admissao')} className="flex min-w-0 min-h-16 flex-row flex-wrap items-center justify-center gap-2 rounded-xl border border-violet-500/30 bg-violet-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-violet-700"><span>Admissão completa</span></button>
          </div>
          {acaoPainel==='novo'&&<div className="mt-2 rounded-lg border bg-background p-3">
            <p className="mb-2 text-xs font-bold">Novo prontuário — preenchimento local</p>
            <textarea aria-label="Texto do novo paciente" rows={7} value={novoTexto} onChange={e=>{setNovoTexto(e.target.value);setNovoNome('');setNovoNascimento('');setNovoDiagnostico('')}} className="min-h-40 w-full rounded-md border bg-background p-3 text-sm" placeholder={"Cole as informações básicas: nome, nascimento ou idade, admissão, diagnóstico e procedência."}/>
            {idadeIdentifica&&<label className="mt-2 block text-sm">Idade em anos<input type="number" inputMode="numeric" min={0} max={130} step={1} value={novaIdade || novoLido.idade || ''} onChange={e=>setNovaIdade(e.target.value)} className="mt-1 block w-full rounded border bg-background p-2"/></label>}
            {novoLido.nome&&<p className="mt-2 text-xs text-muted-foreground">{novoLido.nome}{novoLido.idade&&' · '+novoLido.idade+' anos'}{novoLido.admissao&&' · DIH: '+novoLido.admissao.split('-').reverse().join('/')}{novoLido.procedencia&&' · Procedência: '+novoLido.procedencia}{!novoLido.nascimento&&' · Nascimento não informado'}</p>}
            <div className="mt-2 flex flex-wrap justify-end gap-2"><button type="button" className="rounded-md border px-3 py-2 text-xs font-semibold" onClick={()=>setAcaoPainel(null)}>Cancelar</button><button type="button" className="rounded-md bg-amber-500 px-3 py-2 text-xs font-bold text-amber-950" onClick={()=>{const nome=(novoNome||novoLido.nome).trim(),nascimento=(novoNascimento||novoLido.nascimento).trim();if(!nome||(idadeIdentifica ? !idadeValida : (!nascimento&&!novoLido.idade))){window.alert(idadeIdentifica?'Informe o nome completo e a idade em anos.':'Informe o nome completo e a data de nascimento ou a idade em anos.');return}void iniciarNovoPaciente(nome,nascimento,novoDiagnostico||novoLido.diagnostico)}}>{s.nomeCompleto?.trim()?'Atualizar identificação':'Criar prontuário'}</button></div>
          </div>}
          {acaoPainel==='historico'&&<div className="mt-2">
            <HistoricoTextosOriginais registros={s.importacoesOriginaisP6} onDelete={id=>{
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
              <div className="p6-history-patient-picker mt-2 flex min-w-0 flex-wrap items-center gap-2">
                <select aria-label="Paciente anterior" className="h-11 min-w-0 flex-[1_1_230px] max-w-full rounded-md border bg-background px-2 py-1" value={pacienteHistorico?.chave||''} onChange={e=>{const grupo=pacientesHistorico.find(x=>x.chave===e.target.value);setHistoricoId(grupo?.paciente.id||'');setHistoricoVersaoFixa(Boolean(grupo?.identificacaoDivergente))}}><option value="">Nenhum / paciente novo</option>{pacientesHistorico.map(grupo=><option key={grupo.chave} value={grupo.chave}>{grupo.paciente.nomeCompleto||grupo.paciente.iniciais||'Sem nome'} — {grupo.identificacaoDivergente?'Identificação divergente — confira os registros':grupo.paciente.dataNascimento||'Nascimento não informado'} · {grupo.versoes.length} registro(s)</option>)}</select>
                <button type="button" className="h-11 min-w-[100px] shrink-0 rounded-md border border-emerald-500/50 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-700 disabled:opacity-45 dark:text-emerald-300" disabled={!historicoId} onClick={()=>void recuperar()}>Recuperar</button>
              </div>
              {pacienteHistorico?.identificacaoDivergente&&<p role="alert" className="mt-2 rounded border border-amber-500/50 p-2 text-xs text-amber-800">Este nome aparece com datas de nascimento ou prontuários diferentes. Confira o registro escolhido antes de recuperar; nenhum dado foi unido ou excluído.</p>}
              {false&&pacienteHistorico&&<label className="mt-2 block text-xs font-semibold">Registro a recuperar<select aria-label="Versão do prontuário" className="mt-1 w-full rounded border bg-background p-2" value={historicoVersaoFixa?historicoId:''} onChange={e=>{setHistoricoVersaoFixa(Boolean(e.target.value));setHistoricoId(e.target.value||pacienteHistorico.paciente.id)}}><option value="">Mais recente disponível</option>{pacienteHistorico.versoes.map(v=><option key={v.id} value={v.id}>{v.dataNascimento||'Nascimento não informado'} · {v.prontuario?'Prontuário '+v.prontuario+' · ':''}{v.data_plantao||'Sem data'} · {v.turno||'Turno não informado'}{v.salvo_em?' · salvo em '+new Date(v.salvo_em).toLocaleString('pt-BR',{timeZone:'America/Belem'}):''}</option>)}</select></label>}
              {!historicoCarregando&&historico.length===0&&!historicoErro&&<p className="mt-2 text-xs text-muted-foreground">Nenhum paciente arquivado disponível neste leito.</p>}
            </details>
          </div>}
          {acaoPainel==='admissao'&&<div className="mt-2 rounded-lg border bg-background p-2"><ImportarProntuarioP6 s={s} update={update}/></div>}
        </div>
<AtalhoErrorBoundary inline nome="Identificação" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-1') as HTMLDetailsElement|null;if(el)el.open=false}}><Identificacao {...sectionProps} pediatria={setor==='Pediatria'} /></AtalhoErrorBoundary>
<button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-1') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>

          {setor==='Pediatria'&&<details data-topico-leito="true" data-posicao-topico="30" data-faixa-topico="true" style={{'--posicao-topico':30} as CSSProperties} id={`leito-${numero}-topico-pediatria`} className="min-w-0 scroll-mt-24 rounded-lg border border-rose-200 bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold text-rose-800 dark:text-rose-200"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-rose-100 px-1.5 py-0.5 text-xs font-bold text-rose-800">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-label">Avaliação pediátrica</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Pediatria" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-pediatria') as HTMLDetailsElement|null;if(el)el.open=false}}><PediatriaVisual s={s} update={update} readonly={somenteLeitura}/></AtalhoErrorBoundary></div></details>}
          <details data-topico-leito="true" data-posicao-topico="40" data-faixa-topico="false" style={{'--posicao-topico':40} as CSSProperties} id={`leito-${numero}-topico-18`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><ClipboardPen aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label"><span className="lg:hidden">Prontuário e evolução médica</span><span className="hidden lg:inline">Prontuário</span></span></span></summary><AtalhoErrorBoundary inline nome="Prontuário" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-18') as HTMLDetailsElement|null;if(el)el.open=false}}><EvolucaoClinicaP6 setor={setor} s={s} update={update} confirmarSalvamento={confirmarSalvamento} hoje={hoje} hospital={hospital} profissional={profissional} turno={turno} numero={numero} premium={!!premium} pediatria={setor==='Pediatria'}/></AtalhoErrorBoundary></details>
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
                <span className="p6-topic-label">Suportes intensivos</span>
              </span>
              <ChevronDown aria-hidden="true" className={cn('p6-card-seta size-4 shrink-0',grupoMobile==='suporte'&&'rotate-180')}/>
            </button>
            <div className="p6-grupo-subtopicos" id={`leito-${numero}-grupo-suporte`}>
          <details data-topico-leito="true" data-posicao-topico="50" data-faixa-topico="false" style={{'--posicao-topico':50} as CSSProperties} data-mobile-grupo="suporte" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('suporte')}} id={`leito-${numero}-topico-2`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mr-2 inline-block align-text-bottom shrink-0"><path d="M12 3v9M12 7l-2 3M12 7l2 3"/><path d="M10 10c-2-3-4-3-5-1-2 3-3 7-2 10 1 3 6 3 8 0l1-7M14 10c2-3 4-3 5-1 2 3 3 7 2 10-1 3-6 3-8 0l-1-7"/></svg><span className="p6-topic-label">Suporte de O₂ e ventilatório{mobileBadges('2')}</span></span></summary><div className="px-1 pb-2">{setor==='Enfermaria'?<div className="space-y-2 p-2"><label className="flex items-center gap-2"><input type="checkbox" checked={!!s.o2Sim} onChange={e=>set({o2Sim:e.target.checked})}/> Oxigênio suplementar</label>{s.o2Sim&&<label>Interface<select className="ml-2 rounded border bg-background p-2" value={s.o2Interface==='Inalante'?'Inalante':'Cateter Nasal'} onChange={e=>set({o2Interface:e.target.value})}><option>Cateter Nasal</option><option>Inalante</option></select></label>}</div>:<AtalhoErrorBoundary inline nome="Suporte de O₂" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-2') as HTMLDetailsElement|null;if(el)el.open=false}}><Terapias {...sectionProps} part="oxigenio" pediatria={setor==='Pediatria'} /></AtalhoErrorBoundary>}<button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-2') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
          <details data-topico-leito="true" data-posicao-topico="60" data-faixa-topico="true" style={{'--posicao-topico':60} as CSSProperties} data-mobile-grupo="suporte" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('suporte')}} id={`leito-${numero}-topico-3`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Brain aria-hidden="true" size={18} color="#9333ea" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Sedação e Avaliação neurológica{mobileBadges('3')}</span></span></summary><div className="px-1 pb-2">{setor==='Enfermaria'?<div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-3"><label className="text-xs font-bold">Glasgow ocular<select aria-label="Glasgow ocular" className="mt-1 block w-full rounded border bg-background p-2" value={s.glasgowOcular||''} onChange={e=>set({glasgowOcular:e.target.value})}><option value="">Selecione</option>{[['4','4 — Espontânea'],['3','3 — À voz'],['2','2 — À pressão'],['1','1 — Ausente']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><label className="text-xs font-bold">Glasgow verbal<select aria-label="Glasgow verbal" className="mt-1 block w-full rounded border bg-background p-2" value={s.glasgowVerbal||''} onChange={e=>set({glasgowVerbal:e.target.value})}><option value="">Selecione</option>{[['5','5 — Orientado'],['4','4 — Confuso'],['3','3 — Palavras'],['2','2 — Sons'],['1','1 — Ausente'],['T','T — Intubado']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><label className="text-xs font-bold">Glasgow motor<select aria-label="Glasgow motor" className="mt-1 block w-full rounded border bg-background p-2" value={s.glasgowMotora||''} onChange={e=>set({glasgowMotora:e.target.value})}><option value="">Selecione</option>{[['6','6 — Obedece comandos'],['5','5 — Localiza'],['4','4 — Flexão normal'],['3','3 — Flexão anormal'],['2','2 — Extensão'],['1','1 — Ausente']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><div className="rounded-md border bg-muted/30 p-2 text-sm font-semibold sm:col-span-3">Glasgow total: {s.glasgowOcular&&s.glasgowVerbal&&s.glasgowMotora?(s.glasgowVerbal==='T'?String(Number(s.glasgowOcular)+Number(s.glasgowMotora))+'T (O'+s.glasgowOcular+'+M'+s.glasgowMotora+')':String(Number(s.glasgowOcular)+Number(s.glasgowVerbal)+Number(s.glasgowMotora))+'/15'):'—'}</div></div>:<><AtalhoErrorBoundary inline nome="Sedação e neurologia" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-3') as HTMLDetailsElement|null;if(el)el.open=false}}><Terapias {...sectionProps} part="sedacao" pediatria={setor==="Pediatria"} /></AtalhoErrorBoundary><AtalhoErrorBoundary inline nome="Sedação e neurologia" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-3') as HTMLDetailsElement|null;if(el)el.open=false}}><CamIcu {...sectionProps}/></AtalhoErrorBoundary></>}<button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-3') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
          {setor!=='Enfermaria'&&<details data-topico-leito="true" data-posicao-topico="70" data-faixa-topico="true" style={{'--posicao-topico':70} as CSSProperties} data-mobile-grupo="suporte" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('suporte')}} id={`leito-${numero}-topico-4`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><HeartPulse aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Drogas vasoativas e Choque{mobileBadges('4')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Drogas vasoativas" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-4') as HTMLDetailsElement|null;if(el)el.open=false}}><Terapias {...sectionProps} part="dva" /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-4') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>}
          <details data-topico-leito="true" data-posicao-topico="80" data-faixa-topico="false" style={{'--posicao-topico':80} as CSSProperties} data-mobile-grupo="suporte" onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open&&window.matchMedia('(max-width: 1023px)').matches)setGrupoMobile('suporte')}} id={`leito-${numero}-topico-5`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><GitFork aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Cateteres, Dispositivos e Cuidados especiais{mobileBadges('5')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Dispositivos" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-5') as HTMLDetailsElement|null;if(el)el.open=false}}><Terapias {...sectionProps} part="dispositivos" /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-5') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
            </div>
          </section>
          <details data-topico-leito="true" data-posicao-topico="90" data-faixa-topico="false" style={{'--posicao-topico':90} as CSSProperties} id={`leito-${numero}-topico-6`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Droplets aria-hidden="true" size={18} color="#0891b2" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Dieta e Hidratação{mobileBadges('6')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Hidratação" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-6') as HTMLDetailsElement|null;if(el)el.open=false}}><Terapias {...sectionProps} part="dieta" pediatria={setor==='Pediatria'} /></AtalhoErrorBoundary>{setor==="Pediatria"&&<AtalhoErrorBoundary inline nome="Hidratação" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-6') as HTMLDetailsElement|null;if(el)el.open=false}}><PediatriaHidratacao s={s} update={update} readonly={somenteLeitura}/></AtalhoErrorBoundary>}<button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-6') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
          <details data-topico-leito="true" data-posicao-topico="100" data-faixa-topico="true" style={{'--posicao-topico':100} as CSSProperties} id={`leito-${numero}-topico-7`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Activity aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Controles e Sinais vitais{mobileBadges('7')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Controles e sinais vitais" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-7') as HTMLDetailsElement|null;if(el)el.open=false}}><Controles {...sectionProps} pediatria={setor==='Pediatria'} /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-7') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>











          <details data-topico-leito="true" data-posicao-topico="130" data-faixa-topico="false" style={{'--posicao-topico':130} as CSSProperties} id={`leito-${numero}-topico-9`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><ShieldPlus aria-hidden="true" size={18} color="#7c3aed" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Profilaxias{mobileBadges('9')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Profilaxias" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-9') as HTMLDetailsElement|null;if(el)el.open=false}}><ProfilaxiasAtb {...sectionProps} part="profilaxias" /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-9') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
          <details data-topico-leito="true" data-posicao-topico="140" data-faixa-topico="true" style={{'--posicao-topico':140} as CSSProperties} id={`leito-${numero}-topico-21`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true">{alertasTopicosP6(s)['9']?.length>0&&<span className="p6-topic-alert text-red-600 font-black" title={alertasTopicosP6(s)['9'].join(' • ')}>*</span>}</span><ShieldCheck aria-hidden="true" size={19} color="#059669" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Antibióticos{mobileBadges('21')}</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Antibióticos" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-21') as HTMLDetailsElement|null;if(el)el.open=false}}><ProfilaxiasAtb {...sectionProps} part="atb" /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-21') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
          
          





          {setorTemPrescricaoP6(setor)&&<details data-topico-leito="true" data-posicao-topico="200" data-faixa-topico="false" style={{'--posicao-topico':200} as CSSProperties} id={`leito-${numero}-topico-10`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Pill aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Prescrição</span></span></summary><div className="px-1 pb-2">{setor==='Pediatria'&&<><AtalhoErrorBoundary inline nome="Prescrição" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el)el.open=false}}><PediatriaDose s={s} update={update} readonly={somenteLeitura}/></AtalhoErrorBoundary><AtalhoErrorBoundary inline nome="Prescrição" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el)el.open=false}}><PediatriaSalina3 s={s} update={update} readonly={somenteLeitura}/></AtalhoErrorBoundary><AtalhoErrorBoundary inline nome="Prescrição" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el)el.open=false}}><PediatriaInfusoes s={s}/></AtalhoErrorBoundary></>}<AtalhoErrorBoundary inline nome="Prescrição" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el)el.open=false}}><Prescricao {...sectionProps} /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>}

          <EscoresDoLeito key={s.prontuario+'|'+s.nomeCompleto+'|'+s.dataNascimento+'|'+s.admissaoHospital} contexto={[s.diag,s.diagSecundaria,(s as LeitoState&{hdaP6?:string}).hdaP6].filter(Boolean).join('\n')} numero={numero} setor={setor} posicao={218} sapsPendente={sapsPendente} fichaSaps={setor!=='Enfermaria'&&setor!=='Pediatria'&&<details data-topico-leito="true" id={`leito-${numero}-topico-saps3`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><ChartNoAxesColumn aria-hidden="true" size={18} color="#0891b2" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">SAPS 3</span></span></summary><div className="px-3 pb-3"><AtalhoErrorBoundary inline nome="SAPS 3" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-saps3') as HTMLDetailsElement|null;if(el)el.open=false}}><Saps3 s={s} set={set}/></AtalhoErrorBoundary></div></details>}/>
          {setor!=='Enfermaria'&&<details data-topico-leito="true" data-posicao-topico="220" data-faixa-topico="true" style={{'--posicao-topico':220} as CSSProperties} id={`leito-${numero}-topico-protocolos`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><ListChecks aria-hidden="true" size={18} className="mr-2 inline-block align-text-bottom shrink-0"/><span className="p6-topic-label">Protocolos clínicos</span></span></summary><div className="px-2 pb-3"><AtalhoErrorBoundary inline nome="Protocolos" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-protocolos') as HTMLDetailsElement|null;if(el)el.open=false}}><ProtocolosMacedo s={s} update={update} profissional={profissional}/></AtalhoErrorBoundary></div></details>}
          <details data-topico-leito="true" data-posicao-topico="230" data-faixa-topico="true" style={{'--posicao-topico':230} as CSSProperties} id={`leito-${numero}-topico-16`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><Flag aria-hidden="true" size={18} color="#64748b" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Desfecho</span></span></summary><div className="px-1 pb-2"><AtalhoErrorBoundary inline nome="Desfecho" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-16') as HTMLDetailsElement|null;if(el)el.open=false}}><Desfecho {...sectionProps} /></AtalhoErrorBoundary><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-16') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button></div></details>
        <details data-topico-leito="true" data-posicao-topico="240" data-faixa-topico="false" style={{'--posicao-topico':240} as CSSProperties} id={`leito-${numero}-topico-20`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background">
          <summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-topline"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{rotuloLeitoP6(setor,numero)}</span><span className="p6-topic-alert-slot" aria-hidden="true"></span><FileText aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" /><span className="p6-topic-label">Documentos do prontuário</span></span></summary>
          <div className="px-1 pb-2">
            <AtalhoErrorBoundary inline nome="Documentos" onClose={()=>{const el=document.getElementById('leito-'+numero+'-topico-20') as HTMLDetailsElement|null;if(el)el.open=false}}><DocumentosProntuarioP6 s={s} update={update} confirmarSalvamento={confirmarSalvamento} numero={numeroFisicoLeito(setor,numero)} hoje={hoje} hospital={hospital} profissional={profissional}/></AtalhoErrorBoundary>
            <button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-20') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Retrair tópico</button>
          </div>
        </details>






        </div>

        <div className="mb-2 grid grid-cols-3 gap-1.5">
          <button type="button" className="rounded-md border bg-card px-1 py-2 text-[10px] font-semibold" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>↑ Topo da página</button>
          <button type="button" className="rounded-md border bg-card px-1 py-2 text-[10px] font-semibold" onClick={()=>{const el=document.getElementById(`leito-${numero}-topico-2`) as HTMLDetailsElement|null;if(el){el.open=true;el.scrollIntoView({behavior:'smooth',block:'nearest'})}}}>↑ Identificação</button>
          <button type="button" className="rounded-md border bg-card px-1 py-2 text-[10px] font-semibold" onClick={()=>{toggle();window.setTimeout(()=>document.getElementById(`leito-${numero}`)?.scrollIntoView({behavior:'smooth',block:'start'}),50)}}>Retrair leito</button>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Salvar paciente no histórico por 60 dias e limpar todos os dados do ${label}?`)) void confirmarSaps('limpar').then(ok=>{if(ok)void clear()})
          }}
          className="mx-auto flex h-11 w-full items-center justify-center gap-2 rounded-md border-2 border-red-600 bg-red-50 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/60"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Limpar leito
        </button>
      </fieldset>
    </article>
  )
}

