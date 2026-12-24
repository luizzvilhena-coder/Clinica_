'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {dataAnexoP6,lerDataDocumentoP6} from '@/lib/data-documento-p6'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {resumoExamesDocumentoP6} from '@/lib/exames-documentos-p6'
import {DocumentosAdicionadosP6} from './documentos-adicionados-p6'
import {ReceituarioDuasVias} from './receituario-duas-vias'
import {LaudoMedicoP6} from './laudo-medico-p6'
import {ReferenciaContrarreferenciaP6} from './referencia-contrarreferencia-p6'
import {SolicitacaoLfLamP6} from './solicitacao-lf-lam-p6'
import {ControleZoom} from './controle-zoom'
import {comRenovacaoExclusiva,profissionalDaSessao} from '@/lib/profissional-cliente'

import { useContext, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import dynamic from 'next/dynamic'
import { ANTIMICROBIANOS, type LeitoState } from '@/lib/uti'
import { CONTROLADOS_IMPRESSOS, ordensImpressos, nomesAtuaisImpresso } from '@/lib/impressos-prescricao-p6'
import { APAC_EXAMES_SUS, type ApacExameSus } from '@/lib/apac-exames'
import { mesmoConteudo } from '@/lib/confirmar-salvamento'
import { HOSPITAIS_DOCUMENTOS, hospitalDocumento } from '@/lib/hospitais-documentos-p6'
import type { ModeloHospitalar } from './formularios-hospitalares-p6'

import modelosHospitalares from '@/lib/modelos-hospitalares-imagem-p6.json'
import type {ModeloSinanP6} from '@/lib/sinan-p6'
import {FICHAS_SINAN_P6,normalizarBuscaDocumentoP6} from '@/lib/catalogo-sinan-p6'
const SinanDocumentoP6=dynamic(()=>import('./sinan-documento-p6').then(m=>m.SinanDocumentoP6),{ssr:false})
import {MODELOS_DOCUMENTOS_P6} from '@/lib/catalogo-documentos-p6'
import {DestinoDocumentoPesquisaP6} from './destino-documento-pesquisa-p6'
const HemopaRev3Documento=dynamic(()=>import('./hemopa-rev3-documento').then(m=>m.HemopaRev3Documento),{ssr:false})
const PhmDocumento=dynamic(()=>import('./phm-documento').then(m=>m.PhmDocumento),{ssr:false})
const FormularioHospitalarP6 = dynamic(() => import('./formularios-hospitalares-p6').then(modulo=>modulo.FormularioHospitalarP6), {ssr:false})

type Props = { setor?:string; leitosDocumentos?:Record<number,LeitoState>; s: LeitoState; update: (fn: (s: LeitoState) => LeitoState) => void; confirmarSalvamento: (confere:(dados:LeitoState)=>boolean)=>Promise<boolean>; numero: number; hoje: string; hospital?: string; profissional?: string }
const value = (s: LeitoState, key: string) => String((s as unknown as Record<string, unknown>)[key] ?? '')
const normalizarBuscaProcedimento=(texto:string)=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR').replace(/[^A-Z0-9]+/g,'')
type PersistedProcedure = { codigo: string; nome: string }
type SubcidRelacionado = { codigo:string; nome:string; procedimentos:PersistedProcedure[] }
type DocumentosP6State = {
  aihCidSelecionado?: string
  aihCidDescricao?: string
  aihProcedimentoCodigo?: string
  aihProcedimentoNome?: string
  cidSelecionado?: string
  cidDescricao?: string
  cidProcedimentos?: PersistedProcedure[]
  procedimentoCodigo?: string
  procedimentoNome?: string
  apacExameSelecionado?: PersistedProcedure & { grupo?: string }
  competencia?: string
  formulariosHospitalares?: { pacienteChave: string; rascunhos: Partial<Record<ModeloHospitalar, Record<string, string>>> }
  formulariosAnexos?: { pacienteChave: string; rascunhos: Partial<Record<ModeloAnexoP6, Record<string, string>>> }
  formulariosImagem?: { pacienteChave: string; rascunhos: Partial<Record<'AIH'|'APAC', { campos:Record<string,string>; marcas:FormMark[] }>> }
}
function documentosState(s: LeitoState): DocumentosP6State {
  return ((s as unknown as Record<string, unknown>).documentosP6 || {}) as DocumentosP6State
}
function first(text: string, patterns: RegExp[]) { for (const pattern of patterns) { const found = text.match(pattern)?.[1]?.trim(); if (found) return found } return '' }
function formatDateBR(raw: string) {
  const date = raw.trim()
  const iso = date.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (iso) return `${iso[3].padStart(2, '0')}/${iso[2].padStart(2, '0')}/${iso[1]}`
  const br = date.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/)
  if (br) return `${br[1].padStart(2, '0')}/${br[2].padStart(2, '0')}/${br[3].length === 2 ? '20' + br[3] : br[3]}`
  return date
}
function idadeNoDia(s: LeitoState, hoje: string) {
  const idade = String(s.idade || '').match(/\d{1,3}/)?.[0]
  if (idade) return idade
  const nascimento = formatDateBR(s.dataNascimento || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  const data = formatDateBR(hoje).match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!nascimento || !data) return ''
  const ano = Number(data[3]) - Number(nascimento[3]) - (Number(data[2]) < Number(nascimento[2]) || (data[2] === nascimento[2] && Number(data[1]) < Number(nascimento[1])) ? 1 : 0)
  return ano >= 0 && ano < 130 ? String(ano) : ''
}
function cleanProfessionalName(raw: string) {
  return raw.replace(/\s*(?:[|,–—-]\s*)?CRM(?:\s*[-/]?\s*[A-Z]{2})?\s*[:.]?\s*\d+(?:[-/]\d+)?/gi, '').replace(/[|,–—-]+\s*$/, '').replace(/\s{2,}/g, ' ').trim()
}
function sexoMarcado(raw: string, feminine: boolean) {
  const sexo = raw.trim().toLocaleLowerCase('pt-BR')
  if (!sexo) return ''
  const isFemale = /^(f|fem|feminino|mulher)$/.test(sexo)
  const isMale = /^(m|masc|masculino|homem)$/.test(sexo)
  return (feminine ? isFemale : isMale) ? 'X' : ''
}

function parseClinicalText(text: string): Partial<LeitoState> {
  const normalized = text.replace(/\r/g, ''), result: Record<string, string> = {}
  const fields: Array<[string, RegExp[]]> = [
    ['nomeCompleto', [/nome(?: completo)?\s*(?:do paciente)?\s*[:=-]\s*([^\n]+)/i, /paciente\s*[:=-]\s*([^\n]+)/i]],
    ['prontuario', [/(?:prontuário|prontuario|pep)\s*[:=-]\s*([^\n|]+)/i]],
    ['dataNascimento', [/(?:data de nascimento|nascimento|dn)\s*[:=-]\s*(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\d{4}-\d{2}-\d{2})/i]],
    ['admissaoHospital', [/(?:admissão no hospital|admissao hospitalar|data de admissão)\s*[:=-]\s*([^\n|]+)/i]],
    ['admissaoSetor', [/(?:admissão no setor|admissao no setor|entrada na uti)\s*[:=-]\s*([^\n|]+)/i]],
    ['diag', [/(?:hipótese diagnóstica|hipotese diagnostica|diagnóstico|diagnostico|hd)\s*[:=-]\s*([^\n]+)/i]],
    ['diagSecundaria', [/(?:diagnóstico secundário|diagnostico secundario|hd secundária)\s*[:=-]\s*([^\n]+)/i]],
    ['antecedentes', [/(?:antecedentes|amp)\s*[:=-]\s*([^\n]+)/i]],
    ['alergias', [/(?:alergias|alergia)\s*[:=-]\s*([^\n]+)/i]],
    ['peso', [/(?:peso)\s*[:=-]\s*([\d,\.]+)\s*(?:kg)?/i]],
    ['idade', [/(?:idade)\s*[:=-]\s*(\d{1,3})\s*anos?/i]],
    ['cid', [/(?:cid(?:-10)?|código cid|codigo cid)\s*[:=-]\s*([^\n|]+)/i]],
    ['procedimento', [/(?:código do procedimento|codigo do procedimento|procedimento)\s*[:=-]\s*([^\n|]+)/i]],
  ]
  for (const [key, patterns] of fields) { const found = first(normalized, patterns); if (found) result[key] = found }
  return result as Partial<LeitoState>
}

