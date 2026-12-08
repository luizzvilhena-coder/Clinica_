'use client'
import {FuncoesEliminacoesP6} from './funcoes-eliminacoes-p6'
import {alterarEliminacoesP6} from '@/lib/funcoes-eliminacoes-p6'
import {textosComparativosP6} from '@/lib/texto-comparativo-p6'
import {guardarContextoLeitoP6,lerContextoLeitoP6,type ContextoLeitoP6} from '@/lib/contexto-leito-p6'
import {ResumoLeitosEquilibradoP6} from './resumo-leitos-equilibrado-p6'
import {PESQUISA_MEDICA_P6,correspondePesquisaMedicaP6} from '@/lib/pesquisa-medica-p6'
import {abrirOpcaoLeitoP6,opcaoDoTopicoP6} from '@/lib/opcoes-leito-p6'
import {FotosResumoPersistentes} from './foto-sinais-vitais-resumo'
import {TextoComparativoP6} from './texto-comparativo-p6'
import {previaGlicemiaAtualP6,controleRecenteParaPreviaP6} from '@/lib/revisao-glicemia-p6'
import {checkpointAntesDeSair} from './checkpoint-edicoes'
import {SinaisVitaisResumo} from './sinais-vitais-resumo'
import {CabecalhoResumo} from './cabecalho-resumo'
import {NavegacaoResumos} from './navegacao-resumos'
import {ResumoBundle} from './resumo-bundle'
import './resumo-bundle.css'
import './workspace-medico-p6.css'
import {problemasAtivosP6,marcarProblemaManejadoP6} from '@/lib/problemas-ativos-p6'
import {LinhasPrescricaoResumoLeitosP6} from './sections/prescricao'
import {painelPrivado} from '@/lib/painel-privado'
import {ControleZoom} from './controle-zoom'
import {useZoomSessao} from './use-zoom-sessao'
import {ZOOM_APLICATIVO_PADRAO,ZOOM_RESUMO_PADRAO,limparZoomSessao} from '@/lib/zoom-sessao'
import {PreferenciaSetores,carregarPreferenciaSetores,type PreferenciaSetoresP6} from './preferencia-setores'
import {profissionalDaSessao,rotuloProfissionalDaSessaoP6} from '@/lib/profissional-cliente'
import { usePadraoSubcards } from './padrao-subcards'
import { ITENS_BUNDLE, resumoGlicemia, usaBundleUti } from '@/lib/bundle-uti'
import { AvisoGlicemicoLeito } from './protocolo-glicemico'
import {ApagarLeitosButton} from './apagar-leitos-button'
import {AvisosAberturaP6} from './avisos-abertura-p6'
import { EvolucaoDiariaPainel } from './evolucao-diaria'
import { previaAntibioticosAtuais, previaDieta, previaGasometria, previaProfilaxias, previasEspecialistas } from '@/lib/previas-clinicas'
import { ResumoGasometria, ResumoSuportes, previasDvaComDose, previasSedoComDose, previaSuporteVentilatorio } from './cartoes-resumo-clinico'
import { alternarControlesSemAlteracoes, controlesSemAlteracoesAtivo } from '@/lib/controles-sem-alteracoes'
import { NavegacaoTopicos, topicosLaterais } from './navegacao-topicos'
import { TITULO_ESPECIALISTAS_P6 } from '@/lib/especialidades-p6'
import { setorTemPrescricaoP6, gruposUti2, nomeSetorP6, rotaSetor, rotuloLeitoP6, setores, setorP6 } from '@/lib/setores-p6'
import { abrirSapsDoLeito, identidadeSaps, perguntarSaps, sapsRequerJustificativa } from './saps3-justificativa'
import type { JustificativaSaps3 } from '@/lib/uti'

import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, useMemo, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import {lerLocalPlantao} from '@/lib/local-plantao'
import {plantaoAtual,CHAVE_CONFIRMACAO_PLANTAO} from '@/lib/plantao-atual'
import {ConfirmacaoPlantaoP6} from './confirmacao-plantao-p6'
import { currentLab, LAB_FIELDS, labTrend, previousLab } from '@/lib/lab-history'
import {dataUltimaAlteracaoResumoP6} from '@/lib/carimbos-resumo-p6'
import { Activity, Moon, Sun, X, Search } from 'lucide-react'
import { loadLeito, removeLeito, savePlantao, type Plantao } from '@/lib/leito-storage'
import { DVAS, SEDATIVOS, infusaoAtiva, PENDENCIAS, isPendenciaAtiva, PROBLEMAS, computeAutoProblems, detalheLaboratorialProblema, isProblemaAtivo, calcTfg, glasgowTotal, todayISO, type LeitoState } from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import { GuiaPacientes } from './guia-pacientes'
import { LeitoCard, posicionarNoLeito } from './leito-card'
import {PerfilPacienteModal} from './perfil-paciente-modal'
import {mapaPerfisP6} from '@/lib/perfil-paciente-p6'
import { criarLeitorNavegacao, alvosTecladoLeito, idTopicoLeito, indiceAlvoTeclado, setaDentroDoCampo, focarEAcompanhar, localizarCardCentralP6 } from './teclado-leito'
import { pontuacaoSaps3 } from './sections/saps3'
import {AdministracaoAccess} from './administracao-access'
import { PremiumAccess, usePremium } from './premium-access'
import { ExportacaoIaClinica } from './exportacao-ia-clinica'
import { DiscussaoChatgpt } from './discussao-chatgpt'
import { ResumoClinicoLateral } from './resumo-clinico-lateral'
import { AtalhoErrorBoundary } from './atalho-error-boundary'
import { ClearanceResumoP6 } from './clearance-resumo-p6'
import { AjusteRenalAtbPopup, identificarAtbRenal } from './ajuste-renal-atb'
import { ImportacaoLote } from './importacao-lote'
import { LaboratorioRapido } from './laboratorio-rapido'
import { RegistrosResumo } from './registros-resumo'
import { EvolucaoCompletaResumo } from './evolucao-completa-resumo'
import { AjusteFonteEvolucao } from './ajuste-fonte-evolucao'
import { FotoSinaisVitaisResumo } from './foto-sinais-vitais-resumo'
import {pendenciasVisiveisP6,alertasTopicosP6} from './pendencias-alertas-p6'
import { ResgatarPaciente } from './resgatar-paciente'
import { RelatorioPlantaoButton } from './relatorio-plantao'
import { PassagemEditavelButton } from './passagem-editavel-button'

const LEITOS = Array.from({ length: 10 }, (_, i) => i + 1)
function navegarLeito(leitos: readonly number[], atual: number, direcao: -1 | 1) {
  return direcao === 1
    ? leitos.find(n => n > atual) ?? leitos[0]
    : [...leitos].reverse().find(n => n < atual) ?? leitos.at(-1)!
}
const TOPICOS_COM_PREVIA=['2','3','4','5','6','7','8','9','11','12','13','17','21'] as const

const BUSCA_TOPICOS_P6 = [
  ...PESQUISA_MEDICA_P6.filter(item=>!['evolucao','prescricao','documentos','solicitacoes'].includes(item.id)),
  ...ITENS_BUNDLE.filter(([id])=>id!=='6'&&id!=='9').map(([id,label])=>({id,label:'Bundle de UTI — '+label,aliases:'bundle uti '+label})),
  {id:'1',label:'Identificação',aliases:'identificação paciente nome nascimento diagnóstico'},
  { id: 'pediatria', label: 'Avaliação pediátrica', aliases: 'pediatria pat criança vacina apgar peso cálculo medicamento' },
  { id: 'saps3', label: 'SAPS 3 · Escores clínicos', aliases: 'saps score gravidade' },
  { id: 'escores', label: 'Escores clínicos', aliases: 'score escalas calculadoras' },
  { id: 'criterios', label: 'Critérios diagnósticos', aliases: 'classificação critérios diagnósticos' },
  { id: 'hda', label: 'História da doença atual e admissões', aliases: 'hda história doença atual admissão admissões exame físico' },
  { id: '18', label: 'Evolução médica', aliases: 'evolução prontuário' },
  { id: '2', label: 'Suporte de O₂ e VM', aliases: 'oxigênio o2 o₂ ventilação vm iot tqt' },
  { id: '3', label: 'Sedação e neurologia', aliases: 'sedação sedoanalgesia analgesia rass bps glasgow neurologia' },
  { id: '4', label: 'Drogas vasoativas', aliases: 'dva noradrenalina vasopressina choque vasoativa' },
  { id: '5', label: 'Cateteres e dispositivos', aliases: 'cateter cvc sng svd dreno dispositivo' },
  { id: '6', label: 'Dieta e hidratação', aliases: 'dieta hidratação solução ev volume oral balanço' },
  { id: '7', label: 'Sinais vitais', aliases: 'sinais vital fc frequência cardíaca pa pressão temperatura sat spo2 glicemia diurese' },
  { id: '8', label: 'Laboratório e culturas', aliases: 'laboratório lab hemograma hb ht leuc plaqueta creatinina cr ureia ur u sódio na potássio k pcr cultura' },
  { id: 'culturas', label: 'Culturas', aliases: 'cultura hemocultura urocultura' },
  { id: 'gasometria', label: 'Gasometria', aliases: 'gaso ph pco2 paco2 po2 bicarbonato hco3 base excesso' },
  { id: '9', label: 'Profilaxias', aliases: 'profilaxia tev lamg' },
  { id: '21', label: 'Antibióticos atuais e prévios', aliases: 'atb antibiótico antibióticos atuais prévios' },
  { id: '10', label: 'Prescrição', aliases: 'prescrição medicamento remédio' },
  { id: '17', label: 'Exames de imagem', aliases: 'imagem rx raio x radiografia tc tomografia tomografia computadorizada ultrassom us ressonância' },
  { id: '11', label: TITULO_ESPECIALISTAS_P6, aliases: 'especialista interconsulta parecer nefro cardio neuro cirurgia vascular' },
  { id: '12', label: 'Problemas ativos', aliases: 'problemas ativos diagnóstico' },
  { id: '13', label: 'Pendências', aliases: 'pendência pendências exames aguardando resultado parecer' },
  { id: '14', label: 'Condutas', aliases: 'conduta plano ação' },
  { id: '15', label: 'Metas', aliases: 'metas plano cuidado objetivos' },
  { id: '16', label: 'Desfecho', aliases: 'desfecho transferência alta óbito encerramento' },
  { id: '20', label: 'Documentos médicos', aliases: 'impressos documentos pdf passagem importar' },
  { id: 'solicitacoes-medicas', label: 'Solicitações médicas', aliases: 'solicitar exames tomografia radiografia ultrassom doppler ecocardiograma laboratório sorologias' },
] as const
const BUSCA_PRIORITARIOS_P6 = ['8','7','21','12','14','1'] as const

const normalizarBuscaP6 = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, ' ').trim()

function PesquisaTopicosPainel({leitoAtivo,leitoSelecionado,estadosLeitos,setor,premium=false,escala,focarCampo,onClose,onLeito,onAbrir}:{
  leitoAtivo:number|null
  leitoSelecionado:number|null
  estadosLeitos:Record<number,LeitoState>
  setor:string
  premium?:boolean
  escala:number
  focarCampo:boolean
  onClose:()=>void
  onLeito:(numero:number)=>void
  onAbrir:(id:string,subtopico?:'hda'|'exame'|'evolucao')=>void
}){
  const [pesquisaTopico,setPesquisaTopico]=useState('')
  const [pesquisaIndice,setPesquisaIndice]=useState(0)
  const campoRef=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    if(focarCampo||window.matchMedia('(pointer: fine)').matches)campoRef.current?.focus()
  },[focarCampo])
  const gasometriaPesquisa = previaGasometria(estadosLeitos[leitoAtivo ?? leitoSelecionado ?? 1])
  const resultadosPesquisaTopico = (() => {
    const termo = normalizarBuscaP6(pesquisaTopico.trim())
    const permitido=(id:string)=>(setor!=='Enfermaria'||!['6','9','21'].includes(id))&&(setor==='Pediatria'?id!=='saps3':id!=='pediatria')
    const prioritarios=BUSCA_PRIORITARIOS_P6.map(id=>BUSCA_TOPICOS_P6.find(item=>item.id===id&&!item.label.startsWith('Bundle de UTI')))
      .filter((item):item is (typeof BUSCA_TOPICOS_P6)[number]=>Boolean(item))
    const gasometria=gasometriaPesquisa?BUSCA_TOPICOS_P6.find(item=>item.id==='gasometria'):undefined
    const primeiros=gasometria?[gasometria,...prioritarios]:prioritarios
    const candidatos=[...primeiros,...BUSCA_TOPICOS_P6.filter(item=>(!item.label.startsWith('Bundle de UTI')||premium&&usaBundleUti(setor))&&!primeiros.some(primeiro=>primeiro.id===item.id))]
      .filter(item=>(!item.label.startsWith('Bundle de UTI')||premium&&usaBundleUti(setor))&&permitido(item.id) && (item.id!=='10'||setorTemPrescricaoP6(setor)))
    return candidatos.filter(item=>!termo||correspondePesquisaMedicaP6(item,termo)).slice(0,8)
  })()
  const listaPesquisaRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const lista=listaPesquisaRef.current
    const item=lista?.querySelector<HTMLElement>('[data-p6-resultado-ativo="true"]')
    if(!lista||!item)return
    if(item.offsetTop<lista.scrollTop)lista.scrollTop=item.offsetTop
    else if(item.offsetTop+item.offsetHeight>lista.scrollTop+lista.clientHeight){
      lista.scrollTop=item.offsetTop+item.offsetHeight-lista.clientHeight
    }
  },[pesquisaIndice,pesquisaTopico,leitoAtivo])
  const abrirResultadoPesquisa = (id: string) => {
    const termo = normalizarBuscaP6(pesquisaTopico.trim())
    const subtopico = id === '18'
      ? termo.includes('hda') || termo.includes('admiss') ? 'hda' as const
        : termo.includes('exame') ? 'exame' as const
        : termo.includes('evol') ? 'evolucao' as const
        : undefined
      : undefined
    const destino=id==='8'&&termo.includes('cultur')?'culturas':id
    onAbrir(destino, subtopico)
  }
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Pesquisar tópicos do leito" className="p6-shortcut-panel p6-search-shortcut fixed left-1/2 z-[9999] flex w-[min(96vw,640px)] min-h-0 flex-col overflow-hidden rounded-xl border-2 border-primary/40 bg-card p-3 shadow-2xl" style={{top:"50%",height:"min(78dvh, 780px)",maxHeight:"calc(100dvh - 2rem)",transform:"translate(-50%, -50%)","--p6-shortcut-font":`${Math.round(14*escala/100)}px`,"--p6-shortcut-title":`${Math.round(16*escala/100)}px`} as CSSProperties}>
          <div className="mb-2 flex items-center gap-1"><button type="button" aria-label="Leito anterior na pesquisa" onClick={()=>{const n=((leitoAtivo??leitoSelecionado??1)+LEITOS.length-2)%LEITOS.length+1;onLeito(n);setPesquisaIndice(0);campoRef.current?.focus()}} className="rounded border px-2 py-1 disabled:opacity-40">←</button><nav aria-label="Selecionar leito da pesquisa" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">{LEITOS.map(n=><button type="button" key={n} aria-pressed={leitoAtivo===n} onClick={()=>{onLeito(n);setPesquisaIndice(0);campoRef.current?.focus()}} className={`min-w-[95px] shrink-0 rounded border px-2 py-1 text-left text-[11px] ${leitoAtivo===n?"border-primary bg-primary text-primary-foreground":"bg-background"}`}><b className="block">Leito {rotuloLeitoP6(setor,n)}</b><span className="block truncate">{estadosLeitos[n]?.nomeCompleto||estadosLeitos[n]?.iniciais||"Livre"}</span></button>)}</nav><button type="button" aria-label="Próximo leito na pesquisa" onClick={()=>{const n=((leitoAtivo??leitoSelecionado??1)%LEITOS.length)+1;onLeito(n);setPesquisaIndice(0);campoRef.current?.focus()}} className="rounded border px-2 py-1 disabled:opacity-40">→</button></div><div className="flex items-center gap-2"><Search className="size-5 shrink-0 text-primary"/><input id="p6-pesquisa-topico" ref={campoRef} autoComplete="off" value={pesquisaTopico} onChange={e=>{setPesquisaTopico(e.target.value);setPesquisaIndice(0)}} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Escape'){onClose()}else if(e.key==='ArrowLeft'&&!pesquisaTopico){e.preventDefault();const n=((leitoAtivo??leitoSelecionado??1)+LEITOS.length-2)%LEITOS.length+1;onLeito(n)}else if(e.key==='ArrowRight'&&!pesquisaTopico){e.preventDefault();const n=((leitoAtivo??leitoSelecionado??1)%LEITOS.length)+1;onLeito(n)}else if(e.key==='ArrowDown'){e.preventDefault();setPesquisaIndice(i=>resultadosPesquisaTopico.length?Math.min(i+1,resultadosPesquisaTopico.length-1):0)}else if(e.key==='ArrowUp'){e.preventDefault();setPesquisaIndice(i=>Math.max(i-1,0))}else if(e.key==='Enter'&&resultadosPesquisaTopico[pesquisaIndice]){e.preventDefault();abrirResultadoPesquisa(resultadosPesquisaTopico[pesquisaIndice].id)}}} placeholder="Pesquisar tópico ou subtópico…" className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm"/><button type="button" aria-label="Fechar pesquisa" onClick={()=>{onClose()}} className="rounded-md border px-2 py-1">×</button></div>
          <p className="mt-1.5 text-[11px] leading-tight text-muted-foreground">Selecione o paciente acima. ←/→ alterna leitos; ↑/↓ escolhe o tópico.</p>
          <div ref={listaPesquisaRef} className="relative mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto">{resultadosPesquisaTopico.map((item,index)=><button type="button" key={item.id} data-p6-resultado-ativo={index===pesquisaIndice} onClick={()=>abrirResultadoPesquisa(item.id)} className={`flex w-full items-center rounded-md border px-3 py-2 text-left text-sm font-semibold ${index===pesquisaIndice?'border-primary bg-primary/10 ring-1 ring-primary/30':'bg-background hover:bg-muted'}`}><span className="min-w-0">{item.label}{item.id==='gasometria'&&gasometriaPesquisa&&<span className="mt-0.5 block break-words text-xs font-normal tabular-nums">{gasometriaPesquisa}</span>}</span></button>)}</div>
          <p className="mt-2 text-[10px] text-muted-foreground">←/→ leitos · ↑/↓ tópicos · Enter abre · Esc fecha</p>
        </div>,
    document.body
  )
}

/** Encurta somente o rótulo visual do resumo, sem mudar diagnósticos ou dados. */
function rotuloProblemaResumo(s:LeitoState,k:Parameters<typeof detalheLaboratorialProblema>[1],rotulo:string){
  const detalhe=detalheLaboratorialProblema(s,k)
  if(k==='dist_hemato'&&detalhe)return detalhe.replace(/^Anemia\s*[—–-]\s*Hb\s*/i,'Anemia Hb ')
  if(k==='leuco'&&detalhe)return detalhe
  return rotulo+(detalhe?' — '+detalhe:'')
}


