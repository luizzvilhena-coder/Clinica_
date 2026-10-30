'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import dynamic from 'next/dynamic'
import { ANTIBIOTICOS, SEDATIVOS, chaveMedicamentoPrescricao, prescricaoVisualAtual, type LeitoState } from '@/lib/uti'
import { APAC_EXAMES_SUS, type ApacExameSus } from '@/lib/apac-exames'
import { mesmoConteudo } from '@/lib/confirmar-salvamento'
import type { ModeloHospitalar } from './formularios-hospitalares-p6'

const FormularioHospitalarP6 = dynamic(() => import('./formularios-hospitalares-p6').then(modulo=>modulo.FormularioHospitalarP6), {ssr:false})

type Props = { s: LeitoState; update: (fn: (s: LeitoState) => LeitoState) => void; confirmarSalvamento: (confere:(dados:LeitoState)=>boolean)=>Promise<boolean>; numero: number; hoje: string; hospital?: string; profissional?: string }
const value = (s: LeitoState, key: string) => String((s as unknown as Record<string, unknown>)[key] ?? '')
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
function nomesAtuais(s: LeitoState, catalogo: readonly string[]) {
  const normalize = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleUpperCase('pt-BR')
  const nomes = prescricaoVisualAtual(s).map(item => chaveMedicamentoPrescricao(item.texto))
  const conhecidos = nomes.flatMap(nome => {
    const achado = [...catalogo].sort((a,b)=>b.length-a.length).find(candidato=>normalize(nome)===normalize(candidato))
    return achado ? [achado] : []
  })
  return [...new Set(conhecidos)].slice(0,12)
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
function defaultsFor(s: LeitoState, numero: number, hoje: string, hospital: string, profissional: string): Record<string,string> {
  const persisted = documentosState(s)
  const sexo = value(s,'sexo')
  return { hospital:hospital.trim()||'Painel de UTI', paciente:value(s,'nomeCompleto')||value(s,'iniciais'), prontuario:value(s,'prontuario'), cns:'', nascimento:formatDateBR(value(s,'dataNascimento')), sexo, sexoMasc:sexoMarcado(sexo,false), sexoFem:sexoMarcado(sexo,true), raca:'', etnia:'', mae:'', telefone:'', responsavel:'', telefoneResponsavel:'', endereco:'', municipio:'', ibge:'', uf:'PA', cep:'', sintomas:value(s,'diag'), justificativa:value(s,'diagSecundaria'), exames:value(s,'outrosLaboratorios'), diagnostico:value(s,'diag'), cidPrincipal:persisted.cidSelecionado||value(s,'cid'), cidSecundario:'', cidAssociado:'', procedimento:persisted.procedimentoNome||value(s,'procedimento'), codigoProcedimento:persisted.procedimentoCodigo||value(s,'procedimento'), setor:'UTI '+String(numero).padStart(2,'0'), carater:'', numeroDocProfissional:'', prescritor:cleanProfessionalName(profissional), emissao:formatDateBR(hoje), conselho:'', servico:'', classe:'', quantidade:'1', observacoes:'', cnsProfissional:'', executante:'UTI ADULTO' }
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
      const anchor = document.createElement('a')
      anchor.href = href
      anchor.download = `${type}-${values.prontuario || 'paciente'}-leito-${numero}.png`
      anchor.click()
      setTimeout(() => URL.revokeObjectURL(href), 30000)
      setMessage('PNG gerado na resolução original. Confira os dados antes de utilizar.')
    } catch (error) { setMessage('Imagem não gerada: ' + String(error)) } finally { setBusy(false) }
  }
  const salvarImagem=async()=>{
    setSalvando(true);setMessage('SALVANDO NO BANCO...')
    const confirmou=await onSave(marksRef.current.map(mark=>({...mark})))
    setSalvando(false)
    setMessage(confirmou?type+' SALVA NO BANCO':type+' AINDA NÃO SALVA NO BANCO. MANTENHA ESTA ABA ABERTA E TENTE NOVAMENTE.')
  }

  return <section className="mt-3 space-y-2">
    <div className="flex flex-wrap items-center gap-2"><strong>{type} — formulário original preenchível</strong><button type="button" className="rounded border px-3 py-2 text-xs" onClick={() => addAt(.12, .30)}>+ Texto livre</button><button type="button" disabled={!ready||salvando} className="rounded border-2 border-[#056579] bg-[#056579] px-4 py-2 text-sm font-extrabold text-white shadow-md disabled:opacity-50" onClick={()=>void salvarImagem()}>{salvando?'SALVANDO...':'💾 SALVAR '+type+' NO BANCO'}</button><button type="button" className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50" disabled={!ready || busy} onClick={() => void exportPng()}>{busy ? 'Gerando...' : 'Baixar PNG preenchido'}</button></div>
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

