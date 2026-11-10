'use client'

import { useCallback, useEffect, useRef, useState, type TouchEvent as ReactTouchEvent } from 'react'
import { ChevronDown, Clock, RotateCcw, UserRound, ChartNoAxesColumn, ClipboardPen, Brain, HeartPulse, GitFork, Pill, ShieldPlus, Droplets, Activity, FlaskConical, ScanLine, Stethoscope, ClockAlert, ListChecks, ClipboardCheck, Flag, Target, FileText } from 'lucide-react'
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
import { Desfecho } from './sections/desfecho'
import { EvolucaoClinicaP6 } from './sections/evolucao-clinica-p6'
import { DocumentosProntuarioP6, ImportadorExtratorP6 } from './documentos-prontuario-p6'
import { loadLeito, removeLeito, saveLeito } from '@/lib/leito-storage'
import { mesclarAlteracoesLocais } from '@/lib/mesclar-alteracoes-leito'
import { mesmoConteudo } from '@/lib/confirmar-salvamento'
import { cn } from '@/lib/utils'
import { Saps3, pontuacaoSaps3 } from './sections/saps3'
import { Identificacao } from './sections/identificacao'
import { ImportarProntuarioP6 } from './importar-prontuario-p6'
import {agruparPacientesHistorico} from '@/lib/historico-pacientes'
import { ProfilaxiasAtb, Terapias } from './sections/terapias'
import {alertasTopicosP6} from './pendencias-alertas-p6'
import { Controles } from './sections/controles'
import { Laboratorio } from './sections/laboratorio'
import { ExamesImagem } from './sections/exames-imagem'
import { CamIcu } from './sections/cam-icu'
import { Prescricao } from './sections/prescricao'
import { ProtocolosMacedo } from './protocolos-macedo'
import { AvaliacaoPreviaEspecialistas, Condutas, Metas, Pendencias, Problemas } from './sections/problemas'