type BadgeClinicaP6={label:string;kind:'sedacao'|'dva'|'dispositivos'|'dieta'|'atb'|'oxigenio'|'saps'|'profilaxiaSim'|'profilaxiaNao'|'controles'|'laboratorio'|'imagem'|'especialista'|'problema'|'pendencia'|'prescricao'}
function dataAtbP6(v?:string){
 if(!v?.trim())return ''
 const iso=v.match(/^(\d{4})-(\d{2})-(\d{2})/)
 if(iso)return iso[3]+'/'+iso[2]
 const br=v.match(/^(\d{1,2})\/(\d{1,2})/)
 if(br)return br[1].padStart(2,'0')+'/'+br[2].padStart(2,'0')
 return v.replace(/[^\d/]/g,'')
}
/** Datas clínicas dos registros, não o carimbo de edição do prontuário. */
function dataTituloResumoLeitosP6(valor?:string):string{
 const iso=valor?.match(/^(\d{4})-(\d{2})-(\d{2})/)
 return iso?iso[3]+'/'+iso[2]+'/'+iso[1]:''
}
function ultimaDataLaboratorioResumoLeitosP6(s:LeitoState):string{
 const datas=(s.labHistory||[]).map(item=>item.date).filter((v):v is string=>Boolean(v&&/^\d{4}-\d{2}-\d{2}$/.test(v)))
 return dataTituloResumoLeitosP6(datas.sort().at(-1))
}
function ultimaDataPrescricaoResumoLeitosP6(s:LeitoState):string{
 if(s.prescricaoDataAtualP6)return dataTituloResumoLeitosP6(s.prescricaoDataAtualP6)
 const atual=[...(s.prescricaoHistorico||[])].filter(item=>item.data)
  .sort((a,b)=>b.data.localeCompare(a.data))[0]
 return dataTituloResumoLeitosP6(atual?.data)
}
function badgesTopicoP6(s:LeitoState|undefined,id:string,setor?:string):BadgeClinicaP6[]{
 if(!s||!s.nomeCompleto?.trim()&&!s.iniciais?.trim()&&!s.diag?.trim())return []
 if(id==='saps3'){
  const pontos=pontuacaoSaps3(s)
  if(pontos===null)return []
  const mortalidade=(100/(1+Math.exp(-(-20.9447434+Math.log(pontos+1)*4.894223)))).toFixed(1).replace('.',',')
  return [{label:`${pontos} pts · ${mortalidade}% mortalidade`,kind:'saps' as const}]
 }
 if(id==='7'){
  const snap=controleRecenteParaPreviaP6(s)
  const nums=(campo:'fcAfericoes'|'spo2Afericoes'|'tempAfericoes'|'glicemiaAfericoes')=>(snap?.[campo]||[]).map(x=>Number(x.valor)).filter(Number.isFinite)
  const faixa=(xs:number[])=>xs.length?(Math.min(...xs)===Math.max(...xs)?String(xs[0]):Math.min(...xs)+'–'+Math.max(...xs)):''
  const pa=snap?.paAfericoes||[],pas=pa.map(x=>x.pas).filter(Number.isFinite),pad=pa.map(x=>x.pad).filter(Number.isFinite)
  const out:BadgeClinicaP6[]=[]
  const data=dataUltimaAlteracaoResumoP6(s.datasUltimaAlteracaoTopicosP6?.vitais)||(snap?.data?dataAtbP6(snap.data):'')
  if(data)out.push({label:data,kind:'controles'})
  const fc=faixa(nums('fcAfericoes')),spo=faixa(nums('spo2Afericoes')),temp=faixa(nums('tempAfericoes')),glicemia=previaGlicemiaAtualP6(s)
  if(s.fc||fc)out.push({label:s.fc||'FC '+fc,kind:'controles'})
  if(s.pa||pas.length&&pad.length)out.push({label:s.pa||'PA '+faixa(pas)+'/'+faixa(pad),kind:'controles'})
  const temperatura=(s as LeitoState & {tempStatus?:string}).tempStatus
  if(temperatura||temp||s.temp)out.push({label:temperatura||'T '+(temp||s.temp),kind:'controles'})
  if(setor==='Pediatria'?(s.glicemia||s.glicemiaValor):glicemia.label)out.push({label:setor==='Pediatria'?(s.glicemia||'Glicemia '+s.glicemiaValor):'Glicemia '+glicemia.label,kind:'controles'})
  if(spo||s.spo2)out.push({label:'SpO₂ '+(spo||s.spo2),kind:'controles'})
  const du=s.svdDebito||s.p6Integracoes?.diureseMl
  if(du||s.balanco)out.push({label:[du?'DU '+du+(s.p6Integracoes?.diureseHoras?' / '+s.p6Integracoes.diureseHoras+'h':''):'',s.balanco?'BH '+s.balanco:''].filter(Boolean).join(' · '),kind:'controles'})
  return out.slice(0,8)
 }
 if(id==='8'){
  const labs=currentLab(s),ordem=['hb','ht','leuco','plaquetas','creat','ureia','sodio','potassio','inr','tp','ttpa','pas','amilase','gamaGt','pcr'],mapa=new Map(LAB_FIELDS.map(([key,label])=>[key,label]))
  const valores=ordem.filter(key=>labs[key as keyof typeof labs]).slice(0,8).map(key=>String(mapa.get(key as never)||key)+' '+labs[key as keyof typeof labs]);const extras=(labs.outrosExames||[]).slice(0,4).map(x=>x.nome+' '+x.valor);const coleta=(s.labHistory||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0]?.date;const data=coleta?dataAtbP6(coleta):dataUltimaAlteracaoResumoP6(s.datasUltimaAlteracaoTopicosP6?.laboratorio);return valores.length||extras.length?[{label:[data,...valores,...extras].filter(Boolean).join(' | '),kind:'laboratorio' as const}]:[]
 }
 if(id==='17')return (s.examesImagem||[]).filter(x=>x?.tipo?.trim()||x?.laudo?.trim()).slice(-4).map(x=>({label:[x.tipo||'Imagem',x.data?dataAtbP6(x.data):''].filter(Boolean).join(' — '),kind:'imagem' as const}))
 if(id==='11')return previasEspecialistas(s).map(label=>({label,kind:'especialista' as const}))
 if(id==='12'){
  const auto=computeAutoProblems(s)
  const compactar=(item:typeof PROBLEMAS[number],detalhe:string)=>{
    if(item.k==='dva')return 'Uso de DVA'
    if(item.k==='vm')return 'Uso de VM'
    if(item.k==='sedo')return 'Sedoanalgesia'
    if(item.k==='rass_profundo'){
      const valor=(s.rass||'').match(/^[+-]?\d+/)?.[0]
      return valor?'RASS '+valor:'RASS profundo'
    }
    if(item.k==='dor_bps')return s.bps?'BPS '+s.bps:'BPS >3'
    if(item.k==='dist_hemato'&&s.hb)return 'Hb ↓ '+s.hb+(s.ht?' · Ht '+s.ht:'')
    if(item.k==='disglicemia'&&s.glicemiaValor)return 'Glicemia '+s.glicemiaValor
    if(item.k==='leuco'&&detalhe){
      return detalhe.replace(/Leucócitos/,'Leuco').replace(/\/mm³/g,'').replace(/em ascensão/g,'↑').replace(/em redução/g,'↓').replace(/estável/g,'→').replace(/\s+—\s+/g,' ')
    }
    if(item.k==='dhel'&&detalhe)return detalhe.replace(/\s*(?:mEq\/L|mg\/dL|g\/dL|mmHg|s)\b/g,'').replace(/:\s+/g,' ')
    if(item.k==='coagulacao'&&detalhe)return detalhe.replace(/\s*(?:s)\b/g,'').replace(/TPA?/g,'TP').replace(/TTPA/g,'TTPA')
    return item.label
  }
  return PROBLEMAS.filter(x=>isProblemaAtivo(s,x.k,auto)&&!s.probResolvido?.[x.k]).slice(0,6).map(x=>{
    const detalhe=detalheLaboratorialProblema(s,x.k)
    return {label:compactar(x,detalhe),kind:'problema' as const}
  })
}
 if(id==='13')return pendenciasVisiveisP6(s).slice(0,5).map(x=>({label:x.nome,kind:'pendencia' as const}))
 if(id==='3'){
  const glasgow=glasgowTotal(s)
  if(setor==='Enfermaria')return glasgow!==null?[{label:s.glasgowVerbal==='T'?`Glasgow ${glasgow}T`:`Glasgow ${glasgow}/15`,kind:'sedacao' as const}]:[]
  const ativas=previasSedoComDose(s).map(label=>({label,kind:'sedacao' as const}))
  return [...ativas,...(s.rass?[{label:`RASS ${s.rass}`,kind:'sedacao' as const}]:[]),...(glasgow!==null?[{label:s.glasgowVerbal==='T'?`Glasgow ${glasgow}T`:`Glasgow ${glasgow}/15`,kind:'sedacao' as const}]:[])]
 }
 if(id==='4')return previasDvaComDose(s).map(label=>({label,kind:'dva' as const}))
 if(id==='5'){
  const integrados=(s.p6Integracoes?.dispositivos||[]).filter(item=>!item.retirado&&!!item.nome?.trim())
  const contagem=new Map<string,number>()
  integrados.forEach(item=>{const nome=item.nome.trim();contagem.set(nome,(contagem.get(nome)||0)+1)})
  const novos=integrados.map(item=>{
   const nome=item.nome.trim()
   const local=contagem.get(nome)!>1?item.local?.trim():''
   return [nome,local,item.data?dataAtbP6(item.data):''].filter(Boolean).join(' · ')
  })
  const legados=[
   s.cvcSim?'CVC'+(s.cvcImplante?' '+dataAtbP6(s.cvcImplante):''):'',s.sngSim?'SNG'+(s.sngImplante?' '+dataAtbP6(s.sngImplante):''):'',s.svdSim?'SVD'+(s.svdImplante?' '+dataAtbP6(s.svdImplante):''):'',
   s.o2Sim&&s.o2Interface==='iot'?'TOT':'',s.o2Interface==='tqt'?'TQT':'',
   ...(s.drenoSim&&s.drenos?.length?s.drenos.filter(Boolean):[]),
   ...(s.outrosDispositivosSim?(s.outrosDispositivos||[]).filter(Boolean):[])
  ].filter(Boolean)
  const vistos=new Set<string>()
  const itens=[...novos,...legados].filter(label=>{const chave=label.trim().toLocaleLowerCase('pt-BR');if(!chave||vistos.has(chave))return false;vistos.add(chave);return true})
  return itens.map(label=>({label,kind:'dispositivos' as const}))
 }
  if(id==='2'){
  const label=previaSuporteVentilatorio(s)
  return label?[{label,kind:'oxigenio' as const}]:[]
 }
 if(id==='6')return previaDieta(s).map(label=>({label,kind:'dieta' as const}))
 if(id==='9')return previaProfilaxias(s).map(label=>({label,kind:label.endsWith('+')?'profilaxiaSim' as const:'profilaxiaNao' as const}))
 if(id==='21')return previaAntibioticosAtuais(s).map(label=>({label,kind:'atb' as const}))
 return []
}