type Field = { key: string; label: string; x: number; y: number; w: number; h?: number; area?: boolean }
const AIH_FIELDS: Field[] = [
  {key:'hospital',label:'Hospital',x:.057,y:.104,w:.71},{key:'cnes',label:'CNES',x:.793,y:.104,w:.168},
  {key:'paciente',label:'Paciente',x:.057,y:.183,w:.7},{key:'prontuario',label:'Prontuário',x:.784,y:.183,w:.177},
  {key:'cns',label:'CNS',x:.057,y:.211,w:.45},{key:'nascimento',label:'Nascimento',x:.531,y:.211,w:.12},
  {key:'sexoMasc',label:'Sexo masculino',x:.694,y:.202,w:.023},{key:'sexoFem',label:'Sexo feminino',x:.779,y:.202,w:.023},
  {key:'raca',label:'Raça/cor',x:.852,y:.211,w:.108},{key:'mae',label:'Nome da mãe',x:.057,y:.239,w:.623},
  {key:'telefone',label:'Telefone',x:.701,y:.239,w:.259},{key:'responsavel',label:'Responsável',x:.057,y:.266,w:.623},
  {key:'telefoneResponsavel',label:'Telefone do responsável',x:.701,y:.266,w:.259},{key:'endereco',label:'Endereço',x:.057,y:.29,w:.903},
  {key:'municipio',label:'Município',x:.057,y:.319,w:.548},{key:'ibge',label:'IBGE',x:.613,y:.319,w:.144},
  {key:'uf',label:'UF',x:.765,y:.319,w:.037},{key:'cep',label:'CEP',x:.81,y:.319,w:.148},
  {key:'sintomas',label:'Sintomas/queixa',x:.058,y:.36,w:.902,h:.109,area:true},{key:'justificativa',label:'Justificativa',x:.058,y:.488,w:.902,h:.047,area:true},
  {key:'exames',label:'Exames',x:.058,y:.554,w:.902,h:.044,area:true},{key:'diagnostico',label:'Diagnóstico',x:.058,y:.613,w:.39},
  {key:'cidPrincipal',label:'CID principal',x:.459,y:.613,w:.15},{key:'cidSecundario',label:'CID secundário',x:.623,y:.613,w:.15},
  {key:'cidAssociado',label:'CID associado',x:.787,y:.613,w:.171},{key:'procedimento',label:'Procedimento',x:.058,y:.663,w:.576},
  {key:'codigoProcedimento',label:'Código do procedimento',x:.651,y:.663,w:.307},{key:'setor',label:'Setor',x:.058,y:.691,w:.158},
  {key:'carater',label:'Caráter',x:.23,y:.691,w:.17},{key:'numeroDocProfissional',label:'Documento profissional',x:.56,y:.691,w:.398},
  {key:'prescritor',label:'Profissional solicitante',x:.058,y:.718,w:.429},{key:'emissao',label:'Data da solicitação',x:.498,y:.718,w:.137},
]
const APAC_FIELDS: Field[] = [
  {key:'hospital',label:'Hospital',x:.055,y:.103,w:.70},{key:'cnes',label:'CNES',x:.755,y:.103,w:.168},
  {key:'paciente',label:'Paciente',x:.055,y:.151,w:.73},{key:'prontuario',label:'Prontuário',x:.804,y:.151,w:.137},
  {key:'cns',label:'CNS',x:.055,y:.183,w:.435},{key:'nascimento',label:'Nascimento',x:.494,y:.183,w:.145},
  {key:'sexoMasc',label:'Sexo masculino',x:.675,y:.183,w:.021},{key:'sexoFem',label:'Sexo feminino',x:.724,y:.183,w:.021},
  {key:'raca',label:'Raça/cor',x:.749,y:.183,w:.074},{key:'etnia',label:'Etnia',x:.826,y:.183,w:.097},
  {key:'mae',label:'Nome da mãe',x:.055,y:.211,w:.60},{key:'telefone',label:'Telefone',x:.666,y:.211,w:.258},
  {key:'responsavel',label:'Responsável',x:.055,y:.239,w:.60},{key:'telefoneResponsavel',label:'Telefone do responsável',x:.666,y:.239,w:.258},
  {key:'endereco',label:'Endereço',x:.055,y:.267,w:.868},{key:'municipio',label:'Município',x:.055,y:.295,w:.533},
  {key:'ibge',label:'IBGE',x:.582,y:.295,w:.136},{key:'uf',label:'UF',x:.729,y:.295,w:.040},{key:'cep',label:'CEP',x:.776,y:.295,w:.147},
  {key:'codigoProcedimento',label:'Código do procedimento',x:.053,y:.343,w:.278},{key:'servico',label:'Serviço',x:.336,y:.343,w:.077},
  {key:'classe',label:'Classe',x:.416,y:.343,w:.077},{key:'procedimento',label:'Procedimento',x:.498,y:.343,w:.336},{key:'quantidade',label:'Quantidade',x:.840,y:.343,w:.083},
  {key:'diagnostico',label:'Diagnóstico',x:.053,y:.567,w:.499},{key:'cidPrincipal',label:'CID principal',x:.553,y:.567,w:.101},
  {key:'cidSecundario',label:'CID secundário',x:.655,y:.567,w:.111},{key:'cidAssociado',label:'CID associado',x:.767,y:.567,w:.156},
  {key:'observacoes',label:'Observações',x:.053,y:.598,w:.870,h:.074,area:true},{key:'prescritor',label:'Profissional solicitante',x:.053,y:.715,w:.435},
  {key:'emissao',label:'Data da solicitação',x:.502,y:.715,w:.133},{key:'cnsProfissional',label:'CNS do profissional',x:.053,y:.747,w:.60},
  {key:'executante',label:'Executante',x:.058,y:.947,w:.648},
]
function defaultsFor(s: LeitoState, hoje: string, hospital: string, profissional: string, resumoExames: string): Record<string,string> {
  const persisted = documentosState(s)
  const sexo = value(s,'sexo')
  return { hospital:hospital.trim()||'Painel de UTI', paciente:value(s,'nomeCompleto')||value(s,'iniciais'), prontuario:value(s,'prontuario'), cns:'', nascimento:formatDateBR(value(s,'dataNascimento')), sexo, sexoMasc:sexoMarcado(sexo,false), sexoFem:sexoMarcado(sexo,true), raca:'', etnia:'', mae:'', telefone:'', responsavel:'', telefoneResponsavel:'', endereco:'', municipio:'', ibge:'', uf:'PA', cep:'', sintomas:value(s,'diag'), justificativa:value(s,'diagSecundaria'), exames:resumoExames||value(s,'outrosLaboratorios'), diagnostico:value(s,'diag'), cidPrincipal:persisted.cidSelecionado||value(s,'cid'), cidSecundario:'', cidAssociado:'', procedimento:persisted.procedimentoNome||value(s,'procedimento'), codigoProcedimento:persisted.procedimentoCodigo||value(s,'procedimento'), setor:'UTI', carater:'URGENTE', documentoTipo:'CPF', numeroDocProfissional:'', prescritor:cleanProfessionalName(profissional), emissao:formatDateBR(hoje), conselho:'', servico:'', classe:'', quantidade:'1', observacoes:'', cnsProfissional:'', executante:'UTI' }
}
type FormMark = { id: string; label: string; x: number; y: number; w: number; h: number; text: string; fontSize: number }
const FORM_WIDTH = 1653
const FORM_HEIGHT = 2339
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function ModeloOficialEditavel({
  type,
  values,
  onChange,
  marcasSalvas,
  onSave,
  numero,
}: {
  type: 'AIH' | 'APAC'
  values: Record<string, string>
  onChange: (key: string, value: string) => void
  marcasSalvas?: FormMark[]
  onSave: (marcas:FormMark[]) => Promise<boolean>
  numero: number
}) {
  const fields = type === 'AIH' ? AIH_FIELDS : APAC_FIELDS
  const image = type === 'AIH' ? '/formularios/aih-original.png' : '/formularios/apac-original.png'
  const storage = 'p6:formulario-imagem:v1:' + type + ':' + (values.prontuario || values.paciente || 'leito-' + numero)
  const initialMarks = () => fields.map(field => ({
    id: field.key,
    label: field.label,
    x: field.x,
    y: field.y,
    w: field.w,
    h: field.h || 0.016,
    text: values[field.key] || '',
    fontSize: 22,
  }))
  const [marks, setMarks] = useState<FormMark[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [salvando,setSalvando]=useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const dragging = useRef<{ id: string; dx: number; dy: number } | null>(null)
  const marksRef = useRef<FormMark[]>([])
  const valuesRef = useRef(values)
  const marcasSalvasSignature=JSON.stringify(marcasSalvas||null)
  const persist = (next: FormMark[]) => {
    marksRef.current = next
    setMarks(next)
    try { localStorage.setItem(storage, JSON.stringify(next)) } catch { setMessage('Não foi possível salvar o rascunho neste dispositivo.') }
  }

  useEffect(() => {
    let saved: FormMark[] | null = null
    if(Array.isArray(marcasSalvas))saved=marcasSalvas
    else try { const raw = localStorage.getItem(storage); if (raw) saved = JSON.parse(raw) } catch { /* usa os valores do leito */ }
    const defaults = initialMarks()
    const defaultById = new Map(defaults.map((mark) => [mark.id, mark]))
    const defaultIds = new Set(defaultById.keys())
    const next = Array.isArray(saved)
      ? [
          ...defaults.map((mark) => {
            const previous = saved!.find((item) => item.id === mark.id)
            if (!previous) return mark
            const migrated = { ...mark, ...previous }
            if (mark.id === 'nascimento' || mark.id === 'emissao') {
              migrated.text = formatDateBR(previous.text)
            }
            if (mark.id === 'sexoMasc' || mark.id === 'sexoFem') {
              migrated.text = mark.text
            }
            if (type === 'APAC') {
              migrated.x = mark.x
              migrated.y = mark.y
              migrated.w = mark.w
              migrated.h = mark.h
            }
            return migrated
          }),
          ...saved.filter((mark) => !defaultIds.has(mark.id)),
        ]
      : defaults
    marksRef.current = next
    valuesRef.current = values
    setMarks(next)
    setReady(true)
  // The storage key changes only when document type or patient changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storage,marcasSalvasSignature])

  const valuesSignature = JSON.stringify(values)
  useEffect(() => {
    const previous = valuesRef.current
    const changed = fields.filter(field => previous[field.key] !== values[field.key])
    valuesRef.current = values
    if (!changed.length || !marksRef.current.length) return
    const previousByKey = new Map(changed.map(field => [field.key, previous[field.key] || '']))
    const next = marksRef.current.map(mark => {
      if (!previousByKey.has(mark.id) || mark.text !== previousByKey.get(mark.id)) return mark
      return { ...mark, text: values[mark.id] || '' }
    })
    persist(next)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valuesSignature])

  function move(id: string, x: number, y: number) {
    persist(marksRef.current.map(mark => mark.id === id
      ? { ...mark, x: clamp(x, 0, 1 - mark.w), y: clamp(y, 0, 1 - mark.h) }
      : mark))
  }
  function onMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging.current || !frame.current) return
    const rect = frame.current.getBoundingClientRect()
    move(dragging.current.id, (event.clientX - rect.left) / rect.width - dragging.current.dx, (event.clientY - rect.top) / rect.height - dragging.current.dy)
  }
  function addAt(x: number, y: number) {
    const id = 'livre-' + Date.now()
    persist([...marksRef.current, { id, label: 'Texto livre', x: clamp(x, 0, .70), y: clamp(y, 0, .94), w: .26, h: .04, text: '', fontSize: 22 }])
    setSelected(id)
  }
  async function exportPng() {
    const visualizacao=window.open('', '_blank')
    setBusy(true)
    setMessage('')
    try {
      const img = new Image()
      img.src = image
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = FORM_WIDTH
      canvas.height = FORM_HEIGHT
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas não disponível')
      context.fillStyle = '#fff'
      context.fillRect(0, 0, FORM_WIDTH, FORM_HEIGHT)
      context.drawImage(img, 0, 0, FORM_WIDTH, FORM_HEIGHT)
      for (const mark of marksRef.current) {
        if (!mark.text.trim()) continue
        const x = mark.x * FORM_WIDTH, y = mark.y * FORM_HEIGHT
        const maxWidth = mark.w * FORM_WIDTH, maxHeight = mark.h * FORM_HEIGHT
        let size = clamp(mark.fontSize, 12, 38)
        const layout = () => {
          context.font = `${size}px Arial, sans-serif`
          const lines: string[] = []
          for (const paragraph of mark.text.split('\n')) {
            let line = ''
            for (const word of paragraph.split(/\s+/)) {
              const next = line ? line + ' ' + word : word
              if (context.measureText(next).width > maxWidth && line) { lines.push(line); line = word } else line = next
            }
            lines.push(line)
          }
          return lines
        }
        let lines = layout()
        while (size > 12 && (lines.length * size * 1.2 > maxHeight || lines.some(line => context.measureText(line).width > maxWidth))) { size--; lines = layout() }
        if (lines.length * size * 1.2 > maxHeight || lines.some(line => context.measureText(line).width > maxWidth)) throw new Error(`O texto de "${mark.label}" ultrapassa o espaço. Reduza ou revise o conteúdo.`)
        context.fillStyle = '#111'
        context.textBaseline = 'top'
        context.font = `${size}px Arial, sans-serif`
        lines.forEach((line, index) => context.fillText(line, x, y + index * size * 1.2))
      }
      const blob: Blob = await new Promise((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error('Falha ao gerar imagem')), 'image/png'))
      const href = URL.createObjectURL(blob)
      if(visualizacao)visualizacao.location.href=href
      else {const anchor=document.createElement('a');anchor.href=href;anchor.target='_blank';anchor.rel='noopener';anchor.click()}
      setTimeout(() => URL.revokeObjectURL(href), 30000)
      setMessage('Imagem aberta na resolução original. Confira os dados antes de utilizar.')
    } catch (error) { visualizacao?.close();setMessage('Imagem não gerada: ' + String(error)) } finally { setBusy(false) }
  }
  const salvarImagem=async()=>{
    setSalvando(true);setMessage('SALVANDO NO BANCO...')
    const confirmou=await onSave(marksRef.current.map(mark=>({...mark})))
    setSalvando(false)
    setMessage(confirmou?type+' SALVA NO BANCO':type+' AINDA NÃO SALVA NO BANCO. MANTENHA ESTA ABA ABERTA E TENTE NOVAMENTE.')
  }

  return <section className="mt-3 space-y-2">
    <div className="flex flex-wrap items-center gap-2"><strong>{type} — formulário original preenchível</strong><button type="button" className="rounded border px-3 py-2 text-xs" onClick={() => addAt(.12, .30)}>+ Texto livre</button><button type="button" disabled={!ready||salvando} className="rounded border-2 border-[#056579] bg-[#056579] px-4 py-2 text-sm font-extrabold text-white shadow-md disabled:opacity-50" onClick={()=>void salvarImagem()}>{salvando?'SALVANDO...':'💾 SALVAR '+type+' NO BANCO'}</button><button type="button" className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50" disabled={!ready || busy} onClick={() => void exportPng()}>{busy ? 'Gerando...' : 'Abrir imagem preenchida'}</button></div>
    <p className="text-xs text-muted-foreground">Toque no campo para editar e arraste pela alça azul para ajustar a posição. O rascunho neste dispositivo é temporário; use Salvar no banco para vê-lo em outras URLs e dispositivos.</p>
    <div ref={frame} className="relative mx-auto w-full max-w-[760px] overflow-hidden border bg-white" style={{ aspectRatio: `${FORM_WIDTH}/${FORM_HEIGHT}`, containerType: 'inline-size', touchAction: dragging.current ? 'none' : 'auto' }} onPointerMove={onMove} onPointerUp={() => { dragging.current = null }} onPointerCancel={() => { dragging.current = null }}>
      <img src={image} alt={'Formulário oficial ' + type} className="absolute inset-0 h-full w-full select-none" draggable={false} />
      <div className="absolute inset-0" onClick={event => { if (event.target !== event.currentTarget) return; const rect = event.currentTarget.getBoundingClientRect(); addAt((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height) }}>
        {marks.map(mark => <div key={mark.id} className="absolute flex items-start" style={{ left: `${mark.x * 100}%`, top: `${mark.y * 100}%`, width: `${mark.w * 100}%`, height: `${mark.h * 100}%`, zIndex: selected === mark.id ? 2 : 1 }} onClick={event => event.stopPropagation()}>
          <button type="button" aria-label={'Arrastar ' + mark.label} className="h-full shrink-0 bg-blue-700/70 px-0.5 text-[8px] text-white print:hidden" onPointerDown={event => { if (!frame.current) return; const rect = frame.current.getBoundingClientRect(); dragging.current = { id: mark.id, dx: (event.clientX - rect.left) / rect.width - mark.x, dy: (event.clientY - rect.top) / rect.height - mark.y }; event.currentTarget.setPointerCapture(event.pointerId); setSelected(mark.id) }}>⋮</button>
          <textarea aria-label={mark.label} value={mark.text} rows={1} onFocus={() => setSelected(mark.id)} onChange={event => { const nextText = event.target.value; persist(marksRef.current.map(item => item.id === mark.id ? { ...item, text: nextText } : item)); if (fields.some(field => field.key === mark.id)) onChange(mark.id, nextText) }} className="h-full min-w-0 flex-1 resize-none overflow-hidden bg-transparent p-0 text-black outline-1 outline-transparent focus:bg-white/80 focus:outline-blue-500" style={{ fontSize: `${mark.fontSize / FORM_WIDTH * 100}cqw`, lineHeight: 1.2 }} />
        </div>)}
      </div>
    </div>
    {selected && <div className="flex flex-wrap items-center gap-2 text-xs"><label>Tamanho da fonte <input type="number" min="12" max="38" className="w-16 rounded border px-1 py-2" value={marks.find(mark => mark.id === selected)?.fontSize || 22} onChange={event => persist(marksRef.current.map(mark => mark.id === selected ? { ...mark, fontSize: clamp(Number(event.target.value), 12, 38) } : mark))} /></label><button type="button" className="rounded border px-2 py-1" onClick={() => { persist(marksRef.current.filter(mark => mark.id !== selected)); setSelected(null) }}>Remover campo</button></div>}
    <p role={message.includes('AINDA NÃO')?'alert':'status'} className={'rounded p-2 text-sm font-bold '+(message.includes('AINDA NÃO')?'border border-red-600 text-red-700':message.includes('SALVA NO BANCO')?'border border-emerald-600 text-emerald-800':'')}>{message || 'Confira o alinhamento e os dados antes de usar o formulário.'}</p>
  </section>
}

type ModeloAnexoP6 = 'FEC'|'TAN'
type CampoAnexoP6 = {key:string;label:string;area?:boolean;page:number;x:number;y:number;w:number;h?:number;marca?:string}
const CAMPOS_ANEXO_P6:Record<ModeloAnexoP6,CampoAnexoP6[]> = {
 "FEC": [
  {
   "key": "dataObito",
   "label": "Data do óbito",
   "page": 1,
   "x": 0.22705314009661837,
   "y": 0.11016225448334757,
   "w": 0.1461352657004831,
   "h": 0.02049530315969257
  },
  {
   "key": "horaObito",
   "label": "Horário do óbito",
   "page": 1,
   "x": 0.5024154589371981,
   "y": 0.10333048676345004,
   "w": 0.11473429951690821,
   "h": 0.018787361229718188
  },
  {
   "key": "localObito",
   "label": "Local da ocorrência do óbito",
   "page": 1,
   "x": 0.3321256038647343,
   "y": 0.14688300597779674,
   "w": 0.5893719806763285,
   "h": 0.014517506404782237
  },
  {
   "key": "localCorpo",
   "label": "Local onde o corpo se encontra",
   "page": 1,
   "x": 0.3321256038647343,
   "y": 0.1776259607173356,
   "w": 0.5893719806763285,
   "h": 0.014517506404782237
  },
  {
   "key": "enderecoObito",
   "label": "Endereço do óbito",
   "page": 1,
   "x": 0.3780193236714976,
   "y": 0.19982920580700256,
   "w": 0.35990338164251207,
   "h": 0.015371477369769428
  },
  {
   "key": "municipioObito",
   "label": "Município",
   "page": 1,
   "x": 0.8248792270531401,
   "y": 0.20324508966695132,
   "w": 0.12681159420289856,
   "h": 0.016225448334756618
  },
  {
   "key": "nome",
   "label": "Nome do cadáver",
   "page": 1,
   "x": 0.2463768115942029,
   "y": 0.2578992314261315,
   "w": 0.45893719806763283,
   "h": 0.015371477369769428
  },
  {
   "key": "sexo",
   "label": "Sexo (M/F)",
   "page": 1,
   "x": 0.7669082125603864,
   "y": 0.251067463706234,
   "w": 0.010869565217391304,
   "h": 0.007685738684884714,
   "marca": "M"
  },
  {
   "key": "sexo",
   "label": "Sexo (M/F)",
   "page": 1,
   "x": 0.8297101449275363,
   "y": 0.251067463706234,
   "w": 0.010869565217391304,
   "h": 0.007685738684884714,
   "marca": "F"
  },
  {
   "key": "cpf",
   "label": "CPF",
   "page": 1,
   "x": 0.1606280193236715,
   "y": 0.2886421861656704,
   "w": 0.20048309178743962,
   "h": 0.014517506404782237
  },
  {
   "key": "rg",
   "label": "RG",
   "page": 1,
   "x": 0.46618357487922707,
   "y": 0.2886421861656704,
   "w": 0.11352657004830918,
   "h": 0.014517506404782237
  },
  {
   "key": "sus",
   "label": "Cartão SUS",
   "page": 1,
   "x": 0.716183574879227,
   "y": 0.2886421861656704,
   "w": 0.24396135265700483,
   "h": 0.017079419299743808
  },
  {
   "key": "nascimento",
   "label": "Data de nascimento",
   "page": 1,
   "x": 0.25483091787439616,
   "y": 0.3210930828351836,
   "w": 0.09541062801932366,
   "h": 0.012809564474807857
  },
  {
   "key": "idade",
   "label": "Idade",
   "page": 1,
   "x": 0.3997584541062802,
   "y": 0.3210930828351836,
   "w": 0.042270531400966184,
   "h": 0.014517506404782237
  },
  {
   "key": "ocupacao",
   "label": "Ocupação",
   "page": 1,
   "x": 0.5881642512077294,
   "y": 0.3859948761742101,
   "w": 0.33454106280193235,
   "h": 0.016225448334756618
  },
  {
   "key": "escolaridade",
   "label": "Escolaridade",
   "page": 1,
   "x": 0.21980676328502416,
   "y": 0.4210076857386849,
   "w": 0.3285024154589372,
   "h": 0.015371477369769428
  },
  {
   "key": "mae",
   "label": "Filiação: mãe",
   "page": 1,
   "x": 0.21980676328502416,
   "y": 0.4457728437233134,
   "w": 0.3285024154589372,
   "h": 0.014517506404782237
  },
  {
   "key": "pai",
   "label": "Pai",
   "page": 1,
   "x": 0.5905797101449275,
   "y": 0.4449188727583262,
   "w": 0.3309178743961353,
   "h": 0.015371477369769428
  },
  {
   "key": "endereco",
   "label": "Endereço residencial",
   "page": 1,
   "x": 0.19685990338164253,
   "y": 0.4816396242527754,
   "w": 0.3248792270531401,
   "h": 0.014517506404782237
  },
  {
   "key": "numero",
   "label": "Nº",
   "page": 1,
   "x": 0.5603864734299517,
   "y": 0.4816396242527754,
   "w": 0.035024154589371984,
   "h": 0.014517506404782237
  },
  {
   "key": "complemento",
   "label": "Complemento",
   "page": 1,
   "x": 0.7053140096618358,
   "y": 0.4816396242527754,
   "w": 0.21497584541062803,
   "h": 0.014517506404782237
  },
  {
   "key": "cep",
   "label": "CEP",
   "page": 1,
   "x": 0.16304347826086957,
   "y": 0.5226302305721605,
   "w": 0.10386473429951691,
   "h": 0.014517506404782237
  },
  {
   "key": "municipioUf",
   "label": "Município/UF",
   "page": 1,
   "x": 0.37681159420289856,
   "y": 0.533731853116994,
   "w": 0.2524154589371981,
   "h": 0.014517506404782237
  },
  {
   "key": "bairro",
   "label": "Bairro/Distrito",
   "page": 1,
   "x": 0.7608695652173914,
   "y": 0.533731853116994,
   "w": 0.1606280193236715,
   "h": 0.014517506404782237
  },
  {
   "key": "informacoesDoenca",
   "label": "Doenças/medicações/álcool/tabaco",
   "area": true,
   "page": 2,
   "x": 0.1316425120772947,
   "y": 0.12040990606319385,
   "w": 0.8236714975845411,
   "h": 0.2228864218616567
  },
  {
   "key": "doencasFamilia",
   "label": "Doenças em familiares",
   "area": true,
   "page": 2,
   "x": 0.12560386473429952,
   "y": 0.41246797608881297,
   "w": 0.8297101449275363,
   "h": 0.2655849701110162
  },
  {
   "key": "examesPendentes",
   "label": "Exames laboratoriais coletados ou pendentes",
   "area": true,
   "page": 2,
   "x": 0.12560386473429952,
   "y": 0.6865926558497011,
   "w": 0.8297101449275363,
   "h": 0.23996584116140052
  },
  {
   "key": "estabelecimento",
   "label": "Estabelecimento",
   "page": 3,
   "x": 0.30434782608695654,
   "y": 0.14346712211784798,
   "w": 0.5893719806763285,
   "h": 0.01964133219470538
  },
  {
   "key": "dataAdmissao",
   "label": "Data de admissão",
   "page": 3,
   "x": 0.38405797101449274,
   "y": 0.19214346712211786,
   "w": 0.14855072463768115,
   "h": 0.011101622544833475
  },
  {
   "key": "horaAdmissao",
   "label": "Hora da admissão",
   "page": 3,
   "x": 0.748792270531401,
   "y": 0.19214346712211786,
   "w": 0.14855072463768115,
   "h": 0.011101622544833475
  },
  {
   "key": "quadroClinico",
   "label": "Quadro clínico ao chegar",
   "area": true,
   "page": 3,
   "x": 0.13285024154589373,
   "y": 0.3125533731853117,
   "w": 0.785024154589372,
   "h": 0.3134073441502989
  },
  {
   "key": "historiaClinica",
   "label": "História clínica/cirúrgica",
   "area": true,
   "page": 3,
   "x": 0.13285024154589373,
   "y": 0.6840307429547395,
   "w": 0.785024154589372,
   "h": 0.2783945345858241
  },
  {
   "key": "causaObito",
   "label": "Possível causa determinante do óbito",
   "area": true,
   "page": 4,
   "x": 0.1461352657004831,
   "y": 0.09649871904355252,
   "w": 0.785024154589372,
   "h": 0.12382578992314261
  },
  {
   "key": "causasConsequentes",
   "label": "Causas consequentes",
   "area": true,
   "page": 4,
   "x": 0.13285024154589373,
   "y": 0.27241673783091375,
   "w": 0.785024154589372,
   "h": 0.1426131511528608
  },
  {
   "key": "causasAssociadas",
   "label": "Causas associadas",
   "area": true,
   "page": 4,
   "x": 0.13285024154589373,
   "y": 0.46883005977796754,
   "w": 0.785024154589372,
   "h": 0.14602903501280956
  },
  {
   "key": "dataEncaminhamento",
   "label": "Data do encaminhamento",
   "page": 4,
   "x": 0.3007246376811594,
   "y": 0.659265584970111,
   "w": 0.11231884057971014,
   "h": 0.013663535439795047
  },
  {
   "key": "horaEncaminhamento",
   "label": "Horário",
   "page": 4,
   "x": 0.49879227053140096,
   "y": 0.6549957301451751,
   "w": 0.0966183574879227,
   "h": 0.015371477369769428
  },
  {
   "key": "crm",
   "label": "CRM",
   "page": 4,
   "x": 0.7318840579710145,
   "y": 0.6558497011101623,
   "w": 0.1280193236714976,
   "h": 0.014517506404782237
  },
  {
   "key": "medico",
   "label": "Médico responsável",
   "page": 4,
   "x": 0.40700483091787437,
   "y": 0.6942783945345858,
   "w": 0.5072463768115942,
   "h": 0.014517506404782237
  },
  {
   "key": "especialidade",
   "label": "Especialização",
   "page": 4,
   "x": 0.2946859903381642,
   "y": 0.730999146029035,
   "w": 0.6195652173913043,
   "h": 0.013663535439795047
  },
  {
   "key": "telefone",
   "label": "Telefone de contato",
   "page": 4,
   "x": 0.26207729468599034,
   "y": 0.8035866780529461,
   "w": 0.16666666666666666,
   "h": 0.014517506404782237
  },
  {
   "key": "assinatura",
   "label": "Assinatura",
   "page": 4,
   "x": 0.19927536231884058,
   "y": 0.8394534585824082,
   "w": 0.45169082125603865,
   "h": 0.01964133219470538
  }
 ],
 "TAN": [
  {
   "key": "nome",
   "label": "Nome do falecido",
   "page": 2,
   "x": 0.19927536231884058,
   "y": 0.07435897435897436,
   "w": 0.45652173913043476,
   "h": 0.01282051282051282
  },
  {
   "key": "sexo",
   "label": "Sexo (M/F)",
   "page": 2,
   "x": 0.7258454106280193,
   "y": 0.07521367521367521,
   "w": 0.010869565217391304,
   "h": 0.007692307692307693,
   "marca": "M"
  },
  {
   "key": "sexo",
   "label": "Sexo (M/F)",
   "page": 2,
   "x": 0.7862318840579711,
   "y": 0.07521367521367521,
   "w": 0.010869565217391304,
   "h": 0.007692307692307693,
   "marca": "F"
  },
  {
   "key": "nascimento",
   "label": "Data de nascimento",
   "page": 2,
   "x": 0.2717391304347826,
   "y": 0.1094017094017094,
   "w": 0.08333333333333333,
   "h": 0.015384615384615385
  },
  {
   "key": "idade",
   "label": "Idade",
   "page": 2,
   "x": 0.40096618357487923,
   "y": 0.1094017094017094,
   "w": 0.042270531400966184,
   "h": 0.013675213675213675
  },
  {
   "key": "ocupacao",
   "label": "Ocupação",
   "page": 2,
   "x": 0.15458937198067632,
   "y": 0.18632478632478633,
   "w": 0.7330917874396136,
   "h": 0.017094017094017096
  },
  {
   "key": "escolaridade",
   "label": "Escolaridade",
   "page": 2,
   "x": 0.24396135265700483,
   "y": 0.2094017094017094,
   "w": 0.2946859903381642,
   "h": 0.013675213675213675
  },
  {
   "key": "mae",
   "label": "Filiação: mãe",
   "page": 2,
   "x": 0.2391304347826087,
   "y": 0.258974358974359,
   "w": 0.29347826086956524,
   "h": 0.01452991452991453
  },
  {
   "key": "pai",
   "label": "Pai",
   "page": 2,
   "x": 0.5748792270531401,
   "y": 0.258974358974359,
   "w": 0.3140096618357488,
   "h": 0.01452991452991453
  },
  {
   "key": "endereco",
   "label": "Endereço",
   "page": 2,
   "x": 0.21859903381642512,
   "y": 0.2948717948717949,
   "w": 0.322463768115942,
   "h": 0.013675213675213675
  },
  {
   "key": "numero",
   "label": "Nº",
   "page": 2,
   "x": 0.5809178743961353,
   "y": 0.2948717948717949,
   "w": 0.03140096618357488,
   "h": 0.013675213675213675
  },
  {
   "key": "complemento",
   "label": "Complemento",
   "page": 2,
   "x": 0.716183574879227,
   "y": 0.294017094017094,
   "w": 0.1606280193236715,
   "h": 0.01452991452991453
  },
  {
   "key": "cep",
   "label": "CEP",
   "page": 2,
   "x": 0.18719806763285024,
   "y": 0.33247863247863246,
   "w": 0.10024154589371981,
   "h": 0.013675213675213675
  },
  {
   "key": "municipio",
   "label": "Município",
   "page": 2,
   "x": 0.3743961352657005,
   "y": 0.33589743589743587,
   "w": 0.12077294685990338,
   "h": 0.01623931623931624
  },
  {
   "key": "bairro",
   "label": "Bairro",
   "page": 2,
   "x": 0.5567632850241546,
   "y": 0.3316239316239316,
   "w": 0.1473429951690821,
   "h": 0.01452991452991453
  },
  {
   "key": "uf",
   "label": "UF",
   "page": 2,
   "x": 0.7741545893719807,
   "y": 0.33760683760683763,
   "w": 0.057971014492753624,
   "h": 0.015384615384615385
  },
  {
   "key": "dataAdmissao",
   "label": "Data de internação",
   "page": 2,
   "x": 0.3079710144927536,
   "y": 0.3786324786324786,
   "w": 0.10265700483091787,
   "h": 0.01452991452991453
  },
  {
   "key": "prontuario",
   "label": "Nº do prontuário",
   "page": 2,
   "x": 0.5265700483091788,
   "y": 0.3786324786324786,
   "w": 0.20772946859903382,
   "h": 0.013675213675213675
  },
  {
   "key": "dataObito",
   "label": "Data do óbito",
   "page": 2,
   "x": 0.2717391304347826,
   "y": 0.4094017094017094,
   "w": 0.09420289855072464,
   "h": 0.013675213675213675
  },
  {
   "key": "horaObito",
   "label": "Hora do óbito",
   "page": 2,
   "x": 0.4613526570048309,
   "y": 0.40854700854700854,
   "w": 0.07125603864734299,
   "h": 0.013675213675213675
  },
  {
   "key": "responsavel",
   "label": "Familiar/responsável",
   "page": 2,
   "x": 0.20048309178743962,
   "y": 0.441025641025641,
   "w": 0.45410628019323673,
   "h": 0.013675213675213675
  },
  {
   "key": "idadeResponsavel",
   "label": "Idade",
   "page": 2,
   "x": 0.751207729468599,
   "y": 0.441025641025641,
   "w": 0.03985507246376811,
   "h": 0.013675213675213675
  },
  {
   "key": "rgResponsavel",
   "label": "RG",
   "page": 2,
   "x": 0.18478260869565216,
   "y": 0.4700854700854701,
   "w": 0.1473429951690821,
   "h": 0.013675213675213675
  },
  {
   "key": "parentesco",
   "label": "Grau de parentesco",
   "page": 2,
   "x": 0.46256038647342995,
   "y": 0.46923076923076923,
   "w": 0.42391304347826086,
   "h": 0.01452991452991453
  },
  {
   "key": "enderecoResponsavel",
   "label": "Endereço do responsável",
   "page": 2,
   "x": 0.21859903381642512,
   "y": 0.49914529914529915,
   "w": 0.5917874396135265,
   "h": 0.013675213675213675
  },
  {
   "key": "numeroResponsavel",
   "label": "Nº",
   "page": 2,
   "x": 0.8635265700483091,
   "y": 0.49914529914529915,
   "w": 0.03140096618357488,
   "h": 0.013675213675213675
  },
  {
   "key": "complementoResponsavel",
   "label": "Complemento",
   "page": 2,
   "x": 0.24516908212560387,
   "y": 0.5376068376068376,
   "w": 0.42995169082125606,
   "h": 0.01282051282051282
  },
  {
   "key": "telefone",
   "label": "Telefone",
   "page": 2,
   "x": 0.7451690821256038,
   "y": 0.5376068376068376,
   "w": 0.14130434782608695,
   "h": 0.01282051282051282
  },
  {
   "key": "diaAssinatura",
   "label": "Dia da autorização",
   "page": 2,
   "x": 0.16666666666666666,
   "y": 0.7521367521367521,
   "w": 0.04468599033816425,
   "h": 0.015384615384615385
  },
  {
   "key": "mesAssinatura",
   "label": "Mês da autorização",
   "page": 2,
   "x": 0.25483091787439616,
   "y": 0.7521367521367521,
   "w": 0.09178743961352658,
   "h": 0.015384615384615385
  },
  {
   "key": "anoAssinatura",
   "label": "Ano da autorização",
   "page": 2,
   "x": 0.37681159420289856,
   "y": 0.7521367521367521,
   "w": 0.07125603864734299,
   "h": 0.015384615384615385
  }
 ]
}
// Marcações adicionais sobre as caixas do original.
for(const {tipo,...campo} of [{"tipo":"FEC","key":"tipoObito","label":"Tipo de óbito","page":1,"x":0.178743961352657,"y":0.23569598633646455,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Fetal"},{"tipo":"FEC","key":"tipoObito","label":"Tipo de óbito","page":1,"x":0.35990338164251207,"y":0.23569598633646455,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Não fetal"},{"tipo":"FEC","key":"unidadeIdade","label":"Unidade da idade","page":1,"x":0.45410628019323673,"y":0.32621690862510677,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Anos"},{"tipo":"FEC","key":"unidadeIdade","label":"Unidade da idade","page":1,"x":0.5241545893719807,"y":0.32621690862510677,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Meses"},{"tipo":"FEC","key":"unidadeIdade","label":"Unidade da idade","page":1,"x":0.605072463768116,"y":0.32621690862510677,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Dias"},{"tipo":"FEC","key":"unidadeIdade","label":"Unidade da idade","page":1,"x":0.677536231884058,"y":0.32621690862510677,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Horas"},{"tipo":"FEC","key":"unidadeIdade","label":"Unidade da idade","page":1,"x":0.7644927536231884,"y":0.32621690862510677,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Minutos"},{"tipo":"FEC","key":"raca","label":"Raça/cor","page":1,"x":0.1678743961352657,"y":0.35098206660973524,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Branca"},{"tipo":"FEC","key":"raca","label":"Raça/cor","page":1,"x":0.25483091787439616,"y":0.35098206660973524,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Preta"},{"tipo":"FEC","key":"raca","label":"Raça/cor","page":1,"x":0.3357487922705314,"y":0.35098206660973524,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Amarela"},{"tipo":"FEC","key":"raca","label":"Raça/cor","page":1,"x":0.4396135265700483,"y":0.35098206660973524,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Parda"},{"tipo":"FEC","key":"raca","label":"Raça/cor","page":1,"x":0.5,"y":0.35098206660973524,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Indígena"},{"tipo":"FEC","key":"chegada","label":"Circunstância da chegada/falecimento","page":3,"x":0.1292270531400966,"y":0.2237403928266439,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Chegou sem vida"},{"tipo":"FEC","key":"chegada","label":"Circunstância da chegada/falecimento","page":3,"x":0.35507246376811596,"y":0.2237403928266439,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Faleceu nos primeiros socorros"},{"tipo":"FEC","key":"chegada","label":"Circunstância da chegada/falecimento","page":3,"x":0.1292270531400966,"y":0.2493595217762596,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Faleceu durante internação"},{"tipo":"FEC","key":"diasInternacao","label":"Dias de internação","page":3,"x":0.3321256038647343,"y":0.2425277540563621,"w":0.042270531400966184,"h":0.018787361229718188},{"tipo":"FEC","key":"medicoAssistiu","label":"Médico encaminhador assistiu em vida","page":4,"x":0.5615942028985508,"y":0.7677198975234842,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Sim"},{"tipo":"FEC","key":"medicoAssistiu","label":"Médico encaminhador assistiu em vida","page":4,"x":0.6328502415458938,"y":0.7677198975234842,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Não"},{"tipo":"TAN","key":"unidadeIdade","label":"Unidade da idade","page":2,"x":0.4528985507246377,"y":0.11016225448334757,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Anos"},{"tipo":"TAN","key":"unidadeIdade","label":"Unidade da idade","page":2,"x":0.5229468599033816,"y":0.11016225448334757,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Meses"},{"tipo":"TAN","key":"unidadeIdade","label":"Unidade da idade","page":2,"x":0.6038647342995169,"y":0.11016225448334757,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Dias"},{"tipo":"TAN","key":"unidadeIdade","label":"Unidade da idade","page":2,"x":0.6751207729468599,"y":0.11016225448334757,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Horas"},{"tipo":"TAN","key":"unidadeIdade","label":"Unidade da idade","page":2,"x":0.7620772946859904,"y":0.11016225448334757,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Minutos"},{"tipo":"TAN","key":"raca","label":"Raça/cor","page":2,"x":0.19082125603864733,"y":0.14517506404782238,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Branca"},{"tipo":"TAN","key":"raca","label":"Raça/cor","page":2,"x":0.2777777777777778,"y":0.14517506404782238,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Preta"},{"tipo":"TAN","key":"raca","label":"Raça/cor","page":2,"x":0.357487922705314,"y":0.14517506404782238,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Amarela"},{"tipo":"TAN","key":"raca","label":"Raça/cor","page":2,"x":0.4613526570048309,"y":0.14517506404782238,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Parda"},{"tipo":"TAN","key":"raca","label":"Raça/cor","page":2,"x":0.5471014492753623,"y":0.14517506404782238,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Indígena"},{"tipo":"TAN","key":"raca","label":"Raça/cor","page":2,"x":0.6545893719806763,"y":0.14517506404782238,"w":0.01570048309178744,"h":0.011101622544833475,"marca":"Ignorado"}] as Array<CampoAnexoP6&{tipo:ModeloAnexoP6}>) CAMPOS_ANEXO_P6[tipo].push(campo)
function htmlSeguroAnexoP6(texto:string){return texto.replace(/[&<>"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]||char))}
function tamanhoCampoAnexoP6(campo:CampoAnexoP6,texto:string,escalaFonte=1){
 const base=1.35*escalaFonte
 if(!texto)return base
 const linhas=texto.split('\n'),largura=campo.w*100
 if(!campo.area)return Math.max(.45,Math.min(base,largura/Math.max(1,texto.length*.56),(campo.h||.018)*1288/911*100/1.15))
 const tamanho=Math.min(base,Math.sqrt(largura*(campo.h||.018)*1288/911*100/Math.max(1,texto.length*.7)))
 return Math.max(.45,Math.min(tamanho,((campo.h||.018)*1288/911*100)/(linhas.length*1.15)))
}
function FormularioAnexoEditavelP6({tipo,numero,nomePaciente,idadePaciente,dataNascimento,sexo,diagnostico,prontuario,dataAdmissao,hospital,profissional,hda,crm='',dataObito='',horaObito='',hoje='',nomeMae='',cartaoSus='',valores,onChange,onSave,onClose,salvando,aviso}:{crm?:string;dataObito?:string;horaObito?:string;hoje?:string;nomeMae?:string;cartaoSus?:string;tipo:ModeloAnexoP6;numero:number;nomePaciente:string;idadePaciente:string;dataNascimento:string;sexo:string;diagnostico:string;prontuario:string;dataAdmissao:string;hospital:string;profissional:string;hda:string;valores:Record<string,string>;onChange:(key:string,value:string)=>void;onSave:(values:Record<string,string>)=>void;onClose:()=>void;salvando:boolean;aviso:string}){
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6(tipo)
 const [pagina,setPagina]=useState(1),[zoom,setZoom]=useState(100)
 const [larguraDisponivel,setLarguraDisponivel]=useState(760)
  const previewRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{const el=previewRef.current;if(!el)return;const medir=()=>setLarguraDisponivel(Math.max(1,el.clientWidth-16));medir();const ro=new ResizeObserver(medir);ro.observe(el);return()=>ro.disconnect()},[])
  const largura=larguraDisponivel*zoom/100,altura=largura*1288/911
 const campos=CAMPOS_ANEXO_P6[tipo]
 const paginas=tipo==='FEC'?4:2
 const hospitalLocal=hospitalDocumento(hospital)
  const defaults:Record<string,string>=tipo==='FEC'?{crm,especialidade:'Generalista',dataObito,horaObito,dataEncaminhamento:hoje,horaEncaminhamento:'',municipioObito:hospitalLocal?'Belém':'',localObito:'',localCorpo:'',enderecoObito:'',mae:nomeMae,sus:cartaoSus,nome:nomePaciente,nascimento:dataNascimento,idade:idadePaciente,sexo:sexo==='Masculino'?'M':sexo==='Feminino'?'F':sexo,estabelecimento:hospitalLocal?.nome||hospital,prontuario:prontuario,dataAdmissao:dataAdmissao,quadroClinico:diagnostico,historiaClinica:hda,medico:profissional}:{dataObito,horaObito,mae:nomeMae,diaAssinatura:(valores.dataAssinatura||'').split('/')[0]||'',mesAssinatura:(valores.dataAssinatura||'').split('/')[1]||'',anoAssinatura:(valores.dataAssinatura||'').split('/')[2]||'',nome:nomePaciente,nascimento:dataNascimento,idade:idadePaciente,sexo:sexo==='Masculino'?'M':sexo==='Feminino'?'F':sexo,dataAdmissao:dataAdmissao,prontuario:prontuario,responsavel:''}
 const value=(key:string)=>Object.prototype.hasOwnProperty.call(valores,key)?valores[key]:(defaults[key]||'')
  const marcacoes=(key:string)=>campos.filter(c=>c.key===key&&c.marca).map(c=>c.marca!)
 const textoCampo=(field:CampoAnexoP6)=>field.marca?(value(field.key)===field.marca?'X':''):value(field.key)
 const assinatura=['diaAssinatura','mesAssinatura','anoAssinatura']
 const campoData=(key:string,label:string,imagem?:CampoAnexoP6)=>{
   const separada=assinatura.includes(key)
   if(separada&&key!==assinatura[0])return null
   const retangulo=(f:CampoAnexoP6)=>({x:f.x*largura,y:f.y*altura,w:f.w*largura,h:(f.h||.018)*altura})
   const blocos=separada?assinatura.map(k=>retangulo(campos.find(f=>f.key===k)!)):undefined
   return <DataDocumentoP6 key={key} rotulo={label+(imagem?' no documento':'')} valor={separada?assinatura.map(value).join('/'):value(key)}
    onChange={v=>{if(separada)lerDataDocumentoP6(v).partes.forEach((p,i)=>onChange(assinatura[i],p));else onChange(key,v)}}
    folha={imagem?{modelo:tipo,chave:key,campo:retangulo(imagem),blocos,escala:1,fonte:largura*.0135*escalaFonte}:undefined}/>
 }
 const preview=()=>{
   const win=window.open('','_blank');if(!win)return
   const pages=Array.from({length:paginas},(_,i)=>i+1).map(page=>{
    const img=window.location.origin+(tipo==='FEC'?'/documentos/fec-'+page+'.jpg':'/documentos/tan-'+page+'.jpg')
    const overlays=campos.filter(field=>field.page===page&&textoCampo(field).trim()).map(field=>{
     if(dataAnexoP6(field.key)){
      const data=lerDataDocumentoP6(textoCampo(field))
      if(!data.resto){
       const tamanho=Math.min(1.35*escalaFonte,field.w*15,(field.h||.018)*120)
       return '<div class="overlay data" style="left:'+field.x*100+'%;top:'+field.y*100+'%;width:'+field.w*100+'%;height:'+(field.h||.018)*100+'%;font-size:'+tamanho+'cqw">'+data.partes.map(v=>'<span>'+htmlSeguroAnexoP6(v)+'</span>').join('<span>/</span>')+'</div>'
      }
     }
     return '<div class="overlay" style="left:'+field.x*100+'%;top:'+field.y*100+'%;width:'+field.w*100+'%;'+'height:'+(field.h||.018)*100+'%;font-size:'+tamanhoCampoAnexoP6(field,textoCampo(field),escalaFonte)+'cqw;'+'">'+htmlSeguroAnexoP6(textoCampo(field)).replace(/\n/g,'<br>')+'</div>'}).join('')
    return '<section class="page"><img src="'+img+'">'+overlays+'</section>'
   }).join('')
   win.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>'+tipo+' — Leito '+String(numero).padStart(2,'0')+'</title><style>*{box-sizing:border-box}body{margin:0;background:#e8edf4;font:14px Arial,sans-serif}.toolbar{position:sticky;top:0;padding:10px;background:#125da8;color:#fff;display:flex;justify-content:space-between;align-items:center}.toolbar button{font:inherit;padding:8px 14px;border:0;border-radius:7px}.page{position:relative;width:min(100vw,210mm);aspect-ratio:911/1288;margin:12px auto;background:#fff;container-type:inline-size;page-break-after:always}.page img{position:absolute;inset:0;width:100%;height:100%}.overlay{position:absolute;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;font-size:clamp(5px,1.05vw,10px);line-height:1.15;color:#111;font-weight:500}.overlay.data{display:grid;grid-template-columns:2fr 1fr 2fr 1fr 4fr;align-items:center;text-align:center;white-space:nowrap}@media print{body{background:#fff}.toolbar{display:none}.page{width:100%;margin:0;box-shadow:none}@page{size:A4 portrait;margin:0}}</style></head><body><header class="toolbar"><strong>'+tipo+' — Leito '+String(numero).padStart(2,'0')+'</strong><button onclick="window.print()">Imprimir / salvar como PDF</button></header>'+pages+'</body></html>')
   win.document.close()
 }
 const grupo=tipo==='FEC'?[
  ['Identificação e óbito',['nome','tipoObito','dataObito','horaObito','localObito','localCorpo','enderecoObito','municipioObito','sexo','cpf','rg','sus','nascimento','idade','unidadeIdade','raca','ocupacao','escolaridade','mae','pai','endereco','numero','complemento','cep','municipioUf','bairro']],
  ['Informações clínicas',['informacoesDoenca','doencasFamilia','examesPendentes','estabelecimento','dataAdmissao','horaAdmissao','chegada','diasInternacao','quadroClinico','historiaClinica']],
  ['Causa e médico responsável',['causaObito','causasConsequentes','causasAssociadas','dataEncaminhamento','horaEncaminhamento','crm','medico','especialidade','medicoAssistiu','telefone','assinatura']]
 ] as Array<[string,string[]]>:[
  ['Dados do falecido',['nome','sexo','nascimento','idade','unidadeIdade','raca','ocupacao','escolaridade','mae','pai','endereco','numero','complemento','cep','municipio','bairro','uf','dataAdmissao','prontuario','dataObito','horaObito']],
  ['Familiar / responsável e autorização',['responsavel','idadeResponsavel','rgResponsavel','parentesco','enderecoResponsavel','numeroResponsavel','complementoResponsavel','telefone','diaAssinatura','mesAssinatura','anoAssinatura']]
 ] as Array<[string,string[]]>
 const long=new Set(['informacoesDoenca','doencasFamilia','examesPendentes','quadroClinico','historiaClinica','causaObito','causasConsequentes','causasAssociadas','assinatura'])
 const labels=new Map(campos.map(x=>[x.key,x.label]))
 return <section {...atributosFonte} className="mt-3 space-y-3 rounded-lg border bg-card p-3">
  {controleFonte}
  <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">{tipo==='FEC'?'Formulário de Encaminhamento de Cadáver':'Termo de Autorização de Necrópsia'} — preenchível</h3><p className="text-xs text-muted-foreground">Leito {String(numero).padStart(2,'0')} · dados do paciente pré-preenchidos; revise os campos antes de gerar.</p></div><button type="button" className="rounded border px-3 py-2 text-xs" onClick={onClose}>Voltar aos documentos</button></div>
  <div className="grid min-w-0 gap-3 grid-cols-1"><details open className="p6-documento-modo"><summary>Preencher por campos</summary><div className="flex min-w-0 flex-col gap-2">
  {grupo.map(([titulo,keys],indice)=><details key={titulo} open={indice===0} className="min-w-0 w-full rounded-md border p-3"><summary className="cursor-pointer text-sm font-bold">{titulo}</summary><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">{keys.map(key=>{const label=labels.get(key)||key
   if(dataAnexoP6(key)||assinatura.includes(key)){
    const titulo=assinatura.includes(key)?'Data da autorização':label
    const data=campoData(key,titulo)
    return data&&<div key={key} className="min-w-0 text-xs font-semibold">{titulo}{data}</div>
   }
   return <label key={key} className={'text-xs font-semibold '+(long.has(key)?'sm:col-span-2':'')}>{label}{marcacoes(key).length?<select className="mt-1 w-full rounded-md border bg-background px-2 py-2 text-sm font-normal" value={value(key)} onChange={e=>onChange(key,e.target.value)}><option value="">Selecione</option>{marcacoes(key).map(m=><option key={m}>{m}</option>)}</select>:['estabelecimento','localObito','localCorpo'].includes(key)?<><select aria-label={label+' — hospital'} className="mt-1 w-full rounded-md border bg-background px-2 py-2 text-sm font-normal" value={hospitalDocumento(value(key))?.cnes||''} onChange={e=>{const h=HOSPITAIS_DOCUMENTOS.find(x=>x.cnes===e.target.value);if(h){onChange(key,h.nome);if(key==='localCorpo'){onChange('enderecoObito',h.endereco);onChange('municipioObito','Belém')}}}}><option value="">Selecione (opcional)</option>{HOSPITAIS_DOCUMENTOS.map(h=><option key={h.cnes} value={h.cnes}>{h.rotulo}</option>)}</select><input className="mt-1 w-full rounded-md border bg-background px-2 py-2 text-sm font-normal" value={value(key)} onChange={e=>onChange(key,e.target.value)}/></>:long.has(key)?<textarea className="mt-1 min-h-20 w-full rounded-md border bg-background px-3 py-2 text-sm font-normal" value={value(key)} onChange={e=>onChange(key,e.target.value)}/>:<input className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm font-normal" value={value(key)} onChange={e=>onChange(key,e.target.value)}/>}</label>})}</div></details>)}
  </div></details><details className="p6-documento-modo"><summary>Preencher na imagem</summary><section className="min-w-0 space-y-2" aria-label={tipo+' — documento original editável'}>
   <div className="flex flex-wrap items-center gap-2"><b className="text-sm">Documento original — clique nos campos para editar</b><div className="ml-auto"><ControleZoom valor={zoom} onChange={setZoom} padrao={100} rotulo="Zoom do documento"/></div></div>
   <nav className="flex flex-wrap gap-2" aria-label={'Páginas do '+tipo}>{Array.from({length:paginas},(_,i)=>i+1).map(n=><button key={n} type="button" aria-pressed={pagina===n} className={'rounded-md border px-3 py-1.5 text-sm '+(pagina===n?'bg-primary text-primary-foreground':'')} onClick={()=>setPagina(n)}>Página {n}</button>)}</nav>
   <div ref={previewRef} className="max-h-[80vh] overflow-auto rounded border bg-muted p-2"><div className="p6-anexo-documento relative shrink-0 bg-white text-black shadow" style={{width:largura,height:altura}}>
    <img src={'/documentos/'+tipo.toLowerCase()+'-'+pagina+'.jpg'} alt={tipo+' — modelo original, página '+pagina} draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none"/>
    {campos.filter(f=>f.page===pagina).map(f=>{if(dataAnexoP6(f.key)||assinatura.includes(f.key))return campoData(f.key,f.label,f)
    const Controle=f.area?'textarea':'input';return <Controle key={f.key+'_'+f.page+(f.marca||'')} aria-label={f.label+(f.marca?' '+f.marca:'')+' no documento'} title={f.label} type={f.marca?'checkbox':undefined} checked={f.marca?value(f.key)===f.marca:undefined} value={f.marca?undefined:value(f.key)} onChange={e=>onChange(f.key,f.marca?((e.target as HTMLInputElement).checked?f.marca:''):e.target.value)} className="absolute m-0 rounded-none border border-sky-300/50 bg-sky-100/20 text-black outline-none focus:z-10 focus:bg-sky-100" ref={(el:HTMLInputElement|HTMLTextAreaElement|null)=>{if(el)for(const [k,v] of Object.entries({position:'absolute',left:f.x*largura+'px',top:f.y*altura+'px',width:f.w*largura+'px',height:(f.h||.018)*altura+'px','min-height':'0','min-width':'0','max-height':'none','max-width':'none','box-sizing':'border-box','font-family':'Arial, sans-serif','font-size':tamanhoCampoAnexoP6(f,value(f.key))*escalaFonte*largura/100+'px','font-weight':'500','line-height':'1.15',padding:'0 1px',margin:'0','border-radius':'0',resize:'none',overflow:'hidden'}))el.style.setProperty(k,v,'important')}}/>})}
   </div></div>
  </section></details></div>
  <div className="flex flex-wrap items-center gap-2"><button type="button" disabled={salvando} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50" onClick={()=>onSave({...defaults,...valores})}>{salvando?'Salvando…':'Salvar rascunho no leito'}</button><button type="button" className="rounded-md border px-4 py-2 text-sm font-bold" onClick={preview}>Gerar prévia preenchida</button>{aviso&&<span className="text-xs font-semibold">{aviso}</span>}</div>
 </section>
}


export function DocumentosProntuarioP6({ s, update, confirmarSalvamento, numero, hoje, hospital='', profissional='',setor='UTI',leitosDocumentos }: Props) {
  const destinoPesquisa=useContext(DestinoDocumentoPesquisaP6)
  const [buscaDocumento,setBuscaDocumento]=useState(''),[buscaDocumentoAberta,setBuscaDocumentoAberta]=useState(false)
  const [selecao,setSelecao]=useState<'parenteral'|'parenteralPinotti'|'pep'|ModeloHospitalar|ModeloAnexoP6|'phm'|'hemopaRev3'|'receituario'|'laudo'|'referenciaContrarreferencia'|'lfLam'|`sinan-${string}`|'sivep-malaria'|''>('')
  const [edicaoAberta,setEdicaoAberta]=useState(false)
  const [phmAberto,setPhmAberto]=useState(false)
  const [type,setType]=useState<'AIH'|'APAC'|ModeloHospitalar>('antimicrobiano')
  const [anexoSelecionado,setAnexoSelecionado]=useState<ModeloAnexoP6|null>(null)
  const [documentoSimples,setDocumentoSimples]=useState<'receituario'|'laudo'|null>(null)
  const [salvandoFormulario,setSalvandoFormulario]=useState(false)
  const [avisoFormulario,setAvisoFormulario]=useState('')
  const [overrides,setOverrides]=useState<Record<'AIH'|'APAC',Record<string,string>>>({AIH:{},APAC:{}})
  const persisted=documentosState(s)
  const pacienteChave = [value(s,'prontuario'), value(s,'nomeCompleto')].join('|')
  const pacienteAtualRef=useRef(pacienteChave)
  pacienteAtualRef.current=pacienteChave
  const imagensSalvas=persisted.formulariosImagem?.pacienteChave===pacienteChave?persisted.formulariosImagem.rascunhos:{}
  const [rascunhos,setRascunhos]=useState<Partial<Record<ModeloHospitalar,Record<string,string>>>>(
    persisted.formulariosHospitalares?.pacienteChave===pacienteChave ? persisted.formulariosHospitalares.rascunhos : {}
  )
  const [rascunhosAnexo,setRascunhosAnexo]=useState<Partial<Record<ModeloAnexoP6,Record<string,string>>>>(
    persisted.formulariosAnexos?.pacienteChave===pacienteChave ? persisted.formulariosAnexos.rascunhos : {}
  )
  useEffect(()=>{
    const novos=documentosState(s).formulariosHospitalares
    setRascunhos(novos?.pacienteChave===pacienteChave ? novos.rascunhos : {})
    const novosAnexos=documentosState(s).formulariosAnexos
    setRascunhosAnexo(novosAnexos?.pacienteChave===pacienteChave ? novosAnexos.rascunhos : {})
    setSelecao('');setEdicaoAberta(false);setPhmAberto(false);setAnexoSelecionado(null);setDocumentoSimples(null);setAvisoFormulario('');setSalvandoFormulario(false);setOverrides({AIH:{},APAC:{}})
  // Troca de paciente no mesmo leito; o rascunho anterior nunca migra automaticamente.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[pacienteChave])
  const ehModeloHospitalar=(item:typeof type):item is Exclude<ModeloHospitalar,'AIH'|'APAC'>=>item!=='AIH'&&item!=='APAC'
  const alterarFormulario=(modelo:ModeloHospitalar,nome:string,valorNovo:string)=>setRascunhos(anteriores=>({...anteriores,[modelo]:{...anteriores[modelo],[nome]:valorNovo}}))
  const salvarAnexo=async(tipo:ModeloAnexoP6,campos:Record<string,string>)=>{
    const snapshot={...campos},novos={...rascunhosAnexo,[tipo]:snapshot}
    setRascunhosAnexo(novos);setSalvandoFormulario(true);setAvisoFormulario('SALVANDO NO BANCO...')
    persistDocument({formulariosAnexos:{pacienteChave,rascunhos:novos}})
    const confirmou=await confirmarSalvamento(dados=>{const gravado=documentosState(dados).formulariosAnexos;return gravado?.pacienteChave===pacienteChave&&mesmoConteudo(gravado.rascunhos[tipo]||{},snapshot)})
    setSalvandoFormulario(false);setAvisoFormulario(confirmou?'RASCUNHO SALVO NO BANCO':'RASCUNHO AINDA NÃO CONFIRMADO NO BANCO. MANTENHA ESTA ABA ABERTA E TENTE NOVAMENTE.')
  }
  const salvarFormulario=async(campos:Record<string,string>)=>{
    const modelo=type, snapshot={...campos},novos={...rascunhos,[modelo]:snapshot}
    setRascunhos(novos)
    setSalvandoFormulario(true);setAvisoFormulario('SALVANDO NO BANCO...')
    persistDocument({formulariosHospitalares:{pacienteChave,rascunhos:novos}})
    const confirmou=await confirmarSalvamento(dados=>{
      const gravado=documentosState(dados).formulariosHospitalares
      return gravado?.pacienteChave===pacienteChave&&mesmoConteudo(gravado.rascunhos[modelo]||{},snapshot)
    })
    if(pacienteAtualRef.current!==pacienteChave)return
    setSalvandoFormulario(false)
    setAvisoFormulario(confirmou?'RASCUNHO SALVO NO BANCO':'RASCUNHO AINDA NÃO CONFIRMADO NO BANCO. MANTENHA ESTA ABA ABERTA E TENTE NOVAMENTE.')
  }
  const salvarImagem=async(tipo:'AIH'|'APAC',marcas:FormMark[])=>{
    const campos={...imagensSalvas[tipo]?.campos,...overrides[tipo],...Object.fromEntries(marcas.filter(mark=>(tipo==='AIH'?AIH_FIELDS:APAC_FIELDS).some(field=>field.key===mark.id)).map(mark=>[mark.id,mark.text]))}
    const snapshot={campos,marcas}
    update(old=>{const docs=documentosState(old),anteriores=docs.formulariosImagem?.pacienteChave===pacienteChave?docs.formulariosImagem.rascunhos:{};return {...old,documentosP6:{...docs,formulariosImagem:{pacienteChave,rascunhos:{...anteriores,[tipo]:snapshot}}}} as LeitoState})
    return confirmarSalvamento(dados=>{
      const gravado=documentosState(dados).formulariosImagem
      return gravado?.pacienteChave===pacienteChave&&mesmoConteudo(gravado.rascunhos[tipo],snapshot)
    })
  }
  const dadosClinicos=s as LeitoState&{hdaP6?:string;evolucoesEstruturadasP6?:Array<{evolucao:string}>}
  const ultimaEvolucao=dadosClinicos.evolucoesEstruturadasP6?.at(-1)?.evolucao||''
  const evolucaoAutomatica=/^#\s*(?:NOME|IDADE)/m.test(ultimaEvolucao)?(ultimaEvolucao.match(/(?:^|\n)# EVOLUÇÃO:?\s*\n([\s\S]*?)(?=\n#|$)/)?.[1]?.trim()||''):ultimaEvolucao
  const perfilMedico=profissionalDaSessao()?.perfil
  const [cpfProfissional,setCpfProfissional]=useState('')
  useEffect(()=>{let ativo=true;if(profissionalDaSessao()?.modo==='profissional')comRenovacaoExclusiva(()=>fetch('/api/auth?documentoProfissional=1',{cache:'no-store',signal:AbortSignal.timeout(10000)})).then(async r=>r.ok?r.json():null).then(d=>{if(ativo)setCpfProfissional(typeof d?.cpf==='string'?d.cpf:'')}).catch(()=>{});return()=>{ativo=false}},[perfilMedico?.id])
  const crm=perfilMedico?(perfilMedico.crmUf+' '+perfilMedico.crmNumero):profissional.match(/CRM\s*(?:[-/]?\s*[A-Z]{2})?\s*[:.]?\s*(\d+(?:[-/]\d+)?)/i)?.[1]||''
  const medico=perfilMedico?.nomeCompleto||cleanProfessionalName(profissional)
  const dadosHospitalares:Partial<Record<ModeloHospitalar,Record<string,string>>>={
    antimicrobiano:{REGISTRO:value(s,'prontuario'),SEXO:value(s,'sexo'),'CLÍNICA':'UTI',LEITO:String(numero).padStart(2,'0'),'Diagnóstico de base':value(s,'diag')},
    controlados:Object.fromEntries(Array.from({length:6},(_,i)=>[i===0?'Carimbo':'Carimbo_'+(i+1),[medico,crm?'CRM '+crm:''].filter(Boolean).join(' — ')])),
    sumarioAlta:{LEITO:String(numero).padStart(2,'0'),REGISTRO:crm,'MÉDICO REGISTRO':medico,'NOME LEGÍVEL DO RESP PREENCHIMENTO DO SUMÁRIO':medico,'CID PRINCIPAL':persisted.aihCidSelecionado||persisted.cidSelecionado||value(s,'cid'),'secao:motivo':value(s,'diag'),'secao:historia':dadosClinicos.hdaP6||'','secao:evolucao':evolucaoAutomatica,...(s.desfecho?.tipo==='Alta'&&s.desfecho.data?{fill_33:formatDateBR(s.desfecho.data)}:{})}
  }
  // A ficha de antimicrobiano é do leito atual. Só os controlados
  // permitem selecionar a prescrição de outro leito por via.
  const usaOrdens=edicaoAberta&&(selecao==='antimicrobiano'||selecao==='controlados')
  const ordensAtuais=useMemo(()=>usaOrdens?ordensImpressos(s):[],[usaOrdens,s])
  const sugestoes=useMemo(()=>selecao==='antimicrobiano'||selecao==='controlados'
    ?nomesAtuaisImpresso(ordensAtuais,selecao):[],[ordensAtuais,selecao])
  const outrosLeitos=selecao==='controlados'||selecao==='sumarioAlta'?leitosDocumentos:undefined
  const pacientesDocumentos=useMemo(()=>edicaoAberta&&['antimicrobiano','controlados','sumarioAlta'].includes(selecao)?Object.entries({...outrosLeitos,[numero]:s}).filter(([,pac])=>pac.nomeCompleto?.trim()).map(([leito,pac])=>{
    const atual=Number(leito)===numero
    const ordens=atual?ordensAtuais:selecao==='controlados'?ordensImpressos(pac):[]
    const medicamentos=selecao==='controlados'?(atual?sugestoes:nomesAtuaisImpresso(ordens,'controlados')):[]
    const dados=pac as LeitoState&{hdaP6?:string;evolucoesEstruturadasP6?:Array<{evolucao:string}>}
    const evolucao=dados.evolucoesEstruturadasP6?.at(-1)?.evolucao||''
    const docs=documentosState(pac)
    return {leito:Number(leito),nome:pac.nomeCompleto,setor:'UTI — LEITO '+String(leito).padStart(2,'0'),medicamentos,ordens,sumario:{'PACIENTE LEITO':pac.nomeCompleto,LEITO:String(leito).padStart(2,'0'),fill_32:formatDateBR(pac.admissaoHospital||''),fill_33:pac.desfecho?.tipo==='Alta'?formatDateBR(pac.desfecho.data):'', 'CID PRINCIPAL':docs.aihCidSelecionado||docs.cidSelecionado||pac.cid||'','secao:motivo':pac.diag||'','secao:historia':dados.hdaP6||'','secao:evolucao':/^#\s*(?:NOME|IDADE)/m.test(evolucao)?(evolucao.match(/(?:^|\n)# EVOLUÇÃO:?\s*\n([\s\S]*?)(?=\n#|$)/)?.[1]?.trim()||''):evolucao}}
  }):[],[edicaoAberta,selecao,outrosLeitos,numero,s,ordensAtuais,sugestoes])
  const hospitalOficial=hospitalDocumento(hospital)
  const formularioOficialAberto=edicaoAberta&&(selecao==='AIH'||selecao==='APAC')
  const resumoExames=useMemo(()=>formularioOficialAberto?resumoExamesDocumentoP6(s):'',[formularioOficialAberto,s])
  const base={...defaultsFor(s,hoje,hospital,profissional,resumoExames),laboratorio:resumoExames,outrosExames:resumoExames,numeroDocProfissional:cpfProfissional,...(hospitalOficial?{hospital:hospitalOficial.nome,cnes:hospitalOficial.cnes,executante:hospitalOficial.nome,cnesExecutante:hospitalOficial.cnes}:{hospital:'',cnes:'',executante:'',cnesExecutante:''}),sexoMasc:sexoMarcado(value(s,'sexo'),false)?'sim':'',sexoFem:sexoMarcado(value(s,'sexo'),true)?'sim':'',sintomas:dadosClinicos.hdaP6||value(s,'hda')||value(s,'diag')}
  const aihDefaults={...base,cidPrincipal:persisted.aihCidSelecionado||persisted.cidSelecionado||value(s,'cid'),procedimento:persisted.aihProcedimentoNome||persisted.procedimentoNome||'',codigoProcedimento:persisted.aihProcedimentoCodigo||persisted.procedimentoCodigo||''}
  const apacDefaults={...base,cidPrincipal:'',procedimento:persisted.apacExameSelecionado?.nome||'',codigoProcedimento:persisted.apacExameSelecionado?.codigo||''}
  const values:Record<string,string>={...(type==='AIH'?aihDefaults:apacDefaults),...(!ehModeloHospitalar(type)?imagensSalvas[type]?.campos||{}:{}),...(ehModeloHospitalar(type)?{}:overrides[type])}
  const [cidQuery,setCidQuery]=useState(aihDefaults.cidPrincipal)
  const [cidDestino,setCidDestino]=useState('cidPrincipal')
  const pesquisaCidRef=useRef<HTMLInputElement>(null)
  const procedimentoRef=useRef<HTMLInputElement>(null)
  const [cidSuggestions,setCidSuggestions]=useState<{codigo:string;nome:string}[]>([])
  const [cidInfo,setCidInfo]=useState<{descricao?:string;procedimentos:PersistedProcedure[];subcids?:SubcidRelacionado[];mensagem?:string}>({descricao:persisted.aihCidDescricao||persisted.cidDescricao,procedimentos:persisted.cidProcedimentos||[]})
  const cidRequestRef=useRef(0)
  const [apacBusca,setApacBusca]=useState('')
  const [competencia,setCompetencia]=useState(persisted.competencia||'')
  const [apacCatalogo,setApacCatalogo]=useState<ApacExameSus[]>(APAC_EXAMES_SUS)
  useEffect(()=>{let ativo=true;fetch('/api/sigtap-exames?todos=1').then(async response=>{if(!response.ok)return;const data=await response.json();const procedimentos=Array.isArray(data.procedimentos)?data.procedimentos.map((item:unknown)=>{const row=item as Record<string,unknown>;return {codigo:String(row.codigo||''),nome:String(row.nome||''),grupo:'SUS '+String(row.codigo||'').slice(0,2)}}).filter((item:ApacExameSus)=>item.codigo&&item.nome):[];if(ativo&&procedimentos.length)setApacCatalogo(procedimentos)}).catch(()=>{});return()=>{ativo=false}},[])
  useEffect(()=>{
    const q=cidQuery.trim()
    if(q.length<2){setCidSuggestions([]);return}
    let ativo=true
    const timer=setTimeout(()=>fetch('/api/cid-sigtap?q='+encodeURIComponent(q)).then(r=>r.json()).then(data=>{if(ativo)setCidSuggestions(Array.isArray(data.cids)?data.cids:[])}).catch(()=>{if(ativo)setCidSuggestions([])}),180)
    return()=>{ativo=false;clearTimeout(timer)}
  },[cidQuery])
  const persistDocument=(patch:Partial<DocumentosP6State>)=>update(old=>[value(old,'prontuario'),value(old,'nomeCompleto')].join('|')===pacienteChave?({...old,documentosP6:{...documentosState(old),...patch}}) as LeitoState:old)
  const setField=(key:string,valueNext:string)=>{if(!ehModeloHospitalar(type))alterarFormulario(type,key,valueNext);if(!ehModeloHospitalar(type))setOverrides(prev=>({...prev,[type]:{...prev[type],[key]:valueNext}}))}
  const selecionarCid=(item:{codigo:string;nome:string})=>{
    if(cidDestino!=='cidPrincipal'){alterarFormulario('AIH',cidDestino,item.codigo);setOverrides(prev=>({...prev,AIH:{...prev.AIH,[cidDestino]:item.codigo}}));setCidQuery(item.codigo+' — '+item.nome);setCidSuggestions([]);return}
    const pedido=++cidRequestRef.current
    alterarFormulario('AIH','cidPrincipal',item.codigo);alterarFormulario('AIH','codigoProcedimento','');alterarFormulario('AIH','procedimento','')
    setCidQuery(item.codigo+' — '+item.nome);setCidSuggestions([]);setCidInfo({descricao:item.nome,procedimentos:[],mensagem:'Carregando procedimentos relacionados…'})
    setOverrides(prev=>({...prev,AIH:{...prev.AIH,cidPrincipal:item.codigo,codigoProcedimento:'',procedimento:''}}))
    persistDocument({aihCidSelecionado:item.codigo,aihCidDescricao:item.nome,aihProcedimentoCodigo:'',aihProcedimentoNome:'',cidSelecionado:item.codigo,cidDescricao:item.nome,cidProcedimentos:[],procedimentoCodigo:'',procedimentoNome:''})
    update(old=>({...old,cid:item.codigo,procedimento:''}) as LeitoState)
    fetch('/api/cid-sigtap?cid='+encodeURIComponent(item.codigo)).then(r=>r.json()).then(data=>{if(pedido!==cidRequestRef.current)return;const procedimentos=Array.isArray(data.procedimentos)?data.procedimentos:[],subcids=Array.isArray(data.subcids)?data.subcids:[];if(data.competencia){setCompetencia(String(data.competencia));persistDocument({competencia:String(data.competencia)})}setCidInfo({descricao:data.descricao||item.nome,procedimentos,subcids,mensagem:procedimentos.length?'':'Nenhum procedimento diretamente vinculado a este CID nesta competência.'});persistDocument({aihCidDescricao:data.descricao||item.nome,cidDescricao:data.descricao||item.nome,cidProcedimentos:procedimentos})}).catch(()=>{if(pedido===cidRequestRef.current)setCidInfo({descricao:item.nome,procedimentos:[],mensagem:'Não foi possível carregar o catálogo local.'})})
  }
  const selecionarProcedimento=(item:PersistedProcedure & {grupo?:string})=>{
    if(type==='AIH'){
      alterarFormulario('AIH','codigoProcedimento',item.codigo);alterarFormulario('AIH','procedimento',item.nome)
      setOverrides(prev=>({...prev,AIH:{...prev.AIH,codigoProcedimento:item.codigo,procedimento:item.nome}}))
      persistDocument({aihProcedimentoCodigo:item.codigo,aihProcedimentoNome:item.nome,procedimentoCodigo:item.codigo,procedimentoNome:item.nome})
      update(old=>({...old,procedimento:item.nome}) as LeitoState)
    }else{
      alterarFormulario('APAC','codigoProcedimento',item.codigo);alterarFormulario('APAC','procedimento',item.nome)
      setOverrides(prev=>({...prev,APAC:{...prev.APAC,codigoProcedimento:item.codigo,procedimento:item.nome}}))
      persistDocument({apacExameSelecionado:item})
    }
  }
  const apacAberta=edicaoAberta&&selecao==='APAC'
  const apacFiltrados=useMemo(()=>{
    if(!apacAberta)return []
    const termo=normalizarBuscaProcedimento(apacBusca)
    return (termo?apacCatalogo.filter(item=>normalizarBuscaProcedimento(item.codigo).includes(termo)||normalizarBuscaProcedimento(item.nome).includes(termo)):apacCatalogo).slice(0,80)
  },[apacAberta,apacCatalogo,apacBusca])
  const area='mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm'
  const confirmarModelo=(modelo=selecao)=>{
    setSelecao(modelo);setBuscaDocumentoAberta(false)
    if(!modelo)return
    setPhmAberto(modelo==='phm');setAnexoSelecionado(modelo==='FEC'||modelo==='TAN'?modelo:null)
    setDocumentoSimples(modelo==='receituario'||modelo==='laudo'?modelo:null)
    if(modelo==='AIH'||modelo==='APAC'||modelo==='antimicrobiano'||modelo==='controlados'||modelo==='sumarioAlta')setType(modelo)
    setAvisoFormulario('');setEdicaoAberta(true)
  }
  useEffect(()=>{if(!destinoPesquisa)return;const modelo=MODELOS_DOCUMENTOS_P6.find(([id])=>id===destinoPesquisa.id);if(modelo){setBuscaDocumento(modelo[1]);confirmarModelo(modelo[0] as typeof selecao)}},[destinoPesquisa])
  const documentosFiltrados=useMemo(()=>{
    const termos=normalizarBuscaDocumentoP6(buscaDocumento).split(/\s+/).filter(Boolean)
    return MODELOS_DOCUMENTOS_P6.filter(([id,nome])=>{
      const ficha=FICHAS_SINAN_P6.find(f=>f.id===id)
      const texto=normalizarBuscaDocumentoP6(nome+' '+(ficha?.aliases||'')+(id.startsWith('parenteral')?' NPT NPP':'')+(id==='lfLam'?' LF LAN LF LAM LFLAM':''))
      return termos.every(termo=>texto.includes(termo))
    })
  },[buscaDocumento])
  return <section className="min-w-0"><div className="relative flex flex-wrap items-end gap-2">
    <label className="min-w-0 flex-1 text-sm font-semibold">Pesquisar documento ou doença
      <input role="combobox" aria-label="Pesquisar documento ou doença" aria-expanded={buscaDocumentoAberta} aria-controls="p6-documentos-resultados" autoComplete="off" className="mt-1 w-full rounded-md border bg-background px-3 py-2" value={buscaDocumento} placeholder="Digite o documento, doença ou agravo. Ex.: SINAN, dengue, meningite" onFocus={()=>setBuscaDocumentoAberta(true)} onChange={e=>{setBuscaDocumento(e.target.value);setBuscaDocumentoAberta(true)}} onKeyDown={e=>{if(e.key==='Escape')setBuscaDocumentoAberta(false);if(e.key==='Enter'&&documentosFiltrados.length){e.preventDefault();confirmarModelo(documentosFiltrados[0][0] as typeof selecao)}}}/>
    </label>
    {buscaDocumentoAberta&&<div id="p6-documentos-resultados" role="listbox" aria-label="Documentos encontrados" className="absolute left-0 right-0 top-full z-40 mt-1 max-h-72 overflow-y-auto rounded-lg border bg-background shadow-lg">
     {documentosFiltrados.map(([id,nome])=><button key={id} type="button" role="option" aria-selected={selecao===id} className="block w-full border-b px-3 py-3 text-left text-sm hover:bg-accent focus:bg-accent" onClick={()=>{setBuscaDocumento(nome);confirmarModelo(id as typeof selecao)}}>{nome}{FICHAS_SINAN_P6.find(f=>f.id===id)?.tipo==='apoio'&&<span className="ml-2 text-xs text-amber-700">Ficha de apoio — conferir sistema específico</span>}</button>)}
     {!documentosFiltrados.length&&<p className="p-3 text-sm">Nenhum documento encontrado. Tente o nome da doença ou uma abreviação.</p>}
    </div>}
    {edicaoAberta&&<button data-p6-x type="button" onClick={()=>{setEdicaoAberta(false);setBuscaDocumentoAberta(false)}} aria-label="Fechar edição" className="p6-fechar-clinico">×</button>}
  </div>
    {edicaoAberta&&((selecao==='parenteral'||selecao==='parenteralPinotti'||selecao==='pep')?<DocumentosAdicionadosP6 key={selecao+':'+pacienteChave+':'+s.dataNascimento} id={selecao} s={s} numero={numero} setor={setor} hoje={hoje} hospital={hospital} profissional={[medico,crm&&'CRM '+crm].filter(Boolean).join(' — ')} update={update} confirmarSalvamento={confirmarSalvamento}/>: (selecao==='sivep-malaria'||selecao.startsWith('sinan-'))?<SinanDocumentoP6 key={selecao+':'+pacienteChave+':'+s.dataNascimento} id={selecao} s={s} hoje={hoje} hospital={hospital} update={update} confirmarSalvamento={confirmarSalvamento}/>:selecao==='hemopaRev3'?<HemopaRev3Documento key={'hemopa:'+setor+':'+numero+':'+pacienteChave} s={s} numero={numero} setor={setor} hoje={hoje} hospital={hospital} profissional={[medico,crm&&'CRM '+crm].filter(Boolean).join(' — ')} update={update} confirmarSalvamento={confirmarSalvamento}/>:phmAberto?<PhmDocumento key={pacienteChave} s={s} numero={numero} hoje={hoje} profissional={[medico,crm&&'CRM '+crm].filter(Boolean).join(' — ')} update={update} onClose={()=>{setPhmAberto(false);setEdicaoAberta(false)}}/>
    :selecao==='lfLam'?<SolicitacaoLfLamP6 key={'lfLam:'+pacienteChave+':'+s.dataNascimento+':'+s.admissaoHospital} s={s} update={update} confirmarSalvamento={confirmarSalvamento} hoje={hoje} hospital={hospital} profissional={profissional}/>
    :selecao==='referenciaContrarreferencia'?<ReferenciaContrarreferenciaP6 key={'referencia:'+pacienteChave+':'+s.dataNascimento+':'+s.admissaoHospital} s={s} update={update} confirmarSalvamento={confirmarSalvamento} hoje={hoje} hospital={hospital} profissional={profissional}/>
    :documentoSimples==='receituario'?<ReceituarioDuasVias key={'receituario:'+pacienteChave} s={s} update={update} hoje={hoje} hospital={hospital} profissional={profissional}/>
    :documentoSimples==='laudo'?<LaudoMedicoP6 key={'laudo:'+pacienteChave} s={s} update={update} confirmarSalvamento={confirmarSalvamento} hoje={hoje} hospital={hospital} profissional={profissional}/>
    :anexoSelecionado ? <FormularioAnexoEditavelP6 tipo={anexoSelecionado} numero={numero} nomePaciente={value(s,'nomeCompleto')} idadePaciente={idadeNoDia(s,hoje)} dataNascimento={formatDateBR(value(s,'dataNascimento'))} sexo={value(s,'sexo')} nomeMae={s.nomeMae} cartaoSus={s.cartaoSus} diagnostico={value(s,'diag')} prontuario={value(s,'prontuario')} dataAdmissao={formatDateBR(value(s,'admissaoHospital'))} hospital={hospital} profissional={medico} crm={crm} dataObito={s.desfecho?.tipo==='Óbito'?formatDateBR(s.desfecho.data):''} horaObito={s.desfecho?.tipo==='Óbito'?s.desfecho.hora:''} hoje={formatDateBR(hoje)} hda={value(s,'hdaP6')||value(s,'hda')} valores={rascunhosAnexo[anexoSelecionado]||{}} onChange={(key,v)=>setRascunhosAnexo(old=>({...old,[anexoSelecionado]:{...old[anexoSelecionado],[key]:v}}))} onSave={valores=>void salvarAnexo(anexoSelecionado,valores)} onClose={()=>{setAnexoSelecionado(null);setEdicaoAberta(false)}} salvando={salvandoFormulario} aviso={avisoFormulario}/> : ehModeloHospitalar(type) ? <FormularioHospitalarP6 key={type+':'+pacienteChave} modelo={type} pacientesDocumentos={pacientesDocumentos} leitoOrigem={numero} nomePaciente={value(s,'nomeCompleto')} idadePaciente={idadeNoDia(s,hoje)} dataHoje={formatDateBR(hoje)} dataAdmissao={formatDateBR(value(s,'admissaoHospital'))} setor={`UTI — LEITO ${String(numero).padStart(2,'0')}`} sugestoes={sugestoes} catalogo={type==='antimicrobiano'?ANTIMICROBIANOS:type==='controlados'?CONTROLADOS_IMPRESSOS:[]} dadosAutomaticos={dadosHospitalares[type]} valores={rascunhos[type]||{}} onChange={(nome,valorNovo)=>alterarFormulario(type,nome,valorNovo)} onSave={campos=>void salvarFormulario(campos)} salvando={salvandoFormulario} avisoSalvamento={avisoFormulario}/> : <>
    <SinanDocumentoP6 key={'hospitalar:'+type+':'+pacienteChave} id={'hospitalar-'+type} fichaPersonalizada={{nome:type,fonte:'/modelos/hospitalares/'+type+'.pdf'}} modeloPersonalizado={modelosHospitalares[type] as unknown as ModeloSinanP6} onPesquisarCampo={type==='AIH'?key=>{if(key.startsWith('cid')){setCidDestino(key);setCidQuery('');requestAnimationFrame(()=>{pesquisaCidRef.current?.focus();pesquisaCidRef.current?.scrollIntoView({block:'center',behavior:'smooth'})})}else {procedimentoRef.current?.focus();procedimentoRef.current?.scrollIntoView({block:'center',behavior:'smooth'})}}:undefined} camposFixos={type==='AIH'?{setor:'UTI',carater:'URGENTE',...(cpfProfissional?{documentoTipo:'CPF',numeroDocProfissional:cpfProfissional}:{})}:undefined} dadosAutomaticos={{...values,cns:s.cartaoSus||values.cns||'',mae:s.nomeMae||values.mae||''}} s={s} hoje={hoje} hospital={hospital} update={update} confirmarSalvamento={confirmarSalvamento}/>
    {type==='AIH'?<><div className="relative mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2"><label className="text-xs font-semibold">{cidDestino==='cidPrincipal'?'CID-10 principal':cidDestino==='cidSecundario'?'CID-10 secundário':'CID-10 associado'}<input ref={pesquisaCidRef} className={area} value={cidQuery} onChange={e=>{cidRequestRef.current++;setCidQuery(e.target.value);setCidInfo({procedimentos:[],mensagem:'Selecione um CID para carregar os procedimentos relacionados.'});setOverrides(prev=>({...prev,AIH:{...prev.AIH,[cidDestino]:e.target.value,...(cidDestino==='cidPrincipal'?{codigoProcedimento:'',procedimento:''}:{})}}))}} placeholder="Digite código ou descrição do CID" autoComplete="off"/>{cidSuggestions.length>0&&<div className="absolute z-30 mt-1 max-h-60 w-[calc(50%-0.25rem)] overflow-auto rounded-md border bg-popover shadow-lg" role="listbox" aria-label="Sugestões de CID-10">{cidSuggestions.map(item=><button key={item.codigo} type="button" role="option" aria-selected={false} className="block w-full border-b px-3 py-2 text-left text-sm hover:bg-accent" onClick={()=>selecionarCid(item)}><strong>{item.codigo}</strong> — {item.nome}</button>)}</div>}</label><label className="text-xs font-semibold">Código do procedimento<input ref={procedimentoRef} className={area} value={values.codigoProcedimento||''} onChange={e=>{setField('codigoProcedimento',e.target.value);setField('procedimento',e.target.value);persistDocument({aihProcedimentoCodigo:e.target.value,aihProcedimentoNome:e.target.value})}} placeholder="Selecione na lista relacionada ou digite"/></label></div><div className="mt-2 rounded-md border border-teal-700/30 bg-teal-50/60 p-3 text-sm dark:bg-teal-950/20"><div className="font-bold">PROCEDIMENTOS COMPATÍVEIS COM O CID PRINCIPAL {cidInfo.descricao?'— '+(values.cidPrincipal||'') :''}</div>{cidInfo.descricao&&<p className="mt-1 font-semibold">{cidInfo.descricao}</p>}{(cidInfo.subcids||[]).length>0&&<div className="mt-3 border-t border-teal-700/30 pt-2"><strong className="text-sm">CIDs MAIS ESPECÍFICOS DA MESMA CATEGORIA</strong><p className="mt-1 text-xs">Os procedimentos abaixo pertencem a cada subcódigo. Selecione o CID específico para conferir os procedimentos relacionados.</p><div className="mt-2 max-h-72 space-y-1.5 overflow-auto">{cidInfo.subcids!.map(sub=><button key={sub.codigo} type="button" className="block w-full rounded border bg-background px-2 py-2 text-left text-xs hover:bg-accent" onClick={()=>selecionarCid(sub)}><strong>{sub.codigo} — {sub.nome}</strong><span className="mt-0.5 block">{sub.procedimentos.slice(0,2).map(proc=>proc.codigo+' — '+proc.nome).join(' | ')}</span></button>)}</div></div>}{cidInfo.procedimentos.length>0&&<p className="mt-3 text-xs font-semibold">PROCEDIMENTOS VINCULADOS DIRETAMENTE AO CID SELECIONADO</p>}{cidInfo.procedimentos.length>0?<div className="mt-2 max-h-64 space-y-1 overflow-auto">{cidInfo.procedimentos.map(item=><button key={item.codigo} type="button" className="block w-full rounded border bg-background px-2 py-1.5 text-left text-sm font-semibold" onClick={()=>selecionarProcedimento(item)}>{item.codigo} — {item.nome}</button>)}</div>:<p className="mt-1 text-sm">{cidInfo.mensagem||'Digite e selecione um CID para ver os procedimentos relacionados.'}</p>}<p className="mt-2 text-xs text-muted-foreground">Vínculos do CID como principal no SIGTAP, competência {competencia||'incluída no catálogo'}. Vínculos secundários não aparecem nesta pesquisa.</p></div></>:<div className="mt-2 rounded-md border border-indigo-700/30 bg-indigo-50/60 p-3 text-sm dark:bg-indigo-950/20"><div className="font-bold">PROCEDIMENTOS SIGTAP — BUSCA POR CÓDIGO OU NOME</div><p className="mt-1 text-xs text-muted-foreground">Consulte qualquer grupo do catálogo; a elegibilidade para APAC depende do instrumento de registro na competência vigente.</p><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_150px]"><input className="rounded-md border bg-background px-2 py-1.5 text-sm" value={apacBusca} onChange={e=>setApacBusca(e.target.value)} placeholder="Ex.: TOMOGRAFIA DE ABDÔMEN"/><input className="rounded-md border bg-background px-2 py-1.5 text-sm" value={competencia} onChange={e=>{setCompetencia(e.target.value);persistDocument({competencia:e.target.value})}} placeholder="Competência AAAAMM"/></div><div className="mt-2 max-h-64 space-y-1 overflow-auto">{apacFiltrados.map((item:ApacExameSus)=><button key={item.codigo} type="button" className={'block w-full rounded border px-2 py-1.5 text-left text-sm '+(persisted.apacExameSelecionado?.codigo===item.codigo?'border-primary bg-primary/10 font-bold':'bg-background')} onClick={()=>selecionarProcedimento(item)}>{item.codigo} — {item.nome}<span className="ml-2 text-xs text-muted-foreground">[{item.grupo}]</span></button>)}</div><p className="mt-2 text-[11px] text-muted-foreground">O catálogo de referência pode não refletir a competência mensal atual. Confira o instrumento APAC no SIGTAP antes de usar o código.</p></div>}
    </>)}</section>
}
