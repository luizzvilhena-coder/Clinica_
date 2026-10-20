import { extrairPacientes, identidadeImportada, type PacienteImportado } from './importacao-planilha'
import { classificarFC, classificarPA, type LeitoState } from './uti'

export type TabelaImportada = { titulo: string; gid: string; linhas: string[][] }
export type PacientePlanilha = PacienteImportado & { dados: Partial<LeitoState>; fonte: string; conteudo: string }
export type LeituraPlanilha = { formato: 'p6-planilha-v1'; origem: string; capturadoEm: number; tabelas: TabelaImportada[]; avisos: string[] }
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const nomeHeader = (s: string) => /^(nome|paciente|nome completo|nome do paciente|nome completo do paciente)$/.test(norm(s))

export function validarLeitura(value: unknown): LeituraPlanilha {
  const p = value as LeituraPlanilha
  if (!p || p.formato !== 'p6-planilha-v1' || typeof p.origem !== 'string' || !/^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/[\w-]+$/.test(p.origem)) throw Error('Origem da leitura inválida.')
  if (!Number.isFinite(p.capturadoEm) || Date.now() - p.capturadoEm > 15 * 60 * 1000 || p.capturadoEm > Date.now() + 60000) throw Error('Leitura expirada. Leia a planilha novamente.')
  if (!Array.isArray(p.tabelas) || !p.tabelas.length || p.tabelas.length > 100 || !Array.isArray(p.avisos) || p.avisos.some(a => typeof a !== 'string')) throw Error('Leitura inválida.')
  let cells = 0, chars = 0
  for (const t of p.tabelas) {
    if (!t || typeof t.titulo !== 'string' || typeof t.gid !== 'string' || !Array.isArray(t.linhas)) throw Error('Tabela inválida.')
    for (const row of t.linhas) {
      if (!Array.isArray(row) || row.some(c => typeof c !== 'string')) throw Error('Célula inválida.')
      cells += row.length
      for (const c of row) chars += c.length
      if (cells > 250000 || chars > 6 * 1024 * 1024) throw Error('Leitura muito grande. Importe uma aba por vez.')
    }
  }
  return p
}

function montar(headers: string[], row: string[], fonte: string): PacientePlanilha | undefined {
  const p = extrairPacientes([headers, row])[0]
  if (!p || nomeHeader(p.nomeCompleto) || /^(total|vago|vazio|livre|sem paciente)$/i.test(p.nomeCompleto)) return
  const dados = identidadeImportada(p)
  const get = (...keys: string[]) => row[headers.findIndex(h => keys.includes(norm(h)))]?.trim() || ''
  const textFields: [keyof LeitoState, string[]][] = [
    ['diagSecundaria', ['diagnostico secundario', 'hd secundaria']],
    ['vmModo', ['modo ventilatorio', 'modo vm']], ['vmParams', ['parametros ventilatorios', 'parametros vm']],
    ['outrosLaboratorios', ['laboratorio', 'exames laboratoriais']],
  ]
  for (const [key, labels] of textFields) { const val = get(...labels); if (val) Object.assign(dados, { [key]: val }) }
  const numeric: [keyof LeitoState, string[]][] = [['fr', ['fr', 'frequencia respiratoria']], ['spo2', ['spo2', 'saturacao']], ['temp', ['temperatura', 'temp']], ['glicemiaValor', ['glicemia', 'glicemia capilar', 'dextro']], ['svdDebito', ['diurese', 'diurese ml']], ['balanco', ['balanco hidrico', 'bh']]]
  for (const [key, labels] of numeric) { const val = get(...labels); if (/^-?\d+(?:[.,]\d+)?(?:\s*(?:%|ml|mg\/dl|°c|irpm))?$/i.test(val)) Object.assign(dados, { [key]: val.replace(/\s*(?:%|ml|mg\/dl|°c|irpm)$/i, '').replace(',', '.') }) }
  const fc = get('fc', 'frequencia cardiaca').match(/^(\d{1,3})(?:\s*bpm)?$/i)
  if (fc) { dados.fcAfericoes = [Number(fc[1])]; dados.fc = classificarFC(dados.fcAfericoes) }
  const pa = get('pa', 'pressao arterial').match(/^(\d{2,3})\s*[x/]\s*(\d{2,3})(?:\s*mmhg)?$/i)
  if (pa) { dados.paAfericoes = [{ pas: +pa[1], pad: +pa[2] }]; dados.pa = classificarPA(dados.paAfericoes) }
  const presc = get('prescricao', 'prescricao medica', 'prescritos')
  if (presc) dados.prescManual = presc.split(/\n/).map(s => s.trim()).filter(Boolean)
  const hda = get('hda', 'historia da doenca atual')
  if (hda) Object.assign(dados, { hdaP6: hda })
  const conteudo = headers.map((h, i) => row[i]?.trim() ? `${h || 'Sem cabeçalho'}: ${row[i].trim()}` : '').filter(Boolean).join('\n')
  const identityKeys = new Set(Object.keys(identidadeImportada(p)))
  p.camposEncontrados = [...p.camposEncontrados, ...Object.keys(dados).filter(k => !identityKeys.has(k))]
  return { ...p, dados, fonte, conteudo }
}