function badgesTopicoSeguroP6(dados:LeitoState|undefined,id:string,setor?:string):BadgeClinicaP6[]{
 try{return badgesTopicoP6(dados,id,setor)}
 catch(erro){console.error('[P6] Erro ao exibir indicador do tópico '+id,erro);return []}
}
function previasNavegacaoP6(s:LeitoState|undefined,id:string,setor:string,plantaoId:string):{label:string}[]{
 if(s&&usaBundleUti(setor)){
  if(id==='bundle-cabeceira')return s.cabeceiraGraus?.trim()?[{label:s.cabeceiraGraus.trim()+'°'}]:[]
  if(id==='bundle-mobilizacao'){
   const ims=s.bundleUtiP6?.plantoes?.[plantaoId]?.dados?.imsAtual?.trim()
   return ims?[{label:'IMS '+ims}]:[]
  }
  if(id==='bundle-glicemia'){
   const glic=resumoGlicemia(s)
   if(glic.min!==null||glic.max!==null){
    const fmt=(v:number|null)=>v===null?'—':v.toLocaleString('pt-BR')
    return [{label:fmt(glic.min)+'–'+fmt(glic.max)+' mg/dL'}]
   }
   return glic.ultima?[{label:glic.ultima.valor+' mg/dL'}]:[]
  }

 }
 return badgesTopicoSeguroP6(s,id,setor)
}
function evolucaoResumoSemProfilaxias(dados:LeitoState|undefined):LeitoState|undefined{
 if(!dados)return dados
 const registros=(dados as LeitoState&{evolucoesEstruturadasP6?:{data?:string;evolucao?:string}[]}).evolucoesEstruturadasP6
 if(!Array.isArray(registros))return dados
 const perfil=/^\s*(?:[-•*]\s*)?(?:\d+[.)-]\s*)?PROFILAXIAS?\b/i
 const secaoSeguinte=/^\s*(?:[-•*]\s*)?(?:\d+[.)-]\s*)?(?:ATBS?\s+PREVIOS?|ANTIBIOTICOS\s+PREVIOS?|HDA|ADMISSAO|EVOLUCAO|CONDUTA)\b/i
 const evolucoesEstruturadasP6=registros.map(registro=>{
  if(!registro||typeof registro!=='object'||typeof registro.evolucao!=='string')return registro
  let removendoPerfil=false
  const linhas=registro.evolucao.split(/\r?\n/)
  const filtradas:string[]=[]
  for(const linha of linhas){
   if(perfil.test(linha)){removendoPerfil=true;continue}
   if(removendoPerfil&&secaoSeguinte.test(linha.normalize('NFD').replace(/[\u0300-\u036f]/g,'')))removendoPerfil=false
   if(!removendoPerfil)filtradas.push(linha)
  }
  return {...registro,evolucao:filtradas.join('\n')}
 })
 return {...dados,evolucoesEstruturadasP6} as LeitoState
}
export function Painel({ setor }: { setor: string }) {
  usePadraoSubcards()
  const premium=usePremium()
  const bundleDisponivel=premium&&usaBundleUti(setor)
  const carrosselRef = useRef<HTMLElement | null>(null)
  const rolagemTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [geracao, setGeracao] = useState(0)
  const [plantao, setPlantao] = useState<Plantao>({ data: '', turno: '' })
  const [hojeReal, setHojeReal] = useState('')
  const [relogioLocal,setRelogioLocal]=useState('')
  const [hospital,setHospital] = useState('')
  const [profissional,setProfissional] = useState('')
  useEffect(()=>{const sincronizar=()=>{const identidade=profissionalDaSessao();if(identidade){setProfissional(rotuloProfissionalDaSessaoP6());setSomenteLeitura(identidade.modo==='visualizacao')}};sincronizar();window.addEventListener('clinica:profissional',sincronizar);return()=>window.removeEventListener('clinica:profissional',sincronizar)},[])

  const [somenteLeitura,setSomenteLeitura] = useState(false)
  const [paleta,setPaleta] = useState<'turquesa'|'azul'|'rosa'>('azul')
  const [metaErro,setMetaErro]=useState(false)
  const [salvandoTudo,setSalvandoTudo]=useState(false)
  const [avisoSalvamento,setAvisoSalvamento]=useState('')
  const [leitoAtivo, setLeitoAtivo] = useState<number | null>(null)
  const [mostrarTodosMobile,setMostrarTodosMobile]=useState(false)
  useEffect(()=>{if(window.matchMedia('(max-width: 639px)').matches)setMostrarTodosMobile(true)},[])


  const [navegador, setNavegador] = useState(false)
  const [resumoBundleLeito,setResumoBundleLeito]=useState<number|null>(null)
  const origemBundle=useRef<{navegador:boolean;evolucaoMobile:boolean;pesquisa:boolean;pendencias:boolean;foco:HTMLElement|null}|null>(null)
  useEffect(()=>setResumoBundleLeito(null),[setor,bundleDisponivel])
  const [evolucaoMobile,setEvolucaoMobile]=useState(false)
  const gestoEvolucaoRef=useRef<{x:number;y:number}|null>(null)
  const iniciarGestoEvolucao=(e:React.TouchEvent<HTMLDivElement>)=>{
    gestoEvolucaoRef.current=null
    if(!window.matchMedia('(max-width: 639px)').matches)return
    const alvo=e.target as HTMLElement
    if(alvo.closest('button,input,select,textarea,a,[contenteditable="true"],.overflow-x-auto,.overflow-x-scroll,[data-p6-no-swipe]'))return
    const toque=e.changedTouches[0]
    if(toque)gestoEvolucaoRef.current={x:toque.clientX,y:toque.clientY}
  }
  const finalizarGestoEvolucao=(e:React.TouchEvent<HTMLDivElement>)=>{
    const inicio=gestoEvolucaoRef.current
    gestoEvolucaoRef.current=null
    const toque=e.changedTouches[0]
    if(!inicio||!toque||!window.matchMedia('(max-width: 639px)').matches)return
    const dx=toque.clientX-inicio.x,dy=toque.clientY-inicio.y
    if(Math.abs(dx)<85||Math.abs(dx)<Math.abs(dy)*1.5)return
    if(dx<0&&!evolucaoMobile&&leitoSelecionado){setEvolucaoMobile(true)}
    if(dx>0&&evolucaoMobile){window.dispatchEvent(new Event('uti:flush-evolucao-completa'));setEvolucaoMobile(false)}
  }
  const [antibioticoRenalSelecionado,setAntibioticoRenalSelecionado]=useState<string|null>(null)
  const [dividirEvolucao,setDividirEvolucao]=useState(true)
  const retornarComparacaoResumoRef=useRef<(()=>void)|null>(null)
  const [comparacaoAdmissao,setComparacaoAdmissao]=useState<{identidade:string;id:string}|null>(null)
  const [resumoTelaMobile,setResumoTelaMobile]=useState(false)
  useEffect(()=>{const media=window.matchMedia('(max-width:767px)');const atualizar=()=>setResumoTelaMobile(media.matches);atualizar();media.addEventListener('change',atualizar);return()=>media.removeEventListener('change',atualizar)},[])
  const [pendenciasAberto,setPendenciasAberto]=useState(false)
  useEffect(()=>{if(!navegador)setPendenciasAberto(false)},[navegador])
  const [opcoesAbertas,setOpcoesAbertas]=useState(false)
  const [preferenciaSetores,setPreferenciaSetores]=useState<PreferenciaSetoresP6|null>(null)
  useEffect(()=>{const c=new AbortController();carregarPreferenciaSetores(c.signal).then(v=>{if(!c.signal.aborted)setPreferenciaSetores(v)}).catch(()=>{});return()=>c.abort()},[profissional])
  const setorVisivel=(s:string)=>!preferenciaSetores||preferenciaSetores.visiveis.includes(s)
  const gruposVisiveis=gruposUti2.filter(g=>setorVisivel(g.setor))
  const setorAtualOculto=setores.includes(setor as typeof setores[number])&&!setorVisivel(setor)
  const [iaLeito,setIaLeito]=useState(1)
  const [iaFerramenta,setIaFerramenta]=useState<'gemini'|'chatgpt'|null>(null)
  const [modoLeitos,setModoLeitos]=useState<'horizontal'|'vertical'|'grade'|'duasColunas'|'navegacao'>('navegacao')
  const [topicoAtivo,setTopicoAtivo]=useState<string>('')
  const pausarAcompanhamentoAte = useRef(0)
  // A seleção feita pelas setas tem prioridade sobre eventos de rolagem gerados
  // pelo próprio scrollIntoView; só uma rolagem manual retoma o acompanhamento.
  const navegacaoPorSetasRef = useRef(false)
  const ultimoTopicoTecladoRef=useRef<{leito:number;id:string}|null>(null)
  const leitorNavegacao = useMemo(criarLeitorNavegacao,[])
  useEffect(()=>{
    const limpar=()=>leitorNavegacao.limpar()
    window.addEventListener('resize',limpar)
    return()=>{window.removeEventListener('resize',limpar);limpar()}
  },[leitorNavegacao,leitoAtivo,setor])
  useEffect(()=>{navegacaoPorSetasRef.current=false;ultimoTopicoTecladoRef.current=null;setTopicoAtivo('')},[leitoAtivo])
  const [mobileLeitoView,setMobileLeitoView]=useState<'topicos'|'resumo'>('topicos')
  const [resumoClinicoAberto,setResumoClinicoAberto]=useState(false)
  const [opcoesLeitoAbertas,setOpcoesLeitoAbertas]=useState(false)
  const [destinoOpcoes,setDestinoOpcoes]=useState<HTMLElement|null>(null)
  useEffect(()=>{setResumoClinicoAberto(false);setOpcoesLeitoAbertas(false);setMobileLeitoView('topicos')},[leitoAtivo,setor])
  const gestoAbasRef=useRef<{x:number;y:number}|null>(null)
  const iniciarGestoAbas=(e:React.TouchEvent<HTMLDivElement>)=>{
    gestoAbasRef.current=null
    if(leitoAtivo===null||modoLeitos!=='navegacao'||!window.matchMedia('(min-width: 768px) and (max-width: 1279px)').matches)return
    const alvo=e.target as HTMLElement
    // Ignorar campos, botões e tabelas/áreas que precisam de rolagem horizontal.
    if(alvo.closest('button,input,select,textarea,a,[contenteditable="true"],[role="slider"],.overflow-x-auto,.overflow-x-scroll,[data-guia-scroll-horizontal],[data-p6-no-swipe]'))return
    const toque=e.changedTouches[0]
    if(toque)gestoAbasRef.current={x:toque.clientX,y:toque.clientY}
  }
  const finalizarGestoAbas=(e:React.TouchEvent<HTMLDivElement>)=>{
    const inicio=gestoAbasRef.current
    gestoAbasRef.current=null
    if(!inicio||modoLeitos!=='navegacao'||!window.matchMedia('(min-width: 768px) and (max-width: 1279px)').matches)return
    const toque=e.changedTouches[0]
    if(!toque)return
    const dx=toque.clientX-inicio.x,dy=toque.clientY-inicio.y
    if(Math.abs(dx)<85||Math.abs(dx)<Math.abs(dy)*1.5)return
    if(!resumoClinicoAberto&&dx<0){
      e.stopPropagation()
      setResumoClinicoAberto(true)
    }else if(resumoClinicoAberto&&dx>0){
      e.stopPropagation()
      setResumoClinicoAberto(false)
    }
  }
  const [alturaDiaria,setAlturaDiaria]=useState(0)
  const cabecalhoRef=useRef<HTMLElement|null>(null)
  const barraLeitosRef=useRef<HTMLDivElement|null>(null)
  const [alturaCabecalho,setAlturaCabecalho]=useState(100)
  const [alturaBarraLeitos,setAlturaBarraLeitos]=useState(0)
  const [reservaRodape,setReservaRodape]=useState(160)
  const [popupHeight, setPopupHeight] = useState<number | null>(null)
  const [popupTop, setPopupTop] = useState(0)
  const [popupMounted, setPopupMounted] = useState(false)
  const paineisEncobertosRef=useRef<HTMLDivElement>(null)
  const filaResumoRef=useRef<Record<number,{dados:LeitoState;salvoEm?:number|null}>>({})
  const resumoDuranteDigitacaoRef=useRef<{numero:number;dados:LeitoState;revisao:number}|null>(null)
  // O resumo é um portal opaco; não recalcular/pintar todos os prontuários atrás dele.
  // Manter o DOM montado (inclusive listeners de salvamento e estados dos cards).
  useLayoutEffect(()=>{
    const painel=paineisEncobertosRef.current
    if(!navegador||!popupMounted||!painel)return
    painel.style.setProperty('--p6-altura-encoberta',`${painel.offsetHeight}px`)
    painel.dataset.p6PainelEncoberto='true'
    document.documentElement.dataset.p6ResumoPausado='true'
    return()=>{delete painel.dataset.p6PainelEncoberto;painel.style.removeProperty('--p6-altura-encoberta');delete document.documentElement.dataset.p6ResumoPausado;window.dispatchEvent(new Event('uti:retomar-painel'))}
  },[navegador,popupMounted])
  useEffect(() => { setPopupMounted(true) }, [])
  useEffect(() => {
    if (!navegador) { setPopupHeight(null); return }
    const viewport = window.visualViewport
    let frameAltura=0
    const medirAltura = () => {
      frameAltura=0
      const topo=viewport?.offsetTop??0
      const altura=viewport?.height??window.innerHeight
      const numeros=document.querySelector<HTMLElement>('nav[aria-label="Atalhos dos leitos"]')
      const acoes=document.querySelector<HTMLElement>('nav[aria-label="Ações rápidas do leito"]')
      const topos=[numeros,acoes].filter(Boolean).map(el=>el!.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0).map(r=>r.top)
      const limite=topos.length?Math.min(topo+altura,...topos)-4:topo+altura
      setPopupHeight(Math.max(100,Math.round(limite-topo)))
      setPopupTop(Math.round(topo))
    }
    const updateHeight=()=>{if(!frameAltura)frameAltura=requestAnimationFrame(medirAltura)}
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    medirAltura()
    const atalhos=document.querySelectorAll('nav[aria-label="Atalhos dos leitos"],nav[aria-label="Ações rápidas do leito"]')
    const tamanho=typeof ResizeObserver!=='undefined'?new ResizeObserver(updateHeight):null
    atalhos.forEach(el=>tamanho?.observe(el))
    viewport?.addEventListener('resize', updateHeight)
    viewport?.addEventListener('scroll', updateHeight)
    window.addEventListener('resize', updateHeight)
    return () => { if(frameAltura)cancelAnimationFrame(frameAltura);tamanho?.disconnect();document.body.style.overflow = previousOverflow; viewport?.removeEventListener('resize', updateHeight); viewport?.removeEventListener('scroll', updateHeight); window.removeEventListener('resize', updateHeight) }
  }, [navegador])
  const [iniciaisAtivas, setIniciaisAtivas] = useState('')
  const [darkMode, setDarkMode] = useState(false)
  const [escala, setEscala, padraoAplicativo] = useZoomSessao('aplicativo',ZOOM_APLICATIVO_PADRAO)
  const [escalaResumo,setEscalaResumo,padraoResumo]=useZoomSessao('resumo',ZOOM_RESUMO_PADRAO)
  const [escalaBundle,setEscalaBundle,padraoBundle]=useZoomSessao('bundle',ZOOM_RESUMO_PADRAO)
  const [dbStatus, setDbStatus] = useState<'verificando'|'conectado'|'erro'>('verificando')
  const [resumo, setResumo] = useState<LeitoState | null>(null)
  const [estadosLeitos,setEstadosLeitos]=useState<Record<number,LeitoState>>({})
  // Preserve a identidade dos perfis não alterados; evita renderização de todos
  // os leitos quando apenas um campo de um paciente muda.
  const perfisCacheRef=useRef<ReturnType<typeof mapaPerfisP6>>({})
  const perfisLeitos=useMemo(()=>{
    const atual=mapaPerfisP6(estadosLeitos)
    for(const [indice,perfil] of Object.entries(atual)){
      const anterior=perfisCacheRef.current[Number(indice)]
      if(anterior&&anterior.categoria===perfil.categoria&&anterior.ordem===perfil.ordem&&
        anterior.ordemGrupo===perfil.ordemGrupo&&anterior.ordemGeral===perfil.ordemGeral&&anterior.rotulo===perfil.rotulo)
          atual[Number(indice)]=anterior
    }
    perfisCacheRef.current=atual
    return atual
  },[estadosLeitos])
  const [perfilLeito,setPerfilLeito]=useState<number|null>(null)
  useEffect(()=>setPerfilLeito(null),[setor])
  const previasCacheRef=useRef<Record<number,{dados?:LeitoState;setor:string;previas:Record<string,ReturnType<typeof badgesTopicoSeguroP6>>}>>({})
  const previasLeitos=useMemo(()=>Object.fromEntries(LEITOS.map(n=>{
    const dados=estadosLeitos[n],cache=previasCacheRef.current[n]
    if(cache && cache.dados===dados && cache.setor===setor)return [n,cache.previas]
    const previas=Object.fromEntries(TOPICOS_COM_PREVIA.map(id=>[id,badgesTopicoSeguroP6(dados,id,setor)]))
    previasCacheRef.current[n]={dados,setor,previas}
    return [n,previas]
  })),[estadosLeitos,setor])
  const leitosIdentificados=LEITOS.filter(n=>Boolean(estadosLeitos[n]?.nomeCompleto?.trim()))
  const leitosNavegacao=leitosIdentificados.length?leitosIdentificados:LEITOS
  const atalhosMoveis=leitosIdentificados
  const [datasSalvamentoLeitos,setDatasSalvamentoLeitos]=useState<Record<number,number>>({})
  const [leitosCarregados,setLeitosCarregados]=useState(false)
  const [erroCarregamentoLeitos,setErroCarregamentoLeitos]=useState('')
  const [tentativaCarregamento,setTentativaCarregamento]=useState(0)
  const [guiaAberta,setGuiaAberta]=useState(false)
  const [pesquisaTopicoAberta,setPesquisaTopicoAberta]=useState(false)
  const origemPesquisa = useRef<HTMLElement | null>(null)
  const pesquisaPeloTeclado = useRef(false)
  const fecharPesquisa = () => {
    setPesquisaTopicoAberta(false)
    const origem=origemPesquisa.current
    origemPesquisa.current=null
    if(origem?.isConnected)origem.focus({preventScroll:true})
  }
  useEffect(()=>{if(pendenciasAberto&&pesquisaTopicoAberta)setPesquisaTopicoAberta(false)},[pendenciasAberto,pesquisaTopicoAberta])
  const [leitoSelecionado, setLeitoSelecionadoState] = useState<number | null>(null)
  const identidadeAdmissao=leitoSelecionado&&resumo?identidadeCondutas(leitoSelecionado,setor,resumo):''
  const comparandoAdmissao=!!(navegador&&!resumoTelaMobile&&identidadeAdmissao&&comparacaoAdmissao?.identidade===identidadeAdmissao)
  useEffect(()=>{setComparacaoAdmissao(null)},[identidadeAdmissao,navegador,resumoTelaMobile,resumoBundleLeito===null])
  const leitoSelecionadoRef=useRef<number|null>(null)
  const condutasResumoRef=useRef<Record<number,{identidade:string;condutas:string[]}>>({})
  const setLeitoSelecionado=useCallback((numero:number|null)=>{leitoSelecionadoRef.current=numero;setLeitoSelecionadoState(numero);setEvolucaoMobile(false)},[])
  const dbGeracaoRef = useRef<number | null>(null)
  const revisaoLocalRef = useRef(0)
  const revisaoLeitoRef = useRef<Record<number,number>>({})
  useEffect(()=>{const esc=(e:KeyboardEvent)=>{if(e.key!=='Escape'||e.ctrlKey||e.altKey||e.metaKey)return;
    if(document.querySelector('[data-p6-resumo-bundle],[data-p6-foto-sinais-vitais-aberta],.p6-editor-card-resumo,.p6-evolucao-mobile,.p6-exportar-excel-modal,.p6-comparativo-overlay'))return;
    if(document.querySelector('[aria-label="Consulta de ajuste renal do antibiótico"]'))return;
    if(pendenciasAberto){e.preventDefault();e.stopImmediatePropagation();setPendenciasAberto(false);return}
    if(comparandoAdmissao){e.preventDefault();e.stopImmediatePropagation();abrirNavegador(true);return}
    if(navegador){e.preventDefault();e.stopImmediatePropagation();fecharNavegador();return}
    if(pesquisaTopicoAberta){e.preventDefault();e.stopImmediatePropagation();fecharPesquisa()}
   };window.addEventListener('keydown',esc,true);return()=>window.removeEventListener('keydown',esc,true)},[navegador,pesquisaTopicoAberta,pendenciasAberto,comparandoAdmissao])
  useEffect(() => {
    // Em alguns tablets, Esc vira o comando Voltar antes de chegar ao JavaScript.
    // Uma entrada interna com a mesma URL evita que esse Voltar feche a aba do P6.
    const marcador = '__p6_proteger_aba'
    const armar = () => {
      if (window.history.state?.[marcador]) return
      window.history.pushState({ ...window.history.state, [marcador]: true }, '', window.location.href)
    }
    armar()
    const aoVoltar = () => {
      if (window.location.pathname !== '/' || window.history.state?.[marcador]) return
      armar()
      // Mantém o comportamento de fechar o tópico ou painel aberto.
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    }
    window.addEventListener('popstate', aoVoltar)
    return () => window.removeEventListener('popstate', aoVoltar)
  }, [])
  useEffect(() => {
    const atalhos = (e: KeyboardEvent) => {
      // Não varrer toda a interface para teclas comuns de edição.
      const alvoDigitacao=e.target
      if(alvoDigitacao instanceof HTMLTextAreaElement && !e.altKey && !e.ctrlKey && !e.metaKey && !['Escape','Tab'].includes(e.key))return
      if(document.querySelector('.p6-editor-card-resumo,.p6-exportar-excel-modal')||(e.target instanceof Element&&e.target.closest('[data-p6-janela-clinica]')))return
      if(document.querySelector('[data-p6-foto-sinais-vitais-aberta],[data-p6-resumo-bundle]'))return
      const alvo = e.target as HTMLElement | null
      const atalhoGlobal = e.altKey && !e.ctrlKey && !e.metaKey
      const navegacaoVertical = e.key==='ArrowUp' || e.key==='ArrowDown'
      if (e.isComposing || e.repeat&&e.altKey) return
      // Mesmo dentro da evolução, Alt+Z usa o retorno ao leito do botão do resumo.
      if(navegador&&atalhoGlobal&&!e.shiftKey&&(e.code==='KeyZ'||e.key.toLocaleLowerCase()==='z')){
        e.preventDefault()
        e.stopImmediatePropagation()
        setPendenciasAberto(false)
        if(pesquisaTopicoAberta)fecharPesquisa()
        retornarAppDaComparacao()
        return
      }
      // Alt + a physical number key switches the entire patient, even while typing.
      // Ordinary arrows remain available to move the caret inside the evolution.
      if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        // Teclados externos no tablet podem informar apenas key ou keyCode.
        // Priorizar code conserva o atalho quando Alt transforma o caractere.
        const codigo=e.code||''
        const tecla=e.key||''
        const legado=e.keyCode||e.which||0
        const digito=/^(?:Digit|Numpad)[0-9]$/.test(codigo)
          ? Number(codigo.slice(-1))
          : /^[0-9]$/.test(tecla)
            ? Number(tecla)
            : legado>=48&&legado<=57
              ? legado-48
              : legado>=96&&legado<=105 ? legado-96 : null
        const destino=digito===null?null:digito===0?10:digito
        if(destino!==null&&LEITOS.includes(destino)){
          e.preventDefault()
          e.stopImmediatePropagation()
          if(navegador){
            selecionarResumo(destino)
            if(evolucaoMobile)setEvolucaoMobile(true)
          }else irParaLeito(destino)
          return
        }
      }
      const teclaNavegacao=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.key)
      const editando=alvo instanceof Element && alvo.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]')
      // Setas dentro de qualquer campo editável movimentam o cursor/seleção,
      // não percorrem tópicos (inclusive no início ou no fim da caixa).
      if(navegacaoVertical && editando)return
      // Mesmo na primeira rolagem, não descarte ↑/↓ por demora no layout:
      // isso fazia a primeira passagem Bundle → Especialistas perder um passo.
      if (alvo instanceof Element && alvo.closest('input,textarea,select,[contenteditable="true"]') &&
          !atalhoGlobal && !navegacaoVertical && e.key!=='Tab') return
      if(e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&(e.code==='KeyC'||e.key.toLocaleLowerCase()==='c')){
        if(bundleDisponivel){e.preventDefault();e.stopImmediatePropagation();abrirResumoBundle()}
        return
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.code==='KeyX'||e.key.toLocaleLowerCase() === 'x')) {
        e.preventDefault()
        e.stopImmediatePropagation()
        setPendenciasAberto(false)
        if(pesquisaTopicoAberta)fecharPesquisa()
        else {
          origemPesquisa.current=document.activeElement instanceof HTMLElement ? document.activeElement : null
          pesquisaPeloTeclado.current=true
          setPesquisaTopicoAberta(true)
        }
        return
      }
      if ((e.key === 'Shift' && e.altKey || e.key === 'Alt' && e.shiftKey) && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        e.stopImmediatePropagation()
        if(comparandoAdmissao||Array.from(document.querySelectorAll<HTMLElement>('.p6-comparativo-overlay')).some(el=>el.getClientRects().length>0))abrirNavegador(true)
        else if(navegador&&retornarComparacaoResumoRef.current)retornarComparacaoResumoRef.current()
        else if (navegador&&origemResumoAnterior.current) retornarAnteriorResumo()
        else abrirNavegador()
        return
      }
      if(alvo?.closest('[data-p6-editor-diario]'))return
      if (leitoAtivo !== null && !e.defaultPrevented && !e.altKey && !e.ctrlKey && !e.metaKey &&
        !navegador && !pesquisaTopicoAberta && !pendenciasAberto &&
        ['ArrowUp','ArrowDown','Escape','Tab'].includes(e.key) && !document.querySelector('[role="dialog"]')) {
        const leito = document.getElementById(`leito-${leitoAtivo}`)
        const foco = e.target instanceof Element ? e.target : document.activeElement
        if (leito && foco) {
          const local = leito.querySelector<HTMLElement>('[data-p6-pesquisar-neste-leito]')
          const pesquisa = local?.getClientRects().length ? local : Array.from(
            document.querySelectorAll<HTMLElement>('[data-p6-pesquisa-global]'),
          ).find(botao=>botao.getClientRects().length) ?? null
          const itens = leitorNavegacao.ler(leito, pesquisa)
          const origem = foco.closest<HTMLElement>('button,summary,input,select,textarea,a[href],[contenteditable="true"],[tabindex]')
          const lateral = origem?.dataset.p6NavTopic
          let atual = itens.findIndex(item=>item===origem || !!lateral &&
            item.matches('summary,.p6-grupo-cabecalho') && idTopicoLeito(item,leitoAtivo)===lateral)
          // Na primeira rolagem o navegador pode tirar o foco do summary.
          // Continue do último título navegado em vez de voltar ao primeiro.
          const focoPerdido=foco===document.body||(foco instanceof Element&&!foco.isConnected)
          const ultimo=ultimoTopicoTecladoRef.current
          if(atual<0&&focoPerdido&&ultimo?.leito===leitoAtivo){
            atual=itens.findIndex(item=>idTopicoLeito(item,leitoAtivo)===ultimo.id)
          }
          const cabecalho = foco===document.body ||
            (!!origem?.hasAttribute('data-p6-cabecalho-leito') && leito.contains(origem)) ||
            origem?.getAttribute('data-p6-seletor-leito')===String(leitoAtivo)
          if (cabecalho || atual >= 0) {
            if (e.key==='Escape') {
              const titulo = origem?.matches('details[data-posicao-topico] > summary, .p6-grupo-cabecalho, [data-p6-nav-topic]')
              if ((!cabecalho && !titulo && origem!==pesquisa) ||
                  (origem===local && local?.getAttribute('aria-expanded')==='true')) return
              e.preventDefault()
              e.stopImmediatePropagation()
              setLeitoAtivo(null)
              setTopicoAtivo('')
              const seletor = document.querySelector<HTMLElement>(`[data-p6-seletor-leito="${leitoAtivo}"]`)
              const botao = seletor?.getClientRects().length ? seletor : leito.querySelector<HTMLElement>('[data-p6-cabecalho-leito]')
              requestAnimationFrame(()=>botao?.focus({preventScroll:true}))
              return
            }
            if (!itens.length || (navegacaoVertical && setaDentroDoCampo(foco,e.key))) return
            e.preventDefault()
            e.stopImmediatePropagation()
            const sentido = e.key==='ArrowUp' || (e.key==='Tab' && e.shiftKey) ? -1 : 1
            const destino = itens[indiceAlvoTeclado(atual,itens.length,sentido,e.key==='ArrowDown' && !!pesquisa)]
            pausarAcompanhamentoAte.current=Date.now()+1500
            navegacaoPorSetasRef.current=true
            const idDestino=idTopicoLeito(destino,leitoAtivo)
            if(idDestino)ultimoTopicoTecladoRef.current={leito:leitoAtivo,id:idDestino}
            setTopicoAtivo(idDestino)
            focarEAcompanhar(destino,leito)
            return
          }
        }
      }
      if (!navegador && !pesquisaTopicoAberta && !pendenciasAberto && !e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        if (alvo?.closest('input,textarea,select,[contenteditable="true"]')) return
        if (document.querySelector('[role="dialog"]')) return
        e.preventDefault()
        e.stopImmediatePropagation()
        const atual=leitoAtivo??leitoSelecionado??0
        const proximo=navegarLeito(leitosNavegacao,atual,e.key==='ArrowRight'?1:-1)
        if(proximo!==atual){
          setMobileLeitoView('topicos')
          irParaLeito(proximo)
          requestAnimationFrame(()=>document.querySelector<HTMLElement>(
            `#leito-${proximo} [data-p6-cabecalho-leito]`,
          )?.focus({preventScroll:true}))
        }
        return
      }
      if (navegador && !pendenciasAberto && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        if (alvo?.closest('input,textarea,select,[contenteditable="true"]')) return
        e.preventDefault()
        e.stopImmediatePropagation()
        const atual = leitoSelecionado ?? leitoAtivo ?? 1
        const colunas = window.matchMedia('(min-width: 1024px)').matches ? 10 : 5
        const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? colunas : -colunas
        const indice=leitosNavegacao.indexOf(atual)
        const proximo = e.key==='ArrowRight'||e.key==='ArrowLeft'||indice<0
          ? navegarLeito(leitosNavegacao,atual,delta>0?1:-1)
          : leitosNavegacao[Math.max(0,Math.min(leitosNavegacao.length-1,indice+delta))]
        if (proximo !== atual) selecionarResumo(proximo)
      }
    }
    window.addEventListener('keydown', atalhos, true)
    return () => window.removeEventListener('keydown', atalhos, true)
  }, [navegador, evolucaoMobile, leitoSelecionado, leitoAtivo, pesquisaTopicoAberta, pendenciasAberto, modoLeitos, estadosLeitos,resumoBundleLeito,resumoTelaMobile,bundleDisponivel,comparandoAdmissao])
  useEffect(()=>{
    const onState=(e:Event)=>{
      const d=(e as CustomEvent<{numero:number;setor?:string;dados:LeitoState;salvoEm?:number|null;forcarResumo?:boolean}>).detail
      if(!d?.numero||!d.dados||(d.setor&&d.setor!==setor))return
      const revisao=++revisaoLocalRef.current
      revisaoLeitoRef.current[d.numero]=revisao
      condutasResumoRef.current[d.numero]={identidade:identidadeCondutas(d.numero,setor,d.dados),condutas:d.dados.condutas||[]}
      if(navegador){
        // Guardar os dados recentes sem reconstruir os dez prontuários.
        filaResumoRef.current[d.numero]={dados:d.dados,salvoEm:d.salvoEm??filaResumoRef.current[d.numero]?.salvoEm}
        if(d.numero===leitoSelecionadoRef.current){
          const campo=document.activeElement
          const digitandoEvolucao=campo instanceof HTMLTextAreaElement && campo.dataset.p6DigitacaoEvolucao==='true' && campo.dataset.p6EvolucaoLeito===String(d.numero) && campo.dataset.p6EvolucaoSetor===setor
          if(digitandoEvolucao&&!d.forcarResumo)resumoDuranteDigitacaoRef.current={numero:d.numero,dados:d.dados,revisao}
          else setResumo(atual=>d.numero===leitoSelecionadoRef.current&&revisaoLeitoRef.current[d.numero]===revisao?d.dados:atual)
        }
        return
      }
      startTransition(()=>{
        setEstadosLeitos(prev=>revisaoLeitoRef.current[d.numero]===revisao?{...prev,[d.numero]:d.dados}:prev)
        if(d.salvoEm!=null&&Number.isFinite(Number(d.salvoEm)))setDatasSalvamentoLeitos(prev=>({...prev,[d.numero]:Number(d.salvoEm)}))
      })
    }
    window.addEventListener('uti:leito-state-updated',onState)
    return()=>window.removeEventListener('uti:leito-state-updated',onState)
  },[navegador,setor])
  useEffect(()=>{
    const aplicar=()=>{
      const ultimo=resumoDuranteDigitacaoRef.current
      if(!ultimo)return
      const campo=document.activeElement
      if(campo instanceof HTMLTextAreaElement && campo.dataset.p6DigitacaoEvolucao==='true')return
      resumoDuranteDigitacaoRef.current=null
      setResumo(atual=>leitoSelecionadoRef.current===ultimo.numero&&revisaoLeitoRef.current[ultimo.numero]===ultimo.revisao?ultimo.dados:atual)
    }
    document.addEventListener('focusout',aplicar)
    window.addEventListener('uti:flush-evolucao-completa',aplicar)
    return()=>{document.removeEventListener('focusout',aplicar);window.removeEventListener('uti:flush-evolucao-completa',aplicar)}
  },[])
  useEffect(()=>{
    if(navegador)return
    resumoDuranteDigitacaoRef.current=null
    const fila=filaResumoRef.current
    filaResumoRef.current={}
    if(!Object.keys(fila).length)return
    setEstadosLeitos(prev=>({...prev,...Object.fromEntries(Object.entries(fila).map(([n,d])=>[n,d.dados]))}))
    setDatasSalvamentoLeitos(prev=>({...prev,...Object.fromEntries(Object.entries(fila).filter(([,d])=>d.salvoEm!=null&&Number.isFinite(Number(d.salvoEm))).map(([n,d])=>[n,Number(d.salvoEm)]))}))
  },[navegador])
  useEffect(()=>{
    let ativo=true
    const carregarLeitos=async()=>{
      const revisaoAoIniciar=revisaoLocalRef.current
      try{
        const response=await fetch(rotaSetor('/api/leito?todos=1',setor),{cache:'no-store'})
        if(!response.ok)throw Error('Falha ao carregar os leitos')
        const json=await response.json()
        if(!ativo)return
        if(!Array.isArray(json.leitos))throw Error('O servidor não retornou a lista dos leitos')
        const remoteGeracao=Number(json.geracao)||null
        const painelMudou=dbGeracaoRef.current!==null&&remoteGeracao!==null&&remoteGeracao!==dbGeracaoRef.current
        dbGeracaoRef.current=remoteGeracao
        const linhasLeitos=json.leitos as Array<{numero:number;dados?:LeitoState;saved_at?:number|string|null}>
        setEstadosLeitos(prev=>{
          const next= painelMudou ? {} : {...prev}
          for(const row of linhasLeitos){
            if(!painelMudou&&revisaoLeitoRef.current[row.numero]>revisaoAoIniciar)continue
            if(Number.isInteger(row.numero)){if(row.dados&&typeof row.dados==='object'&&Object.keys(row.dados).length>0)next[row.numero]=row.dados;else delete next[row.numero]}
          }
          return next
        })
        setDatasSalvamentoLeitos(prev=>{
          const next=painelMudou?{}:{...prev}
          for(const row of linhasLeitos){
            if(!painelMudou&&revisaoLeitoRef.current[row.numero]>revisaoAoIniciar)continue
            const salvoEm=Number(row.saved_at)
            if(Number.isInteger(row.numero)&&Number.isFinite(salvoEm)&&salvoEm>0)next[row.numero]=salvoEm
          }
          return next
        })
        if(ativo){setErroCarregamentoLeitos('');setLeitosCarregados(true)}
      }catch(e){if(ativo){setErroCarregamentoLeitos(e instanceof Error?e.message:'Erro de conexão');setLeitosCarregados(false)}}
    }
    void carregarLeitos()
    return()=>{
      ativo=false
    }
  },[geracao,tentativaCarregamento])
  const [transferenciaOrigem, setTransferenciaOrigem] = useState('')
  const [transferenciaSetorDestino,setTransferenciaSetorDestino]=useState(setor)
  const [transferenciaDestino, setTransferenciaDestino] = useState('')
  const [transferindo, setTransferindo] = useState(false)
  const [transferenciaErro, setTransferenciaErro] = useState('')
  const [transferenciaAviso, setTransferenciaAviso] = useState('')
  const [revisoesTransferencia, setRevisoesTransferencia] = useState<Record<number, number>>({})

  useEffect(() => {
    let active = true
    const check = () => {if(document.documentElement.dataset.p6ResumoPausado==='true')return;void fetch(rotaSetor('/api/leito?numero=1',setor),{cache:'no-store'}).then(r=>{if(active&&document.documentElement.dataset.p6ResumoPausado!=='true')setDbStatus(r.ok?'conectado':'erro')}).catch(()=>{if(active&&document.documentElement.dataset.p6ResumoPausado!=='true')setDbStatus('erro')})}
    check()
    const healthTimer = window.setInterval(check,30000)
    const atualizarRelogio=()=>{
      if(document.documentElement.dataset.p6ResumoPausado==='true')return
      const atual=plantaoAtual()
      setRelogioLocal(new Date().toLocaleTimeString('pt-BR',{timeZone:'America/Belem',hour:'2-digit',minute:'2-digit'}))
      setHojeReal(anterior=>anterior===atual.data?anterior:atual.data)
      setPlantao(anterior=>anterior.data===atual.data&&anterior.turno===atual.turno?anterior:{data:atual.data,turno:atual.turno})
      savePlantao({data:atual.data,turno:atual.turno})
    }
    atualizarRelogio()
    const clockTimer=window.setInterval(atualizarRelogio,15000)
    window.addEventListener('focus',atualizarRelogio)
    document.addEventListener('visibilitychange',atualizarRelogio)
    window.addEventListener('uti:relogio-plantao',atualizarRelogio)
    const atualizarLocal=()=>{if(document.documentElement.dataset.p6ResumoPausado!=='true')setHospital(lerLocalPlantao(localStorage,sessionStorage))}
    atualizarLocal()
    window.addEventListener('focus',atualizarLocal)
    window.addEventListener('pageshow',atualizarLocal)
    window.addEventListener('storage',atualizarLocal)
    setProfissional(rotuloProfissionalDaSessaoP6(localStorage.getItem('uti-painel:profissional')||''))
    setSomenteLeitura(profissionalDaSessao()?profissionalDaSessao()!.modo==='visualizacao':localStorage.getItem('uti-painel:modo')==='visualizacao')
    // A escolha manual vale durante a sessão; cada abertura começa em azul.
    const paletaSalva=localStorage.getItem('uti-painel:paleta')
    setPaleta(paletaSalva==='rosa'||paletaSalva==='turquesa'?paletaSalva:'azul')
    const modoInicial=window.matchMedia('(min-width: 768px)').matches?'vertical':'navegacao'
    setModoLeitos(modoInicial)
    localStorage.setItem('uti-painel:modo-leitos-v2',modoInicial)
    const savedTheme = localStorage.getItem('uti-painel:theme')
    // Use light mode on first visit; respect an explicit dark choice afterwards.
    const dark = savedTheme === 'dark'
    setDarkMode(dark)
    const agente = navigator.userAgent
    const ipad = /iPad/i.test(agente) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const android = /Android/i.test(agente)
    const celular = /iPhone|iPod|Windows Phone/i.test(agente) || (android && /Mobile/i.test(agente) && !/Tablet/i.test(agente))
    const tablet = ipad || (android && !celular) ||
      (!celular && window.matchMedia('(min-width: 640px) and (pointer: coarse)').matches)
    if (tablet) document.documentElement.dataset.p6Dispositivo = 'tablet'
    const larguraSubcards = window.matchMedia('(min-width: 768px)')
    const atualizarLayoutSubcards = () => {
      document.documentElement.toggleAttribute('data-p6-subcards-amplos', tablet || (!celular && larguraSubcards.matches))
    }
    atualizarLayoutSubcards()
    larguraSubcards.addEventListener('change', atualizarLayoutSubcards)
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.classList.toggle('light', !dark)
    return () => { larguraSubcards.removeEventListener('change', atualizarLayoutSubcards); document.documentElement.removeAttribute('data-p6-subcards-amplos'); if(tablet) delete document.documentElement.dataset.p6Dispositivo;active=false;window.clearInterval(healthTimer);window.clearInterval(clockTimer);window.removeEventListener('focus',atualizarLocal);window.removeEventListener('pageshow',atualizarLocal);window.removeEventListener('storage',atualizarLocal);window.removeEventListener('focus',atualizarRelogio);document.removeEventListener('visibilitychange',atualizarRelogio);window.removeEventListener('uti:relogio-plantao',atualizarRelogio) }
  }, [])

  useEffect(()=>{
    let active=true
    const pull=async()=>{
      if(document.documentElement.dataset.p6ResumoPausado==='true')return
      try{
        const response=await fetch('/api/painel-meta',{cache:'no-store'})
        if(!response.ok)throw Error('offline')
        const json=await response.json()
        if(!active||document.documentElement.dataset.p6ResumoPausado==='true')return
        if(json.dados){
          const d=json.dados
          setHospital(lerLocalPlantao(localStorage,sessionStorage))
          // Setor é uma escolha local por dispositivo, não sobrescrever com metadados globais.
          if(d.plantao){
             // A data do banco pode ser de um plantão anterior; o PC determina o dia civil.
             const atual=plantaoAtual()
             const plantaoLocal={data:atual.data,turno:atual.turno}
             setPlantao(anterior=>anterior.data===plantaoLocal.data&&anterior.turno===plantaoLocal.turno?anterior:plantaoLocal)
             savePlantao(plantaoLocal)
           }
          // Manter o setor escolhido localmente.
        }
        setMetaErro(false)
      }catch{if(active&&document.documentElement.dataset.p6ResumoPausado!=='true')setMetaErro(true)}
    }
    void pull()
    // Metadados não precisam ser consultados durante a edição de texto.
    // A sincronização clínica dos leitos permanece independente.
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible'&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName||''))void pull()},10000)
    return()=>{active=false;window.clearInterval(timer)}
  },[])
  const alterarEscala = (valor: number) => { setEscala(valor) }
  useEffect(()=>{document.documentElement.dataset.p6Paleta=paleta;return()=>{delete document.documentElement.dataset.p6Paleta}},[paleta])
  const alterarPaleta = (valor:'turquesa'|'azul'|'rosa') => { setPaleta(valor);localStorage.setItem('uti-painel:paleta',valor) }


  // Envia um único pedido para cada leito, esperando confirmação real.
  const salvarTudo=async(acao:'salvar'|'sair'='salvar'):Promise<boolean>=>{
    if(salvandoTudo)return false
    setSalvandoTudo(true)
    setAvisoSalvamento('')
    try{
      const registros: Record<number,{justificativa:JustificativaSaps3;identidade:string}>={}
      for(const numero of LEITOS){
        const dados=estadosLeitos[numero]
        if(!dados||!sapsRequerJustificativa(dados,setor))continue
        const escolha=await perguntarSaps(numero,profissional,acao)
        if(escolha.tipo==='abrir'){abrirSapsDoLeito(numero);return false}
        if(escolha.tipo==='cancelar')return false
        registros[numero]={justificativa:escolha.registro,identidade:identidadeSaps(dados)}
      }
      setAvisoSalvamento('Confirmando todos os leitos no banco...')
      const resultados=await Promise.all(LEITOS.map(numero=>new Promise<boolean>(resolve=>{
        let finalizado=false
        const timeout=window.setTimeout(()=>{
          if(!finalizado){finalizado=true;resolve(false)}
        },26000)
        window.dispatchEvent(new CustomEvent('uti:salvar-tudo',{detail:{
          numero,
          ...registros[numero],
          concluir:(ok:boolean)=>{
            if(finalizado)return
            finalizado=true
            window.clearTimeout(timeout)
            resolve(ok)
          }
        }}))
      })))
      const erros=resultados.map((ok,i)=>ok?null:i+1).filter((n):n is number=>n!==null)
      if(erros.length){
        setAvisoSalvamento('NÃO CONFIRMADO: leitos '+erros.join(', ')+'. Dados locais preservados.')
        return false
      }
      setAvisoSalvamento('TODOS OS LEITOS CONFIRMADOS NO SUPABASE E NO HISTÓRICO')
      return true
    }catch{
      setAvisoSalvamento('Falha ao confirmar. Confira sua conexão antes de sair.')
      return false
    }finally{setSalvandoTudo(false)}
  }
  const sair=async()=>{
    try{
      const r=await fetch('/api/auth',{method:'DELETE',cache:'no-store'})
      if(!r.ok)throw Error('Não foi possível encerrar a sessão')
      localStorage.removeItem('uti-painel:profissional')
      localStorage.removeItem('uti-painel:modo')
      sessionStorage.removeItem(CHAVE_CONFIRMACAO_PLANTAO)
      limparZoomSessao(sessionStorage)
      window.location.replace('/login')
    }catch{setAvisoSalvamento('Não foi possível sair. Tente novamente.')}
  }
  const salvarMeta=(dados:{hospital:string;setor:string;plantao:Plantao})=>{void fetch('/api/painel-meta',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({dados})}).then(r=>setMetaErro(!r.ok)).catch(()=>setMetaErro(true))}
  const [meusPaineis,setMeusPaineis]=useState<{setor:string;nome:string}[]>([])
  const [criandoPainel,setCriandoPainel]=useState(false)
  useEffect(()=>{let ativo=true;void fetch('/api/paineis',{cache:'no-store'}).then(async r=>{if(!r.ok)return;const j=await r.json();if(ativo)setMeusPaineis(j.paineis||[])}).catch(()=>{});return()=>{ativo=false}},[])
  const criarPainel=async()=>{
    if(criandoPainel||somenteLeitura)return
    const nome=window.prompt('Nome do novo painel (privado, disponível apenas para sua conta/CRM):')?.trim()
    if(!nome)return
    setCriandoPainel(true)
    try{const r=await fetch('/api/paineis',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nome})}),j=await r.json();if(!r.ok)throw Error(j.error||'Não foi possível criar o painel.');alterarSetor(j.setor)}catch(e){setAvisoSalvamento(e instanceof Error?e.message:'Não foi possível criar o painel.')}finally{setCriandoPainel(false)}
  }
  const opcoesPaineis=<>{painelPrivado(setor)&&!meusPaineis.some(p=>p.setor===setor)&&<option className="text-slate-900" value={setor}>{nomeSetorP6(setor)}</option>}{meusPaineis.length>0&&<optgroup label="Meus painéis (privados)">{meusPaineis.map(p=><option className="text-slate-900" key={p.setor} value={p.setor}>{p.nome}</option>)}</optgroup>}{!somenteLeitura&&<option className="text-slate-900" disabled={criandoPainel} value="__novo_painel">{criandoPainel?'Criando…':'+ Novo painel'}</option>}</>
  const alterarSetor = (valor: string) => {
    if(valor==='__novo_painel'){void criarPainel();return}
    if(!setorP6(valor))return
    document.cookie='app_setor_p6='+encodeURIComponent(valor)+'; path=/; max-age=31536000; samesite=lax'
    localStorage.setItem('uti-painel:setor',valor)
    window.location.assign(rotaSetor('/',valor))
  }

  const hoje = hojeReal || plantao.data

  const transferir = async () => {
    if (transferindo) return
    const origem = Number(transferenciaOrigem)
    const destino = Number(transferenciaDestino)
    const setorDestino = transferenciaSetorDestino
    setTransferenciaErro('')
    setTransferenciaAviso('')
    if (!origem || !destino || (origem === destino && setor === setorDestino)) {
      setTransferenciaErro('Selecione leitos diferentes.')
      return
    }

    const locais = [
      { setor, numero: origem },
      { setor: setorDestino, numero: destino },
    ].map(item => ({ ...item, prefixo: item.setor === 'UTI' ? 'uti-painel:' : 'uti-painel:' + item.setor + ':' }))
    const temPendente = (local: typeof locais[number]) => localStorage.getItem(local.prefixo + 'pending-' + local.numero) === '1'
    const rotulo = (local: typeof locais[number]) => nomeSetorP6(local.setor) + ', leito ' + rotuloLeitoP6(local.setor, local.numero)
    const nome = (dados: LeitoState) => dados.nomeCompleto?.trim() || dados.iniciais?.trim() || 'Prontuário sem nome'
    setTransferindo(true)
    try {
      const respostas = await Promise.all(locais.map(local =>
        fetch(rotaSetor('/api/leito?numero=' + local.numero, local.setor), { cache: 'no-store' })
      ))
      if (respostas.some(r => !r.ok)) throw Error('Não foi possível consultar os dois leitos.')
      const [origemAtual, destinoAtual] = await Promise.all(respostas.map(r => r.json()))
      const geracaoBanco = Number(origemAtual.geracao)
      const versaoOrigem = Number(origemAtual.versao)
      const versaoDestino = Number(destinoAtual.versao)
      if (![geracaoBanco, versaoOrigem, versaoDestino].every(Number.isSafeInteger)
        || geracaoBanco !== Number(destinoAtual.geracao)) {
        throw Error('O painel mudou durante a consulta. Tente novamente.')
      }
      if (!origemAtual.dados || !Object.keys(origemAtual.dados).length) throw Error('Leito de origem vazio.')
      const troca = Boolean(destinoAtual.dados && Object.keys(destinoAtual.dados).length)
      const pendente = locais.find(temPendente)
      if (pendente) throw Error('Há alterações pendentes em ' + rotulo(pendente) + '. Salve o prontuário e tente novamente.')

      const ida = nome(origemAtual.dados) + ' → ' + rotulo(locais[1])
      const mensagem = troca
        ? 'O leito de destino está ocupado. Confirma a troca dos dois prontuários?\n\n'
          + ida + '\n' + nome(destinoAtual.dados) + ' → ' + rotulo(locais[0])
        : 'Confirma a transferência de ' + rotulo(locais[0]) + '?\n\n' + ida
      if (!window.confirm(mensagem)) return

      const response = await fetch(rotaSetor('/api/transferencia', setor), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ origem, destino, geracao: geracaoBanco, versaoOrigem, versaoDestino, destinoSetor: setorDestino, troca }),
      })
      const result = await response.json()
      if (response.status === 409) throw Error('Um dos leitos mudou depois da consulta. Confira os pacientes e tente novamente.')
      if (!response.ok || result.ok !== true) throw Error('Não foi possível confirmar a operação. Consulte os dois leitos antes de tentar novamente.')

      for (const local of locais) {
        if (temPendente(local)) continue
        removeLeito(local.numero, local.setor)
        localStorage.removeItem(local.prefixo + 'modified-' + local.numero)
        localStorage.removeItem(local.prefixo + 'server-base-' + local.numero)
      }
      if (setorDestino !== setor) {
        alterarSetor(setorDestino)
        return
      }

      revisaoLeitoRef.current[origem] = ++revisaoLocalRef.current
      revisaoLeitoRef.current[destino] = ++revisaoLocalRef.current
      setEstadosLeitos(prev => {
        const next = { ...prev, [destino]: origemAtual.dados }
        if (troca) next[origem] = destinoAtual.dados
        else delete next[origem]
        return next
      })
      setDatasSalvamentoLeitos(prev => {
        const next = { ...prev, [destino]: Number(origemAtual.saved_at) }
        if (troca) next[origem] = Number(destinoAtual.saved_at)
        else delete next[origem]
        return next
      })
      setRevisoesTransferencia(prev => ({
        ...prev, [origem]: (prev[origem] ?? 0) + 1, [destino]: (prev[destino] ?? 0) + 1,
      }))
      setLeitoAtivo(destino)
      setLeitoSelecionado(destino)
      setResumo(origemAtual.dados)
      setTransferenciaOrigem('')
      setTransferenciaDestino('')
      setTransferenciaAviso(troca ? 'Prontuários trocados entre os leitos.' : 'Prontuário transferido.')
    } catch (e) {
      setTransferenciaErro(e instanceof Error ? e.message : 'Falha na operação.')
    } finally {
      setTransferindo(false)
    }
  }

  const dadosLeito = (n:number) => {
    let dados=filaResumoRef.current[n]?.dados??estadosLeitos[n]??loadLeito(n,setor)?.data??null
    let lido=false
    window.dispatchEvent(new CustomEvent('uti:ler-leito-evolucao-diaria',{detail:{numero:n,setor,receber:(atual:LeitoState)=>{dados=atual;lido=true}}}))
    if(lido)return dados
    const copia=condutasResumoRef.current[n]
    return dados&&copia?.identidade===identidadeCondutas(n,setor,dados)?{...dados,condutas:copia.condutas}:dados
  }
  const fecharResumoBundle=()=>{
    if((resumoTelaMobile||!navegador)&&!checkpointAntesDeSair(setor,resumoBundleLeito??leitoSelecionado??leitoAtivo))return
    if(navegador&&!resumoTelaMobile){origemBundle.current=null;setResumoBundleLeito(null);return}
    const origem=origemBundle.current;origemBundle.current=null
    setResumoBundleLeito(null)
    if(origem){setNavegador(origem.navegador);setEvolucaoMobile(origem.evolucaoMobile);setPesquisaTopicoAberta(origem.pesquisa);setPendenciasAberto(origem.pendencias);requestAnimationFrame(()=>{if(origem.foco?.isConnected)origem.foco.focus({preventScroll:true})})}
  }
  const abrirResumoBundle=()=>{
    if(!bundleDisponivel)return
    if(resumoTelaMobile&&!checkpointAntesDeSair(setor,resumoBundleLeito??leitoSelecionado??leitoAtivo))return
    if(!resumoTelaMobile){
      if(resumoBundleLeito!==null&&navegador){setResumoBundleLeito(null);return}
      const atual=leitoSelecionado??leitoAtivo
      const n=atual!=null&&leitosNavegacao.includes(atual)?atual:leitosNavegacao[0]??1
      window.dispatchEvent(new Event('uti:flush-evolucao-completa'));window.dispatchEvent(new Event('uti:flush-condutas-resumo'))
      if(!navegador||leitoSelecionado!==n)selecionarResumo(n)
      setPesquisaTopicoAberta(false);setPendenciasAberto(false);setEvolucaoMobile(false);setDividirEvolucao(true);setNavegador(true);setResumoBundleLeito(n)
      return
    }
    origemBundle.current={navegador,evolucaoMobile,pesquisa:pesquisaTopicoAberta,pendencias:pendenciasAberto,foco:document.activeElement instanceof HTMLElement?document.activeElement:null}
    const atual=leitoAtivo??leitoSelecionado
    window.dispatchEvent(new Event('uti:flush-evolucao-completa'))
    window.dispatchEvent(new Event('uti:flush-condutas-resumo'))
    setPesquisaTopicoAberta(false);setPendenciasAberto(false);setEvolucaoMobile(false);setNavegador(false)
    setResumoBundleLeito(atual!=null&&leitosNavegacao.includes(atual)?atual:leitosNavegacao[0]??1)
  }
  const [contextoRetomada,setContextoRetomada]=useState<ContextoLeitoP6>({})
  useEffect(()=>{
   const n=(navegador?leitoSelecionado:leitoAtivo)??leitoSelecionado
   const dados=n==null?null:dadosLeito(n),identidade=identidadeCondutas(n??0,setor,dados)
   const ler=()=>{const salvo=lerContextoLeitoP6(identidade);if(salvo.comparacaoId&&(!dados||!textosComparativosP6(dados).some(r=>r.id===salvo.comparacaoId)))delete salvo.comparacaoId;setContextoRetomada(salvo)}
   ler();const atualizar=(ev:Event)=>{if((ev as CustomEvent).detail?.identidade===identidade)ler()};window.addEventListener('uti:contexto-evolucao',atualizar);return()=>window.removeEventListener('uti:contexto-evolucao',atualizar)
  },[setor,leitoAtivo,leitoSelecionado,navegador,estadosLeitos])
  const retomarTrabalhoLeito=(comparar:boolean)=>{
   const n=(navegador?leitoSelecionado:leitoAtivo)??leitoSelecionado;if(n==null)return
   const dados=dadosLeito(n);if(!dados)return
   const identidade=identidadeCondutas(n,setor,dados),salvo=lerContextoLeitoP6(identidade)
   if(comparar&&(!salvo.comparacaoId||!textosComparativosP6(dados).some(r=>r.id===salvo.comparacaoId)))return
   if(!checkpointAntesDeSair(setor,n))return
   if((comparar?salvo.origem:salvo.origemEvolucao)==='opcoes'){
    irParaLeito(n)
    requestAnimationFrame(()=>{window.dispatchEvent(new CustomEvent('uti:abrir-opcao-medica',{detail:{numero:n,setor,opcao:'evolucao'}}));if(comparar)requestAnimationFrame(()=>requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('uti:retomar-comparacao-opcoes',{detail:{identidade,id:salvo.comparacaoId}}))))})
   }else{
    selecionarResumo(n);setNavegador(true);setDividirEvolucao(true)
    if(resumoTelaMobile){setEvolucaoMobile(true);if(comparar)requestAnimationFrame(()=>requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('uti:restaurar-comparacao-mobile',{detail:{identidade,id:salvo.comparacaoId,visivel:true}}))))}
    else if(comparar)requestAnimationFrame(()=>setComparacaoAdmissao({identidade,id:salvo.comparacaoId!}));else{setComparacaoAdmissao(null);requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('.p6-resumo-evolucao-coluna textarea')?.focus({preventScroll:true}))}
   }
  }
  const leitoPendencias=(navegador?leitoSelecionado??leitoAtivo:leitoAtivo??leitoSelecionado)??1
  // A consulta ao resumo suspende as janelas, preservando seus estados React.
  const [consultaResumoAtiva,setConsultaResumoAtiva]=useState(false)
  const origemResumoAnterior=useRef<{comparativoLocal?:string;abrirComparacao?:boolean;consulta:boolean;setor:string;leito:number|null;ativo:number|null;identidade:string;navegador:boolean;evolucao:boolean;comparacao:typeof comparacaoAdmissao;bundle:number|null;scroll:number;foco:HTMLElement|null;janelas:{el:HTMLElement;display:string;prioridade:string;inert:boolean}[]}|null>(null)
  const pilhaOrigemResumo=useRef<NonNullable<typeof origemResumoAnterior.current>[]>([])
  const liberarJanelasResumo=(origem=origemResumoAnterior.current)=>{
    if(!origem)return
    for(const j of origem.janelas)if(j.el.isConnected){j.el.style.setProperty('display',j.display,j.prioridade);j.el.inert=j.inert}
  }
  useEffect(()=>()=>{liberarJanelasResumo();for(const origem of pilhaOrigemResumo.current)liberarJanelasResumo(origem);pilhaOrigemResumo.current=[];origemResumoAnterior.current=null},[setor])
  const rotuloRetornoResumo=()=>{
    const origem=origemResumoAnterior.current
    if(origem?.comparacao||origem?.comparativoLocal||origem?.janelas.some(j=>j.el.matches('.p6-comparativo-overlay')))return 'Retornar à comparação'
    if(origem?.evolucao)return 'Retornar à evolução'
    if(contextoRetomada.comparacaoId)return 'Retornar à comparação'
    if(contextoRetomada.evolucao)return 'Retornar à evolução'
    return 'Retornar ao app'
  }
  const consultaComparacaoResumo=consultaResumoAtiva&&rotuloRetornoResumo()==='Retornar à comparação'
  const retornarDestinoResumo=()=>{
   const origem=origemResumoAnterior.current
   if(origem?.comparacao||origem?.comparativoLocal||origem?.evolucao){retornarAnteriorResumo();return}
   if(contextoRetomada.comparacaoId){retomarTrabalhoLeito(true);return}
   if(contextoRetomada.evolucao){retomarTrabalhoLeito(false);return}
   retornarAnteriorResumo()
  }
  retornarComparacaoResumoRef.current=rotuloRetornoResumo()==='Retornar à comparação'?retornarDestinoResumo:null
  const retornarAppDaComparacao=()=>{
    if(!checkpointAntesDeSair(setor,leitoSelecionado??leitoAtivo))return
    liberarJanelasResumo();for(const origem of pilhaOrigemResumo.current)liberarJanelasResumo(origem)
    origemResumoAnterior.current=null;pilhaOrigemResumo.current=[]
    setComparacaoAdmissao(null);setConsultaResumoAtiva(false);setEvolucaoMobile(false);setOpcoesLeitoAbertas(false)
    window.dispatchEvent(new Event('uti:fechar-janelas-trabalho'))
    if(leitoSelecionado)irParaLeito(leitoSelecionado);else setNavegador(false)
  }
  useEffect(()=>{const sair=()=>retornarAppDaComparacao();window.addEventListener('uti:retornar-app',sair);return()=>window.removeEventListener('uti:retornar-app',sair)})
  const retornarAnteriorResumo=()=>{
    const origem=origemResumoAnterior.current
    if(!origem){fecharNavegador();return}
    if(!checkpointAntesDeSair(setor,leitoSelecionado??leitoAtivo))return
    const numero=origem.leito??origem.ativo
    const dados=numero==null?null:dadosLeito(numero)
    const mesmaOrigem=origem.setor===setor&&origem.identidade===identidadeCondutas(numero??0,setor,dados)
    liberarJanelasResumo();origemResumoAnterior.current=pilhaOrigemResumo.current.pop()||null
    if(!mesmaOrigem){for(const anterior of pilhaOrigemResumo.current)liberarJanelasResumo(anterior);liberarJanelasResumo();pilhaOrigemResumo.current=[];origemResumoAnterior.current=null;fecharNavegador();return}
    setLeitoSelecionado(origem.leito);setLeitoAtivo(origem.ativo);setResumo(dados)
    setResumoBundleLeito(origem.bundle);setEvolucaoMobile(origem.evolucao);setNavegador(origem.navegador);setConsultaResumoAtiva(origem.consulta)
    requestAnimationFrame(()=>{setComparacaoAdmissao(origem.comparacao);window.scrollTo({top:origem.scroll});if(origem.foco?.isConnected)origem.foco.focus({preventScroll:true});if(origem.evolucao&&origem.comparativoLocal)requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('uti:restaurar-comparacao-mobile',{detail:{identidade:origem.identidade,id:origem.comparativoLocal,visivel:origem.abrirComparacao!==false}})))})
  }
  useEffect(()=>{const abrir=()=>abrirNavegador(true);window.addEventListener('uti:consultar-resumo-retorno',abrir);return()=>window.removeEventListener('uti:consultar-resumo-retorno',abrir)})
  const abrirNavegador = (consultar=false) => {
    if(origemResumoAnterior.current&&!consultar){retornarAnteriorResumo();return}
    if(resumoTelaMobile&&evolucaoMobile&&!checkpointAntesDeSair(setor,leitoSelecionado??leitoAtivo))return
    window.dispatchEvent(new Event('uti:flush-evolucao-completa'))
    if(origemResumoAnterior.current)pilhaOrigemResumo.current.push(origemResumoAnterior.current)
    const comparativoLocal=Array.from(document.querySelectorAll<HTMLElement>('.p6-comparativo-overlay[data-p6-comparativo-id]')).find(el=>el.getClientRects().length>0)?.dataset.p6ComparativoId
    const numero=leitoSelecionado??leitoAtivo
    const janelas=Array.from(document.querySelectorAll<HTMLElement>('.p6-medical-overlay,.p6-comparativo-overlay,.p6-evolucao-mobile')).filter(el=>el.getClientRects().length>0).map(el=>({el,display:el.style.getPropertyValue('display'),prioridade:el.style.getPropertyPriority('display'),inert:el.inert}))
    origemResumoAnterior.current={comparativoLocal,abrirComparacao:true,consulta:consultaResumoAtiva,setor,leito:leitoSelecionado,ativo:leitoAtivo,identidade:identidadeCondutas(numero??0,setor,numero==null?null:dadosLeito(numero)),navegador,evolucao:evolucaoMobile,comparacao:comparacaoAdmissao,bundle:resumoBundleLeito,scroll:window.scrollY,foco:document.activeElement instanceof HTMLElement?document.activeElement:null,janelas}
    for(const j of janelas){j.el.style.setProperty('display','none','important');j.el.inert=true}
    setConsultaResumoAtiva(true);setComparacaoAdmissao(null);if(resumoTelaMobile)setEvolucaoMobile(false)
    if(navegador){setResumoBundleLeito(null);return}
    const atual = leitoAtivo ?? leitoSelecionado
    const destino = atual!=null&&leitosNavegacao.includes(atual)?atual:leitosNavegacao[0]
    setLeitoSelecionado(destino)
    if(destino!=null)setLeitoAtivo(destino)
    setResumo(destino===null ? null : dadosLeito(destino))
    setNavegador(true)
    if(destino!=null&&!resumoTelaMobile){const dados=dadosLeito(destino);if(dados)guardarContextoLeitoP6(identidadeCondutas(destino,setor,dados),{evolucao:true,origemEvolucao:'resumo'})}
  }
  const fecharNavegador = () => {
    if(comparandoAdmissao){abrirNavegador(true);return}
    if(origemResumoAnterior.current){retornarAnteriorResumo();return}
    if(!checkpointAntesDeSair(setor,resumoBundleLeito??leitoSelecionado??leitoAtivo))return
    setResumoBundleLeito(null)
    setEvolucaoMobile(false)
    window.dispatchEvent(new Event('uti:flush-evolucao-completa'));window.dispatchEvent(new Event('uti:flush-condutas-resumo'))
    const destino = leitoSelecionado
    setAntibioticoRenalSelecionado(null)
    setPendenciasAberto(false)
    setNavegador(false)
    if (destino) requestAnimationFrame(()=>deslizarPara(destino))
  }
  const selecionarResumo = (n: number) => {
    if(!checkpointAntesDeSair(setor,resumoBundleLeito??leitoSelecionado??leitoAtivo))return
    setResumoBundleLeito(v=>v===null?null:n)
    window.dispatchEvent(new Event('uti:flush-evolucao-completa'));window.dispatchEvent(new Event('uti:flush-condutas-resumo'))
    setAntibioticoRenalSelecionado(null)
    const dados = dadosLeito(n)
    setLeitoSelecionado(n)
    // O resumo e o cartão editável precisam apontar para o mesmo leito.
    // Sem ativar o leito aqui, o evento de conduta era disparado para um
    // cartão que não estava montado quando o usuário trocava de paciente.
    setLeitoAtivo(n)
    setIniciaisAtivas(dados?.iniciais || '')
    setResumo(dados)
  }

  const topoDaFaixa = () => {
    const faixa = carrosselRef.current
    if (!faixa) return
    const top = faixa.getBoundingClientRect().top + window.scrollY - 76
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  }
  const deslizarPara = (n: number) => {
    const faixa = carrosselRef.current
    if(modoLeitos!=='horizontal'){
      const coluna=document.querySelector<HTMLElement>(`[data-leito-coluna="${n}"]`)
      const cartao=coluna?.querySelector<HTMLElement>('article[id^="leito-"]')
      // Selecionar um leito preserva a rolagem vertical e os controles visíveis.
      return
    }
    const coluna = faixa?.querySelector<HTMLElement>(`[data-leito-coluna="${n}"]`)
    if (!faixa || !coluna) return
    // Measure both elements in the same coordinate system (works with CSS zoom).
    const faixaRect = faixa.getBoundingClientRect()
    const colunaRect = coluna.getBoundingClientRect()
    const centro = colunaRect.left + colunaRect.width / 2 - (faixaRect.left + faixaRect.width / 2)
    const destino = faixa.scrollLeft + centro
    faixa.scrollTo({ left: Math.max(0, destino), behavior: 'instant' })
  }
  const aoDeslizar = () => {
    if (!window.matchMedia('(max-width: 639px)').matches) return
    if (rolagemTimer.current) clearTimeout(rolagemTimer.current)
    rolagemTimer.current = setTimeout(() => {
      const faixa = carrosselRef.current
      if (!faixa) return
      const colunas = Array.from(faixa.querySelectorAll<HTMLElement>('[data-leito-coluna]'))
      const atual = colunas.reduce<HTMLElement | null>((melhor, coluna) => {
        const distancia = Math.abs(coluna.getBoundingClientRect().left - faixa.getBoundingClientRect().left - faixa.clientLeft)
        if (!melhor) return coluna
        const anterior = Math.abs(melhor.getBoundingClientRect().left - faixa.getBoundingClientRect().left - faixa.clientLeft)
        return distancia < anterior ? coluna : melhor
      }, null)
      const numero = Number(atual?.dataset.leitoColuna)
      if (numero && leitoAtivo !== null && numero !== leitoAtivo) {
        // A navegação horizontal não deve apagar o leito em foco nem sua
        // identificação fixa; ele permanece disponível enquanto o usuário
        // percorre o conteúdo do plantão.
      }
    }, 180)
  }
  const marcarTopicoVisual=(id:string)=>{
    navegacaoPorSetasRef.current=false
    if(leitoAtivo!==null&&id)ultimoTopicoTecladoRef.current={leito:leitoAtivo,id}
    setTopicoAtivo(id)
  }
  useEffect(()=>{
    if(leitoAtivo===null)return
    const leito=document.getElementById(`leito-${leitoAtivo}`)
    if(!leito)return
    // O foco em um título central é a fonte de verdade do destaque lateral,
    // inclusive após o último subcard do Bundle e no próximo Especialistas.
    const acompanharFoco=(evento:FocusEvent)=>{
      const alvo=evento.target
      if(!(alvo instanceof Element))return
      const titulo=alvo.closest<HTMLElement>('summary,.p6-grupo-cabecalho')
      if(!titulo||!leito.contains(titulo))return
      const id=idTopicoLeito(titulo,leitoAtivo)
      if(id){
        pausarAcompanhamentoAte.current=Date.now()+1500
        ultimoTopicoTecladoRef.current={leito:leitoAtivo,id}
        setTopicoAtivo(anterior=>anterior===id?anterior:id)
      }
    }
    leito.addEventListener('focusin',acompanharFoco)
    return()=>leito.removeEventListener('focusin',acompanharFoco)
  },[leitoAtivo])
  useEffect(()=>{
    const aoNavegar=(event:Event)=>{
      const detail=(event as CustomEvent<{numero:number;id:string}>).detail
      if(detail?.numero&&detail.id)marcarTopicoVisual(detail.id)
    }
    window.addEventListener('uti:topico-navegado',aoNavegar)
    return()=>window.removeEventListener('uti:topico-navegado',aoNavegar)
  })
  useLayoutEffect(()=>{
    if(!topicoAtivo||leitoAtivo===null)return
    const leito=document.getElementById(`leito-${leitoAtivo}`)
    if(!leito)return
    // A borda do card CENTRAL segue exatamente o mesmo tópico que a barra
    // esquerda. Não depende de :focus-visible, que pode se perder na primeira
    // rolagem automática ao sair do Bundle.
    const central=localizarCardCentralP6(leito,leitoAtivo,topicoAtivo)
    if(!central)return
    central.dataset.p6TopicoCentralAtivo='true'
    return()=>{delete central.dataset.p6TopicoCentralAtivo}
  },[topicoAtivo,leitoAtivo])

  useLayoutEffect(()=>{
    if(!topicoAtivo||leitoAtivo===null)return
    const lateral=document.querySelector<HTMLElement>('aside[aria-label="Navegação dos tópicos"]')
    const item=lateral?.querySelector<HTMLElement>(`[data-p6-nav-topic="${topicoAtivo}"]`)
    if(!lateral||!item)return
    // Ao sair do Bundle, sua lista lateral recolhe e muda de altura.
    // Alinhe Especialistas após essa mudança, antes da pintura e no frame
    // seguinte, sem deslocar a rolagem principal do prontuário.
    const acompanhar=()=>{
      if(!lateral.isConnected||!item.isConnected||!item.getClientRects().length)return
      const area=lateral.getBoundingClientRect(),botao=item.getBoundingClientRect()
      const margem=8
      const dist=botao.top<area.top+margem?botao.top-area.top-margem:
        botao.bottom>area.bottom-margem?botao.bottom-area.bottom+margem:0
      if(dist)lateral.scrollTop+=dist
    }
    acompanhar()
    const frame=requestAnimationFrame(acompanhar)
    return()=>cancelAnimationFrame(frame)
  },[topicoAtivo,leitoAtivo])
  useEffect(()=>{
    if(navegador||leitoAtivo===null || !['navegacao','vertical'].includes(modoLeitos))return
    let frame=0
    const seguir=()=>{
      if(navegacaoPorSetasRef.current||Date.now()<pausarAcompanhamentoAte.current)return
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        if(navegacaoPorSetasRef.current||Date.now()<pausarAcompanhamentoAte.current || document.querySelector('[role="dialog"]'))return
        const leito=document.getElementById(`leito-${leitoAtivo}`)
        if(!leito)return
        const topo=leito.querySelector<HTMLElement>('[data-p6-cabecalho-leito]')?.getBoundingClientRect().bottom??0
        const titulos=alvosTecladoLeito(leito,null,false)
          .map(item=>({item,rect:item.getBoundingClientRect()}))
          .sort((a,b)=>a.rect.top-b.rect.top)
        const candidatos=titulos.filter(({rect})=>rect.top<window.innerHeight-55)
        if(!candidatos.length)return
        const emLeitura=candidatos.filter(({rect})=>rect.top<=topo+24).at(-1)??candidatos[0]
        const id=idTopicoLeito(emLeitura.item,leitoAtivo)
        if(id)setTopicoAtivo(id)
      })
    }
    const rolandoManualmente=(e:Event)=>{
      if(e.target instanceof Element && e.target.closest('aside, [role="dialog"]'))return
      navegacaoPorSetasRef.current=false
      pausarAcompanhamentoAte.current=0
      seguir()
    }
    window.addEventListener('scroll',seguir,{passive:true})
    window.addEventListener('wheel',rolandoManualmente,{passive:true})
    window.addEventListener('touchmove',rolandoManualmente,{passive:true})
    return()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll',seguir)
      window.removeEventListener('wheel',rolandoManualmente)
      window.removeEventListener('touchmove',rolandoManualmente)
    }
  },[leitoAtivo,modoLeitos,navegador])
  useEffect(()=>{
    if(!pesquisaTopicoAberta)return
    const nav=document.querySelector<HTMLElement>('[aria-label="Selecionar leito da pesquisa"]')
    const botao=nav?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if(nav&&botao)nav.scrollTo({left:Math.max(0,botao.offsetLeft-nav.offsetLeft-nav.clientWidth/2+botao.clientWidth/2),behavior:'smooth'})
  },[pesquisaTopicoAberta,leitoAtivo,leitoSelecionado])
  const [opcaoPesquisaPendente,setOpcaoPesquisaPendente]=useState<{numero:number;setor:string;id:string}|null>(null)
  useEffect(()=>{if(!opcaoPesquisaPendente||leitoAtivo!==opcaoPesquisaPendente.numero)return;if(setor===opcaoPesquisaPendente.setor)abrirOpcaoLeitoP6(opcaoPesquisaPendente.numero,setor,opcaoPesquisaPendente.id);setOpcaoPesquisaPendente(null)},[opcaoPesquisaPendente,leitoAtivo,setor])
  const abrirTopicoLateral=(id:string,subtopico?:'hda'|'exame'|'evolucao',focarTitulo=false,leitoAlvo?:number)=>{
    if(id.startsWith('bundle-')&&!bundleDisponivel)return
    setMobileLeitoView('topicos')
    const numero=leitoAlvo??leitoAtivo??leitoSelecionado??1
    if(opcaoDoTopicoP6(id)){
      window.dispatchEvent(new Event('uti:flush-evolucao-completa'))
      setLeitoAtivo(numero);setLeitoSelecionado(numero);setNavegador(false);setEvolucaoMobile(false)
      setOpcaoPesquisaPendente({numero,setor,id})
      return
    }
    if(bundleDisponivel&&id.startsWith('bundle-')){
      window.dispatchEvent(new Event('uti:flush-evolucao-completa'));window.dispatchEvent(new Event('uti:flush-condutas-resumo'))
      if(!resumoTelaMobile){selecionarResumo(numero);setNavegador(true);setDividirEvolucao(true)}else {setLeitoAtivo(numero);setNavegador(false)}
      setEvolucaoMobile(false);setPesquisaTopicoAberta(false);setPendenciasAberto(false);setResumoBundleLeito(numero)
      const secaoId=id==='bundle-atb'?'21':id==='bundle-hidratacao'?'hidratacao':id
      let tentativas=0
      const abrirEditor=()=>{const secao=document.querySelector<HTMLElement>('[data-bundle-resumo-secao="'+secaoId+'"]');const botao=secao?.querySelector<HTMLButtonElement>('button.p6-bundle-titulo-fechar');if(botao){botao.click();secao?.scrollIntoView({block:'nearest'});return}if(++tentativas<20)window.setTimeout(abrirEditor,50)}
      window.requestAnimationFrame(abrirEditor)
      return
    }
    if(leitoAtivo!==numero)setLeitoAtivo(numero)
    marcarTopicoVisual(id)
    window.setTimeout(()=>{
      const alvo=document.getElementById('leito-'+numero+'-topico-'+id) as HTMLDetailsElement|null
      if(!alvo)return
      const raiz=alvo.closest('.p6-topics-grid')
      raiz?.querySelectorAll<HTMLDetailsElement>('details[data-topico-leito][open]').forEach(outro=>{if(outro!==alvo&&!outro.contains(alvo))outro.open=false})
      const topicoPai=alvo.parentElement?.closest<HTMLDetailsElement>('details[data-topico-leito]')
      if(topicoPai)topicoPai.open=true
      alvo.open=true
      let destino:HTMLElement=alvo
      if(id==='21'){
        const atbAtual=Array.from(alvo.querySelectorAll<HTMLDetailsElement>('details')).find(item=>item.querySelector('summary')?.textContent?.trim().toLocaleLowerCase('pt-BR').startsWith('antibióticos atuais'))
        if(atbAtual){atbAtual.open=true;destino=atbAtual}
      }
      if(id==='18'&&subtopico){
        window.dispatchEvent(new CustomEvent('uti:abrir-prontuario-subtopico',{detail:{numero,aba:subtopico}}))
      }
      // A barra esquerda deve abrir o cartão verdadeiro no centro E levar a
      // visualização até ele (também quando estiver dentro de um grupo recolhido).
      pausarAcompanhamentoAte.current=Date.now()+1300
      window.requestAnimationFrame(()=>{
        window.setTimeout(()=>{
          if(!alvo.isConnected)return
          if(focarTitulo)alvo.querySelector<HTMLElement>(':scope > summary')?.focus({preventScroll:true})
          else destino.querySelector<HTMLElement>('input:not([type="hidden"]),select,textarea,button,[tabindex]:not([tabindex="-1"])')?.focus({preventScroll:true})
          posicionarNoLeito(destino,false)
        },170)
      })
    },80)
  }
  useEffect(()=>{
    const abrir=(evento:Event)=>abrirTopicoLateral('saps3',undefined,true,(evento as CustomEvent<number>).detail)
    window.addEventListener('uti:abrir-saps3',abrir)
    return ()=>window.removeEventListener('uti:abrir-saps3',abrir)
  })
  useEffect(()=>{
    const atualizar=()=>{
      setAlturaCabecalho(Math.ceil(((cabecalhoRef.current?.getBoundingClientRect().height??100)+alturaDiaria)/(escala/100)))
      setAlturaBarraLeitos(Math.ceil((barraLeitosRef.current?.getBoundingClientRect().height??0)/(escala/100)))
    }
    atualizar()
    const observador=new ResizeObserver(atualizar)
    if(cabecalhoRef.current)observador.observe(cabecalhoRef.current)
    if(barraLeitosRef.current)observador.observe(barraLeitosRef.current)
    window.addEventListener('resize',atualizar)
    return ()=>{observador.disconnect();window.removeEventListener('resize',atualizar)}
  },[modoLeitos,escala,alturaDiaria])
  const ativarNavegacao=()=>{
    setModoLeitos('navegacao')
    setTopicoAtivo('')
    localStorage.setItem('uti-painel:modo-leitos-v2','navegacao')
  }
  const irParaLeito = (n: number) => {
    if(!checkpointAntesDeSair(setor,resumoBundleLeito??leitoSelecionado??leitoAtivo))return
    setResumoBundleLeito(null)
    window.dispatchEvent(new Event('uti:flush-evolucao-completa'));window.dispatchEvent(new Event('uti:flush-condutas-resumo'))
    const mesmoLeito = leitoAtivo === n
    setLeitoAtivo(n)
    setLeitoSelecionado(n)
    setIniciaisAtivas(estadosLeitos[n]?.iniciais ?? loadLeito(n,setor)?.data?.iniciais ?? '')
    setNavegador(false)
    // O clique no número/atalho abre somente o leito, sem abrir tópico.
    if (mesmoLeito || modoLeitos==='horizontal') requestAnimationFrame(()=>deslizarPara(n))
  }

  const mostrarPaineisLeito=leitoAtivo!==null&&(modoLeitos==='navegacao'||modoLeitos==='vertical')
  useEffect(()=>{
    // Measure visible fixed controls in screen pixels, then undo the app zoom.
    // Both sidebars end above these controls, even when the central bed is short.
    const controles=Array.from(document.querySelectorAll<HTMLElement>('.p6-atalhos-desktop,nav[aria-label="Atalhos dos leitos"],nav[aria-label="Ações rápidas do leito"],[data-p6-ajuda-navegacao]'))
    const atualizar=()=>{
      const limite=window.visualViewport?window.visualViewport.offsetTop+window.visualViewport.height:window.innerHeight
      const topos=controles.map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0&&r.top<limite).map(r=>r.top)
      const ocupado=topos.length?Math.max(0,window.innerHeight-Math.min(...topos)):0
      setReservaRodape(Math.ceil((ocupado+8)/(escala/100)))
    }
    atualizar()
    const observador=new ResizeObserver(atualizar)
    controles.forEach(el=>observador.observe(el))
    window.addEventListener('resize',atualizar)
    window.visualViewport?.addEventListener('resize',atualizar)
    return ()=>{observador.disconnect();window.removeEventListener('resize',atualizar);window.visualViewport?.removeEventListener('resize',atualizar)}
  },[escala,atalhosMoveis.length,modoLeitos])
  useEffect(()=>{
    if(navegador||!mostrarPaineisLeito)return
    const paineis=document.querySelectorAll<HTMLElement>('[data-p6-resumo-lateral]')
    const atalhos=document.querySelectorAll<HTMLElement>(
      'nav[aria-label="Atalhos dos leitos"],nav[aria-label="Ações rápidas do leito"],.p6-atalhos-desktop'
    )
    const viewport=window.visualViewport
    let quadro=0
    const medir=()=>{
      quadro=0
      const fimViewport=viewport?viewport.offsetTop+viewport.height:window.innerHeight
      const inicioViewport=viewport?.offsetTop??0
      const posicoes=Array.from(atalhos,atalho=>atalho.getBoundingClientRect())
        .filter(r=>r.width>0&&r.height>0&&r.top<fimViewport&&r.bottom>inicioViewport)
      const limite=Math.min(fimViewport,...posicoes.map(r=>r.top))
      paineis.forEach(painel=>{
        const {top,width}=painel.getBoundingClientRect()
        if(!width)return
        const altura=Math.max(0,(limite-top-6)/(escala/100))
        painel.style.setProperty('--p6-altura-resumo-lateral',`${Math.floor(altura)}px`)
      })
    }
    const agendar=()=>{if(!quadro)quadro=requestAnimationFrame(medir)}
    const observer=new ResizeObserver(agendar)
    atalhos.forEach(atalho=>observer.observe(atalho))
    if(cabecalhoRef.current)observer.observe(cabecalhoRef.current)
    if(barraLeitosRef.current)observer.observe(barraLeitosRef.current)
    window.addEventListener('scroll',agendar,{passive:true})
    window.addEventListener('resize',agendar)
    viewport?.addEventListener('scroll',agendar)
    viewport?.addEventListener('resize',agendar)
    agendar()
    return ()=>{
      observer.disconnect()
      if(quadro)cancelAnimationFrame(quadro)
      window.removeEventListener('scroll',agendar)
      window.removeEventListener('resize',agendar)
      viewport?.removeEventListener('scroll',agendar)
      viewport?.removeEventListener('resize',agendar)
    }
  },[mostrarPaineisLeito,leitoAtivo,mobileLeitoView,escala,atalhosMoveis.length,modoLeitos,alturaCabecalho,alturaBarraLeitos,navegador])
  // Reuse the clinical summary tree during local editor changes.
  const problemasAutomaticosResumo=useMemo(()=>navegador&&resumo?computeAutoProblems(resumo):{},[navegador,resumo])
  const conteudoResumoEstavel=useMemo(()=>navegador?(leitoSelecionado && resumo ? <div className="p6-resumo-sections space-y-1.5" data-p6-zoom-resumo={escalaResumo} style={{zoom:escalaResumo/100,'--p6-resumo-escala':1,'--p6-resumo-fonte':'18px','--p6-resumo-conteudo-fonte':'14px','--p6-resumo-titulo':'21px','--p6-resumo-espaco':'9px','--p6-resumo-padding':'8px','--p6-resumo-titulo-card':'16px','--p6-resumo-identidade-titulo':'15px','--p6-resumo-secao-titulo':'13px','--p6-resumo-rx-fonte':'16px','--p6-shortcut-font':'14px','--p6-shortcut-title':'16px'} as CSSProperties}>
              <ResumoLeitosEquilibradoP6 fixosEsquerda={[
<div className="p6-resumo-card p6-resumo-sinais-card rounded-md border border-border/70 bg-muted/20 p-2 lg:p-4"><button type="button" aria-label="Editar sinais vitais no resumo" className="p6-resumo-editar" disabled={somenteLeitura} onClick={()=>{if(leitoSelecionado)window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'7',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}>Editar</button><div className="p6-resumo-sinais-cabecalho"><b className="text-[11px] lg:text-sm uppercase text-primary">Sinais vitais</b><div className="mt-1 pr-10"><button type="button" disabled={somenteLeitura} aria-pressed={controlesSemAlteracoesAtivo(resumo,hoje)} onClick={()=>{if(!leitoSelecionado)return;const identidade=identidadeCondutas(leitoSelecionado,setor,resumo);setResumo(alternarControlesSemAlteracoes(resumo,hoje));window.dispatchEvent(new CustomEvent('uti:controles-sem-alteracoes',{detail:{numero:leitoSelecionado,setor,identidade}}))}} className={'min-h-9 rounded-md border px-2 py-1 text-[10px] font-bold lg:text-xs '+(controlesSemAlteracoesAtivo(resumo,hoje)?'border-emerald-700 bg-emerald-600 text-white':'border-border bg-card text-primary')}>Sem alterações?</button></div></div><SinaisVitaisResumo s={resumo} pediatria={setor==='Pediatria'} setor={setor}/><div className="p6-resumo-sinais-foto"><FotoSinaisVitaisResumo key={`${setor}-${leitoSelecionado}`} s={resumo} numero={leitoSelecionado} setor={setor}/></div></div>,
setor==='Enfermaria'&&<section className="p6-resumo-card rounded-md border border-border/70 bg-muted/20 p-2 lg:p-4" aria-label="Funções de eliminações"><button type="button" className="p6-resumo-editar" disabled={somenteLeitura} aria-label="Editar funções de eliminações no resumo" onClick={()=>{if(leitoSelecionado)window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'7',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}>Editar</button><b className="text-[11px] lg:text-sm uppercase text-primary">Funções de eliminações</b><FuncoesEliminacoesP6 s={resumo} resumo somenteLeitura={somenteLeitura} onChange={alteracao=>{if(!leitoSelecionado||somenteLeitura)return;const identidade=identidadeCondutas(leitoSelecionado,setor,resumo);setResumo(atual=>atual&&leitoSelecionadoRef.current===leitoSelecionado&&identidadeCondutas(leitoSelecionado,setor,atual)===identidade?alterarEliminacoesP6(atual,alteracao):atual);window.dispatchEvent(new CustomEvent('uti:funcoes-eliminacoes',{detail:{numero:leitoSelecionado,setor,identidade,alteracao}}))}}/></section>,
<div className="p6-resumo-card p6-resumo-laboratorio-card rounded-md border border-border/70 bg-muted/20 p-2 lg:p-4"><div className="p6-resumo-laboratorio-topo"><div className="p6-laboratorio-cabecalho inline-flex max-w-full flex-wrap items-baseline gap-x-2 text-[10px] lg:text-sm"><span className="p6-lab-titulo-data"><b className="uppercase text-primary">Laboratório</b>{ultimaDataLaboratorioResumoLeitosP6(resumo)&&<span data-p6-resumo-data="laboratorio" className="font-bold text-black dark:text-white">{ultimaDataLaboratorioResumoLeitosP6(resumo)}</span>}</span><span className="p6-laboratorio-comparativo text-muted-foreground" title="Setas comparam cada resultado ao exame anterior disponível">↑ ↓ Comparativo com o anterior</span></div><button type="button" aria-label="Editar laboratório no resumo" className="p6-resumo-editar" disabled={somenteLeitura} onClick={()=>{if(leitoSelecionado)window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'8',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}>Editar</button></div><div className="p6-resumo-labs mt-1 flex flex-wrap gap-x-0.5 gap-y-0.5 text-[11px] lg:text-sm">{LAB_FIELDS.filter(([key])=>!['vcm','hcm','chcm','rdw','vpm','pdw','hemacias','neutrofilos','linfocitos','monocitos','eosinofilos','basofilos','bastonetes','reticulocitos'].includes(key)&&(resumo.labHistory?.length?resumo.labHistory.slice().sort((a,b)=>b.date.localeCompare(a.date))[0].values:currentLab(resumo))[key]).map(([key,label])=>{const history=(resumo.labHistory||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));const latest=history[0];const values=latest?.values||currentLab(resumo);const trend=latest?labTrend(values[key]||'',previousLab(history,latest.date,key)):null;return <span key={key} className="inline-flex items-center gap-0.5 border-r border-border/60 pr-1 last:border-0 last:pr-0">{key==='sorologias'?values[key]:`${label} ${values[key]}`} <b className={trend==='up'?'ml-0.5 text-xs font-semibold leading-none text-emerald-600 dark:text-emerald-400':trend==='down'?'ml-0.5 text-xs font-semibold leading-none text-red-600 dark:text-red-400':'ml-0.5 text-xs font-medium leading-none text-muted-foreground'} aria-label={trend==='up'?'Aumentou':trend==='down'?'Diminuiu':trend==='same'?'Estável':'Sem comparação'}>{trend==='up'?'▲':trend==='down'?'▼':trend==='same'?'→':''}</b></span>})}</div><ClearanceResumoP6 key={identidadeCondutas(leitoSelecionado,setor,resumo)} s={resumo} numero={leitoSelecionado} setor={setor} somenteLeitura={somenteLeitura} onLaboratorio={()=>window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'8',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}/><ResumoGasometria s={resumo} className="mt-2 rounded border p-1"/></div>,
<ResumoSuportes s={resumo} compacto somenteLeitura={somenteLeitura} onEditar={()=>{if(leitoSelecionado)window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'suportes',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}/>
]} moveis={[
<RegistrosResumo s={resumo} setor={setor} hoje={hoje} tipo="imagens" titulo="Exames de imagem" somenteLeitura={somenteLeitura} onEditar={()=>{if(leitoSelecionado)window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'17',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}/>,
<RegistrosResumo s={resumo} setor={setor} hoje={hoje} tipo="especialistas" titulo="Avaliação de especialistas" somenteLeitura={somenteLeitura} onEditar={()=>{if(leitoSelecionado)window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'11',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}/>,
<RegistrosResumo s={resumo} setor={setor} hoje={hoje} tipo="culturas" titulo="Culturas" somenteLeitura={somenteLeitura} onEditar={()=>{if(leitoSelecionado)window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'culturas',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}/>
]} fixosDireita={[
<div className="p6-resumo-card rounded-md border border-border/70 bg-muted/20 p-2 lg:p-4"><button type="button" aria-label="Editar pendências ativas no resumo" className="p6-resumo-editar" disabled={somenteLeitura} onClick={()=>{if(leitoSelecionado)window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'13',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}>Editar</button><b className="text-[10px] lg:text-sm uppercase text-primary">Pendências ativas</b><div data-p6-resumo-texto-final className="mt-1 text-[10px] lg:text-sm leading-[1.35] lg:leading-relaxed">{(()=>{const p=pendenciasVisiveisP6(resumo).map(x=>[x.nome,x.detalhe].filter(Boolean).join(' — '));return p.length?p.join(' • '):'Sem pendências ativas'})()}</div></div>,
setorTemPrescricaoP6(setor)&&<div className="p6-resumo-card rounded-md border border-border/70 bg-muted/20 p-2 lg:p-4"><button type="button" aria-label="Editar prescrição no resumo" className="p6-resumo-editar" disabled={somenteLeitura} onClick={()=>{if(leitoSelecionado)window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'10',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}>Editar</button>
                  <div className="inline-flex max-w-full flex-wrap items-baseline gap-x-2 text-[10px] lg:text-sm"><b className="uppercase text-primary">Prescrição — resumo</b>{ultimaDataPrescricaoResumoLeitosP6(resumo)&&<span data-p6-resumo-data="prescricao" className="font-bold text-black dark:text-white">{ultimaDataPrescricaoResumoLeitosP6(resumo)}</span>}</div>
                  {resumo.lamgSim&&!resumo.lamgTxt?.trim()&&<p className="mt-1 text-[10px] lg:text-sm text-amber-700 dark:text-amber-300">LAMG em uso — selecione o medicamento em Profilaxias.</p>}<div data-p6-resumo-texto-final className="p6-resumo-rx mt-1 flex flex-col"><LinhasPrescricaoResumoLeitosP6 s={resumo} hoje={hoje} onRenal={setAntibioticoRenalSelecionado}/></div>
                </div>,
<div className="p6-resumo-card rounded-md border border-border/70 bg-muted/20 p-2 lg:p-4"><button type="button" aria-label="Editar problemas ativos no resumo" className="p6-resumo-editar" disabled={somenteLeitura} onClick={()=>{if(leitoSelecionado)window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico:'12',escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}>Editar</button>
                  <b className="text-[10px] lg:text-sm uppercase text-primary">Problemas ativos</b>
                  <div data-p6-resumo-texto-final className="p6-resumo-problems mt-1 space-y-0.5 text-xs lg:text-sm">
                   {problemasAtivosP6(resumo,setor).map(p=><label key={p.chave} className="flex items-start gap-2"><input type="checkbox" disabled={somenteLeitura} checked={p.manejado} onChange={e=>{if(!leitoSelecionado)return;const valor=e.target.checked;setResumo(marcarProblemaManejadoP6(resumo,p,valor));window.dispatchEvent(new CustomEvent('uti:problema-manejado',{detail:{numero:leitoSelecionado,setor,identidade:identidadeCondutas(leitoSelecionado,setor,resumo),id:p.id,chave:p.chave,valor}}))}}/><span className={p.manejado?'line-through opacity-60':''}>{p.nome}</span></label>)}

                  </div>
                </div>
]}/>
            </div> : <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Selecione um leito pelos números abaixo.</div>):null,[navegador,resumo,leitoSelecionado,setor,escalaResumo,somenteLeitura,hoje,problemasAutomaticosResumo])
  const estiloShell={paddingTop:alturaDiaria/(escala/100),zoom:`${escala}%`,'--p6-interface-escala':escala/100,'--p6-aside-bottom':`${reservaRodape}px`,'--p6-effective-height':`${10000/escala}dvh`,'--p6-aside-top':`${alturaCabecalho+alturaBarraLeitos+8}px`} as CSSProperties
  return (
    <div className={`p6-nextpep-shell min-h-dvh bg-background ${setor==='Enfermaria'?'p6-enfermaria-view':''} ${setor==='Pediatria'?'p6-pediatria-view':''} ${paleta==='azul'?'p6-classic-blue':''}`} style={estiloShell} data-p6-resumo-aberto={navegador&&popupMounted?'true':undefined} data-p6-diaria-aberta={alturaDiaria>0}>
      <AvisosAberturaP6 setor={setor} profissional={profissional} onSelecionar={alterarSetor} disponiveis={preferenciaSetores?.disponiveis}/><FotosResumoPersistentes setor={setor} leito={leitoSelecionado??leitoAtivo}/>
      <EvolucaoDiariaPainel leitoAtual={navegador?leitoSelecionado:leitoAtivo} onSelecionarLeito={irParaLeito} hospital={hospital} profissional={profissional} setor={setor} estados={estadosLeitos} hoje={hoje} premium={premium} somenteLeitura={somenteLeitura} onAltura={setAlturaDiaria}/>
      <ConfirmacaoPlantaoP6 profissional={profissional} somenteLeitura={somenteLeitura} onConfirmar={nome=>setProfissional(rotuloProfissionalDaSessaoP6(nome))} onSair={()=>void sair()}/>
      <style>{`

          .p6-grupos-mobile details[data-posicao-topico]{order:var(--posicao-topico)}
          .p6-grupos-mobile details[data-faixa-topico="true"]{background-color:rgb(100 116 139 / .09)}
          @media (max-width:1023px){
            .p6-cabecalho-compacto{min-height:48px!important;align-items:center!important;padding-block:.5rem!important}
            .p6-topics-grid.p6-grupos-mobile{grid-template-columns:minmax(0,1fr)!important}
          }
            .p6-grupo-card{display:block;order:var(--posicao-topico)}
            .p6-grupos-mobile > details[id$="-topico-1"]{order:-30}
            .p6-grupos-mobile > details[id$="-topico-18"]{order:-20}
            .p6-grupos-mobile > .p6-grupo-card[data-grupo-card="suporte"]{order:-10}
            .p6-grupos-mobile > .p6-grupo-card[data-grupo-card="exames"]{order:0}

            .p6-grupos-mobile{overflow-anchor:none}
            .p6-grupos-mobile > details[data-topico-leito],.p6-grupos-mobile > .p6-grupo-card{scroll-margin-top:10rem}
            .p6-grupos-mobile > details[data-topico-leito],.p6-grupos-mobile > .p6-grupo-card{background:#fff;color:#172554;border-color:#bfdbfe}
            .p6-grupos-mobile > details[data-faixa-topico="true"]{background:#eff6ff;color:#172554}
            .p6-grupos-mobile > details[data-topico-leito] > summary{display:flex;align-items:center;gap:.5rem;font-size:calc(1rem * var(--p6-fator-fonte, 1));font-weight:600;color:inherit}
            .p6-grupos-mobile > details[data-topico-leito] > summary > .p6-topic-topline{flex:1;min-width:0}
            .p6-grupos-mobile > details[data-topico-leito] > summary:after{content:'';width:.55rem;height:.55rem;flex:none;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);transition:transform .2s}
            .p6-grupos-mobile > details[data-topico-leito][open] > summary:after{transform:rotate(225deg)}
            .p6-grupos-mobile > .p6-grupo-card > .p6-grupo-cabecalho{font-size:calc(1rem * var(--p6-fator-fonte, 1));font-weight:600;color:inherit}
            .p6-grupos-mobile > .p6-grupo-card > .p6-grupo-cabecalho .p6-card-seta{transition:transform .2s}
            .p6-grupo-subtopicos > details > summary > .p6-subtopico-seta{display:none}
            .dark .p6-grupos-mobile > details[data-topico-leito],.dark .p6-grupos-mobile > .p6-grupo-card{background:#172554;color:#eff6ff;border-color:#3b82f6}
            .dark .p6-grupos-mobile > details[data-faixa-topico="true"],.dark .p6-grupos-mobile > .p6-grupo-card[data-grupo-card="exames"],.dark .p6-grupos-mobile > .p6-grupo-card[data-grupo-card="plano"]{background:#1e3a8a;color:#fff;border-color:#60a5fa}
            .p6-grupos-mobile > .p6-grupo-card > .p6-grupo-cabecalho .p6-topic-label,
            .p6-grupos-mobile .p6-grupo-subtopicos > details > summary .p6-topic-label{font-size:calc(1.12rem * var(--p6-fator-fonte, 1))!important;font-weight:600!important}
            .p6-grupos-mobile > details[data-topico-leito][open] > summary{color:inherit!important;background:transparent!important}
            .p6-grupos-mobile > details[data-topico-leito][open] > summary .p6-topic-label{color:inherit!important}
            .p6-grupo-cabecalho{display:flex;align-items:center;gap:.5rem}
            .p6-grupos-mobile > details[data-topico-leito] > summary,
            .p6-grupos-mobile > .p6-grupo-card > .p6-grupo-cabecalho{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:.5rem!important;text-align:left!important;min-height:2.7rem!important;padding:.6rem!important}
            .p6-grupos-mobile > details[data-topico-leito] > summary > .p6-topic-topline,
            .p6-grupos-mobile > .p6-grupo-card > .p6-grupo-cabecalho > .p6-topic-topline{display:flex!important;align-items:center!important;justify-content:flex-start!important;flex:1!important;min-width:0!important;text-align:left!important;margin:0!important}
            .p6-grupos-mobile > details[data-topico-leito] > summary .p6-topic-label,
            .p6-grupos-mobile > .p6-grupo-card > .p6-grupo-cabecalho .p6-topic-label{font-size:calc(1.12rem * var(--p6-fator-fonte, 1))!important;font-weight:600!important;text-align:left!important;justify-content:flex-start!important;margin-inline:0!important}
            .p6-grupos-mobile > details[data-topico-leito] > summary .p6-topic-number{font-size:calc(.75rem * var(--p6-fator-fonte, 1))!important;min-width:1.75rem;margin-right:.5rem;padding:.125rem .375rem;border-radius:.25rem;background:rgb(59 130 246 / .1)}

            .p6-grupo-cabecalho > .p6-topic-topline{flex:1;min-width:0}
            .p6-grupos-mobile :is(details[data-topico-leito] > summary,.p6-grupo-cabecalho) .p6-topic-label{font-size:calc(1rem * var(--p6-fator-fonte, 1))!important;font-weight:500!important;letter-spacing:normal!important;text-transform:uppercase!important}
            .p6-grupos-mobile :is(details[data-topico-leito] > summary,.p6-grupo-cabecalho) .p6-topic-topline > svg{width:1rem;height:1rem;color:var(--primary)!important}
            .p6-grupos-mobile details[data-topico-leito] > summary .p6-topic-topline > svg[stroke]{stroke:currentColor}
            .p6-grupos-mobile :is(details[data-topico-leito] > summary,.p6-grupo-cabecalho) .p6-topic-topline > span:first-child:not(.p6-topic-label):not(.p6-topic-alert-slot){display:none!important}
            .p6-grupos-mobile details[data-topico-leito] > summary .p6-topic-label > .inline-flex{display:none}
            .p6-grupos-mobile details[data-topico-leito]:not([id$='-topico-1']):not([id$='-topico-16']):not([id$='-topico-20'])[open] > summary .p6-topic-topline{background:none!important;border:0!important;box-shadow:none!important;outline:0}
            .p6-grupos-mobile details[data-topico-leito]:not([id$='-topico-1']):not([id$='-topico-16']):not([id$='-topico-20'])[open] > summary .p6-topic-label{background:none!important;box-shadow:none!important}
            .p6-grupo-subtopicos > details > summary .p6-topic-topline{justify-content:var(--p6-subcard-justify,center)!important;text-align:var(--p6-subcard-align,center)!important}
            .p6-grupos-mobile details[data-topico-leito]:not([id$='-topico-1']):not([id$='-topico-16']):not([id$='-topico-20']) > :not(summary) details:not([data-topico-leito]) > summary{position:relative;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.35rem;text-align:center;padding:.625rem 1rem;min-height:3rem;border:1px solid #93c5fd;border-radius:.5rem;background:#e0f2fe!important;color:#082f49!important;font-size:calc(.95rem * var(--p6-fator-fonte, 1))!important;font-weight:600!important;list-style:none}
            .p6-grupos-mobile details[data-topico-leito]:not([id$='-topico-1']):not([id$='-topico-16']):not([id$='-topico-20']) > :not(summary) details:not([data-topico-leito]) > summary::-webkit-details-marker{display:none}
            .p6-grupos-mobile details[data-topico-leito]:not([id$='-topico-1']):not([id$='-topico-16']):not([id$='-topico-20']) > :not(summary) details:not([data-topico-leito]) > summary::after{content:'';margin-left:.4rem;width:.45rem;height:.45rem;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}
            .p6-grupos-mobile details[data-topico-leito]:not([id$='-topico-1']):not([id$='-topico-16']):not([id$='-topico-20']) > :not(summary) details:not([data-topico-leito])[open] > summary::after{transform:rotate(225deg)}
            .p6-grupo-subtopicos{display:none}
            .p6-grupo-card[data-expandido="true"] > .p6-grupo-subtopicos,
            .p6-grupo-card:has(> .p6-grupo-subtopicos > details[open]) > .p6-grupo-subtopicos{display:grid;gap:.5rem;padding:0 .5rem .5rem}
            .p6-grupo-subtopicos > details{order:0!important;background:transparent;border:0}
            .p6-grupo-subtopicos > details > summary{display:flex;align-items:center;min-height:3rem;gap:.75rem;padding:.625rem .875rem;border:1px solid #7dd3fc;border-radius:.5rem;background:#e0f2fe;color:#082f49;font-size:calc(1rem * var(--p6-fator-fonte, 1));font-weight:600;letter-spacing:normal;text-transform:uppercase;cursor:pointer;list-style:none}
            .p6-grupo-subtopicos > details:nth-child(3n+2) > summary{border-color:#93c5fd;background:#dbeafe;color:#172554}
            .p6-grupo-subtopicos > details:nth-child(3n) > summary{border-color:#a5b4fc;background:#e0e7ff;color:#1e1b4b}
            .p6-grupo-subtopicos > details[open] > summary{border-color:#0284c7!important;background:#e0f2fe!important;color:#082f49!important}
            .p6-grupo-subtopicos > details:nth-child(3n+2)[open] > summary{border-color:#2563eb!important;background:#dbeafe!important;color:#172554!important}
            .p6-grupo-subtopicos > details:nth-child(3n)[open] > summary{border-color:#6366f1!important;background:#e0e7ff!important;color:#1e1b4b!important}
            .dark .p6-grupo-subtopicos > details:not([open]) > summary{border-color:#075985;background:#082f49;color:#e0f2fe}
            .dark .p6-grupo-subtopicos > details:nth-child(3n+2):not([open]) > summary{border-color:#1e40af;background:#172554;color:#dbeafe}
            .dark .p6-grupo-subtopicos > details:nth-child(3n):not([open]) > summary{border-color:#3730a3;background:#1e1b4b;color:#e0e7ff}
            .p6-grupo-subtopicos > details > summary::-webkit-details-marker{display:none}
            .p6-grupo-subtopicos > details > summary > .p6-topic-topline{display:flex;flex:1;min-width:0;align-items:center}
            .p6-grupo-subtopicos > details > summary > .p6-topic-topline > span:first-child:not(.p6-topic-label){display:none}
            .p6-grupo-subtopicos > details > summary svg:not(.p6-subtopico-seta){color:inherit!important}
            .p6-grupo-subtopicos > details[open] > summary > .p6-subtopico-seta{transform:rotate(180deg)}
            .p6-grupo-subtopicos > details[open] > summary svg,.p6-grupo-subtopicos > details[open] > summary .p6-topic-label{color:inherit!important}
            .p6-grupo-subtopicos > details[open] > summary svg,.p6-grupo-subtopicos > details[open] > summary .p6-topic-label{color:inherit!important}
            .p6-grupo-subtopicos > details[open] > :not(summary){margin-top:.5rem}


            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile > :is(details[data-topico-leito],.p6-grupo-card)[data-tom-card]{width:100%;min-width:0;border:1px solid #bfdbfe!important;border-radius:1rem!important;background:var(--p6-card-fundo)!important;color:var(--p6-card-texto)!important;box-shadow:none!important}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile > :is(details[data-topico-leito],.p6-grupo-card)[data-tom-card][data-tom-card="azul"]{--p6-card-fundo:#eff6ff;--p6-card-texto:#172554}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile > :is(details[data-topico-leito],.p6-grupo-card)[data-tom-card][data-tom-card="branco"]{--p6-card-fundo:#fff;--p6-card-texto:#172554}
            .dark .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile > :is(details[data-topico-leito],.p6-grupo-card)[data-tom-card][data-tom-card="azul"]{--p6-card-fundo:#1e3a5f;--p6-card-texto:#eff6ff}
            .dark .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile > :is(details[data-topico-leito],.p6-grupo-card)[data-tom-card][data-tom-card="branco"]{--p6-card-fundo:#172554;--p6-card-texto:#eff6ff}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile > :is(details[data-topico-leito],.p6-grupo-card)[data-tom-card] > :is(summary,.p6-grupo-cabecalho){background:transparent!important;border:0!important;box-shadow:none!important;color:inherit!important;padding:.6rem 1rem!important;min-height:2.7rem!important}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile > :is(details[data-topico-leito],.p6-grupo-card)[data-tom-card] > :is(summary,.p6-grupo-cabecalho) :is(.p6-topic-topline,.p6-topic-label){background:transparent!important;border:0!important;outline:0!important;box-shadow:none!important;color:inherit!important}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile > :is(details[data-topico-leito],.p6-grupo-card)[data-tom-card] > :is(summary,.p6-grupo-cabecalho) .p6-topic-topline{justify-content:flex-start!important;text-align:left!important;padding:0!important;gap:.4rem}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile > :is(details[data-topico-leito],.p6-grupo-card)[data-tom-card] > :is(summary,.p6-grupo-cabecalho) .p6-topic-label{font-size:calc(1.16rem * var(--p6-fator-fonte, 1))!important;font-weight:700!important;font-style:italic!important;letter-spacing:normal!important}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario){display:flex!important;flex-wrap:wrap;align-items:center!important;justify-content:var(--p6-subcard-justify,center)!important;text-align:var(--p6-subcard-align,center)!important;position:relative;gap:.4rem!important;min-height:var(--p6-subcard-altura,2.5rem)!important;padding:var(--p6-subcard-espaco,.4rem) 1.75rem!important;border:1px solid #8dbbeb!important;border-radius:.5rem!important;background:var(--p6-sub-fundo,#d9edff)!important;color:var(--p6-sub-texto,#172554)!important;font-family:inherit!important;font-size:var(--p6-sub-size,calc(.95rem * var(--p6-fator-fonte, 1)))!important;font-weight:var(--p6-sub-weight,600)!important;font-style:normal!important;letter-spacing:normal!important;text-transform:uppercase!important}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario) :is(.p6-subtopico-icone,.p6-vital-icon,.p6-topic-topline) svg,
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario) :is(svg.p6-subtopico-icone,button.p6-subtopico-prontuario > svg:first-child),
            .p6-grupos-mobile button.p6-subtopico-prontuario > svg:first-child{color:var(--p6-sub-icon,#000)!important;stroke-width:2}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario):not(:has(svg))::before{border-color:var(--p6-sub-icon,#000)}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario) .p6-subtopico-icone{position:relative;inset:auto;width:.95rem;height:.95rem;flex:none;color:inherit;pointer-events:none}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario):not(:has(svg))::before{content:'';flex:none;width:.45rem;height:.45rem;border:1.5px solid currentColor;border-radius:.15rem}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario) :is(.p6-vital-value,.p6-topic-label > span){font-size:inherit!important;font-weight:inherit!important}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario).p6-item-escore{min-height:2.15rem!important;padding-block:.25rem!important}
            .p6-grupos-mobile :is(details[data-topico-leito][open] > summary, .p6-grupo-card[data-expandido="true"] > .p6-grupo-cabecalho){outline:1px solid rgb(59 130 246 / .36);outline-offset:-2px}
            .p6-grupos-mobile .p6-grupo-subtopicos > details > summary{border-color:#93c5fd!important;background:#e0f2fe!important}
            .p6-grupos-mobile :is(.p6-card-retrair,.p6-grupo-retrair){display:block;width:calc(100% - 1rem);margin:.5rem;font-size:calc(.8rem * var(--p6-fator-fonte, 1));padding:.35rem .6rem;border:1px solid #bfdbfe;border-radius:.4rem;background:#eff6ff;color:#1e3a8a}
            .p6-grupos-mobile :is(.p6-lista-escores,.p6-lista-escores button,.p6-lista-escores label,.p6-lista-escores input){font-size:calc(.85rem * var(--p6-fator-fonte, 1))!important}
            .p6-grupos-mobile .p6-lista-escores details:has(> .p6-item-escore){border:0;padding:0}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario) :is(.p6-topic-topline,.p6-topic-label,.p6-vital-title){justify-content:var(--p6-subcard-justify,center)!important;text-align:var(--p6-subcard-align,center)!important;background:transparent!important;border:0!important;box-shadow:none!important;color:inherit!important;font-size:inherit!important;font-weight:inherit!important}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario) .p6-vital-value{flex-basis:100%;font-weight:400}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario) > .p6-vital-chevron{display:none}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario)::after{position:absolute;right:.75rem}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario) > span.flex-1{flex:0 1 auto}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-grupo-subtopicos > details > summary, details[data-topico-leito]:not([id$="-topico-1"]):not([id$="-topico-16"]):not([id$="-topico-20"]) > :not(summary) details:not([data-topico-leito]) > summary, button.p6-subtopico-prontuario) > svg:last-child:not(.p6-subtopico-icone){position:absolute;right:.75rem}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-lower-controls,.p6-vital-controls){grid-template-columns:minmax(0,1fr)!important}
            .p6-nextpep-shell .p6-topics-grid.p6-grupos-mobile :is(.p6-vital-card,.p6-lower-controls > details){border:0!important;background:transparent!important;box-shadow:none!important}
        .p6-nextpep-shell .p6-lateral-rolavel{position:sticky;top:var(--p6-aside-top)!important;height:max(0px,calc(var(--p6-effective-height) - var(--p6-aside-top) - var(--p6-aside-bottom,160px)))!important;max-height:max(0px,calc(var(--p6-effective-height) - var(--p6-aside-top) - var(--p6-aside-bottom,160px)))!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior-y:contain;scrollbar-gutter:stable;scroll-padding-block:8px;-webkit-overflow-scrolling:touch}
        .p6-nextpep-shell .p6-lateral-rolavel[data-p6-resumo-lateral]{height:var(--p6-altura-resumo-lateral,max(0px,calc(var(--p6-effective-height) - var(--p6-aside-top) - var(--p6-aside-bottom))))!important;max-height:var(--p6-altura-resumo-lateral,none)!important}
        .p6-nextpep-shell .p6-lateral-rolavel>section{flex:0 0 auto!important;min-height:max-content!important}
        .p6-nextpep-shell .p6-lateral-rolavel>section .grid{flex:0 0 auto!important;min-height:auto!important;grid-auto-rows:auto!important}
        .p6-nextpep-shell .p6-lateral-rolavel>section p{flex:0 0 auto!important;min-height:auto!important;overflow:visible!important}`}</style>
      <header ref={cabecalhoRef} className="p6-header sticky top-0 z-40 w-full overflow-hidden text-white shadow-lg">
        <div className="mx-auto w-full max-w-none px-2 py-0.5 sm:px-3 sm:py-2.5 lg:px-4">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-white/20 bg-white/10 text-emerald-100 sm:size-10 sm:rounded-lg"><Activity className="size-4 sm:size-6" aria-hidden="true" /></span>
              <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-widest text-emerald-100 sm:text-[10px]">{nomeSetorP6(setor).toLocaleUpperCase('pt-BR')} · P6</p>{hospital.trim()&&<h1 title={hospital} className="truncate text-sm font-bold leading-tight sm:text-xl">{hospital.trim()}</h1>}<p className="truncate text-[9px] font-semibold leading-tight sm:hidden">{somenteLeitura?"Somente visualização":profissional.trim()||"Profissional não informado"}</p><p className="truncate text-[10px] leading-tight sm:hidden">{plantao.data?plantao.data.split("-").reverse().join("/"):"—"} · {plantao.turno||"—"} · {relogioLocal||"—"}</p><p className="mt-0.5 hidden text-[11px] text-emerald-50/85 sm:block">Informações do plantão em um só lugar.</p></div>
            </div>
            <div className="hidden min-w-0 flex-1 items-center justify-center gap-2 px-1 sm:flex">
              <label htmlFor="p6-setor-cabecalho" className="shrink-0 text-[10px] font-extrabold uppercase tracking-wide text-white/90">Setor</label>
              <select id="p6-setor-cabecalho" aria-label="Selecionar setor e seus leitos" value={setor} onChange={e=>alterarSetor(e.target.value)} className="h-8 min-w-[145px] max-w-[230px] rounded-md border border-white/60 bg-[#073b3b] px-2 text-xs font-extrabold text-white">
                {setorVisivel('UTI')&&<option value="UTI">UTI — 10 leitos</option>}
                {gruposVisiveis.length>0&&<optgroup label="UTI 2 · 40 leitos">{gruposVisiveis.map(grupo=><option key={grupo.setor} value={grupo.setor}>{grupo.rotulo} — 10 leitos</option>)}</optgroup>}
                {setorVisivel('UTI 2')&&<option value="UTI 2">UTI 2</option>}
                {setorVisivel('Sala Vermelha')&&<option value="Sala Vermelha">Sala Vermelha — 10 leitos</option>}
                {setorVisivel('Sala Amarela')&&<option value="Sala Amarela">Sala Amarela — 10 leitos</option>}
                {setorVisivel('Enfermaria')&&<option value="Enfermaria">Enfermaria — 10 leitos</option>}
                {setorVisivel('Pediatria')&&<option value="Pediatria">Pediatria — 10 leitos</option>}{setorAtualOculto&&<option value={setor} disabled>{nomeSetorP6(setor)} (atual)</option>}{opcoesPaineis}
              </select>
              <span className="hidden truncate text-[10px] font-medium text-white/90 xl:inline">Leitos independentes · Leito 10: isolamento</span>
            </div>
            <div className="hidden min-w-0 flex-1 items-center justify-end gap-2 whitespace-nowrap sm:flex sm:gap-3">
              <div className="hidden rounded-xl border border-white/20 bg-white/10 px-3 py-2 sm:block"><p className="text-[9px] font-bold uppercase tracking-wider text-emerald-100">{somenteLeitura?'Acesso':'Profissional'}</p><p className="max-w-[290px] text-xs font-bold leading-snug sm:text-sm">{somenteLeitura?'Somente visualização':profissional.trim()||'Profissional não informado'}</p></div>
              <button type="button" aria-expanded={opcoesAbertas} aria-controls="p6-opcoes-painel" onClick={()=>setOpcoesAbertas(v=>!v)} className="h-10 shrink-0 whitespace-nowrap rounded-md border border-white/30 bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 sm:h-11 sm:px-4 sm:text-sm">{opcoesAbertas?'Fechar opções':'Abrir opções'}</button>
              <button type="button" onClick={() => { const next=!darkMode; setDarkMode(next); localStorage.setItem('uti-painel:theme', next?'dark':'light'); document.documentElement.classList.toggle('dark',next); document.documentElement.classList.toggle('light',!next) }} className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 sm:size-11" aria-label={darkMode?'Ativar modo claro':'Ativar modo noturno'} title={darkMode?'Modo claro':'Modo noturno'}>{darkMode?<Sun className="size-4"/>:<Moon className="size-4"/>}</button>
              <label className="flex shrink-0 items-center gap-1 text-xs" title="Paleta de cores"><span className="sr-only">Paleta de cores</span><select aria-label="Paleta de cores" value={paleta} onChange={e=>alterarPaleta(e.target.value as 'turquesa'|'azul'|'rosa')} className="h-10 w-[82px] rounded-lg border border-white/30 bg-white/10 px-2 text-xs font-semibold text-white sm:h-11 sm:w-auto sm:px-3 sm:text-sm"><option className="text-slate-900" value="turquesa">Turquesa</option><option className="text-slate-900" value="azul">Azul</option><option className="text-slate-900" value="rosa">Rosa pastel</option></select></label>
              <ControleZoom valor={escala} onChange={alterarEscala} padrao={padraoAplicativo} rotulo="Zoom do aplicativo"/>
              {!somenteLeitura&&<button type="button" disabled={salvandoTudo} onClick={()=>void salvarTudo()} className="hidden h-11 shrink-0 rounded-md border border-white/30 bg-white/15 px-4 text-sm font-bold text-white disabled:opacity-60 sm:block" title="Confirma todos os leitos no Supabase">{salvandoTudo?'SALVANDO...':'SALVAR TUDO'}</button>}
              <button type="button" disabled={salvandoTudo} onClick={()=>void sair()} className="hidden h-11 shrink-0 rounded-md border border-white/30 bg-rose-700/70 px-4 text-sm font-bold text-white disabled:opacity-60 sm:block">SAIR</button>
            </div>
  <div className="ml-auto min-w-0 flex-1 sm:hidden">
  <div className="p6-cabecalho-mobile-acoes grid w-full grid-cols-7 gap-0.5">
    <button type="button" aria-expanded={opcoesAbertas} aria-controls="p6-opcoes-painel" onClick={()=>setOpcoesAbertas(v=>!v)} className="h-7 min-w-0 rounded-md border border-white/30 bg-white/15 px-0.5 text-[10px] font-bold leading-none text-white">{opcoesAbertas?"Fechar":"Opções"}</button>
    <button type="button" onClick={() => { const next=!darkMode; setDarkMode(next); localStorage.setItem("uti-painel:theme", next?"dark":"light"); document.documentElement.classList.toggle("dark",next); document.documentElement.classList.toggle("light",!next) }} className="h-7 min-w-0 rounded-md border border-white/25 bg-white/10 px-0.5 text-[10px] font-bold text-white" aria-label={darkMode?"Ativar modo claro":"Ativar modo noturno"} title={darkMode?"Modo claro":"Modo noturno"}>{darkMode?"☀":"☾"}</button>
    <select aria-label="Paleta de cores" value={paleta} onChange={e=>alterarPaleta(e.target.value as "turquesa"|"azul"|"rosa")} className="h-7 min-w-0 rounded-md border border-white/30 bg-white/10 px-0.5 text-[10px] font-bold text-white"><option className="text-slate-900" value="turquesa">Turq.</option><option className="text-slate-900" value="azul">Azul</option><option className="text-slate-900" value="rosa">Rosa pastel</option></select>
    <ControleZoom valor={escala} onChange={alterarEscala} padrao={padraoAplicativo} rotulo="Zoom do aplicativo" compacto/>
    {!somenteLeitura&&<button type="button" disabled={salvandoTudo} onClick={()=>void salvarTudo()} className="h-7 min-w-0 rounded-md border border-white/30 bg-white/15 px-0.5 text-[10px] font-bold leading-none text-white disabled:opacity-60">{salvandoTudo?"Salvando":"Salvar"}</button>}
    <select aria-label="Setor do plantão" value={setor} onChange={e=>alterarSetor(e.target.value)} className="h-7 min-w-0 rounded-md border border-white/30 bg-[#073b3b]/40 px-0.5 text-[10px] font-bold text-white">{setorVisivel('UTI')&&<option className="text-slate-900" value="UTI">UTI</option>}{gruposVisiveis.length>0&&<optgroup label="UTI 2 · 40 leitos">{gruposVisiveis.map(grupo=><option className="text-slate-900" key={grupo.setor} value={grupo.setor}>{grupo.rotulo}</option>)}</optgroup>}{setorVisivel('UTI 2')&&<option className="text-slate-900" value="UTI 2">UTI 2</option>}{setorVisivel('Sala Vermelha')&&<option className="text-slate-900" value="Sala Vermelha">Vermelha</option>}{setorVisivel('Sala Amarela')&&<option className="text-slate-900" value="Sala Amarela">Amarela</option>}{setorVisivel('Enfermaria')&&<option className="text-slate-900" value="Enfermaria">Enferm.</option>}{setorVisivel('Pediatria')&&<option className="text-slate-900" value="Pediatria">Pediatria</option>}{setorAtualOculto&&<option value={setor} disabled>{nomeSetorP6(setor)} (atual)</option>}{opcoesPaineis}</select>
    <button type="button" disabled={salvandoTudo} onClick={()=>void sair()} className="h-7 min-w-0 rounded-md border border-white/30 bg-rose-700/70 px-0.5 text-[10px] font-bold text-white disabled:opacity-60">Sair</button>
  </div>
</div>
          </div>          
          {avisoSalvamento&&<p role="status" aria-live="polite" className="mt-1 text-[10px] font-bold text-amber-100 sm:mt-2">{avisoSalvamento}</p>}
          {dbStatus==='erro'&&<p role="status" className="mt-1 text-[10px] text-amber-100 sm:mt-2">Sem conexão com o banco nesta prévia.</p>}
        </div>
      </header>

      <main className="p6-main mx-auto flex w-full max-w-none flex-col gap-2 px-1.5 py-2 pb-24 sm:px-2 sm:py-3 lg:px-3">
        <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {opcoesAbertas&&<div id="p6-opcoes-painel" className="col-span-full rounded-xl border border-border/70 bg-card/90 p-2 shadow-sm">
        <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2 xl:grid-cols-3">
          <div className="flex min-w-0 flex-wrap items-start gap-2"><div className="min-w-0 flex-1 [&_input]:min-w-0 [&_input]:max-w-full"><PremiumAccess /></div><AdministracaoAccess /></div>{!somenteLeitura&&<PreferenciaSetores onSaved={setPreferenciaSetores}/>}
          {premium&&<section className="hidden min-w-0 rounded-lg border bg-card p-2 sm:col-span-2 xl:col-span-2 md:block" aria-label="IA clínica Premium">
            <div className="flex flex-wrap items-center gap-2"><strong className="mr-auto text-xs">IA clínica · escolha o leito</strong><select aria-label="Leito para IA clínica" value={iaLeito} onChange={e=>{setIaLeito(Number(e.target.value));setIaFerramenta(null)}} className="h-9 rounded border bg-background px-2 text-xs">{LEITOS.map(n=><option key={n} value={n}>Leito {rotuloLeitoP6(setor,n)} · {estadosLeitos[n]?.nomeCompleto||estadosLeitos[n]?.iniciais||'Sem identificação'}</option>)}</select><button type="button" aria-pressed={iaFerramenta==='gemini'} onClick={()=>setIaFerramenta(v=>v==='gemini'?null:'gemini')} className="h-9 rounded border border-emerald-500 px-3 text-xs font-bold aria-pressed:bg-emerald-500 aria-pressed:text-white">Gemini</button><button type="button" aria-pressed={iaFerramenta==='chatgpt'} onClick={()=>setIaFerramenta(v=>v==='chatgpt'?null:'chatgpt')} className="h-9 rounded border border-sky-500 px-3 text-xs font-bold aria-pressed:bg-sky-600 aria-pressed:text-white">ChatGPT</button></div>
            {iaFerramenta&&estadosLeitos[iaLeito]&&<div className="mt-2">{iaFerramenta==='gemini'?<ExportacaoIaClinica key={'gemini-'+iaLeito} s={estadosLeitos[iaLeito]}/>:<DiscussaoChatgpt key={'chatgpt-'+iaLeito} s={estadosLeitos[iaLeito]}/>}</div>}
          </section>}
        {!somenteLeitura&&<section className="min-w-0 rounded-lg border border-border bg-card px-2 py-2">
          <h2 className="mb-1 text-xs font-bold">Transferir ou trocar pacientes entre leitos</h2>
          <p className="mb-1 text-[11px] leading-tight text-muted-foreground">Se o destino estiver ocupado, você poderá confirmar a troca dos dois prontuários.</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <select aria-label="Leito de origem" className="h-8 rounded-md border bg-background px-1.5 text-xs" value={transferenciaOrigem} onChange={e=>setTransferenciaOrigem(e.target.value)}><option value="">Origem</option>{LEITOS.map(n=><option key={n} value={n}>Leito {rotuloLeitoP6(setor,n)}</option>)}</select>
            <span aria-hidden="true">→</span>
            <select aria-label="Setor de destino" className="h-8 rounded-md border bg-background px-1.5 text-xs" value={transferenciaSetorDestino} onChange={e=>{setTransferenciaSetorDestino(e.target.value);setTransferenciaDestino('')}}>{(painelPrivado(setor)?[setor]:setores).map(x=><option key={x} value={x}>{nomeSetorP6(x)}</option>)}</select>
            <select aria-label="Leito de destino" className="h-8 rounded-md border bg-background px-1.5 text-xs" value={transferenciaDestino} onChange={e=>setTransferenciaDestino(e.target.value)}><option value="">Destino</option>{LEITOS.map(n=><option key={n} value={n}>Leito {rotuloLeitoP6(transferenciaSetorDestino,n)}</option>)}</select>
            <button type="button" disabled={transferindo||!transferenciaOrigem||!transferenciaDestino} onClick={()=>void transferir()} className="h-8 rounded-md bg-primary px-2 text-xs font-bold text-primary-foreground disabled:opacity-50">{transferindo?'Consultando leitos...':'Revisar transferência ou troca'}</button>
          </div>
          {transferenciaErro&&<p role="alert" className="mt-2 text-xs text-destructive">{transferenciaErro}</p>}
          {transferenciaAviso&&<p role="status" className="mt-2 text-xs">{transferenciaAviso}</p>}
        </section>}
        {!somenteLeitura&&<ResgatarPaciente onResgatado={(destino,dados)=>{
          removeLeito(destino,setor)
          localStorage.removeItem('uti-painel:modified-'+destino)
          localStorage.removeItem('uti-painel:pending-'+destino)
          localStorage.removeItem('uti-painel:server-base-'+destino)
          setEstadosLeitos(prev=>({...prev,[destino]:dados}))
          setLeitoAtivo(destino)
          setLeitoSelecionado(destino)
          setGeracao(v=>v+1)
        }}/>}
        {premium&&!somenteLeitura&&<div className="hidden min-w-0 sm:col-span-2 xl:col-span-3 md:block"><LaboratorioRapido onSaved={()=>setGeracao(v=>v+1)}/><ImportacaoLote onSaved={()=>setGeracao(v=>v+1)}/></div>}
        </div></div>}
        {(modoLeitos==='navegacao'||modoLeitos==='vertical')&&<div ref={barraLeitosRef} data-p6-barra-leitos style={{top:alturaCabecalho}} className="col-span-full sticky z-30 flex w-full min-w-0 flex-col gap-1 rounded-lg bg-card/95 p-0.5 shadow-sm backdrop-blur">
          <nav aria-label="Selecionar paciente" className="hidden sm:flex w-full min-w-0 gap-1.5 overflow-x-auto rounded-lg border border-primary/30 bg-card p-2">
          {LEITOS.map(n=><button type="button" key={n} data-p6-seletor-leito={n} aria-pressed={leitoAtivo===n} onClick={e=>{e.currentTarget.focus({preventScroll:true});setMobileLeitoView('topicos');setLeitoSelecionado(n);setLeitoAtivo(n);setTopicoAtivo('');setIniciaisAtivas(estadosLeitos[n]?.iniciais??'');requestAnimationFrame(()=>deslizarPara(n))}} className={`min-w-20 max-w-40 shrink-0 rounded-md border px-2 py-2 text-left text-xs font-bold ${leitoAtivo===n?'border-primary bg-primary text-primary-foreground':'bg-background hover:bg-muted'}`}>
            <span className="block text-xs">LEITO {rotuloLeitoP6(setor,n)}</span><span className="block truncate text-[10px] font-normal">{estadosLeitos[n]?.nomeCompleto||estadosLeitos[n]?.iniciais||'Sem identificação'}</span>
          </button>)}
          </nav>
          {modoLeitos==='navegacao'&&leitoAtivo!==null&&<div className="grid grid-cols-2 gap-1 rounded-lg border border-primary/25 bg-card p-1 lg:hidden" role="tablist" aria-label="Visualização do leito">
            <button type="button" role="tab" aria-selected={mobileLeitoView==='topicos'} onClick={()=>setMobileLeitoView('topicos')} className={`rounded-md px-3 py-2 text-sm font-bold ${mobileLeitoView==='topicos'?'bg-primary text-primary-foreground':'bg-background text-foreground'}`}>Tópicos</button>
            <button type="button" role="tab" aria-selected={mobileLeitoView==='resumo'} onClick={()=>setMobileLeitoView('resumo')} className={`rounded-md px-3 py-2 text-sm font-bold ${mobileLeitoView==='resumo'?'bg-primary text-primary-foreground':'bg-background text-foreground'}`}>Resumo</button>
          </div>}
        </div>}
                <div ref={paineisEncobertosRef} data-p6-paineis-leito={mostrarPaineisLeito?'true':undefined} data-p6-resumo-aberto={resumoClinicoAberto} data-p6-opcoes-abertas={opcoesLeitoAbertas} onTouchStartCapture={iniciarGestoAbas} onTouchEndCapture={finalizarGestoAbas} className={(modoLeitos==='navegacao'||modoLeitos==='vertical')?'col-span-full grid w-full min-w-0 grid-cols-1 items-start gap-1.5 lg:gap-2'+(mostrarPaineisLeito?' md:grid-cols-[minmax(145px,26fr)_minmax(0,74fr)] lg:grid-cols-[minmax(150px,20fr)_minmax(0,54fr)_minmax(185px,26fr)] xl:grid-cols-[minmax(190px,20.24fr)_minmax(0,49.76fr)_minmax(215px,30fr)]':''):'contents'}>
          {mostrarPaineisLeito&&<aside aria-label="Navegação dos tópicos"
            className={`p6-lateral-rolavel p6-navegacao-lateral sticky hidden min-h-0 min-w-0 flex-col overflow-y-auto rounded-lg border border-primary/30 bg-card p-2 shadow-sm ${mobileLeitoView==='resumo'?'lg:flex':'md:flex'}`}>
            <p className="mb-1 shrink-0 text-sm font-extrabold tracking-wide">Tópicos do leito {rotuloLeitoP6(setor,leitoAtivo)}{(estadosLeitos[leitoAtivo]?.nomeCompleto?.trim()||estadosLeitos[leitoAtivo]?.iniciais?.trim())&&
              <span className="ml-1 font-semibold">· {(estadosLeitos[leitoAtivo]?.nomeCompleto?.trim()||estadosLeitos[leitoAtivo]?.iniciais?.trim()||'').split(/\s+/)[0]}</span>}</p>
            <NavegacaoTopicos itens={topicosLaterais(setor, setorTemPrescricaoP6(setor), premium)} numero={leitoAtivo} ativo={topicoAtivo}
              previas={id=>previasNavegacaoP6(estadosLeitos[leitoAtivo],id,setor,hoje+':'+plantao.turno)}
              abrir={id=>abrirTopicoLateral(id,undefined,true)}
              alternarGrupo={id=>{
                if(abrirOpcaoLeitoP6(leitoAtivo,setor,id))return
                const titulo=document.querySelector<HTMLButtonElement>(`#leito-${leitoAtivo} [data-grupo-card="${id}"] > .p6-grupo-cabecalho`)
                if(!titulo)return
                titulo.click()
                pausarAcompanhamentoAte.current=Date.now()+1300
                window.setTimeout(()=>{if(titulo.isConnected)posicionarNoLeito(titulo,false)},180)
              }}/>
          </aside>}

        <section ref={carrosselRef} onScroll={modoLeitos==='horizontal'?aoDeslizar:undefined} onClickCapture={e=>{
          if(!mostrarPaineisLeito)return
          const alvo=e.target as Element
          const grupo=alvo.closest<HTMLButtonElement>('.p6-grupo-cabecalho')
          const idGrupo=grupo?.closest<HTMLElement>('[data-grupo-card]')?.dataset.grupoCard
          if(idGrupo){
            // Ao fechar o Bundle (ou outro grupo), preserve a marcação do
            // último fechado em vez de apagar a seleção na barra lateral.
            marcarTopicoVisual(idGrupo)
            return
          }
          const idTopico=alvo.closest('summary')?.parentElement?.id
          const prefixo=`leito-${leitoAtivo}-topico-`
          if(idTopico?.startsWith(prefixo))marcarTopicoVisual(idTopico.slice(prefixo.length))
        }} aria-label="Leitos" className={leitoAtivo===null?"col-span-full flex w-full min-w-0 flex-col gap-2 rounded-lg border border-primary/30 bg-card p-2 shadow-sm":modoLeitos==='navegacao'?((leitoAtivo!==null&&mobileLeitoView==='resumo'?'hidden lg:block ':'')+'w-full min-w-0 rounded-lg border border-primary/30 bg-card p-2 shadow-sm') :modoLeitos==='horizontal'?"col-span-2 flex w-full min-w-0 snap-x snap-mandatory items-start gap-2 overflow-x-auto overflow-y-visible overscroll-x-contain scroll-smooth scroll-mt-24 rounded-lg border border-border/50 p-2 [scrollbar-width:auto] [touch-action:pan-x_pan-y]" :modoLeitos==='grade'?"col-span-2 grid w-full min-w-0 grid-cols-3 items-start gap-2 rounded-lg border border-border/50 p-2":modoLeitos==='duasColunas'?"col-span-2 grid w-full min-w-0 grid-cols-2 items-start gap-2 rounded-lg border border-border/50 p-2":"col-span-1 flex w-full min-w-0 flex-col items-stretch gap-2 rounded-lg border border-border/50 p-2"}>
        {!leitosCarregados ? <div className="col-span-full w-full rounded-lg border border-amber-500/50 bg-background p-4 text-sm"><strong>{erroCarregamentoLeitos?'Não foi possível carregar os pacientes do banco.':'Carregando os pacientes salvos do Supabase...'}</strong>{erroCarregamentoLeitos&&<><p className="mt-2 text-xs text-destructive">{erroCarregamentoLeitos}. Os leitos não serão substituídos por registros locais antigos.</p><button type="button" className="mt-2 rounded border px-3 py-2 font-semibold" onClick={()=>setTentativaCarregamento(v=>v+1)}>Tentar novamente</button></>}</div> : LEITOS.map((n) => (
          <div key={n} style={leitoAtivo!==null&&leitoAtivo!==n?{display:'none'}:undefined} data-leito-coluna={n} className={leitoAtivo===null?"w-full min-w-0":modoLeitos==='navegacao'?((leitoAtivo!==null&&leitoAtivo!==n?(mostrarTodosMobile?'hidden sm:block ':'hidden '):'')+'w-full min-w-0'):modoLeitos==='grade'?(leitoAtivo===n?"col-span-3 w-full min-w-0":n===10?"col-start-2 w-full min-w-0":"col-span-1 w-full min-w-0"):modoLeitos==='duasColunas'?(leitoAtivo===n?"col-span-2 w-full min-w-0":"col-span-1 w-full min-w-0"):modoLeitos==='vertical'?"w-full min-w-0":`min-w-0 shrink-0 snap-start transition-[width] duration-200 ${leitoAtivo===n ? "w-[calc(100%-0.5rem)]" : "w-[calc(100%-0.5rem)] sm:w-48 lg:w-56"}`}>
          <AtalhoErrorBoundary nome={`Leito ${rotuloLeitoP6(setor,n)}`} onClose={()=>{setLeitoAtivo(null);setMobileLeitoView('topicos')}} key={`${setor}-${geracao}-${n}-${revisoesTransferencia[n] ?? 0}`}>
            <LeitoCard resumoAberto={n===leitoAtivo&&resumoClinicoAberto} opcoesAberto={n===leitoAtivo&&opcoesLeitoAbertas} destinoOpcoes={n===leitoAtivo?destinoOpcoes:null} onResumo={()=>{setResumoClinicoAberto(v=>!v);setMobileLeitoView('topicos')}} onOpcoes={()=>setOpcoesLeitoAbertas(v=>!v)} onAvisoGlicemia={bundleDisponivel?n=>{fecharNavegador();setEvolucaoMobile(false);abrirTopicoLateral('bundle-glicemia',undefined,true,n)}:undefined} leitosDocumentos={leitoAtivo===n?estadosLeitos:undefined} perfilResumo={perfisLeitos[n]} onPerfilEditar={x=>setPerfilLeito(x)} mobileTopicSummaries={previasLeitos[n]} premium={premium} somenteLeitura={somenteLeitura} numero={n} hoje={hoje} hospital={hospital} profissional={profissional} setor={setor} turno={plantao.turno} active={leitoAtivo===n} initialData={estadosLeitos[n]} onToggle={(x)=>{setLeitoSelecionado(x);setLeitoAtivo(v=>{const next=v===x?null:x;setIniciaisAtivas(estadosLeitos[x]?.iniciais??loadLeito(x,setor)?.data?.iniciais??'');if(next&&modoLeitos==='horizontal')requestAnimationFrame(()=>deslizarPara(x));return next})}} onJump={irParaLeito} />
          </AtalhoErrorBoundary>
          </div>
        ))}
        </section>
        {mostrarPaineisLeito&&resumoClinicoAberto&&<div className="p6-resumo-clinico-esquerda"><div className="p6-painel-cabecalho"><strong>Resumo clínico</strong><button type="button" aria-label="Recolher resumo clínico" onClick={()=>setResumoClinicoAberto(false)}>×</button></div><AtalhoErrorBoundary key={leitoAtivo} nome="Resumo clínico" onClose={()=>setMobileLeitoView('topicos')}><ResumoClinicoLateral setor={setor} numero={leitoAtivo} dados={evolucaoResumoSemProfilaxias(estadosLeitos[leitoAtivo])} dataSalvamento={datasSalvamentoLeitos[leitoAtivo]} topo={alturaCabecalho+alturaBarraLeitos+8} mobileOpen={true} onAbrirEvolucao={()=>abrirTopicoLateral('18','evolucao')} onAbrirHda={()=>abrirTopicoLateral('hda')} onAbrirControles={()=>abrirTopicoLateral('7')} onAbrirAntibioticos={()=>abrirTopicoLateral('21')}/></AtalhoErrorBoundary></div>}
        {mostrarPaineisLeito&&<aside ref={setDestinoOpcoes} hidden={!opcoesLeitoAbertas} className="p6-opcoes-medicas-lateral" aria-label="Opções médicas"/>}
        </div>
        </div>
        {false && leitoAtivo && modoLeitos!=='navegacao' && <button type="button" aria-label={'Abrir navegação do leito '+leitoAtivo} onClick={()=>{abrirNavegador()}} className="p6-active-leito fixed left-1/2 top-[70px] z-[90] -translate-x-1/2 rounded-full border-2 border-primary/50 bg-card/95 px-6 py-3 text-base font-bold text-primary shadow-lg backdrop-blur">LEITO {rotuloLeitoP6(setor,leitoAtivo)}{iniciaisAtivas ? ' — '+iniciaisAtivas : ''}</button>}

        {!navegador&&<NavegacaoResumos area="app" leitos={atalhosMoveis} leito={leitoAtivo} setor={setor} onLeito={irParaLeito} onResumo={()=>abrirNavegador()} onBundle={bundleDisponivel?abrirResumoBundle:undefined} onPesquisar={()=>{origemPesquisa.current=document.activeElement as HTMLElement;pesquisaPeloTeclado.current=false;setPendenciasAberto(false);setPesquisaTopicoAberta(aberta=>!aberta)}}/>}
        {bundleDisponivel&&popupMounted&&resumoBundleLeito!==null&&resumoTelaMobile&&createPortal(<AtalhoErrorBoundary nome="Revisão do bundle" onClose={fecharResumoBundle}><ResumoBundle escalaReferencia={escala} somenteLeitura={somenteLeitura} onEditar={(topico,alvo)=>{const n=resumoBundleLeito;if(n===null||somenteLeitura||!alvo)return;const dados=dadosLeito(n);const identidade=identidadeCondutas(n,setor,dados);selecionarResumo(n);requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:n,setor,topico,alvo,escala:escalaBundle,identidade}})))}} escalaAtalhos={escala} s={dadosLeito(resumoBundleLeito)} leito={resumoBundleLeito} leitos={LEITOS} setor={setor} chave={hoje+':'+plantao.turno} onLeito={setResumoBundleLeito} onClose={fecharResumoBundle} zoom={escalaBundle} onZoom={setEscalaBundle} padrao={padraoBundle} onApp={()=>{const n=resumoBundleLeito;origemBundle.current=null;setResumoBundleLeito(null);if(n)irParaLeito(n)}} onResumo={()=>{const n=resumoBundleLeito;origemBundle.current=null;setResumoBundleLeito(null);if(n){setLeitoSelecionado(n);setLeitoAtivo(n);setResumo(dadosLeito(n));setNavegador(true)}}}/></AtalhoErrorBoundary>,document.body)}
        {perfilLeito!==null&&<PerfilPacienteModal key={setor+'-'+perfilLeito} leito={perfilLeito} setor={setor} estados={estadosLeitos} somenteLeitura={somenteLeitura} onClose={()=>setPerfilLeito(null)}/>}
        <GuiaPacientes setor={setor} aberta={guiaAberta} onFechar={()=>setGuiaAberta(false)} estados={estadosLeitos}/>
        <span data-p6-ajuda-navegacao className="hidden lg:block fixed bottom-[78px] right-4 z-30 rounded bg-card/95 px-3 py-1 text-[11px] text-muted-foreground shadow">Alt + número: ir ao leito · ↑/↓ e Tab: navegar · Enter: abrir · ←/→: trocar leito · Esc: voltar</span>
        {pesquisaTopicoAberta&&<button type="button" aria-label="Fechar pesquisa ao tocar fora" onClick={fecharPesquisa} className="fixed inset-0 z-[9997] cursor-default bg-black/40"/>}
        {pesquisaTopicoAberta&&<AtalhoErrorBoundary nome="Pesquisa" onClose={fecharPesquisa}>
          <PesquisaTopicosPainel premium={premium} leitoAtivo={leitoAtivo} leitoSelecionado={leitoSelecionado} estadosLeitos={estadosLeitos} setor={setor} escala={escala}
            focarCampo={pesquisaPeloTeclado.current} onClose={fecharPesquisa} onLeito={n=>{setLeitoAtivo(n);setLeitoSelecionado(n)}}
            onAbrir={(id,subtopico)=>{setPesquisaTopicoAberta(false);abrirTopicoLateral(id,subtopico)}}/>
        </AtalhoErrorBoundary>}
        {popupMounted && navegador && <AtalhoErrorBoundary nome="Ir para leito" onClose={()=>setNavegador(false)}>{createPortal(<div className={paleta==='azul'?'p6-resumo-azul fixed inset-x-0 z-[9999] flex items-start justify-center overflow-hidden bg-card p-0 sm:bg-black/70 sm:p-1':'p6-resumo-turquesa fixed inset-x-0 z-[9999] flex items-start justify-center overflow-hidden bg-card p-0 sm:bg-black/70 sm:p-1'} style={{top: `${popupTop+alturaDiaria}px`,height: popupHeight ? `${Math.max(100,popupHeight-alturaDiaria)}px` : `calc(100dvh - ${alturaDiaria}px)`}} onClick={fecharNavegador}>
          <div className="p6-shortcut-panel p6-resumo-popup relative flex h-full min-h-0 w-full max-w-none flex-col overflow-hidden rounded-none bg-card p-2 shadow-2xl lg:p-2 sm:max-w-none sm:rounded-none" style={{'--p6-resumo-escala':escala/100,'--p6-resumo-fonte':`${Math.max(9,Math.round(18*escala/100))}px`,'--p6-resumo-condutas-fonte':`${Math.max(8,Math.round(14*escala/100))}px`,'--p6-resumo-conteudo-fonte':`${Math.max(8,Math.round(14*escala/100))}px`,'--p6-resumo-titulo':`${Math.max(11,Math.round(21*escala/100))}px`,'--p6-resumo-espaco':`${Math.max(3,Math.round(9*escala/100))}px`,'--p6-resumo-padding':`${Math.max(3,Math.round(8*escala/100))}px`,'--p6-resumo-titulo-card':`${Math.max(9,Math.round(16*escala/100))}px`,'--p6-resumo-identidade-titulo':`${Math.max(9,Math.round(15*escala/100))}px`,'--p6-resumo-secao-titulo':`${Math.max(8,Math.round(13*escala/100))}px`,'--p6-resumo-rx-fonte':`${Math.max(9,Math.round(16*escala/100))}px`,'--p6-shortcut-font':`${Math.round(14*escala/100)}px`,'--p6-shortcut-title':`${Math.round(16*escala/100)}px`} as CSSProperties} onClick={e=>e.stopPropagation()} onTouchStartCapture={iniciarGestoEvolucao} onTouchEndCapture={finalizarGestoEvolucao}>
            
            <CabecalhoResumo identidade={'LEITO '+(leitoSelecionado?rotuloLeitoP6(setor,leitoSelecionado):'—')+((resumo?.nomeCompleto||resumo?.iniciais)?' — '+(resumo.nomeCompleto||resumo.iniciais):'')} diagnostico={resumo?.diag} zoom={resumoBundleLeito!==null&&!resumoTelaMobile?escalaBundle:escalaResumo} onZoom={resumoBundleLeito!==null&&!resumoTelaMobile?setEscalaBundle:setEscalaResumo} padrao={resumoBundleLeito!==null&&!resumoTelaMobile?padraoBundle:padraoResumo} onEditarIdentificacao={!somenteLeitura&&leitoSelecionado&&resumo?()=>{window.dispatchEvent(new Event('uti:flush-evolucao-completa'));window.dispatchEvent(new CustomEvent('uti:editar-identificacao-resumo',{detail:{numero:leitoSelecionado,setor,escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}:undefined} acoes={bundleDisponivel&&leitoSelecionado&&resumo?<AvisoGlicemicoLeito s={resumo} numero={leitoSelecionado} onAbrir={()=>{const n=leitoSelecionado;fecharNavegador();setEvolucaoMobile(false);abrirTopicoLateral('bundle-glicemia',undefined,true,n)}}/>:undefined} area="resumo" onClose={retornarAppDaComparacao} alerta={resumo?Object.keys(alertasTopicosP6(resumo)).length>0:false}/>
            <div className={'p6-resumo-workspace p6-resumo-sem-condutas min-h-0 flex-1 '+((dividirEvolucao||resumoBundleLeito!==null)&&!resumoTelaMobile&&!consultaComparacaoResumo?'p6-resumo-com-evolucao':'')} data-p6-comparando={comparandoAdmissao} style={comparandoAdmissao?{gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)'}:undefined}>
            <div className="p6-resumo-coluna-com-atalhos flex min-h-0 min-w-0 flex-col overflow-hidden">
            {comparandoAdmissao&&resumo&&comparacaoAdmissao?<TextoComparativoP6 atalhoResumo={false} s={resumo} id={comparacaoAdmissao.id} onSelecionar={id=>setComparacaoAdmissao(a=>a?{...a,id}:null)} onFechar={retornarAppDaComparacao}/>:<>
            {bundleDisponivel&&resumoBundleLeito!==null&&!resumoTelaMobile&&leitoSelecionado!==null?<ResumoBundle escalaReferencia={escala} embutido ocultarNavegacao somenteLeitura={somenteLeitura} s={resumo} leito={leitoSelecionado} leitos={leitosNavegacao} setor={setor} chave={hoje+':'+plantao.turno} escalaAtalhos={escala} onLeito={selecionarResumo} onClose={fecharResumoBundle} zoom={escalaBundle} onZoom={setEscalaBundle} padrao={padraoBundle} onApp={()=>irParaLeito(leitoSelecionado)} onResumo={fecharResumoBundle} onEditar={(topico,alvo)=>{if(somenteLeitura||!resumo||!alvo)return;window.dispatchEvent(new CustomEvent('uti:editar-card-resumo',{detail:{numero:leitoSelecionado,setor,topico,alvo,escala:escalaBundle,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}}/>:<>
            <div className="p6-resumo-content min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain pb-3">
            {conteudoResumoEstavel}
            </div>

          {(!evolucaoMobile||consultaResumoAtiva)&&resumoTelaMobile&&<NavegacaoResumos rotuloRetorno={rotuloRetornoResumo()} onRetornar={retornarDestinoResumo} area="resumo" onResumo={()=>abrirNavegador()} onFecharResumo={resumoTelaMobile?fecharNavegador:undefined} onEvolucaoLarguraTotal={resumoTelaMobile&&leitoSelecionado&&resumo?()=>{if(consultaResumoAtiva&&origemResumoAnterior.current?.evolucao){origemResumoAnterior.current.abrirComparacao=false;retornarAnteriorResumo()}else{const dados=dadosLeito(leitoSelecionado);if(dados)guardarContextoLeitoP6(identidadeCondutas(leitoSelecionado,setor,dados),{evolucao:true,origemEvolucao:'resumo'});setEvolucaoMobile(true)}}:undefined} escala={escala} leitos={resumoTelaMobile?LEITOS:leitosNavegacao} leito={leitoSelecionado} setor={setor} onLeito={selecionarResumo} onApp={retornarAppDaComparacao} onBundle={bundleDisponivel?abrirResumoBundle:undefined}/>}</>
            }
            </>}
            {!resumoTelaMobile&&!evolucaoMobile&&<NavegacaoResumos comparando={comparandoAdmissao} rotuloRetorno={rotuloRetornoResumo()} onRetornar={retornarDestinoResumo} pareada area={resumoBundleLeito!==null?'bundle':'resumo'} leitos={leitosNavegacao} leito={leitoSelecionado} setor={setor} onLeito={selecionarResumo} onApp={retornarAppDaComparacao} onBundle={bundleDisponivel?()=>{setComparacaoAdmissao(null);abrirResumoBundle()}:undefined} onResumo={()=>{if(comparandoAdmissao)abrirNavegador(true);else if(resumoBundleLeito!==null)fecharResumoBundle()}}/>}
            </div>
            {evolucaoMobile&&leitoSelecionado&&resumo&&createPortal(<div role="dialog" aria-modal="true" aria-label="Evolução no celular" style={{'--p6-footer-escala-mobile':escala/100,'--p6-footer-altura-mobile':`${54*escala/100}px`,'--p6-evolucao-mobile-fonte':`${Math.max(8,Math.round(14*escala/100))}px`,'--p6-evolucao-mobile-texto-fonte':`${Math.max(6,Math.round(14*escala/100)-2)}px`} as CSSProperties} className="p6-evolucao-mobile fixed inset-0 z-[12060] flex min-h-0 flex-col bg-card text-foreground" onTouchStartCapture={iniciarGestoEvolucao} onTouchEndCapture={finalizarGestoEvolucao} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();window.dispatchEvent(new Event('uti:flush-evolucao-completa'));setEvolucaoMobile(false)}}}>
             <div className="min-h-0 flex-1 overflow-hidden"><EvolucaoCompletaResumo chaveBundle={hoje+':'+plantao.turno} key={identidadeCondutas(leitoSelecionado,setor,resumo)} s={resumo} numero={leitoSelecionado} setor={setor} profissional={profissional} hospital={hospital} somenteLeitura={somenteLeitura} permitirExportar={false} onEditarIdentificacao={!somenteLeitura?()=>{window.dispatchEvent(new Event('uti:flush-evolucao-completa'));window.dispatchEvent(new CustomEvent('uti:editar-identificacao-resumo',{detail:{numero:leitoSelecionado,setor,escala:escalaResumo,identidade:identidadeCondutas(leitoSelecionado,setor,resumo)}}))}:undefined} onVoltar={()=>setEvolucaoMobile(false)}/></div>
             <NavegacaoResumos area="evolucao" escala={escala} leitos={LEITOS} leito={leitoSelecionado} setor={setor} onLeito={n=>{if(n===leitoSelecionado)return;selecionarResumo(n);setEvolucaoMobile(true)}}/>
             

            </div>,document.body)}
            {(dividirEvolucao||resumoBundleLeito!==null)&&!resumoTelaMobile&&leitoSelecionado&&resumo&&<div className="p6-resumo-evolucao-coluna min-h-0 overflow-hidden" style={consultaComparacaoResumo?{display:'none'}:undefined}><EvolucaoCompletaResumo chaveBundle={hoje+':'+plantao.turno} cabecalhoCompartilhado key={identidadeCondutas(leitoSelecionado,setor,resumo)} s={resumo} numero={leitoSelecionado} setor={setor} profissional={profissional} hospital={hospital} somenteLeitura={somenteLeitura} comparandoAdmissao={comparandoAdmissao} onCompararAdmissao={id=>setComparacaoAdmissao({identidade:identidadeAdmissao,id})} onVoltar={()=>{if(comparandoAdmissao)abrirNavegador(true);else setDividirEvolucao(false)}}/></div>}
            </div>


            {antibioticoRenalSelecionado&&resumo&&<AjusteRenalAtbPopup medicamento={antibioticoRenalSelecionado} dados={resumo} pediatria={setor==='Pediatria'} onClose={()=>setAntibioticoRenalSelecionado(null)}/>}

          </div>
        </div>, document.body)}</AtalhoErrorBoundary>}
        <section className="rounded-lg border border-border bg-card p-4 shadow-sm">
          {!somenteLeitura&&<ApagarLeitosButton setor={setor} hospital={hospital} profissional={profissional} data={hoje} turno={plantao.turno}/>} 
          <div className="p6-passagem-acoes hidden gap-2 md:grid md:grid-cols-3" aria-label="Documentos de passagem de plantão">
            <RelatorioPlantaoButton premium={premium} plantao={plantao} hoje={hoje} hospital={hospital} setor={setor}/>
            <PassagemEditavelButton premium={premium} plantao={plantao} hoje={hoje} hospital={hospital} setor={setor}/>
            {premium&&<button type="button" onClick={()=>{if(!window.open('/passagem-editavel?ultima=1&setor='+encodeURIComponent(setor),'_blank'))alert('Permita abrir nova aba para recuperar a última passagem salva.')}} className="rounded-md border border-primary/40 px-3 text-sm font-semibold text-primary">Abrir última edição salva</button>}
          </div>
        </section>
      </main>
    </div>
  )
}