type CadastroLocal = {nome:string;nascimento:string;diagnostico:string;admissao:string;setor:string}
function interpretarCadastroLocal(texto:string):CadastroLocal {
  const linhas=texto.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  const campo=(rotulos:string[])=>{
    const rg=new RegExp('^\\s*#?\\s*(?:'+rotulos.join('|')+')\\s*[:=\\-]\\s*(.*)
  {label:'Identificação — nome, prontuário, nascimento, idade, admissão, sexo, alergias, antecedentes', id:'1'},
  {label:'SAPS 3 — admissão e pontuação', id:'saps3'},
  {label:'Prontuário — HDA, admissão e evolução', id:'18'},
  {label:'Suporte de O2 e ventilatório — O2, IOT, TQT, VM, modo e parâmetros', id:'2'},
  {label:'Sedação e Avaliação neurológica — sedação, RASS, BPS e Glasgow', id:'3'},
  {label:'Drogas vasoativas e Choque — DVA, noradrenalina, vasopressina, dose e vazão', id:'4'},
  {label:'Cateteres, Dispositivos e Cuidados especiais', id:'5'},
  {label:'Dieta e Hidratação — dieta, água, hidratação venosa, restrição e balanço', id:'6'},
  {label:'Controles e Sinais vitais — FC, PA, FR, Sat, temperatura, diurese, glicemia, BH, taquicardia, bradicardia, hipertensão, hipotensão', id:'7'},
  {label:'Laboratório e Culturas — hemograma, creatinina, sódio, potássio, culturas e coleta', id:'8'},
  {label:'Profilaxias — TEV e LAMG', id:'9'},
  {label:'Antibióticos atuais — esquemas em uso', id:'21'},
  {label:'Prescrição — medicamentos, horários, diluições, SOS e ACM', id:'10'},
  {label:'Protocolos clínicos — SCA, TEP, sepse, AVC, emergência', id:'protocolos'},
  {label:'Avaliações de Especialistas — nefro, cardio, neuro, cirurgia, vascular e outras especialidades', id:'11'},
  {label:'Exames de Imagem — RX, TC, ultrassom e laudos', id:'17'},
  {label:'Problemas Ativos — diagnóstico, instabilidade e problemas manejados', id:'12'},
  {label:'Pendências — exames, culturas, laudos, avaliações e procedimentos', id:'13'},
  {label:'Condutas — texto livre', id:'14'},
  {label:'Plano de Cuidado — metas e objetivos', id:'15'},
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

export function LeitoCard({ numero, hoje, hospital, profissional, turno, setor, active, onToggle, onJump, premium, somenteLeitura=false, initialData, mobileTopicSummaries }: { mobileTopicSummaries?:Record<string,{label:string;kind:string}[]>; premium?:boolean; somenteLeitura?:boolean; numero: number; hoje: string; hospital: string; profissional: string; turno: string; setor: string; active?: boolean; onToggle?: (n:number)=>void; onJump?: (n:number)=>void; initialData?: LeitoState }) {
  const [s, setState] = useState<LeitoState>(()=>normalizarLeito(initialData))
  const [localOpen, setLocalOpen] = useState(false)
  const open = active ?? localOpen
  const rootRef = useRef<HTMLElement | null>(null)
  const touchStartRef = useRef<{x:number;y:number}|null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [seletorTopicos, setSeletorTopicos] = useState(false)
  const [buscaTopico,setBuscaTopico]=useState('')
  const [buscaIndex,setBuscaIndex]=useState(0)
  const [topicosColunas,setTopicosColunas]=useState<1|2|3|4>(3)
  const toggle = () => active === undefined ? setLocalOpen((o) => !o) : onToggle?.(numero)
  const mobileBadges=(id:string)=>{const items=mobileTopicSummaries?.[id]||[];const colors:Record<string,string>={sedacao:'border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-700 dark:bg-violet-950/70 dark:text-violet-100',dva:'border-red-300 bg-red-100 text-red-950 dark:border-red-700 dark:bg-red-950/70 dark:text-red-100',dispositivos:'border-yellow-300 bg-yellow-100 text-yellow-950 dark:border-yellow-700 dark:bg-yellow-950/70 dark:text-yellow-100',dieta:'border-blue-300 bg-blue-100 text-blue-950 dark:border-blue-700 dark:bg-blue-950/70 dark:text-blue-100',atb:'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100',oxigenio:'border-cyan-300 bg-cyan-100 text-cyan-950 dark:border-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-100',saps:'border-primary/30 bg-primary/10 text-primary dark:border-primary/50 dark:bg-primary/20 dark:text-primary-foreground',profilaxiaSim:'border-emerald-300 bg-emerald-100 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-100',profilaxiaNao:'border-red-300 bg-red-100 text-red-950 dark:border-red-700 dark:bg-red-950/70 dark:text-red-100'};return items.length?<span className="ml-2 inline-flex max-w-full flex-wrap gap-1 align-middle lg:hidden">{items.map((item,i)=><span key={id+'-mobile-summary-'+i} className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${colors[item.kind]||'border-primary/30 bg-primary/10 text-primary'}`}>{item.label}</span>)}</span>:null}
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
      const grid=topic.parentElement
      if(!grid)return
      const topics=Array.from(grid.querySelectorAll<HTMLDetailsElement>(':scope > details[id*="-topico-"]'))
      const index=topics.indexOf(topic)
      if(index<0)return
      const cols=topicosColunas
      const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:e.key==='ArrowDown'?cols:-cols
      const next=Math.max(0,Math.min(topics.length-1,index+delta))
      if(next===index)return
      e.preventDefault()
      topics.forEach((item,i)=>{item.open=i===next})
      topics[next].querySelector<HTMLElement>(':scope > summary')?.focus({preventScroll:true})
      topics[next].scrollIntoView({behavior:'smooth',block:'nearest'})
    }
    root.addEventListener('keydown',navegarTopicos,true)
    return()=>root.removeEventListener('keydown',navegarTopicos,true)
  },[open,numero,topicosColunas])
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
  const [novoDiagnostico,setNovoDiagnostico]=useState('')
  const [novoTexto,setNovoTexto]=useState('')
  const novoLido=interpretarCadastroLocal(novoTexto)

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
    const pendingFromPreviousPage=localStorage.getItem('uti-painel:pending-'+numero)==='1'
    const stored = !initialData || pendingFromPreviousPage ? loadLeito(numero) : null
    const localModified = Number(localStorage.getItem('uti-painel:modified-'+numero)||stored?.savedAt||0)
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
        const response=await fetch('/api/leito?numero='+numero,{cache:'no-store'})
        if(!response.ok)throw Error('Falha ao consultar Supabase')
        const remote=await response.json()
        if(cancelled)return
        if(generationRef.current!==null && generationRef.current!==Number(remote.geracao)){
          // Não descartar os dados do médico enquanto ainda há alterações pendentes.
          if(dirtyRef.current){setSyncStatus('erro');return}
          generationRef.current=Number(remote.geracao)
          // Guardar a última cópia local antes de aceitar a troca de geração.
          try{const atual=stateRef.current;if(atual?.nomeCompleto?.trim())localStorage.setItem('uti-painel:resgate-'+numero,JSON.stringify({dados:atual,em:Date.now(),motivo:'geracao'}))}catch{}
          removeLeito(numero)
          localStorage.removeItem('uti-painel:modified-'+numero)
          localStorage.removeItem('uti-painel:pending-'+numero)
          localStorage.removeItem('uti-painel:server-base-'+numero)
          dirtyRef.current=false
          editSeqRef.current++
          versionRef.current=0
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
            versionRef.current=Number(remote?.versao)||0
            const remoto=normalizarLeito(remote?.dados)
            let base:LeitoState|null=initialData?normalizarLeito(initialData):null
            try {
              const raw=localStorage.getItem('uti-painel:server-base-'+numero)
              if(raw)base=normalizarLeito(JSON.parse(raw))
            }catch{}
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
            localStorage.setItem('uti-painel:server-base-'+numero,JSON.stringify(remoto))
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
          try{const anterior=stateRef.current;if(anterior?.nomeCompleto?.trim()&&JSON.stringify(anterior)!==JSON.stringify(remoto))localStorage.setItem('uti-painel:resgate-'+numero,JSON.stringify({dados:anterior,em:Date.now(),motivo:'atualizacao_remota'}))}catch{}
          setState(remoto)
          stateRef.current=remoto
          setSavedAt(Number(remote.saved_at))
          setModifiedAt(remoteModified)
          saveLeito(numero,remoto,Number(remote.saved_at))
          localStorage.setItem('uti-painel:modified-'+numero,String(remoteModified))
          localStorage.setItem('uti-painel:server-base-'+numero,JSON.stringify(remoto))
          localStorage.removeItem('uti-painel:pending-'+numero)
          setSyncStatus('salvo')
        }else{
          versionRef.current=remoteVersion
          serverSnapshotRef.current=normalizarLeito(remote?.dados)
          // Servidor vazio não autoriza ressuscitar um registro do cache.
          if(!remote?.dados && !dirtyRef.current){
            // Uma resposta vazia não deve destruir a última cópia de um paciente.
            if(stateRef.current?.nomeCompleto?.trim()){
              try{localStorage.setItem('uti-painel:resgate-'+numero,JSON.stringify({dados:stateRef.current,em:Date.now(),motivo:'servidor_vazio'}))}catch{}
              setSyncErro('O banco retornou um leito vazio. Dados locais preservados para resgate; verifique o histórico antes de limpar.');setSyncStatus('erro');return
            }
            removeLeito(numero)
            localStorage.removeItem('uti-painel:modified-'+numero)
            localStorage.removeItem('uti-painel:pending-'+numero)
            localStorage.removeItem('uti-painel:server-base-'+numero)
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
  },[numero])

  // O mesmo caminho salva autosave, HDA, admissões, exame e recuperação.
  // Consulta a versão real antes do PUT, preservando os dados não sincronizados.
  const sincronizarLeito = useCallback(async ():Promise<boolean>=>{
    if(!dirtyRef.current)return true
    if(sendingRef.current)return false
    sendingRef.current=true
    let seq=editSeqRef.current
    try{
      const leitura=await fetch('/api/leito?numero='+numero,{cache:'no-store'})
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
      // Um leito removido do banco é uma criação nova: nunca mesclar seu paciente pendente com um registro remoto vazio.
      if(!recuperarSubstituindoRef.current && versao!==versionRef.current && remote?.dados){
        let base=serverSnapshotRef.current
        if(!base){
          try{
            const raw=localStorage.getItem('uti-painel:server-base-'+numero)
            if(raw)base=normalizarLeito(JSON.parse(raw))
          }catch{}
        }
        if(!base && remote?.dados)
          throw Error('Versão do leito mudou e não há base segura para mesclar. Dados locais preservados.')
        if(base){
          const mesclado=mesclarAlteracoesLocais(base,stateRef.current,remoto)
          stateRef.current=mesclado
          setState(mesclado)
          seq=++editSeqRef.current
        }
      }
      versionRef.current=versao
      serverSnapshotRef.current=remoto
      readyRef.current=true
      const snapshot=stateRef.current
      const gravacao=await fetch('/api/leito',{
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
      localStorage.setItem('uti-painel:server-base-'+numero,JSON.stringify(snapshot))
      const hora=Date.now()
      setSavedAt(hora)
      retryRef.current=0
      recuperarSubstituindoRef.current=false
      setSyncErro('')
      if(seq===editSeqRef.current){
        dirtyRef.current=false
        localStorage.removeItem('uti-painel:pending-'+numero)
        localStorage.setItem('uti-painel:modified-'+numero,String(hora))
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
  },[numero,hospital,hoje,turno])

  useEffect(()=>{
    if(savedAt===null||modifiedAt===0)return
    try{
      saveLeito(numero,s,savedAt)
      localStorage.setItem('uti-painel:modified-'+numero,String(modifiedAt))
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
          const response=await fetch('/api/leito?numero='+numero,{cache:'no-store'})
          if(response.ok){
            const remoto=await response.json()
            const corresponde=remoto?.dados
              ? mesmoConteudo(normalizarLeito(remoto.dados),stateRef.current)
              : savedAt===null && !stateRef.current.nomeCompleto?.trim()
            if(corresponde && Number(remoto.versao||0)>=versionRef.current){
              if(remoto?.dados?.nomeCompleto?.trim()){
                const arquivo=await fetch('/api/historico',{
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
  },[numero,savedAt,hospital,hoje,turno])

  useEffect(()=>{
    const listener=(event:Event)=>{
      const detalhe=(event as CustomEvent<{numero:number;concluir:(ok:boolean)=>void}>).detail
      if(!detalhe||detalhe.numero!==numero||typeof detalhe.concluir!=='function')return
      void confirmarLeitoNoBanco().then(detalhe.concluir).catch(()=>detalhe.concluir(false))
    }
    window.addEventListener('uti:salvar-tudo',listener)
    return()=>window.removeEventListener('uti:salvar-tudo',listener)
  },[numero,confirmarLeitoNoBanco])

  useEffect(()=>{if(!readyRef.current&&!dirtyRef.current)return;window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,dados:s,salvoEm:savedAt}}))},[numero,s,savedAt])
  const clear = useCallback(async () => {
    if(!stateRef.current.nomeCompleto?.trim()){setHistoricoErro('Informe o nome completo antes de limpar o leito.');return}
    if(generationRef.current===null || !readyRef.current){setHistoricoErro('Aguarde a conexão com o banco antes de limpar.');return}
    setHistoricoErro('')
    setSyncStatus('pendente')
    try{
      // Grava qualquer edição pendente antes de arquivar.
      if(dirtyRef.current){
        const save=await fetch('/api/leito',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({numero,dados:stateRef.current,savedAt:savedAt??Date.now(),versao:versionRef.current,geracao:generationRef.current,hospital,data:hoje,turno})})
        if(!save.ok)throw Error('Não foi possível salvar os dados atuais. O leito não foi apagado.')
        const result=await save.json()
        versionRef.current=Number(result.versao)
        dirtyRef.current=false
      }
      const qs=new URLSearchParams({numero:String(numero),geracao:String(generationRef.current),hospital,data:hoje,turno})
      const response=await fetch('/api/leito?'+qs.toString(),{method:'DELETE'})
      if(!response.ok){const body=await response.json().catch(()=>({}));throw Error((body?.error||'Não foi possível arquivar o paciente.')+' O leito não foi apagado.')}
      removeLeito(numero)
      localStorage.removeItem('uti-painel:modified-'+numero)
      localStorage.removeItem('uti-painel:pending-'+numero)
      localStorage.removeItem('uti-painel:server-base-'+numero)
      setState(createLeito())
      stateRef.current=createLeito()
      setSavedAt(null)
      setModifiedAt(0)
      versionRef.current=0
      serverSnapshotRef.current=null
      dirtyRef.current=false
      editSeqRef.current++
      setSyncStatus('salvo')
      await listarHistorico()
    }catch(e){setSyncStatus('erro');setHistoricoErro(e instanceof Error?e.message:'Falha ao limpar leito')}
  }, [numero,hospital,hoje,turno,savedAt])

  const update = useCallback((fn: (s: LeitoState) => LeitoState) => {
    // A alteração permanece recuperável mesmo ao trocar de preview.
    try{localStorage.setItem('uti-painel:pending-'+numero,'1')}catch{}
    const atualizado=reconcileProblems(stateRef.current,fn(stateRef.current))
    stateRef.current=atualizado
    setState(atualizado)
    setSavedAt((prev) => prev ?? Date.now())
    setModifiedAt(Date.now())
    dirtyRef.current=true
    editSeqRef.current++
    setSyncStatus('pendente')
  }, [numero])
  const confirmarSalvamento = useCallback(async (confere:(dados:LeitoState)=>boolean):Promise<boolean>=>{
    const limite=Date.now()+18000
    while(Date.now()<limite){
      if(dirtyRef.current && !sendingRef.current)await sincronizarLeito()
      try{
        const resposta=await fetch('/api/leito?numero='+numero,{cache:'no-store'})
        if(resposta.ok){
          const banco=await resposta.json()
          if(banco?.dados && confere(banco.dados as LeitoState))return true
        }
      }catch{}
      await new Promise<void>(resolve=>window.setTimeout(resolve,600))
    }
    return false
  },[numero,sincronizarLeito])
  const set = useCallback((patch: Partial<LeitoState>) => update((p) => ({ ...p, ...patch })), [update])

  const iniciarNovoPaciente = async (nomeInformado:string,nascimentoInformado:string,diagnosticoInformado:string) => {
    const nome = nomeInformado.trim()
    const nascimentoBruto = nascimentoInformado.trim()
    const diagnostico = diagnosticoInformado.trim()
    if (!nome || !nascimentoBruto) return
    const nascimentoMatch = nascimentoBruto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
    const nascimento = nascimentoMatch ? nascimentoMatch[3] + '-' + nascimentoMatch[2] + '-' + nascimentoMatch[1] : nascimentoBruto
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nascimento) || Number.isNaN(Date.parse(nascimento + 'T12:00:00'))) {
      window.alert('Data de nascimento inválida. Use DD/MM/AAAA ou AAAA-MM-DD.')
      return
    }
    let registros = historico
    try {
      const resposta = await fetch('/api/historico?numero=' + numero, { cache: 'no-store' })
      if (resposta.ok) {
        const dados = await resposta.json()
        if (Array.isArray(dados)) registros = dados
      }
    } catch {}
    const normalizar = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('pt-BR')
    const duplicado = registros.some(registro => normalizar(registro.nomeCompleto || '') === normalizar(nome) && (registro.dataNascimento || '') === nascimento)
    if (duplicado) {
      window.alert('Já existe um prontuário com este mesmo nome e data de nascimento. Use Consultar histórico para recuperar o paciente.')
      return
    }
    const ocupado = Boolean(stateRef.current.nomeCompleto?.trim() || stateRef.current.iniciais?.trim() || stateRef.current.diag?.trim())
    if (!window.confirm('Confirmar novo paciente?\n\nNome: ' + nome + '\nNascimento: ' + nascimento.split('-').reverse().join('/') + '\nDiagnóstico: ' + (diagnostico || 'Não informado') + '\n\nOs dados atuais serão arquivados antes de iniciar o novo prontuário.')) return
    if (ocupado) {
      await clear()
      if (stateRef.current.nomeCompleto?.trim() || stateRef.current.iniciais?.trim() || stateRef.current.diag?.trim()) return
    }
    const hojeData = new Date()
    const nascimentoData = new Date(nascimento + 'T12:00:00')
    let idade = hojeData.getFullYear() - nascimentoData.getFullYear()
    if (hojeData.getMonth() < nascimentoData.getMonth() || (hojeData.getMonth() === nascimentoData.getMonth() && hojeData.getDate() < nascimentoData.getDate())) idade--
    update(() => ({
      ...createLeito(),
      nomeCompleto: nome.toLocaleUpperCase('pt-BR'),
      iniciais: nome.split(/\s+/).slice(0, 2).map(parte => parte[0]).join('').toLocaleUpperCase('pt-BR'),
      dataNascimento: nascimento,
      idade: String(Math.max(0, idade)),
      diag: diagnostico.toLocaleUpperCase('pt-BR'),
      ...(novoLido.admissao?{admissaoHospital:novoLido.admissao}:{}),
    }))
    setHistoricoAviso('NOVO PRONTUÁRIO INICIADO.')
    setAcaoPainel(null);setNovoNome('');setNovoNascimento('');setNovoDiagnostico('');setNovoTexto('')
    document.getElementById('leito-' + numero + '-topico-1')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const sugestoesBusca=(()=>{const q=normalizaBusca(buscaTopico.trim());if(!q)return []
    const leitos=Array.from({length:10},(_,i)=>({label:'Leito '+(i+1),id:'__leito-'+(i+1)})).filter(item=>normalizaBusca(item.label).includes(q))
    const paciente=s.nomeCompleto?.trim()&&normalizaBusca('Paciente '+s.nomeCompleto).includes(q)?[{label:'Paciente '+s.nomeCompleto,id:'__leito-'+numero}]:[]
    const topicos=BUSCA_TOPICOS_P6.filter(item=>normalizaBusca(item.label).includes(q))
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
    const r=await fetch('/api/historico?numero='+numero,{cache:'no-store'})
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
  const arquivar=async()=>{
    setHistoricoErro('');setHistoricoAviso('')
    if(!s.nomeCompleto?.trim()){setHistoricoErro('Informe o nome completo antes de salvar.');return}
    setArquivando(true)
    try{
      if(!(await confirmarLeitoNoBanco()))
        throw Error('A alteração mais recente ainda não foi confirmada no Supabase')
      const r=await fetch('/api/historico',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({numero,dados:s,hospital,data_plantao:hoje,turno})})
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
      const r=await fetch('/api/historico?numero='+numero+'&id='+encodeURIComponent(historicoId)+(historicoVersaoFixa?'&versao=1':''),{cache:'no-store'})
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
      if(!window.confirm('CONFIRMAR RECUPERAÇÃO\\n\\nDeseja recuperar '+paciente+(historicoVersaoFixa?' — versão arquivada selecionada':' — dados mais recentes disponíveis')+' no leito '+String(numero).padStart(2,'0')+'?'))return
      if(!window.confirm('ATENÇÃO: DESCARTAR MUDANÇAS ATUAIS?\\n\\nAo continuar, o conteúdo exibido neste leito será substituído pelo prontuário recuperado. As alterações atuais não salvas serão descartadas.\\n\\nConfirmar substituição?'))return
      // Uma única atualização; o autosave normal confirmará o novo estado no banco.
      // Não alterar nem apagar o registro original da tabela de histórico.
      recuperarSubstituindoRef.current=true
      update(()=>recuperado)
      setHistoricoAviso('RECUPERAÇÃO CONFIRMADA — SALVANDO NO SUPABASE...')
      const gravado=await sincronizarLeito()
      if(gravado){
        const resposta=await fetch('/api/leito?numero='+numero,{cache:'no-store'})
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
  const primeiroNome=s.nomeCompleto?.trim().split(/\s+/)[0]||''
  const label = `LEITO ${String(numero).padStart(2, '0')}${s.nomeCompleto?.trim() ? ' — ' + s.nomeCompleto.trim() : ''}`
  const saps3Pontos=pontuacaoSaps3(s)
  const sapsCadastroIniciado=Boolean(s.nomeCompleto?.trim()||s.iniciais?.trim()||s.prontuario?.trim()||s.diag?.trim()||s.admissaoHospital?.trim()||s.fc?.trim()||s.pa?.trim()||s.temp?.trim())
  const sapsPendente=sapsCadastroIniciado&&saps3Pontos===null
  const mortalidadeSaps3=saps3Pontos===null?null:(100/(1+Math.exp(-(-20.9447434+Math.log(saps3Pontos+1)*4.894223)))).toFixed(1).replace('.',',')
  const bodyId = `leito-body-${numero}`
  const sectionProps = { s, set, update, confirmarSalvamento, hoje, numero, hospital, profissional }
  const procAmanha = procedimentoAmanha(s, hoje)
  const trocaAtb = atbsFinalizando(s, hoje).length > 0

  return (
    <article ref={rootRef} data-p6-viewer={somenteLeitura?'true':'false'} onTouchStart={touchStart} onTouchEnd={touchEnd} id={`leito-${numero}`} className={cn('nextpep-clinical-section p6-nextpep-shell scroll-mt-4 overflow-visible rounded-lg border border-border bg-card shadow-sm',!open&&'h-[74px]')}>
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
            'flex h-[72px] min-h-[72px] w-full min-w-0 items-center gap-2 overflow-hidden px-2 py-2 text-left transition-colors sm:gap-3 sm:px-3',
            open ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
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
            {String(numero).padStart(2, '0')}
          </span>
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
            <span className="truncate text-lg font-extrabold tracking-wide sm:text-xl">{primeiroNome||s.iniciais||'Leito livre'}{leitoTemPendencias(s)&&<span className="ml-1 font-bold text-red-600" title="Há campos pendentes neste leito">*</span>}</span>
            <span className={cn('truncate text-[10px] leading-tight sm:text-xs', open ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
              HD: {s.diag || 'Sem diagnóstico'}{saps3Pontos!==null?' · SAPS 3: '+saps3Pontos+(mortalidadeSaps3?' · Mortalidade Brasil: '+mortalidadeSaps3+'%':''):''}{sapsPendente&&<span role="alert" className="ml-1 rounded bg-red-600 px-1 py-0.5 font-extrabold text-white">⚠ Preencher SAPS 3</span>}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-0.5">
            <span aria-live="polite" className={cn('rounded px-1 py-0.5 text-[9px] font-bold',open?'bg-primary-foreground/20 text-primary-foreground':'bg-muted text-muted-foreground',syncStatus==='erro'&&'bg-destructive text-white')} title={syncStatus==='erro'?(syncErro||'Dados sem confirmação no banco. Verifique a conexão.'):syncStatus==='pendente'?'Aguardando gravação no banco.':''}>{syncStatus==='erro'?'NÃO SALVO':syncStatus==='pendente'?'SALVANDO':syncStatus==='carregando'?'CARREGANDO':savedAt!==null?'SALVO NO BANCO':'CONECTADO'}</span>
            {syncStatus==='erro'&&<button type="button" title={syncErro||'Falha ao salvar'} aria-label="Ver motivo da falha e tentar novamente" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-white" onClick={()=>{window.alert('LEITO '+String(numero).padStart(2,'0')+' — NÃO SALVO\\n\\n'+(syncErro||'Falha de comunicação com o banco. Dados locais preservados.')+'\\n\\nO aplicativo tentará salvar novamente. Não feche esta aba.');void sincronizarLeito()}}>!</button>}
            {sangramento&&<span title="Sangramento" aria-label="Sangramento" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">S</span>}
            {procAmanha&&<span title="Procedimento amanhã" aria-label="Procedimento amanhã" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">P</span>}
            {trocaAtb&&<span title="Troca de antibiótico" aria-label="Troca de antibiótico" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">A</span>}
          </span>
          {ativos > 0 && (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[9px] font-semibold tabular-nums sm:px-2 sm:text-[11px]',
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

      <fieldset disabled={somenteLeitura} id={bodyId} hidden={!open} className="p-2 text-sm font-normal [&_label]:!text-sm [&_label]:!font-bold [&_input]:!text-sm [&_input]:!font-normal  [&_textarea]:!text-sm [&_textarea]:!font-normal  [&_select]:!text-sm [&_select]:!font-normal  [&_p]:!text-sm [&_button]:!text-sm [&_button]:!font-normal [&_button]:!italic [&_span]:!text-sm sm:p-3">
        <div className="mb-2 grid grid-cols-2 items-stretch gap-1.5">
          <div className="p6-topic-layout flex min-w-0 flex-wrap items-center gap-1 rounded-md border border-primary/30 bg-primary/5 p-1"><strong className="text-[9px] font-extrabold">Tópicos:</strong>{([1,2,3,4] as const).map(n=><button key={n} type="button" onClick={()=>setTopicosColunas(n)} className={cn("h-7 rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold",topicosColunas===n?"bg-primary text-primary-foreground":"bg-card text-primary")}>{n===1?"VERTICAL":n+" COL."}</button>)}</div>          <div className="p6-leito-jumpbar flex min-w-0 items-center gap-1 overflow-x-auto rounded-md border bg-muted/40 p-1">
            <span className="shrink-0 text-[9px] font-semibold text-muted-foreground">Ir para leito:</span>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" className="p6-leito-jump h-7 min-w-7 shrink-0 rounded-md border border-primary/40 bg-card px-1 text-[10px] font-extrabold tracking-wider" onClick={() => onJump ? onJump(n) : document.getElementById('leito-'+n)?.scrollIntoView({behavior:'smooth',block:'start'})}>{n}</button>
            ))}
          </div>

        </div>
        <div className="p6-history-panel mb-2 rounded-md border p-2 text-xs">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button type="button" disabled={arquivando} onClick={() => void arquivar()} className="flex min-w-0 min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-emerald-600/30 bg-emerald-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 4h12l3 3v13H4V4z"/><path d="M8 4v6h8V4M8 20v-6h8v6"/></svg><span>Salvar prontuário</span></button>
            <button type="button" onClick={() => setAcaoPainel(acaoPainel==='novo'?null:'novo')} className="flex min-w-0 min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-amber-500/40 bg-amber-400 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-amber-950 shadow-sm transition hover:bg-amber-500"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="7" r="3.5"/><path d="M2.5 20c.4-4 2.8-6 6.5-6s6.1 2 6.5 6M18 8v8M14 12h8"/></svg><span>Novo paciente</span></button>
            <button type="button" disabled={historicoCarregando} onClick={() => { if(acaoPainel==='historico'){setAcaoPainel(null);return} setAcaoPainel('historico');void consultarHistorico() }} className="flex min-w-0 min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-sky-600/30 bg-sky-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg><span>Consultar histórico</span></button>
            <button type="button" onClick={() => setAcaoPainel(acaoPainel==='admissao'?null:'admissao')} className="flex min-w-0 min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-violet-500/30 bg-violet-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-violet-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v6h5M10 13h6M10 17h6"/></svg><span>Admissão completa</span></button>
          </div>
          {acaoPainel==='novo'&&<div className="mt-2 rounded-lg border bg-background p-3">
            <p className="mb-2 text-xs font-bold">Novo prontuário — preenchimento local</p>
            <textarea aria-label="Informações básicas do novo paciente" rows={7} value={novoTexto} onChange={e=>setNovoTexto(e.target.value)} className="w-full min-h-40 rounded-lg border bg-background p-3 text-sm" placeholder={"Cole aqui as informações básicas do paciente, por exemplo:\nNome: Maria Silva\nNascimento: 14/07/1973\nAdmissão: 06/11/2026\nDiagnóstico: Pneumonia"} />
            <p className="my-2 text-xs font-semibold">Dados reconhecidos — confira antes de criar</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold">Nome completo<input className="mt-1 h-9 w-full rounded-md border bg-background px-2" value={novoNome||novoLido.nome} onChange={e=>setNovoNome(e.target.value)} placeholder="Nome"/></label>
              <label className="text-xs font-semibold">Data de nascimento<input className="mt-1 h-9 w-full rounded-md border bg-background px-2" value={novoNascimento||novoLido.nascimento} onChange={e=>setNovoNascimento(e.target.value)} placeholder="AAAA-MM-DD"/></label>
              <label className="text-xs font-semibold">Diagnóstico<input className="mt-1 h-9 w-full rounded-md border bg-background px-2" value={novoDiagnostico||novoLido.diagnostico} onChange={e=>setNovoDiagnostico(e.target.value)} placeholder="Se informado"/></label>
              <div className="text-xs font-semibold">Admissão no hospital<div className="mt-1 flex h-9 items-center rounded-md border bg-muted/30 px-2 font-normal">{novoLido.admissao||'Não identificada'}</div></div>
            </div>
            <div className="mt-2 flex justify-end gap-2"><button type="button" className="rounded-md border px-3 py-2 text-xs font-semibold" onClick={()=>setAcaoPainel(null)}>Cancelar</button><button type="button" className="rounded-md bg-amber-500 px-3 py-2 text-xs font-bold text-amber-950" disabled={!(novoNome||novoLido.nome).trim()||!(novoNascimento||novoLido.nascimento).trim()} onClick={()=>void iniciarNovoPaciente(novoNome||novoLido.nome,novoNascimento||novoLido.nascimento,novoDiagnostico||novoLido.diagnostico)}>Criar prontuário</button></div>
          </div>}
          {acaoPainel==='historico'&&<div className="mt-2">
            {historicoErro&&<p role="alert" className="mb-1 rounded border border-red-500/50 p-2 text-destructive">{historicoErro}</p>}
            {historicoAviso&&<p role="status" className="mb-1 rounded border border-emerald-600 p-2 font-bold text-emerald-800">{historicoAviso}</p>}
            <details data-p6-historico-pacientes open className="rounded-md border bg-background p-2">
              <summary className="cursor-pointer select-none text-xs font-semibold">Pacientes que já passaram por este leito ({pacientesHistorico.length})</summary>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <a href={"/historico/"+numero} className="inline-flex h-8 items-center rounded-md border px-3 py-1 font-semibold">Administrar histórico</a>
              </div>
              <div className="mt-2 flex min-w-0 items-center gap-1">
                <select aria-label="Paciente anterior" className="h-9 min-w-0 flex-1 rounded-md border bg-background px-2 py-1" value={pacienteHistorico?.chave||''} onChange={e=>{const grupo=pacientesHistorico.find(x=>x.chave===e.target.value);setHistoricoId(grupo?.paciente.id||'');setHistoricoVersaoFixa(Boolean(grupo?.identificacaoDivergente))}}><option value="">Nenhum / paciente novo</option>{pacientesHistorico.map(grupo=><option key={grupo.chave} value={grupo.chave}>{grupo.paciente.nomeCompleto||grupo.paciente.iniciais||'Sem nome'} — {grupo.identificacaoDivergente?'Identificação divergente — confira os registros':grupo.paciente.dataNascimento||'Nascimento não informado'} · {grupo.versoes.length} registro(s)</option>)}</select>
                <button type="button" className="h-9 shrink-0 rounded-md border border-emerald-500/50 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-700 disabled:opacity-45 dark:text-emerald-300" disabled={!historicoId} onClick={()=>void recuperar()}>Recuperar</button>
              </div>
              {pacienteHistorico?.identificacaoDivergente&&<p role="alert" className="mt-2 rounded border border-amber-500/50 p-2 text-xs text-amber-800">Este nome aparece com datas de nascimento ou prontuários diferentes. Confira o registro escolhido antes de recuperar; nenhum dado foi unido ou excluído.</p>}
              {pacienteHistorico&&<label className="mt-2 block text-xs font-semibold">Registro a recuperar<select aria-label="Versão do prontuário" className="mt-1 w-full rounded border bg-background p-2" value={historicoVersaoFixa?historicoId:''} onChange={e=>{setHistoricoVersaoFixa(Boolean(e.target.value));setHistoricoId(e.target.value||pacienteHistorico.paciente.id)}}><option value="">Mais recente disponível</option>{pacienteHistorico.versoes.map(v=><option key={v.id} value={v.id}>{v.dataNascimento||'Nascimento não informado'} · {v.prontuario?'Prontuário '+v.prontuario+' · ':''}{v.data_plantao||'Sem data'} · {v.turno||'Turno não informado'}{v.salvo_em?' · salvo em '+new Date(v.salvo_em).toLocaleString('pt-BR',{timeZone:'America/Belem'}):''}</option>)}</select></label>}
              {!historicoCarregando&&historico.length===0&&!historicoErro&&<p className="mt-2 text-xs text-muted-foreground">Nenhum paciente arquivado disponível neste leito.</p>}
            </details>
          </div>}
          {acaoPainel==='admissao'&&<div className="mt-2 rounded-lg border bg-background p-2"><ImportarProntuarioP6 s={s} update={update}/></div>}
        </div>
        <div onClickCapture={e=>{const target=e.target as HTMLElement;const summary=target.closest('summary');if(!summary)return;const topic=summary.parentElement as HTMLDetailsElement|null;if(!topic?.id.startsWith('leito-'+numero+'-topico-')||topic.open)return;const grid=topic.parentElement;if(!grid)return;grid.querySelectorAll<HTMLDetailsElement>(':scope > details').forEach(other=>other.classList.remove('p6-last-open'));topic.classList.add('p6-last-open');grid.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(other=>{if(other!==topic)other.open=false});grid.querySelectorAll<HTMLElement>('[data-p6-fechar-origem]').forEach(node=>node.remove());const index=Array.from(grid.querySelectorAll(':scope > details')).indexOf(topic);if(index%2===1){const filler=document.createElement('button');filler.type='button';filler.dataset.p6FecharOrigem='true';filler.setAttribute('aria-label','Retrair '+(summary.textContent||'tópico'));filler.className='min-h-12 rounded-t-lg border-x border-t border-border bg-slate-500/[0.09] dark:bg-slate-300/[0.09] -mb-2 relative z-10';filler.onclick=()=>{topic.open=false;filler.remove()};topic.before(filler);const cleanup=()=>{if(!topic.open){filler.remove();topic.removeEventListener('toggle',cleanup)}};topic.addEventListener('toggle',cleanup)}}} className={cn("mx-auto grid w-full min-w-0 max-w-5xl gap-2 pb-3 [&>*]:min-w-0 [&_input]:min-w-0 [&_select]:min-w-0 [&_.grid]:min-w-0 [&>details[open]]:col-span-full [&>details[open]]:row-start-auto [&>details:nth-of-type(4n+2)]:bg-slate-500/[0.09] [&>details:nth-of-type(4n+3)]:bg-slate-500/[0.09]",topicosColunas===1?"grid-cols-1 md:grid-cols-1":topicosColunas===3?"grid-cols-1 md:grid-cols-3":topicosColunas===4?"grid-cols-1 md:grid-cols-4":"grid-cols-1 md:grid-cols-2")}>
          <details id={`leito-${numero}-topico-1`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-number mr-3 inline-flex items-center justify-center text-3xl font-black leading-none text-primary">{String(numero).padStart(2,'0')}</span><UserRound aria-hidden="true" size={18} color="#64748b" className="mr-2 inline-block align-text-bottom shrink-0" />Identificação</summary><div className="px-1 pb-2"><Identificacao {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-1') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-saps3`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ChartNoAxesColumn aria-hidden="true" size={18} color="#0891b2" className="mr-2 inline-block align-text-bottom shrink-0" />SAPS 3 — Admissão{mobileBadges('saps3')}</summary><div className="px-3 pb-3"><Saps3 s={s} set={set}/></div></details>
          <details id={`leito-${numero}-topico-18`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ClipboardPen aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" />Prontuário</summary><EvolucaoClinicaP6 s={s} update={update} confirmarSalvamento={confirmarSalvamento} hoje={hoje} hospital={hospital} profissional={profissional} turno={turno} numero={numero} premium={!!premium}/></details>
          <details id={`leito-${numero}-topico-2`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mr-2 inline-block align-text-bottom shrink-0"><path d="M12 3v9M12 7l-2 3M12 7l2 3"/><path d="M10 10c-2-3-4-3-5-1-2 3-3 7-2 10 1 3 6 3 8 0l1-7M14 10c2-3 4-3 5-1 2 3 3 7 2 10-1 3-6 3-8 0l-1-7"/></svg>Suporte de O₂ e Ventilatório{mobileBadges('2')}</summary><div className="px-1 pb-2"><Terapias {...sectionProps} part="oxigenio" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-2') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-3`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Brain aria-hidden="true" size={18} color="#9333ea" className="mr-2 inline-block align-text-bottom shrink-0" />Sedação e Avaliação neurológica{mobileBadges('3')}</summary><div className="px-1 pb-2"><Terapias {...sectionProps} part="sedacao" /><CamIcu {...sectionProps}/><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-3') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-4`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><HeartPulse aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom shrink-0" />Drogas vasoativas e Choque{mobileBadges('4')}</summary><div className="px-1 pb-2"><Terapias {...sectionProps} part="dva" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-4') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-5`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><GitFork aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" />Cateteres, Dispositivos e Cuidados especiais{mobileBadges('5')}</summary><div className="px-1 pb-2"><Terapias {...sectionProps} part="dispositivos" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-5') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-6`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Droplets aria-hidden="true" size={18} color="#0891b2" className="mr-2 inline-block align-text-bottom shrink-0" />Dieta e Hidratação{mobileBadges('6')}</summary><div className="px-1 pb-2"><Terapias {...sectionProps} part="dieta" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-6') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-7`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Activity aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom shrink-0" />Controles e Sinais vitais</summary><div className="px-1 pb-2"><Controles {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-7') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-8`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><FlaskConical aria-hidden="true" size={18} color="#0d9488" className="mr-2 inline-block align-text-bottom shrink-0" />Laboratório e Culturas{alertasTopicosP6(s)['8']?.length>0&&<span className="ml-1 font-bold text-red-600" title={alertasTopicosP6(s)['8'].join(' • ')}>*</span>}</summary><div className="px-1 pb-2"><Laboratorio {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-8') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-9`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ShieldPlus aria-hidden="true" size={18} color="#7c3aed" className="mr-2 inline-block align-text-bottom shrink-0" />Profilaxias{mobileBadges('9')}</summary><div className="px-1 pb-2"><ProfilaxiasAtb {...sectionProps} part="profilaxias" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-9') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-21`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Pill aria-hidden="true" size={18} color="#64748b" className="mr-2 inline-block align-text-bottom shrink-0" />Antibióticos{mobileBadges('21')}{alertasTopicosP6(s)['9']?.length>0&&<span className="ml-1 font-bold text-red-600" title={alertasTopicosP6(s)['9'].join(' • ')}>*</span>}</summary><div className="px-1 pb-2"><ProfilaxiasAtb {...sectionProps} part="atb" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-21') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-protocolos`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ListChecks aria-hidden="true" size={18} className="mr-2 inline-block align-text-bottom shrink-0"/>Protocolos clínicos</summary><div className="px-2 pb-3"><ProtocolosMacedo s={s} update={update} profissional={profissional}/></div></details>
          <details id={`leito-${numero}-topico-10`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Pill aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" />Prescrição</summary><div className="px-1 pb-2"><Prescricao {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-11`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Stethoscope aria-hidden="true" size={18} color="#7c3aed" className="mr-2 inline-block align-text-bottom shrink-0" />Avaliações de Especialistas{alertasTopicosP6(s)['11']?.length>0&&<span className="ml-1 font-bold text-red-600" title={alertasTopicosP6(s)['11'].join(' • ')}>*</span>}</summary><div className="px-1 pb-2"><AvaliacaoPreviaEspecialistas {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-11') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-17`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ScanLine aria-hidden="true" size={18} color="#0284c7" className="mr-2 inline-block align-text-bottom shrink-0" />Exames de Imagem{alertasTopicosP6(s)['17']?.length>0&&<span className="ml-1 font-bold text-red-600" title={alertasTopicosP6(s)['17'].join(' • ')}>*</span>}</summary><div className="px-2 pb-2"><ExamesImagem {...sectionProps}/></div></details>
          <details id={`leito-${numero}-topico-12`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ListChecks aria-hidden="true" size={18} color="#ea580c" className="mr-2 inline-block align-text-bottom shrink-0" />Problemas Ativos</summary><div className="px-1 pb-2"><Problemas {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-12') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-13`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ClockAlert aria-hidden="true" size={18} color="#d97706" className="mr-2 inline-block align-text-bottom shrink-0" />Pendências{alertasTopicosP6(s)['13']?.length>0&&<span className="ml-1 font-bold text-red-600" title={alertasTopicosP6(s)['13'].join(' • ')}>*</span>}</summary><div className="px-1 pb-2"><Pendencias {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-13') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-14`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ClipboardCheck aria-hidden="true" size={18} color="#16a34a" className="mr-2 inline-block align-text-bottom shrink-0" />Condutas</summary><div className="px-1 pb-2"><Condutas {...sectionProps} setor={setor} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-14') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-15`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Target aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom" />Plano de Cuidado</summary><div className="px-2 pb-2"><Metas {...sectionProps} /></div></details>
          <details id={`leito-${numero}-topico-16`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Flag aria-hidden="true" size={18} color="#64748b" className="mr-2 inline-block align-text-bottom shrink-0" />Desfecho</summary><div className="px-1 pb-2"><Desfecho {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-16') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
        <details id={`leito-${numero}-topico-20`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background">
          <summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><FileText aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" />Documentos do prontuário</summary>
          <div className="px-1 pb-2">
            <ImportadorExtratorP6 s={s} update={update}/>
            <DocumentosProntuarioP6 s={s} update={update} confirmarSalvamento={confirmarSalvamento} numero={numero} hoje={hoje} hospital={hospital} profissional={profissional}/>
            <button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-20') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button>
          </div>
        </details>
        </div>

        <div className="mb-2 grid grid-cols-3 gap-1.5">
          <button type="button" className="rounded-md border bg-card px-1 py-2 text-[10px] font-semibold" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>↑ Topo da página</button>
          <button type="button" className="rounded-md border bg-card px-1 py-2 text-[10px] font-semibold" onClick={()=>{const el=document.getElementById(`leito-${numero}-topico-2`) as HTMLDetailsElement|null;if(el){el.open=true;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Identificação</button>
          <button type="button" className="rounded-md border bg-card px-1 py-2 text-[10px] font-semibold" onClick={()=>{toggle();window.setTimeout(()=>document.getElementById(`leito-${numero}`)?.scrollIntoView({behavior:'smooth',block:'start'}),50)}}>Retrair leito</button>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Salvar paciente no histórico por 60 dias e limpar todos os dados do ${label}?`)) void clear()
          }}
          className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Limpar leito
        </button>
      </fieldset>
    </article>
  )
}
,'i')
    return linhas.map(l=>l.match(rg)?.[1]?.trim()||'').find(Boolean)||''
  }
  const data=(raw:string)=>{
    const match=raw.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/)
    if(!match)return /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())?raw.trim():''
    let ano=Number(match[3]);if(ano<100)ano+=ano>50?1900:2000
    const mes=Number(match[2]),dia=Number(match[1])
    const dt=new Date(ano,mes-1,dia)
    return dt.getFullYear()===ano&&dt.getMonth()===mes-1&&dt.getDate()===dia?
      ano+'-'+String(mes).padStart(2,'0')+'-'+String(dia).padStart(2,'0'):''
  }
  const nome=campo(['nome(?:\\s+completo)?','paciente','identifica[cç][aã]o'])||
    (linhas[0]&&!/[:\d]/.test(linhas[0])&&linhas[0].split(/\s+/).length>=2?linhas[0]:'')
  const nascimentoRotulado=campo(['data\\s+de\\s+nascimento','nascimento','nasc\\.?','dn','d\\.?n\\.?'])
  const admissaoRotulada=campo(['data\\s+de\\s+admiss[aã]o','admiss[aã]o(?:\\s+hospitalar|\\s+no\\s+hospital)?','dih','entrada\\s+hospitalar'])
  const datas=[...texto.matchAll(/\b(?:\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/g)].map(m=>data(m[0])).filter(Boolean)
  const atual=new Date().getFullYear()
  const nascimento=data(nascimentoRotulado)||datas.find(d=>{const idade=atual-Number(d.slice(0,4));return idade>=12&&idade<=120})||''
  const admissao=data(admissaoRotulada)||datas.find(d=>d!==nascimento&&Number(d.slice(0,4))>=atual-5&&Number(d.slice(0,4))<=atual)||''
  const diagnostico=campo(['diagn[oó]stico(?:\\s+(?:inicial|principal))?','hip[oó]tese\\s+diagn[oó]stica','diag\\.?','dx'])
  const setor=campo(['setor','unidade','local\\s+de\\s+admiss[aã]o'])
  return {nome,nascimento,diagnostico,admissao,setor}
}

const BUSCA_TOPICOS_P6 = [
  {label:'Identificação — nome, prontuário, nascimento, idade, admissão, sexo, alergias, antecedentes', id:'1'},
  {label:'SAPS 3 — admissão e pontuação', id:'saps3'},
  {label:'Prontuário — HDA, admissão e evolução', id:'18'},
  {label:'Suporte de O2 e ventilatório — O2, IOT, TQT, VM, modo e parâmetros', id:'2'},
  {label:'Sedação e Avaliação neurológica — sedação, RASS, BPS e Glasgow', id:'3'},
  {label:'Drogas vasoativas e Choque — DVA, noradrenalina, vasopressina, dose e vazão', id:'4'},
  {label:'Cateteres, Dispositivos e Cuidados especiais', id:'5'},
  {label:'Dieta e Hidratação — dieta, água, hidratação venosa, restrição e balanço', id:'6'},
  {label:'Controles e Sinais vitais — FC, PA, FR, Sat, temperatura, diurese, glicemia, BH, taquicardia, bradicardia, hipertensão, hipotensão', id:'7'},
  {label:'Laboratório e Culturas — hemograma, creatinina, sódio, potássio, culturas e coleta', id:'8'},
  {label:'Profilaxias — TEV e LAMG', id:'9'},
  {label:'Antibióticos atuais — esquemas em uso', id:'21'},
  {label:'Prescrição — medicamentos, horários, diluições, SOS e ACM', id:'10'},
  {label:'Protocolos clínicos — SCA, TEP, sepse, AVC, emergência', id:'protocolos'},
  {label:'Avaliações de Especialistas — nefro, cardio, neuro, cirurgia, vascular e outras especialidades', id:'11'},
  {label:'Exames de Imagem — RX, TC, ultrassom e laudos', id:'17'},
  {label:'Problemas Ativos — diagnóstico, instabilidade e problemas manejados', id:'12'},
  {label:'Pendências — exames, culturas, laudos, avaliações e procedimentos', id:'13'},
  {label:'Condutas — texto livre', id:'14'},
  {label:'Plano de Cuidado — metas e objetivos', id:'15'},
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

export function LeitoCard({ numero, hoje, hospital, profissional, turno, setor, active, onToggle, onJump, premium, somenteLeitura=false, initialData, mobileTopicSummaries }: { mobileTopicSummaries?:Record<string,{label:string;kind:string}[]>; premium?:boolean; somenteLeitura?:boolean; numero: number; hoje: string; hospital: string; profissional: string; turno: string; setor: string; active?: boolean; onToggle?: (n:number)=>void; onJump?: (n:number)=>void; initialData?: LeitoState }) {
  const [s, setState] = useState<LeitoState>(()=>normalizarLeito(initialData))
  const [localOpen, setLocalOpen] = useState(false)
  const open = active ?? localOpen
  const rootRef = useRef<HTMLElement | null>(null)
  const touchStartRef = useRef<{x:number;y:number}|null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [seletorTopicos, setSeletorTopicos] = useState(false)
  const [buscaTopico,setBuscaTopico]=useState('')
  const [buscaIndex,setBuscaIndex]=useState(0)
  const [topicosColunas,setTopicosColunas]=useState<1|2|3|4>(3)
  const toggle = () => active === undefined ? setLocalOpen((o) => !o) : onToggle?.(numero)
  const mobileBadges=(id:string)=>{const items=mobileTopicSummaries?.[id]||[];const colors:Record<string,string>={sedacao:'border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-700 dark:bg-violet-950/70 dark:text-violet-100',dva:'border-red-300 bg-red-100 text-red-950 dark:border-red-700 dark:bg-red-950/70 dark:text-red-100',dispositivos:'border-yellow-300 bg-yellow-100 text-yellow-950 dark:border-yellow-700 dark:bg-yellow-950/70 dark:text-yellow-100',dieta:'border-blue-300 bg-blue-100 text-blue-950 dark:border-blue-700 dark:bg-blue-950/70 dark:text-blue-100',atb:'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100',oxigenio:'border-cyan-300 bg-cyan-100 text-cyan-950 dark:border-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-100',saps:'border-primary/30 bg-primary/10 text-primary dark:border-primary/50 dark:bg-primary/20 dark:text-primary-foreground',profilaxiaSim:'border-emerald-300 bg-emerald-100 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-100',profilaxiaNao:'border-red-300 bg-red-100 text-red-950 dark:border-red-700 dark:bg-red-950/70 dark:text-red-100'};return items.length?<span className="ml-2 inline-flex max-w-full flex-wrap gap-1 align-middle lg:hidden">{items.map((item,i)=><span key={id+'-mobile-summary-'+i} className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${colors[item.kind]||'border-primary/30 bg-primary/10 text-primary'}`}>{item.label}</span>)}</span>:null}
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
      const grid=topic.parentElement
      if(!grid)return
      const topics=Array.from(grid.querySelectorAll<HTMLDetailsElement>(':scope > details[id*="-topico-"]'))
      const index=topics.indexOf(topic)
      if(index<0)return
      const cols=topicosColunas
      const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:e.key==='ArrowDown'?cols:-cols
      const next=Math.max(0,Math.min(topics.length-1,index+delta))
      if(next===index)return
      e.preventDefault()
      topics.forEach((item,i)=>{item.open=i===next})
      topics[next].querySelector<HTMLElement>(':scope > summary')?.focus({preventScroll:true})
      topics[next].scrollIntoView({behavior:'smooth',block:'nearest'})
    }
    root.addEventListener('keydown',navegarTopicos,true)
    return()=>root.removeEventListener('keydown',navegarTopicos,true)
  },[open,numero,topicosColunas])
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
  const [novoDiagnostico,setNovoDiagnostico]=useState('')
  const [importacaoCompleta,setImportacaoCompleta]=useState(false)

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
    const pendingFromPreviousPage=localStorage.getItem('uti-painel:pending-'+numero)==='1'
    const stored = !initialData || pendingFromPreviousPage ? loadLeito(numero) : null
    const localModified = Number(localStorage.getItem('uti-painel:modified-'+numero)||stored?.savedAt||0)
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
        const response=await fetch('/api/leito?numero='+numero,{cache:'no-store'})
        if(!response.ok)throw Error('Falha ao consultar Supabase')
        const remote=await response.json()
        if(cancelled)return
        if(generationRef.current!==null && generationRef.current!==Number(remote.geracao)){
          // Não descartar os dados do médico enquanto ainda há alterações pendentes.
          if(dirtyRef.current){setSyncStatus('erro');return}
          generationRef.current=Number(remote.geracao)
          // Guardar a última cópia local antes de aceitar a troca de geração.
          try{const atual=stateRef.current;if(atual?.nomeCompleto?.trim())localStorage.setItem('uti-painel:resgate-'+numero,JSON.stringify({dados:atual,em:Date.now(),motivo:'geracao'}))}catch{}
          removeLeito(numero)
          localStorage.removeItem('uti-painel:modified-'+numero)
          localStorage.removeItem('uti-painel:pending-'+numero)
          localStorage.removeItem('uti-painel:server-base-'+numero)
          dirtyRef.current=false
          editSeqRef.current++
          versionRef.current=0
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
            versionRef.current=Number(remote?.versao)||0
            const remoto=normalizarLeito(remote?.dados)
            let base:LeitoState|null=initialData?normalizarLeito(initialData):null
            try {
              const raw=localStorage.getItem('uti-painel:server-base-'+numero)
              if(raw)base=normalizarLeito(JSON.parse(raw))
            }catch{}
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
            localStorage.setItem('uti-painel:server-base-'+numero,JSON.stringify(remoto))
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
          try{const anterior=stateRef.current;if(anterior?.nomeCompleto?.trim()&&JSON.stringify(anterior)!==JSON.stringify(remoto))localStorage.setItem('uti-painel:resgate-'+numero,JSON.stringify({dados:anterior,em:Date.now(),motivo:'atualizacao_remota'}))}catch{}
          setState(remoto)
          stateRef.current=remoto
          setSavedAt(Number(remote.saved_at))
          setModifiedAt(remoteModified)
          saveLeito(numero,remoto,Number(remote.saved_at))
          localStorage.setItem('uti-painel:modified-'+numero,String(remoteModified))
          localStorage.setItem('uti-painel:server-base-'+numero,JSON.stringify(remoto))
          localStorage.removeItem('uti-painel:pending-'+numero)
          setSyncStatus('salvo')
        }else{
          versionRef.current=remoteVersion
          serverSnapshotRef.current=normalizarLeito(remote?.dados)
          // Servidor vazio não autoriza ressuscitar um registro do cache.
          if(!remote?.dados && !dirtyRef.current){
            // Uma resposta vazia não deve destruir a última cópia de um paciente.
            if(stateRef.current?.nomeCompleto?.trim()){
              try{localStorage.setItem('uti-painel:resgate-'+numero,JSON.stringify({dados:stateRef.current,em:Date.now(),motivo:'servidor_vazio'}))}catch{}
              setSyncErro('O banco retornou um leito vazio. Dados locais preservados para resgate; verifique o histórico antes de limpar.');setSyncStatus('erro');return
            }
            removeLeito(numero)
            localStorage.removeItem('uti-painel:modified-'+numero)
            localStorage.removeItem('uti-painel:pending-'+numero)
            localStorage.removeItem('uti-painel:server-base-'+numero)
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
  },[numero])

  // O mesmo caminho salva autosave, HDA, admissões, exame e recuperação.
  // Consulta a versão real antes do PUT, preservando os dados não sincronizados.
  const sincronizarLeito = useCallback(async ():Promise<boolean>=>{
    if(!dirtyRef.current)return true
    if(sendingRef.current)return false
    sendingRef.current=true
    let seq=editSeqRef.current
    try{
      const leitura=await fetch('/api/leito?numero='+numero,{cache:'no-store'})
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
      // Um leito removido do banco é uma criação nova: nunca mesclar seu paciente pendente com um registro remoto vazio.
      if(!recuperarSubstituindoRef.current && versao!==versionRef.current && remote?.dados){
        let base=serverSnapshotRef.current
        if(!base){
          try{
            const raw=localStorage.getItem('uti-painel:server-base-'+numero)
            if(raw)base=normalizarLeito(JSON.parse(raw))
          }catch{}
        }
        if(!base && remote?.dados)
          throw Error('Versão do leito mudou e não há base segura para mesclar. Dados locais preservados.')
        if(base){
          const mesclado=mesclarAlteracoesLocais(base,stateRef.current,remoto)
          stateRef.current=mesclado
          setState(mesclado)
          seq=++editSeqRef.current
        }
      }
      versionRef.current=versao
      serverSnapshotRef.current=remoto
      readyRef.current=true
      const snapshot=stateRef.current
      const gravacao=await fetch('/api/leito',{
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
      localStorage.setItem('uti-painel:server-base-'+numero,JSON.stringify(snapshot))
      const hora=Date.now()
      setSavedAt(hora)
      retryRef.current=0
      recuperarSubstituindoRef.current=false
      setSyncErro('')
      if(seq===editSeqRef.current){
        dirtyRef.current=false
        localStorage.removeItem('uti-painel:pending-'+numero)
        localStorage.setItem('uti-painel:modified-'+numero,String(hora))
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
  },[numero,hospital,hoje,turno])

  useEffect(()=>{
    if(savedAt===null||modifiedAt===0)return
    try{
      saveLeito(numero,s,savedAt)
      localStorage.setItem('uti-painel:modified-'+numero,String(modifiedAt))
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
          const response=await fetch('/api/leito?numero='+numero,{cache:'no-store'})
          if(response.ok){
            const remoto=await response.json()
            const corresponde=remoto?.dados
              ? mesmoConteudo(normalizarLeito(remoto.dados),stateRef.current)
              : savedAt===null && !stateRef.current.nomeCompleto?.trim()
            if(corresponde && Number(remoto.versao||0)>=versionRef.current){
              if(remoto?.dados?.nomeCompleto?.trim()){
                const arquivo=await fetch('/api/historico',{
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
  },[numero,savedAt,hospital,hoje,turno])

  useEffect(()=>{
    const listener=(event:Event)=>{
      const detalhe=(event as CustomEvent<{numero:number;concluir:(ok:boolean)=>void}>).detail
      if(!detalhe||detalhe.numero!==numero||typeof detalhe.concluir!=='function')return
      void confirmarLeitoNoBanco().then(detalhe.concluir).catch(()=>detalhe.concluir(false))
    }
    window.addEventListener('uti:salvar-tudo',listener)
    return()=>window.removeEventListener('uti:salvar-tudo',listener)
  },[numero,confirmarLeitoNoBanco])

  useEffect(()=>{if(!readyRef.current&&!dirtyRef.current)return;window.dispatchEvent(new CustomEvent('uti:leito-state-updated',{detail:{numero,dados:s,salvoEm:savedAt}}))},[numero,s,savedAt])
  const clear = useCallback(async () => {
    if(!stateRef.current.nomeCompleto?.trim()){setHistoricoErro('Informe o nome completo antes de limpar o leito.');return}
    if(generationRef.current===null || !readyRef.current){setHistoricoErro('Aguarde a conexão com o banco antes de limpar.');return}
    setHistoricoErro('')
    setSyncStatus('pendente')
    try{
      // Grava qualquer edição pendente antes de arquivar.
      if(dirtyRef.current){
        const save=await fetch('/api/leito',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({numero,dados:stateRef.current,savedAt:savedAt??Date.now(),versao:versionRef.current,geracao:generationRef.current,hospital,data:hoje,turno})})
        if(!save.ok)throw Error('Não foi possível salvar os dados atuais. O leito não foi apagado.')
        const result=await save.json()
        versionRef.current=Number(result.versao)
        dirtyRef.current=false
      }
      const qs=new URLSearchParams({numero:String(numero),geracao:String(generationRef.current),hospital,data:hoje,turno})
      const response=await fetch('/api/leito?'+qs.toString(),{method:'DELETE'})
      if(!response.ok){const body=await response.json().catch(()=>({}));throw Error((body?.error||'Não foi possível arquivar o paciente.')+' O leito não foi apagado.')}
      removeLeito(numero)
      localStorage.removeItem('uti-painel:modified-'+numero)
      localStorage.removeItem('uti-painel:pending-'+numero)
      localStorage.removeItem('uti-painel:server-base-'+numero)
      setState(createLeito())
      stateRef.current=createLeito()
      setSavedAt(null)
      setModifiedAt(0)
      versionRef.current=0
      serverSnapshotRef.current=null
      dirtyRef.current=false
      editSeqRef.current++
      setSyncStatus('salvo')
      await listarHistorico()
    }catch(e){setSyncStatus('erro');setHistoricoErro(e instanceof Error?e.message:'Falha ao limpar leito')}
  }, [numero,hospital,hoje,turno,savedAt])

  const update = useCallback((fn: (s: LeitoState) => LeitoState) => {
    // A alteração permanece recuperável mesmo ao trocar de preview.
    try{localStorage.setItem('uti-painel:pending-'+numero,'1')}catch{}
    const atualizado=reconcileProblems(stateRef.current,fn(stateRef.current))
    stateRef.current=atualizado
    setState(atualizado)
    setSavedAt((prev) => prev ?? Date.now())
    setModifiedAt(Date.now())
    dirtyRef.current=true
    editSeqRef.current++
    setSyncStatus('pendente')
  }, [numero])
  const confirmarSalvamento = useCallback(async (confere:(dados:LeitoState)=>boolean):Promise<boolean>=>{
    const limite=Date.now()+18000
    while(Date.now()<limite){
      if(dirtyRef.current && !sendingRef.current)await sincronizarLeito()
      try{
        const resposta=await fetch('/api/leito?numero='+numero,{cache:'no-store'})
        if(resposta.ok){
          const banco=await resposta.json()
          if(banco?.dados && confere(banco.dados as LeitoState))return true
        }
      }catch{}
      await new Promise<void>(resolve=>window.setTimeout(resolve,600))
    }
    return false
  },[numero,sincronizarLeito])
  const set = useCallback((patch: Partial<LeitoState>) => update((p) => ({ ...p, ...patch })), [update])

  const iniciarNovoPaciente = async (nomeInformado:string,nascimentoInformado:string,diagnosticoInformado:string) => {
    const nome = nomeInformado.trim()
    const nascimentoBruto = nascimentoInformado.trim()
    const diagnostico = diagnosticoInformado.trim()
    if (!nome || !nascimentoBruto) return
    const nascimentoMatch = nascimentoBruto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
    const nascimento = nascimentoMatch ? nascimentoMatch[3] + '-' + nascimentoMatch[2] + '-' + nascimentoMatch[1] : nascimentoBruto
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nascimento) || Number.isNaN(Date.parse(nascimento + 'T12:00:00'))) {
      window.alert('Data de nascimento inválida. Use DD/MM/AAAA ou AAAA-MM-DD.')
      return
    }
    let registros = historico
    try {
      const resposta = await fetch('/api/historico?numero=' + numero, { cache: 'no-store' })
      if (resposta.ok) {
        const dados = await resposta.json()
        if (Array.isArray(dados)) registros = dados
      }
    } catch {}
    const normalizar = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('pt-BR')
    const duplicado = registros.some(registro => normalizar(registro.nomeCompleto || '') === normalizar(nome) && (registro.dataNascimento || '') === nascimento)
    if (duplicado) {
      window.alert('Já existe um prontuário com este mesmo nome e data de nascimento. Use Consultar histórico para recuperar o paciente.')
      return
    }
    const ocupado = Boolean(stateRef.current.nomeCompleto?.trim() || stateRef.current.iniciais?.trim() || stateRef.current.diag?.trim())
    if (!window.confirm('Confirmar novo paciente?\n\nNome: ' + nome + '\nNascimento: ' + nascimento.split('-').reverse().join('/') + '\nDiagnóstico: ' + (diagnostico || 'Não informado') + '\n\nOs dados atuais serão arquivados antes de iniciar o novo prontuário.')) return
    if (ocupado) {
      await clear()
      if (stateRef.current.nomeCompleto?.trim() || stateRef.current.iniciais?.trim() || stateRef.current.diag?.trim()) return
    }
    const hojeData = new Date()
    const nascimentoData = new Date(nascimento + 'T12:00:00')
    let idade = hojeData.getFullYear() - nascimentoData.getFullYear()
    if (hojeData.getMonth() < nascimentoData.getMonth() || (hojeData.getMonth() === nascimentoData.getMonth() && hojeData.getDate() < nascimentoData.getDate())) idade--
    update(() => ({
      ...createLeito(),
      nomeCompleto: nome.toLocaleUpperCase('pt-BR'),
      iniciais: nome.split(/\s+/).slice(0, 2).map(parte => parte[0]).join('').toLocaleUpperCase('pt-BR'),
      dataNascimento: nascimento,
      idade: String(Math.max(0, idade)),
      diag: diagnostico.toLocaleUpperCase('pt-BR'),
    }))
    setHistoricoAviso('NOVO PRONTUÁRIO INICIADO. PREENCHIMENTO LOCAL, SEM IA OU CONSUMO DE TOKENS.')
    setAcaoPainel(null);setNovoNome('');setNovoNascimento('');setNovoDiagnostico('');setNovoTexto('')
    document.getElementById('leito-' + numero + '-topico-1')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const sugestoesBusca=(()=>{const q=normalizaBusca(buscaTopico.trim());if(!q)return []
    const leitos=Array.from({length:10},(_,i)=>({label:'Leito '+(i+1),id:'__leito-'+(i+1)})).filter(item=>normalizaBusca(item.label).includes(q))
    const paciente=s.nomeCompleto?.trim()&&normalizaBusca('Paciente '+s.nomeCompleto).includes(q)?[{label:'Paciente '+s.nomeCompleto,id:'__leito-'+numero}]:[]
    const topicos=BUSCA_TOPICOS_P6.filter(item=>normalizaBusca(item.label).includes(q))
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
    const r=await fetch('/api/historico?numero='+numero,{cache:'no-store'})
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
  const arquivar=async()=>{
    setHistoricoErro('');setHistoricoAviso('')
    if(!s.nomeCompleto?.trim()){setHistoricoErro('Informe o nome completo antes de salvar.');return}
    setArquivando(true)
    try{
      if(!(await confirmarLeitoNoBanco()))
        throw Error('A alteração mais recente ainda não foi confirmada no Supabase')
      const r=await fetch('/api/historico',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({numero,dados:s,hospital,data_plantao:hoje,turno})})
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
      const r=await fetch('/api/historico?numero='+numero+'&id='+encodeURIComponent(historicoId)+(historicoVersaoFixa?'&versao=1':''),{cache:'no-store'})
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
      if(!window.confirm('CONFIRMAR RECUPERAÇÃO\\n\\nDeseja recuperar '+paciente+(historicoVersaoFixa?' — versão arquivada selecionada':' — dados mais recentes disponíveis')+' no leito '+String(numero).padStart(2,'0')+'?'))return
      if(!window.confirm('ATENÇÃO: DESCARTAR MUDANÇAS ATUAIS?\\n\\nAo continuar, o conteúdo exibido neste leito será substituído pelo prontuário recuperado. As alterações atuais não salvas serão descartadas.\\n\\nConfirmar substituição?'))return
      // Uma única atualização; o autosave normal confirmará o novo estado no banco.
      // Não alterar nem apagar o registro original da tabela de histórico.
      recuperarSubstituindoRef.current=true
      update(()=>recuperado)
      setHistoricoAviso('RECUPERAÇÃO CONFIRMADA — SALVANDO NO SUPABASE...')
      const gravado=await sincronizarLeito()
      if(gravado){
        const resposta=await fetch('/api/leito?numero='+numero,{cache:'no-store'})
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
  const primeiroNome=s.nomeCompleto?.trim().split(/\s+/)[0]||''
  const label = `LEITO ${String(numero).padStart(2, '0')}${s.nomeCompleto?.trim() ? ' — ' + s.nomeCompleto.trim() : ''}`
  const saps3Pontos=pontuacaoSaps3(s)
  const sapsCadastroIniciado=Boolean(s.nomeCompleto?.trim()||s.iniciais?.trim()||s.prontuario?.trim()||s.diag?.trim()||s.admissaoHospital?.trim()||s.fc?.trim()||s.pa?.trim()||s.temp?.trim())
  const sapsPendente=sapsCadastroIniciado&&saps3Pontos===null
  const mortalidadeSaps3=saps3Pontos===null?null:(100/(1+Math.exp(-(-20.9447434+Math.log(saps3Pontos+1)*4.894223)))).toFixed(1).replace('.',',')
  const bodyId = `leito-body-${numero}`
  const sectionProps = { s, set, update, confirmarSalvamento, hoje, numero, hospital, profissional }
  const procAmanha = procedimentoAmanha(s, hoje)
  const trocaAtb = atbsFinalizando(s, hoje).length > 0

  return (
    <article ref={rootRef} data-p6-viewer={somenteLeitura?'true':'false'} onTouchStart={touchStart} onTouchEnd={touchEnd} id={`leito-${numero}`} className={cn('nextpep-clinical-section p6-nextpep-shell scroll-mt-4 overflow-visible rounded-lg border border-border bg-card shadow-sm',!open&&'h-[74px]')}>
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
            'flex h-[72px] min-h-[72px] w-full min-w-0 items-center gap-2 overflow-hidden px-2 py-2 text-left transition-colors sm:gap-3 sm:px-3',
            open ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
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
            {String(numero).padStart(2, '0')}
          </span>
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
            <span className="truncate text-lg font-extrabold tracking-wide sm:text-xl">{primeiroNome||s.iniciais||'Leito livre'}{leitoTemPendencias(s)&&<span className="ml-1 font-bold text-red-600" title="Há campos pendentes neste leito">*</span>}</span>
            <span className={cn('truncate text-[10px] leading-tight sm:text-xs', open ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
              HD: {s.diag || 'Sem diagnóstico'}{saps3Pontos!==null?' · SAPS 3: '+saps3Pontos+(mortalidadeSaps3?' · Mortalidade Brasil: '+mortalidadeSaps3+'%':''):''}{sapsPendente&&<span role="alert" className="ml-1 rounded bg-red-600 px-1 py-0.5 font-extrabold text-white">⚠ Preencher SAPS 3</span>}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-0.5">
            <span aria-live="polite" className={cn('rounded px-1 py-0.5 text-[9px] font-bold',open?'bg-primary-foreground/20 text-primary-foreground':'bg-muted text-muted-foreground',syncStatus==='erro'&&'bg-destructive text-white')} title={syncStatus==='erro'?(syncErro||'Dados sem confirmação no banco. Verifique a conexão.'):syncStatus==='pendente'?'Aguardando gravação no banco.':''}>{syncStatus==='erro'?'NÃO SALVO':syncStatus==='pendente'?'SALVANDO':syncStatus==='carregando'?'CARREGANDO':savedAt!==null?'SALVO NO BANCO':'CONECTADO'}</span>
            {syncStatus==='erro'&&<button type="button" title={syncErro||'Falha ao salvar'} aria-label="Ver motivo da falha e tentar novamente" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-white" onClick={()=>{window.alert('LEITO '+String(numero).padStart(2,'0')+' — NÃO SALVO\\n\\n'+(syncErro||'Falha de comunicação com o banco. Dados locais preservados.')+'\\n\\nO aplicativo tentará salvar novamente. Não feche esta aba.');void sincronizarLeito()}}>!</button>}
            {sangramento&&<span title="Sangramento" aria-label="Sangramento" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">S</span>}
            {procAmanha&&<span title="Procedimento amanhã" aria-label="Procedimento amanhã" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">P</span>}
            {trocaAtb&&<span title="Troca de antibiótico" aria-label="Troca de antibiótico" className="flex size-4 items-center justify-center rounded-full bg-destructive text-[8px] font-bold text-white">A</span>}
          </span>
          {ativos > 0 && (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[9px] font-semibold tabular-nums sm:px-2 sm:text-[11px]',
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

      <fieldset disabled={somenteLeitura} id={bodyId} hidden={!open} className="p-2 text-sm font-normal [&_label]:!text-sm [&_label]:!font-bold [&_input]:!text-sm [&_input]:!font-normal  [&_textarea]:!text-sm [&_textarea]:!font-normal  [&_select]:!text-sm [&_select]:!font-normal  [&_p]:!text-sm [&_button]:!text-sm [&_button]:!font-normal [&_button]:!italic [&_span]:!text-sm sm:p-3">
        <div className="mb-2 grid grid-cols-2 items-stretch gap-1.5">
          <div className="p6-topic-layout flex min-w-0 flex-wrap items-center gap-1 rounded-md border border-primary/30 bg-primary/5 p-1"><strong className="text-[9px] font-extrabold">Tópicos:</strong>{([1,2,3,4] as const).map(n=><button key={n} type="button" onClick={()=>setTopicosColunas(n)} className={cn("h-7 rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold",topicosColunas===n?"bg-primary text-primary-foreground":"bg-card text-primary")}>{n===1?"VERTICAL":n+" COL."}</button>)}</div>          <div className="p6-leito-jumpbar flex min-w-0 items-center gap-1 overflow-x-auto rounded-md border bg-muted/40 p-1">
            <span className="shrink-0 text-[9px] font-semibold text-muted-foreground">Ir para leito:</span>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" className="p6-leito-jump h-7 min-w-7 shrink-0 rounded-md border border-primary/40 bg-card px-1 text-[10px] font-extrabold tracking-wider" onClick={() => onJump ? onJump(n) : document.getElementById('leito-'+n)?.scrollIntoView({behavior:'smooth',block:'start'})}>{n}</button>
            ))}
          </div>

        </div>
        <div className="p6-history-panel mb-2 rounded-md border p-2 text-xs">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button type="button" disabled={arquivando} onClick={() => void arquivar()} className="flex min-w-0 min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-emerald-600/30 bg-emerald-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 4h12l3 3v13H4V4z"/><path d="M8 4v6h8V4M8 20v-6h8v6"/></svg><span>Salvar prontuário</span></button>
            <button type="button" onClick={() => setAcaoPainel(acaoPainel==='novo'?null:'novo')} className="flex min-w-0 min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-amber-500/40 bg-amber-400 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-amber-950 shadow-sm transition hover:bg-amber-500"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="7" r="3.5"/><path d="M2.5 20c.4-4 2.8-6 6.5-6s6.1 2 6.5 6M18 8v8M14 12h8"/></svg><span>Novo paciente</span></button>
            <button type="button" disabled={historicoCarregando} onClick={() => { if(acaoPainel==='historico'){setAcaoPainel(null);return} setAcaoPainel('historico');void consultarHistorico() }} className="flex min-w-0 min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-sky-600/30 bg-sky-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg><span>Consultar histórico</span></button>
            <button type="button" onClick={() => setAcaoPainel(acaoPainel==='admissao'?null:'admissao')} className="flex min-w-0 min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-violet-500/30 bg-violet-600 px-2 py-2 text-center text-[11px] font-bold !not-italic !text-white shadow-sm transition hover:bg-violet-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v6h5M10 13h6M10 17h6"/></svg><span>Admissão completa</span></button>
          </div>
          {acaoPainel==='novo'&&<div className="mt-2 rounded-lg border bg-background p-3">
            <p className="mb-2 text-xs font-bold">Novo prontuário — preenchimento local, sem IA ou tokens</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold">Nome completo<input autoComplete="off" className="mt-1 h-9 w-full rounded-md border bg-background px-2" value={novoNome} onChange={e=>setNovoNome(e.target.value)} placeholder="Nome do paciente"/></label>
              <label className="text-xs font-semibold">Data de nascimento<input className="mt-1 h-9 w-full rounded-md border bg-background px-2" value={novoNascimento} onChange={e=>setNovoNascimento(e.target.value)} placeholder="DD/MM/AAAA"/></label>
              <label className="text-xs font-semibold sm:col-span-2">Diagnóstico / hipótese (opcional)<input className="mt-1 h-9 w-full rounded-md border bg-background px-2" value={novoDiagnostico} onChange={e=>setNovoDiagnostico(e.target.value)} placeholder="Diagnóstico inicial"/></label>
            </div>
            <div className="mt-2 flex justify-end gap-2"><button type="button" className="rounded-md border px-3 py-2 text-xs font-semibold" onClick={()=>setAcaoPainel(null)}>Cancelar</button><button type="button" className="rounded-md bg-amber-500 px-3 py-2 text-xs font-bold text-amber-950" disabled={!novoNome.trim()||!novoNascimento.trim()} onClick={()=>void iniciarNovoPaciente(novoNome,novoNascimento,novoDiagnostico)}>Criar prontuário</button></div>
          </div>}
          {acaoPainel==='historico'&&<div className="mt-2">
            {historicoErro&&<p role="alert" className="mb-1 rounded border border-red-500/50 p-2 text-destructive">{historicoErro}</p>}
            {historicoAviso&&<p role="status" className="mb-1 rounded border border-emerald-600 p-2 font-bold text-emerald-800">{historicoAviso}</p>}
            <details data-p6-historico-pacientes open className="rounded-md border bg-background p-2">
              <summary className="cursor-pointer select-none text-xs font-semibold">Pacientes que já passaram por este leito ({pacientesHistorico.length})</summary>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <a href={"/historico/"+numero} className="inline-flex h-8 items-center rounded-md border px-3 py-1 font-semibold">Administrar histórico</a>
              </div>
              <div className="mt-2 flex min-w-0 items-center gap-1">
                <select aria-label="Paciente anterior" className="h-9 min-w-0 flex-1 rounded-md border bg-background px-2 py-1" value={pacienteHistorico?.chave||''} onChange={e=>{const grupo=pacientesHistorico.find(x=>x.chave===e.target.value);setHistoricoId(grupo?.paciente.id||'');setHistoricoVersaoFixa(Boolean(grupo?.identificacaoDivergente))}}><option value="">Nenhum / paciente novo</option>{pacientesHistorico.map(grupo=><option key={grupo.chave} value={grupo.chave}>{grupo.paciente.nomeCompleto||grupo.paciente.iniciais||'Sem nome'} — {grupo.identificacaoDivergente?'Identificação divergente — confira os registros':grupo.paciente.dataNascimento||'Nascimento não informado'} · {grupo.versoes.length} registro(s)</option>)}</select>
                <button type="button" className="h-9 shrink-0 rounded-md border border-emerald-500/50 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-700 disabled:opacity-45 dark:text-emerald-300" disabled={!historicoId} onClick={()=>void recuperar()}>Recuperar</button>
              </div>
              {pacienteHistorico?.identificacaoDivergente&&<p role="alert" className="mt-2 rounded border border-amber-500/50 p-2 text-xs text-amber-800">Este nome aparece com datas de nascimento ou prontuários diferentes. Confira o registro escolhido antes de recuperar; nenhum dado foi unido ou excluído.</p>}
              {pacienteHistorico&&<label className="mt-2 block text-xs font-semibold">Registro a recuperar<select aria-label="Versão do prontuário" className="mt-1 w-full rounded border bg-background p-2" value={historicoVersaoFixa?historicoId:''} onChange={e=>{setHistoricoVersaoFixa(Boolean(e.target.value));setHistoricoId(e.target.value||pacienteHistorico.paciente.id)}}><option value="">Mais recente disponível</option>{pacienteHistorico.versoes.map(v=><option key={v.id} value={v.id}>{v.dataNascimento||'Nascimento não informado'} · {v.prontuario?'Prontuário '+v.prontuario+' · ':''}{v.data_plantao||'Sem data'} · {v.turno||'Turno não informado'}{v.salvo_em?' · salvo em '+new Date(v.salvo_em).toLocaleString('pt-BR',{timeZone:'America/Belem'}):''}</option>)}</select></label>}
              {!historicoCarregando&&historico.length===0&&!historicoErro&&<p className="mt-2 text-xs text-muted-foreground">Nenhum paciente arquivado disponível neste leito.</p>}
            </details>
          </div>}
          {acaoPainel==='admissao'&&<div className="mt-2 rounded-lg border bg-background p-2">
            <p className="mb-2 text-xs font-semibold">Admissão do paciente</p>
            <button type="button" onClick={()=>setImportacaoCompleta(v=>!v)} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-violet-500/30 bg-violet-600 px-3 py-2 text-sm font-bold !not-italic !text-white shadow-sm hover:bg-violet-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 16V4m-4 4 4-4 4 4M4 14v6h16v-6"/></svg>Importar admissão completa</button>
            {importacaoCompleta&&<div className="mt-2"><ImportarProntuarioP6 s={s} update={update}/></div>}
          </div>}
        </div>
        <div onClickCapture={e=>{const target=e.target as HTMLElement;const summary=target.closest('summary');if(!summary)return;const topic=summary.parentElement as HTMLDetailsElement|null;if(!topic?.id.startsWith('leito-'+numero+'-topico-')||topic.open)return;const grid=topic.parentElement;if(!grid)return;grid.querySelectorAll<HTMLDetailsElement>(':scope > details').forEach(other=>other.classList.remove('p6-last-open'));topic.classList.add('p6-last-open');grid.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(other=>{if(other!==topic)other.open=false});grid.querySelectorAll<HTMLElement>('[data-p6-fechar-origem]').forEach(node=>node.remove());const index=Array.from(grid.querySelectorAll(':scope > details')).indexOf(topic);if(index%2===1){const filler=document.createElement('button');filler.type='button';filler.dataset.p6FecharOrigem='true';filler.setAttribute('aria-label','Retrair '+(summary.textContent||'tópico'));filler.className='min-h-12 rounded-t-lg border-x border-t border-border bg-slate-500/[0.09] dark:bg-slate-300/[0.09] -mb-2 relative z-10';filler.onclick=()=>{topic.open=false;filler.remove()};topic.before(filler);const cleanup=()=>{if(!topic.open){filler.remove();topic.removeEventListener('toggle',cleanup)}};topic.addEventListener('toggle',cleanup)}}} className={cn("mx-auto grid w-full min-w-0 max-w-5xl gap-2 pb-3 [&>*]:min-w-0 [&_input]:min-w-0 [&_select]:min-w-0 [&_.grid]:min-w-0 [&>details[open]]:col-span-full [&>details[open]]:row-start-auto [&>details:nth-of-type(4n+2)]:bg-slate-500/[0.09] [&>details:nth-of-type(4n+3)]:bg-slate-500/[0.09]",topicosColunas===1?"grid-cols-1 md:grid-cols-1":topicosColunas===3?"grid-cols-1 md:grid-cols-3":topicosColunas===4?"grid-cols-1 md:grid-cols-4":"grid-cols-1 md:grid-cols-2")}>
          <details id={`leito-${numero}-topico-1`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="p6-topic-number mr-3 inline-flex items-center justify-center text-3xl font-black leading-none text-primary">{String(numero).padStart(2,'0')}</span><UserRound aria-hidden="true" size={18} color="#64748b" className="mr-2 inline-block align-text-bottom shrink-0" />Identificação</summary><div className="px-1 pb-2"><Identificacao {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-1') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-saps3`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ChartNoAxesColumn aria-hidden="true" size={18} color="#0891b2" className="mr-2 inline-block align-text-bottom shrink-0" />SAPS 3 — Admissão{mobileBadges('saps3')}</summary><div className="px-3 pb-3"><Saps3 s={s} set={set}/></div></details>
          <details id={`leito-${numero}-topico-18`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ClipboardPen aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" />Prontuário</summary><EvolucaoClinicaP6 s={s} update={update} confirmarSalvamento={confirmarSalvamento} hoje={hoje} hospital={hospital} profissional={profissional} turno={turno} numero={numero} premium={!!premium}/></details>
          <details id={`leito-${numero}-topico-2`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mr-2 inline-block align-text-bottom shrink-0"><path d="M12 3v9M12 7l-2 3M12 7l2 3"/><path d="M10 10c-2-3-4-3-5-1-2 3-3 7-2 10 1 3 6 3 8 0l1-7M14 10c2-3 4-3 5-1 2 3 3 7 2 10-1 3-6 3-8 0l-1-7"/></svg>Suporte de O₂ e Ventilatório{mobileBadges('2')}</summary><div className="px-1 pb-2"><Terapias {...sectionProps} part="oxigenio" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-2') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-3`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Brain aria-hidden="true" size={18} color="#9333ea" className="mr-2 inline-block align-text-bottom shrink-0" />Sedação e Avaliação neurológica{mobileBadges('3')}</summary><div className="px-1 pb-2"><Terapias {...sectionProps} part="sedacao" /><CamIcu {...sectionProps}/><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-3') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-4`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><HeartPulse aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom shrink-0" />Drogas vasoativas e Choque{mobileBadges('4')}</summary><div className="px-1 pb-2"><Terapias {...sectionProps} part="dva" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-4') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-5`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><GitFork aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" />Cateteres, Dispositivos e Cuidados especiais{mobileBadges('5')}</summary><div className="px-1 pb-2"><Terapias {...sectionProps} part="dispositivos" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-5') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-6`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Droplets aria-hidden="true" size={18} color="#0891b2" className="mr-2 inline-block align-text-bottom shrink-0" />Dieta e Hidratação{mobileBadges('6')}</summary><div className="px-1 pb-2"><Terapias {...sectionProps} part="dieta" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-6') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-7`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Activity aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom shrink-0" />Controles e Sinais vitais</summary><div className="px-1 pb-2"><Controles {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-7') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-8`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><FlaskConical aria-hidden="true" size={18} color="#0d9488" className="mr-2 inline-block align-text-bottom shrink-0" />Laboratório e Culturas{alertasTopicosP6(s)['8']?.length>0&&<span className="ml-1 font-bold text-red-600" title={alertasTopicosP6(s)['8'].join(' • ')}>*</span>}</summary><div className="px-1 pb-2"><Laboratorio {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-8') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-9`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ShieldPlus aria-hidden="true" size={18} color="#7c3aed" className="mr-2 inline-block align-text-bottom shrink-0" />Profilaxias{mobileBadges('9')}</summary><div className="px-1 pb-2"><ProfilaxiasAtb {...sectionProps} part="profilaxias" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-9') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-21`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Pill aria-hidden="true" size={18} color="#64748b" className="mr-2 inline-block align-text-bottom shrink-0" />Antibióticos{mobileBadges('21')}{alertasTopicosP6(s)['9']?.length>0&&<span className="ml-1 font-bold text-red-600" title={alertasTopicosP6(s)['9'].join(' • ')}>*</span>}</summary><div className="px-1 pb-2"><ProfilaxiasAtb {...sectionProps} part="atb" /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-21') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-protocolos`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ListChecks aria-hidden="true" size={18} className="mr-2 inline-block align-text-bottom shrink-0"/>Protocolos clínicos</summary><div className="px-2 pb-3"><ProtocolosMacedo s={s} update={update} profissional={profissional}/></div></details>
          <details id={`leito-${numero}-topico-10`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Pill aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" />Prescrição</summary><div className="px-1 pb-2"><Prescricao {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-10') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-11`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Stethoscope aria-hidden="true" size={18} color="#7c3aed" className="mr-2 inline-block align-text-bottom shrink-0" />Avaliações de Especialistas{alertasTopicosP6(s)['11']?.length>0&&<span className="ml-1 font-bold text-red-600" title={alertasTopicosP6(s)['11'].join(' • ')}>*</span>}</summary><div className="px-1 pb-2"><AvaliacaoPreviaEspecialistas {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-11') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-17`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ScanLine aria-hidden="true" size={18} color="#0284c7" className="mr-2 inline-block align-text-bottom shrink-0" />Exames de Imagem{alertasTopicosP6(s)['17']?.length>0&&<span className="ml-1 font-bold text-red-600" title={alertasTopicosP6(s)['17'].join(' • ')}>*</span>}</summary><div className="px-2 pb-2"><ExamesImagem {...sectionProps}/></div></details>
          <details id={`leito-${numero}-topico-12`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ListChecks aria-hidden="true" size={18} color="#ea580c" className="mr-2 inline-block align-text-bottom shrink-0" />Problemas Ativos</summary><div className="px-1 pb-2"><Problemas {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-12') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-13`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ClockAlert aria-hidden="true" size={18} color="#d97706" className="mr-2 inline-block align-text-bottom shrink-0" />Pendências{alertasTopicosP6(s)['13']?.length>0&&<span className="ml-1 font-bold text-red-600" title={alertasTopicosP6(s)['13'].join(' • ')}>*</span>}</summary><div className="px-1 pb-2"><Pendencias {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-13') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-14`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><ClipboardCheck aria-hidden="true" size={18} color="#16a34a" className="mr-2 inline-block align-text-bottom shrink-0" />Condutas</summary><div className="px-1 pb-2"><Condutas {...sectionProps} setor={setor} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-14') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
          <details id={`leito-${numero}-topico-15`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Target aria-hidden="true" size={18} color="#dc2626" className="mr-2 inline-block align-text-bottom" />Plano de Cuidado</summary><div className="px-2 pb-2"><Metas {...sectionProps} /></div></details>
          <details id={`leito-${numero}-topico-16`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"><summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><Flag aria-hidden="true" size={18} color="#64748b" className="mr-2 inline-block align-text-bottom shrink-0" />Desfecho</summary><div className="px-1 pb-2"><Desfecho {...sectionProps} /><button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-16') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button></div></details>
        <details id={`leito-${numero}-topico-20`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background">
          <summary className="cursor-pointer px-3 py-3 text-base font-semibold"><span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{String(numero).padStart(2,'0')}</span><FileText aria-hidden="true" size={18} color="#2563eb" className="mr-2 inline-block align-text-bottom shrink-0" />Documentos do prontuário</summary>
          <div className="px-1 pb-2">
            <ImportadorExtratorP6 s={s} update={update}/>
            <DocumentosProntuarioP6 s={s} update={update} confirmarSalvamento={confirmarSalvamento} numero={numero} hoje={hoje} hospital={hospital} profissional={profissional}/>
            <button type="button" className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold" onClick={()=>{const el=document.getElementById('leito-'+numero+'-topico-20') as HTMLDetailsElement|null;if(el){el.open=false;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Retrair tópico</button>
          </div>
        </details>
        </div>

        <div className="mb-2 grid grid-cols-3 gap-1.5">
          <button type="button" className="rounded-md border bg-card px-1 py-2 text-[10px] font-semibold" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>↑ Topo da página</button>
          <button type="button" className="rounded-md border bg-card px-1 py-2 text-[10px] font-semibold" onClick={()=>{const el=document.getElementById(`leito-${numero}-topico-2`) as HTMLDetailsElement|null;if(el){el.open=true;el.scrollIntoView({behavior:'smooth',block:'start'})}}}>↑ Identificação</button>
          <button type="button" className="rounded-md border bg-card px-1 py-2 text-[10px] font-semibold" onClick={()=>{toggle();window.setTimeout(()=>document.getElementById(`leito-${numero}`)?.scrollIntoView({behavior:'smooth',block:'start'}),50)}}>Retrair leito</button>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Salvar paciente no histórico por 60 dias e limpar todos os dados do ${label}?`)) void clear()
          }}
          className="flex h-11 items-center justify-center gap-2 rounded-md border border-border text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Limpar leito
        </button>
      </fieldset>
    </article>
  )
}