export function ImportadorExtratorP6({ s, update }: { s: LeitoState; update: Props['update'] }) {
  const [texto, setTexto] = useState(''), [mensagem, setMensagem] = useState('')
  const extrair = () => { const patch = parseClinicalText(texto); const encontrados = Object.keys(patch).filter(key => String((patch as Record<string, unknown>)[key] || '').trim()); if (!encontrados.length) { setMensagem('Nenhum campo reconhecido. Use rótulos como Nome, DN, PEP, HD, alergias.'); return } update(prev => ({ ...prev, ...patch }) as LeitoState); setMensagem(encontrados.length + ' campo(s) extraído(s). Confira no tópico Identificação.') }
  return <section className="mb-3 rounded-lg border border-primary/35 bg-primary/5 p-3"><div className="mb-1 text-sm font-bold">EXTRATOR DE DADOS DO LEITO</div><p className="mb-2 text-xs text-muted-foreground">Cole admissão, evolução, prescrição ou parecer. Os campos reconhecidos são aplicados ao leito sem apagar os anteriores.</p><textarea aria-label="Texto clínico para extração" value={texto} onChange={e => { setTexto(e.target.value); setMensagem('') }} rows={5} className="w-full rounded-md border bg-background p-2 text-sm" placeholder="Cole aqui qualquer documento ou texto clínico..." /><div className="mt-2 flex flex-wrap items-center gap-2"><button type="button" className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50" disabled={!texto.trim()} onClick={extrair}>Extrair e preencher leito</button><button type="button" className="rounded-md border px-3 py-2 text-sm font-semibold" onClick={() => { setTexto(''); setMensagem('') }}>Limpar caixa</button>{mensagem && <span role="status" className="text-xs text-muted-foreground">{mensagem}</span>}</div></section>
}
export function DocumentosProntuarioP6({ s, update, confirmarSalvamento, numero, hoje, hospital='', profissional='' }: Props) {
  const [type,setType]=useState<'AIH'|'APAC'|ModeloHospitalar>('AIH')
  const [salvandoFormulario,setSalvandoFormulario]=useState(false)
  const [avisoFormulario,setAvisoFormulario]=useState('')
  const [overrides,setOverrides]=useState<Record<'AIH'|'APAC',Record<string,string>>>({AIH:{},APAC:{}})
  const persisted=documentosState(s)
  const pacienteChave = [value(s,'prontuario'), value(s,'nomeCompleto')].join('|')
  const imagensSalvas=persisted.formulariosImagem?.pacienteChave===pacienteChave?persisted.formulariosImagem.rascunhos:{}
  const [rascunhos,setRascunhos]=useState<Partial<Record<ModeloHospitalar,Record<string,string>>>>(
    persisted.formulariosHospitalares?.pacienteChave===pacienteChave ? persisted.formulariosHospitalares.rascunhos : {}
  )
  useEffect(()=>{
    const novos=documentosState(s).formulariosHospitalares
    setRascunhos(novos?.pacienteChave===pacienteChave ? novos.rascunhos : {})
  // Troca de paciente no mesmo leito; o rascunho anterior nunca migra automaticamente.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[pacienteChave])
  const ehModeloHospitalar=(item:typeof type):item is ModeloHospitalar=>item!=='AIH'&&item!=='APAC'
  const alterarFormulario=(modelo:ModeloHospitalar,nome:string,valorNovo:string)=>setRascunhos(anteriores=>({...anteriores,[modelo]:{...anteriores[modelo],[nome]:valorNovo}}))
  const salvarFormulario=async(campos:Record<string,string>)=>{
    if(!ehModeloHospitalar(type))return
    const modelo=type, snapshot={...campos},novos={...rascunhos,[modelo]:snapshot}
    setRascunhos(novos)
    setSalvandoFormulario(true);setAvisoFormulario('SALVANDO NO BANCO...')
    persistDocument({formulariosHospitalares:{pacienteChave,rascunhos:novos}})
    const confirmou=await confirmarSalvamento(dados=>{
      const gravado=documentosState(dados).formulariosHospitalares
      return gravado?.pacienteChave===pacienteChave&&mesmoConteudo(gravado.rascunhos[modelo]||{},snapshot)
    })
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
  const crm=profissional.match(/CRM\s*(?:[-/]?\s*[A-Z]{2})?\s*[:.]?\s*(\d+(?:[-/]\d+)?)/i)?.[1]||''
  const medico=cleanProfessionalName(profissional)
  const dadosHospitalares:Record<ModeloHospitalar,Record<string,string>>={
    antimicrobiano:{REGISTRO:value(s,'prontuario'),SEXO:value(s,'sexo'),'CLÍNICA':'UTI ADULTO',LEITO:String(numero).padStart(2,'0'),'Diagnóstico de base':value(s,'diag')},
    controlados:Object.fromEntries(Array.from({length:6},(_,i)=>[i===0?'Carimbo':'Carimbo_'+(i+1),[medico,crm?'CRM '+crm:''].filter(Boolean).join(' — ')])),
    sumarioAlta:{LEITO:String(numero).padStart(2,'0'),REGISTRO:crm,'MÉDICO REGISTRO':medico,'NOME LEGÍVEL DO RESP PREENCHIMENTO DO SUMÁRIO':medico,'CID PRINCIPAL':persisted.aihCidSelecionado||persisted.cidSelecionado||value(s,'cid'),'secao:motivo':value(s,'diag'),'secao:historia':dadosClinicos.hdaP6||'','secao:evolucao':evolucaoAutomatica,...(s.desfecho?.tipo==='Alta'&&s.desfecho.data?{fill_33:formatDateBR(s.desfecho.data)}:{})}
  }
  const base=defaultsFor(s,numero,hoje,hospital,profissional)
  const aihDefaults={...base,cidPrincipal:persisted.aihCidSelecionado||persisted.cidSelecionado||value(s,'cid'),procedimento:persisted.aihProcedimentoNome||persisted.procedimentoNome||'',codigoProcedimento:persisted.aihProcedimentoCodigo||persisted.procedimentoCodigo||''}
  const apacDefaults={...base,cidPrincipal:'',procedimento:persisted.apacExameSelecionado?.nome||'',codigoProcedimento:persisted.apacExameSelecionado?.codigo||''}
  const values={...(type==='AIH'?aihDefaults:apacDefaults),...(!ehModeloHospitalar(type)?imagensSalvas[type]?.campos||{}:{}),...(ehModeloHospitalar(type)?{}:overrides[type])}
  const [cidQuery,setCidQuery]=useState(aihDefaults.cidPrincipal)
  const [cidSuggestions,setCidSuggestions]=useState<{codigo:string;nome:string}[]>([])
  const [cidInfo,setCidInfo]=useState<{descricao?:string;procedimentos:PersistedProcedure[];subcids?:SubcidRelacionado[];mensagem?:string}>({descricao:persisted.aihCidDescricao||persisted.cidDescricao,procedimentos:persisted.cidProcedimentos||[]})
  const cidRequestRef=useRef(0)
  const [apacBusca,setApacBusca]=useState('')
  const [competencia,setCompetencia]=useState(persisted.competencia||'')
  const [apacCatalogo,setApacCatalogo]=useState<ApacExameSus[]>(APAC_EXAMES_SUS)
  useEffect(()=>{let ativo=true;fetch('/api/sigtap-exames').then(async response=>{if(!response.ok)return;const data=await response.json();const procedimentos=Array.isArray(data.procedimentos)?data.procedimentos.map((item:unknown)=>{const row=item as Record<string,unknown>;return {codigo:String(row.codigo||''),nome:String(row.nome||''),grupo:'SUS 02'}}).filter((item:ApacExameSus)=>item.codigo&&item.nome):[];if(ativo&&procedimentos.length)setApacCatalogo(procedimentos)}).catch(()=>{});return()=>{ativo=false}},[])
  useEffect(()=>{
    const q=cidQuery.trim()
    if(q.length<2){setCidSuggestions([]);return}
    let ativo=true
    const timer=setTimeout(()=>fetch('/api/cid-sigtap?q='+encodeURIComponent(q)).then(r=>r.json()).then(data=>{if(ativo)setCidSuggestions(Array.isArray(data.cids)?data.cids:[])}).catch(()=>{if(ativo)setCidSuggestions([])}),180)
    return()=>{ativo=false;clearTimeout(timer)}
  },[cidQuery])
  const persistDocument=(patch:Partial<DocumentosP6State>)=>update(old=>({...old,documentosP6:{...documentosState(old),...patch}}) as LeitoState)
  const setField=(key:string,valueNext:string)=>{if(!ehModeloHospitalar(type))setOverrides(prev=>({...prev,[type]:{...prev[type],[key]:valueNext}}))}
  const selecionarCid=(item:{codigo:string;nome:string})=>{
    const pedido=++cidRequestRef.current
    setCidQuery(item.codigo+' — '+item.nome);setCidSuggestions([]);setCidInfo({descricao:item.nome,procedimentos:[],mensagem:'Carregando procedimentos relacionados…'})
    setOverrides(prev=>({...prev,AIH:{...prev.AIH,cidPrincipal:item.codigo,codigoProcedimento:'',procedimento:''}}))
    persistDocument({aihCidSelecionado:item.codigo,aihCidDescricao:item.nome,aihProcedimentoCodigo:'',aihProcedimentoNome:'',cidSelecionado:item.codigo,cidDescricao:item.nome,cidProcedimentos:[],procedimentoCodigo:'',procedimentoNome:''})
    update(old=>({...old,cid:item.codigo,procedimento:''}) as LeitoState)
    fetch('/api/cid-sigtap?cid='+encodeURIComponent(item.codigo)).then(r=>r.json()).then(data=>{if(pedido!==cidRequestRef.current)return;const procedimentos=Array.isArray(data.procedimentos)?data.procedimentos:[],subcids=Array.isArray(data.subcids)?data.subcids:[];if(data.competencia){setCompetencia(String(data.competencia));persistDocument({competencia:String(data.competencia)})}setCidInfo({descricao:data.descricao||item.nome,procedimentos,subcids,mensagem:procedimentos.length?'':'Nenhum procedimento diretamente vinculado a este CID nesta competência.'});persistDocument({aihCidDescricao:data.descricao||item.nome,cidDescricao:data.descricao||item.nome,cidProcedimentos:procedimentos})}).catch(()=>{if(pedido===cidRequestRef.current)setCidInfo({descricao:item.nome,procedimentos:[],mensagem:'Não foi possível carregar o catálogo local.'})})
  }
  const selecionarProcedimento=(item:PersistedProcedure & {grupo?:string})=>{
    if(type==='AIH'){
      setOverrides(prev=>({...prev,AIH:{...prev.AIH,codigoProcedimento:item.codigo,procedimento:item.nome}}))
      persistDocument({aihProcedimentoCodigo:item.codigo,aihProcedimentoNome:item.nome,procedimentoCodigo:item.codigo,procedimentoNome:item.nome})
      update(old=>({...old,procedimento:item.nome}) as LeitoState)
    }else{
      setOverrides(prev=>({...prev,APAC:{...prev.APAC,codigoProcedimento:item.codigo,procedimento:item.nome}}))
      persistDocument({apacExameSelecionado:item})
    }
  }
  const apacFiltrados=apacCatalogo.filter(item=>{const termo=apacBusca.trim().toLocaleUpperCase('pt-BR');return !termo||item.codigo.includes(termo)||item.nome.includes(termo)})
  const area='mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm'
  return <section className="mb-3 rounded-lg border border-border bg-card p-3"><div className="text-sm font-bold">DOCUMENTOS DO PRONTUÁRIO</div><p className="mt-1 text-xs text-muted-foreground">Selecione o documento, confira os dados trazidos do leito e ajuste os campos diretamente no formulário original antes de salvar.</p><div className="mt-2 flex flex-wrap gap-2"><button type="button" className={'rounded-md border px-3 py-2 text-xs font-semibold '+(type==='AIH'?'bg-primary text-primary-foreground':'')} onClick={()=>setType('AIH')}>AIH</button><button type="button" className={'rounded-md border px-3 py-2 text-xs font-semibold '+(type==='APAC'?'bg-primary text-primary-foreground':'')} onClick={()=>setType('APAC')}>APAC</button>{([['antimicrobiano','Antimicrobiano'],['controlados','Controlados'],['sumarioAlta','Sumário de alta']] as const).map(([modelo,rotulo])=><button key={modelo} type="button" className={'rounded-md border px-3 py-2 text-xs font-semibold '+(type===modelo?'bg-primary text-primary-foreground':'')} onClick={()=>setType(modelo)}>{rotulo}</button>)}</div>
    {ehModeloHospitalar(type) ? <FormularioHospitalarP6 key={type+':'+pacienteChave} modelo={type} nomePaciente={value(s,'nomeCompleto')} idadePaciente={idadeNoDia(s,hoje)} dataHoje={formatDateBR(hoje)} dataAdmissao={formatDateBR(value(s,'admissaoHospital'))} setor={`UTI ADULTO — LEITO ${String(numero).padStart(2,'0')}`} sugestoes={type==='antimicrobiano'?nomesAtuais(s,ANTIBIOTICOS):type==='controlados'?nomesAtuais(s,SEDATIVOS.slice(0,6).map(item=>item.n)):[]} catalogo={type==='antimicrobiano'?ANTIBIOTICOS:type==='controlados'?SEDATIVOS.slice(0,6).map(item=>item.n):[]} dadosAutomaticos={dadosHospitalares[type]} valores={rascunhos[type]||{}} onChange={(nome,valorNovo)=>alterarFormulario(type,nome,valorNovo)} onSave={campos=>void salvarFormulario(campos)} salvando={salvandoFormulario} avisoSalvamento={avisoFormulario}/> : <>
    {type==='AIH'?<><div className="relative mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2"><label className="text-xs font-semibold">CID-10<input className={area} value={cidQuery} onChange={e=>{cidRequestRef.current++;setCidQuery(e.target.value);setCidInfo({procedimentos:[],mensagem:'Selecione um CID para carregar os procedimentos relacionados.'});setOverrides(prev=>({...prev,AIH:{...prev.AIH,cidPrincipal:e.target.value,codigoProcedimento:'',procedimento:''}}))}} placeholder="Digite código ou descrição do CID" autoComplete="off"/>{cidSuggestions.length>0&&<div className="absolute z-30 mt-1 max-h-60 w-[calc(50%-0.25rem)] overflow-auto rounded-md border bg-popover shadow-lg" role="listbox" aria-label="Sugestões de CID-10">{cidSuggestions.map(item=><button key={item.codigo} type="button" role="option" aria-selected={false} className="block w-full border-b px-3 py-2 text-left text-sm hover:bg-accent" onClick={()=>selecionarCid(item)}><strong>{item.codigo}</strong> — {item.nome}</button>)}</div>}</label><label className="text-xs font-semibold">Código do procedimento<input className={area} value={values.codigoProcedimento||''} onChange={e=>{setField('codigoProcedimento',e.target.value);setField('procedimento',e.target.value);persistDocument({aihProcedimentoCodigo:e.target.value,aihProcedimentoNome:e.target.value})}} placeholder="Selecione na lista relacionada ou digite"/></label></div><div className="mt-2 rounded-md border border-teal-700/30 bg-teal-50/60 p-3 text-sm dark:bg-teal-950/20"><div className="font-bold">PROCEDIMENTOS COMPATÍVEIS COM O CID PRINCIPAL {cidInfo.descricao?'— '+(values.cidPrincipal||'') :''}</div>{cidInfo.descricao&&<p className="mt-1 font-semibold">{cidInfo.descricao}</p>}{(cidInfo.subcids||[]).length>0&&<div className="mt-3 border-t border-teal-700/30 pt-2"><strong className="text-sm">CIDs MAIS ESPECÍFICOS DA MESMA CATEGORIA</strong><p className="mt-1 text-xs">Os procedimentos abaixo pertencem a cada subcódigo. Selecione o CID específico para conferir e preencher a AIH.</p><div className="mt-2 max-h-72 space-y-1.5 overflow-auto">{cidInfo.subcids!.map(sub=><button key={sub.codigo} type="button" className="block w-full rounded border bg-background px-2 py-2 text-left text-xs hover:bg-accent" onClick={()=>selecionarCid(sub)}><strong>{sub.codigo} — {sub.nome}</strong><span className="mt-0.5 block">{sub.procedimentos.slice(0,2).map(proc=>proc.codigo+' — '+proc.nome).join(' | ')}</span></button>)}</div></div>}{cidInfo.procedimentos.length>0&&<p className="mt-3 text-xs font-semibold">PROCEDIMENTOS VINCULADOS DIRETAMENTE AO CID SELECIONADO</p>}{cidInfo.procedimentos.length>0?<div className="mt-2 max-h-64 space-y-1 overflow-auto">{cidInfo.procedimentos.map(item=><button key={item.codigo} type="button" className="block w-full rounded border bg-background px-2 py-1.5 text-left text-sm font-semibold" onClick={()=>selecionarProcedimento(item)}>{item.codigo} — {item.nome}</button>)}</div>:<p className="mt-1 text-sm">{cidInfo.mensagem||'Digite e selecione um CID para ver os procedimentos relacionados.'}</p>}<p className="mt-2 text-xs text-muted-foreground">Vínculos do CID como principal no SIGTAP, competência {competencia||'incluída no catálogo'}. Vínculos secundários não aparecem nesta seleção da AIH.</p></div></>:<div className="mt-2 rounded-md border border-indigo-700/30 bg-indigo-50/60 p-3 text-sm dark:bg-indigo-950/20"><div className="font-bold">EXAMES APAC / SIGTAP — CATÁLOGO SUS</div><p className="mt-1 text-xs text-muted-foreground">Pesquise por nome ou código; a seleção preenche somente o formulário APAC.</p><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_150px]"><input className="rounded-md border bg-background px-2 py-1.5 text-sm" value={apacBusca} onChange={e=>setApacBusca(e.target.value)} placeholder="Ex.: TOMOGRAFIA DE ABDÔMEN"/><input className="rounded-md border bg-background px-2 py-1.5 text-sm" value={competencia} onChange={e=>{setCompetencia(e.target.value);persistDocument({competencia:e.target.value})}} placeholder="Competência AAAAMM"/></div><div className="mt-2 max-h-64 space-y-1 overflow-auto">{apacFiltrados.slice(0,80).map((item:ApacExameSus)=><button key={item.codigo} type="button" className={'block w-full rounded border px-2 py-1.5 text-left text-sm '+(persisted.apacExameSelecionado?.codigo===item.codigo?'border-primary bg-primary/10 font-bold':'bg-background')} onClick={()=>selecionarProcedimento(item)}>{item.codigo} — {item.nome}<span className="ml-2 text-xs text-muted-foreground">[{item.grupo}]</span></button>)}</div><p className="mt-2 text-[11px] text-muted-foreground">Confirme a competência e o instrumento APAC antes de transmitir.</p></div>}
    <ModeloOficialEditavel type={type} values={values} onChange={setField} marcasSalvas={imagensSalvas[type]?.marcas} onSave={marcas=>salvarImagem(type,marcas)} numero={numero}/><div className="mt-2 rounded-md border border-primary/20 bg-primary/5 p-2 text-xs"><strong>Como funciona:</strong> os dados do paciente vêm da Identificação; os campos podem ser corrigidos, reposicionados e incluídos antes de baixar o PNG.</div></>}</section>
}
