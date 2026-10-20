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

/** Reads a copied clinical note or a continuous text block without requiring a table. */
export function extrairTextoCorrido(texto: string, fonte = 'Texto clínico colado'): { pacientes: PacientePlanilha[]; avisos: string[] } {
  const original = texto.replace(/\r/g, '').trim()
  if (!original) return { pacientes: [], avisos: ['Cole o texto clínico antes de ler.'] }
  // A passagem costuma vir como vários blocos consecutivos. Separe cada leito/paciente
  // antes de extrair os campos; assim um bloco não sobrescreve os dados do anterior.
  // Divide a passagem pelos cabeçalhos reais de cada paciente. Aceita nomes sem rótulo
  // (ex.: JOSE RIBAMAR CORDEIRO (UTI 8)) e também LEITO/NOME quando existirem.
  const cabecalhos: Array<{ index: number; nome?: string; leito?: number }> = []
  const cabecalhoNome = /^[ \\t]*([A-ZÀ-Ú][A-ZÀ-Ú0-9 .'-]{4,}?)\\s*\\((?:UTI\\s*)?(?:LEITO\\s*)?(\\d+)\\)\\s*$/gim
  for (const m of original.matchAll(cabecalhoNome)) cabecalhos.push({ index: m.index ?? 0, nome: m[1].trim(), leito: Number(m[2]) })
  const leitosInicio = [...original.matchAll(/\\bleito\\s*[:=-]?\\s*(?:uti\\s*)?\\d+/gim)].map(m => ({ index: m.index ?? 0, leito: Number(m[0].match(/\\d+/)?.[0]) }))
  const nomesInicio = [...original.matchAll(/\\bnome(?:\\s+completo)?(?:\\s+do\\s+paciente)?\\s*[:=-]?\\s+[^\\n]+/gim)].map(m => ({ index: m.index ?? 0 }))
  const marcadores = cabecalhos.length > 1 ? cabecalhos : leitosInicio.length > 1 ? leitosInicio : nomesInicio
  if (marcadores.length > 1) {
    const blocos = marcadores.map((marcador, i) => {
      const bruto = original.slice(marcador.index, marcadores[i + 1]?.index ?? original.length).trim()
      const cab = marcador as { nome?: string; leito?: number }
      const prefixo = cab.nome ? `Nome: ${cab.nome}\\nLeito: ${cab.leito ?? ''}\\n` : ''
      return extrairTextoCorrido(prefixo + bruto, fonte)
    })
    return { pacientes: blocos.flatMap(x => x.pacientes), avisos: blocos.flatMap(x => x.avisos) }
  }
  const linhas = original.split(/\n+/).map(x => x.trim()).filter(Boolean)
  const get = (...labels: string[]) => {
    const re = new RegExp(`\\b(?:${labels.join('|')})(?:\\s*[:=-]\\s*|\\s+)([^\\n;|]+)`, 'i')
    const matches = [...original.matchAll(new RegExp(re.source, 'gi'))]
    return matches.at(-1)?.[1]?.trim() || ''
  }
  const nome = get('nome(?: completo)?(?: do paciente)?', 'paciente')
  const linha = (...labels: string[]) => get(...labels)
  const data = (v: string) => { const m = v.match(/(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})/); return m ? `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}` : '' }
  const sexoTexto = norm(linha('sexo', 'gênero'))
  const p: PacienteImportado = {
    nomeCompleto: nome, prontuario: linha('prontuário', 'prontuario', 'pep', 'registro'), diag: linha('hipótese diagnóstica', 'hipotese diagnostica', 'diagnóstico', 'diagnostico', 'hd'),
    sexo: sexoTexto.startsWith('m') ? 'Masculino' : sexoTexto.startsWith('f') ? 'Feminino' : undefined,
    dataNascimento: data(linha('data de nascimento', 'nascimento', 'dn', 'data nasc')), dataAdmissaoHospital: data(linha('data de admissão', 'data admissão', 'admissão hospitalar', 'admissao hospital', 'dih')), dataAdmissaoSetor: data(linha('admissão no setor', 'admissao setor', 'data de admissão no setor', 'data admissão setor')),
    peso: linha('peso'), idade: linha('idade'), antecedentes: linha('antecedentes', 'comorbidades', 'amp'), alergias: linha('alergias', 'alergia'),
    leitoSugerido: Number(linha('leito', 'box').match(/\d+/)?.[0]) || undefined, camposEncontrados: []
  }
  const dados = identidadeImportada(p)
  const extra: Array<[string, string[], RegExp?]> = [
    ['hdaP6', ['hda', 'história da doença atual', 'historia da doenca atual']], ['vmModo', ['modo ventilatório', 'modo ventilatorio']], ['vmParams', ['parâmetros ventilatórios', 'parametros ventilatorios']], ['outrosLaboratorios', ['laboratório', 'laboratorio', 'exames laboratoriais']], ['glicemiaValor', ['glicemia', 'dextro']], ['fr', ['fr', 'frequência respiratória', 'frequencia respiratoria']], ['spo2', ['spo2', 'saturação', 'saturacao']], ['temp', ['temperatura', 'tax']], ['svdDebito', ['diurese']], ['balanco', ['balanço hídrico', 'balanco hidrico']]
  ]
  for (const [key, labels] of extra) { const v = linha(...labels); if (v) Object.assign(dados as Record<string, unknown>, { [key]: v.replace(/\s*(?:%|ml|mg\/dl|°c|irpm)$/i, '').replace(',', '.') }) }
  const presc = original.match(/(?:prescrição|prescricao|prescritos)\s*[:=-]?\s*([\s\S]*?)(?=\n\s*(?:evolução|evolucao|exame físico|exame fisico|laboratório|laboratorio)\b|$)/i)?.[1]?.trim()
  if (presc) dados.prescManual = presc.split(/\n|;|•/).map(x => x.trim()).filter(Boolean)
  // Texto que começa diretamente por itens numerados também é tratado como prescrição.
  if (!presc && /(?:^|\n)\s*\d+[.)]\s+[^\n]{3,}/.test(original)) {
    const linhasPrescricao = original.split(/\n+/).map(x => x.trim()).filter(x => /^\d+[.)]\s+/.test(x))
    if (linhasPrescricao.length) dados.prescManual = linhasPrescricao.map(x => x.replace(/^\d+[.)]\s+/, '').trim()).filter(Boolean)
  }
  const evolucao = original.match(/(?:evolução diária|evolucao diaria|evolução clínica|evolucao clinica|evolução)\s*[:=-]?\s*([\s\S]*?)(?=\n\s*(?:exame físico|exame fisico|prescrição|prescricao|avaliação|avaliacao|parecer|laboratório|laboratorio)\b|$)/i)?.[1]?.trim()
  if (evolucao) Object.assign(dados as Record<string, unknown>, { evolucoesClinicasP6: [{ data: '', texto: evolucao }] })
  const exame = original.match(/(?:exame físico|exame fisico)\s*[:=-]?\s*([\s\S]*?)(?=\n\s*(?:prescrição|prescricao|avaliação|avaliacao|parecer|laboratório|laboratorio|conduta)\b|$)/i)?.[1]?.trim()
  if (exame) Object.assign(dados as Record<string, unknown>, { exameFisicoImportadoP6: exame })
  const parecer = original.match(/(?:avaliação|avaliacao|parecer)(?:\s+(?:da|do))?\s*([^:\n]{0,50})\s*[:=-]\s*([\s\S]*?)(?=\n\s*(?:avaliação|avaliacao|parecer|prescrição|prescricao|evolução|evolucao)\b|$)/i)
  if (parecer) Object.assign(dados as Record<string, unknown>, { avaliacoesEspecialistasImportadasP6: [{ especialidade: parecer[1].trim(), data: '', conduta: parecer[2].trim() }] })
  const conteudo = original
  Object.assign(dados as Record<string, unknown>, { importacaoPlanilhaP6: { origem: fonte, fonte, capturadoEm: Date.now(), conteudo }, textoImportadoP6: conteudo })
  const camposEncontrados = Object.entries({ nomeCompleto:p.nomeCompleto, prontuario:p.prontuario, diag:p.diag, sexo:p.sexo, dataNascimento:p.dataNascimento, alergias:p.alergias, hda:(dados as any).hdaP6, evolucao:(dados as any).evolucoesClinicasP6, exame:(dados as any).exameFisicoImportadoP6, especialista:(dados as any).avaliacoesEspecialistasImportadasP6, prescricao:(dados as any).prescManual }).filter(([,v]) => Boolean(v)).map(([k]) => k)
  if (!nome && !camposEncontrados.length) return { pacientes: [], avisos: ['Não encontrei campos clínicos reconhecíveis nesse texto.'] }
  return { pacientes: [{ ...p, dados, fonte, conteudo, camposEncontrados }], avisos: ['Confira a prévia: texto não reconhecido permanece no conteúdo original.'] }
}

export type PedidoImportacao = { numero: number; dados: Partial<LeitoState>; somenteValidar?: boolean; resultado?: { ok: boolean; erro?: string } }
export function conflitoPaciente(atual: Partial<LeitoState>, novo: Partial<LeitoState>): string | undefined {
  if (atual.prontuario?.trim() && novo.prontuario?.trim() && norm(atual.prontuario) !== norm(novo.prontuario)) return 'O prontuário atual é diferente. Escolha o leito correto ou encerre o paciente atual antes.'
  if (atual.nomeCompleto?.trim() && norm(atual.nomeCompleto) !== norm(novo.nomeCompleto || '')) return 'O leito tem outro nome de paciente. Confira a identificação antes de importar.'
}