/** Tables, repeated headers and vertical patient forms. Unknown fields stay in the source. */
export function extrairTabelas(tabelas: TabelaImportada[]): { pacientes: PacientePlanilha[]; avisos: string[] } {
  const pacientes: PacientePlanilha[] = [], avisos: string[] = []
  for (const tabela of tabelas) {
    const start = pacientes.length
    let headers: string[] | null = null
    let formHeaders: string[] = [], formValues: string[] = []
    const flush = () => { if (formHeaders.length) { const p = montar(formHeaders, formValues, tabela.titulo); if (p) pacientes.push(p) } formHeaders = []; formValues = [] }
    for (const row of tabela.linhas) {
      if (!row.some(c => c.trim())) { headers = null; continue }
      // Label/value form: a name label followed immediately by a value, not another heading.
      const ni = row.findIndex(nomeHeader)
      if (ni >= 0 && row[ni + 1]?.trim() && !/^(leito|prontuario|pep|sexo|idade|nascimento|diagnostico|hd|admissao)$/i.test(norm(row[ni + 1]))) {
        flush(); headers = null
        for (let i = ni; i + 1 < row.length; i += 2) { formHeaders.push(row[i]); formValues.push(row[i + 1]) }
        continue
      }
      if (ni >= 0) { flush(); headers = row; continue }
      if (headers) { const p = montar(headers, row, tabela.titulo); if (p) pacientes.push(p); continue }
      if (formHeaders.length) {
        for (let i = 0; i < row.length; i++) {
          const cell = row[i].trim(); if (!cell) continue
          const inline = cell.match(/^([^:\n]{1,60}):\s*([\s\S]+)$/)
          if (inline) { formHeaders.push(inline[1]); formValues.push(inline[2]) }
          else if (row[i + 1]?.trim()) { formHeaders.push(cell); formValues.push(row[++i]) }
          else { formHeaders.push('Informação adicional'); formValues.push(cell) }
        }
      }
    }
    flush()
    if (start === pacientes.length) avisos.push(`${tabela.titulo}: sem paciente identificável; conteúdo disponível abaixo para conferência.`)
  }
  // Remove exact duplicates only; different records of the same person require review.
  const seen = new Set<string>()
  return { pacientes: pacientes.filter(p => { const key = JSON.stringify([p.nomeCompleto, p.prontuario, p.conteudo]); if (seen.has(key)) return false; seen.add(key); return true }), avisos }
}

export type PedidoImportacao = { numero: number; dados: Partial<LeitoState>; somenteValidar?: boolean; resultado?: { ok: boolean; erro?: string } }
export function conflitoPaciente(atual: Partial<LeitoState>, novo: Partial<LeitoState>): string | undefined {
  if (atual.prontuario?.trim() && novo.prontuario?.trim() && norm(atual.prontuario) !== norm(novo.prontuario)) return 'O prontuário atual é diferente. Escolha o leito correto ou encerre o paciente atual antes.'
  if (atual.nomeCompleto?.trim() && norm(atual.nomeCompleto) !== norm(novo.nomeCompleto || '')) return 'O leito tem outro nome de paciente. Confira a identificação antes de importar.'
}
