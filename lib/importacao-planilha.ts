import type { LeitoState } from './uti'

export type ItemEstoqueFarmacia = {
  medicamento: string
  apresentacao: string
  quantidade: string
  unidade: string
}

export type PacienteImportado = {
  nomeCompleto: string
  prontuario?: string
  diag?: string
  sexo?: 'Masculino' | 'Feminino'
  dataNascimento?: string
  dataAdmissaoHospital?: string
  dataAdmissaoSetor?: string
  peso?: string
  idade?: string
  antecedentes?: string
  alergias?: string
  leitoSugerido?: number
  camposEncontrados: string[]
}

const normalizar = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const encontrar = (headers: string[], termos: string[]) => headers.findIndex(h => termos.some(t => h === t || (t.length > 3 && h.includes(t))))
const valor = (row: string[], headers: string[], termos: string[]) => {
  const i = encontrar(headers, termos)
  return i >= 0 ? String(row[i] ?? '').trim() : ''
}

function dataISO(texto: string): string {
  const s = texto.trim()
  const br = s.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/)
  if (br) return `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : ''
}

export function extrairPacientes(rows: string[][]): PacienteImportado[] {
  if (rows.length < 2) return []
  const headers = rows[0].map(normalizar)
  const nomeCol = encontrar(headers, ['nome do paciente', 'nome completo', 'paciente', 'nome'])
  if (nomeCol < 0) return []
  return rows.slice(1).map(row => {
    const nomeCompleto = String(row[nomeCol] ?? '').trim()
    if (!nomeCompleto) return null
    const prontuario = valor(row, headers, ['prontuario', 'pep', 'registro', 'matricula'])
    const diag = valor(row, headers, ['hipotese diagnostica', 'diagnostico', 'diagnostica', 'hd', 'cid'])
    const sexoTexto = normalizar(valor(row, headers, ['sexo', 'genero']))
    const sexo: PacienteImportado['sexo'] = sexoTexto === 'm' || sexoTexto.startsWith('masc') ? 'Masculino' : sexoTexto === 'f' || sexoTexto.startsWith('fem') ? 'Feminino' : undefined
    const dataNascimento = dataISO(valor(row, headers, ['data de nascimento', 'nascimento', 'dt nasc', 'dn']))
    const dataAdmissaoHospital = dataISO(valor(row, headers, ['admissao hospital', 'data admissao hospital', 'dih']))
    const dataAdmissaoSetor = dataISO(valor(row, headers, ['admissao setor', 'data admissao uti', 'data admissao enfermaria']))
    const peso = valor(row, headers, ['peso', 'kg'])
    const idade = valor(row, headers, ['idade', 'anos'])
    const antecedentes = valor(row, headers, ['antecedentes', 'comorbidades', 'historico clinico', 'amp'])
    const alergias = valor(row, headers, ['alergias', 'alergia'])
    const leitoTexto = valor(row, headers, ['leito', 'box', 'vaga'])
    const leitoNum = Number(leitoTexto.match(/\d+/)?.[0] || '')
    const leitoSugerido = Number.isInteger(leitoNum) && leitoNum >= 1 && leitoNum <= 10 ? leitoNum : undefined
    const camposEncontrados = ['nomeCompleto', prontuario && 'prontuario', diag && 'diagnóstico', sexo && 'sexo', dataNascimento && 'nascimento', dataAdmissaoHospital && 'admissão', peso && 'peso', alergias && 'alergias'].filter(Boolean) as string[]
    return { nomeCompleto, prontuario, diag, sexo, dataNascimento, dataAdmissaoHospital, dataAdmissaoSetor, peso, idade, antecedentes, alergias, leitoSugerido, camposEncontrados }
  }).filter((p): p is NonNullable<typeof p> => p !== null)
}

export function extrairEstoque(rows: string[][]): ItemEstoqueFarmacia[] {
  if (rows.length < 2) return []
  const headers = rows[0].map(normalizar)
  const medicamentoCol = encontrar(headers, ['medicamento', 'medicacao', 'farmaco', 'produto', 'descricao', 'nome do item', 'item'])
  const quantidadeCol = encontrar(headers, ['quantidade', 'qtd', 'saldo', 'estoque', 'disponivel', 'disponibilidade', 'unidades'])
  const doseCol = encontrar(headers, ['apresentacao', 'concentracao', 'dosagem', 'dose', 'forma farmaceutica', 'forca'])
  const unidadeCol = encontrar(headers, ['unidade', 'unid', 'un'])
  if (medicamentoCol < 0 || quantidadeCol < 0) return []
  const itens = rows.slice(1).map(row => {
    const medicamento = String(row[medicamentoCol] ?? '').trim()
    if (!medicamento) return null
    const q = String(row[quantidadeCol] ?? '').trim()
    const quantidade = /^(?:nao|sem|indisponivel|zerado|esgotado)/i.test(normalizar(q)) ? '0' : q
    const apresentacao = doseCol >= 0 ? String(row[doseCol] ?? '').trim() : ''
    const unidade = unidadeCol >= 0 ? String(row[unidadeCol] ?? '').trim() : ''
    return { medicamento, apresentacao, quantidade, unidade }
  }).filter((x): x is ItemEstoqueFarmacia => Boolean(x))
  const porChave = new Map<string, ItemEstoqueFarmacia>()
  for (const item of itens) porChave.set(normalizar(item.medicamento + ' ' + item.apresentacao), item)
  return [...porChave.values()]
}

export function medicamentoDaPrescricao(texto: string): string {
  return normalizar(texto.split(/\s+[—–-]\s+/)[0])
}

export function estoqueDoMedicamento(texto: string, estoque: ItemEstoqueFarmacia[]): ItemEstoqueFarmacia | undefined {
  const nome = medicamentoDaPrescricao(texto)
  if (!nome) return undefined
  return estoque.find(item => {
    const chave = normalizar(item.medicamento)
    return nome === chave || nome.startsWith(chave + ' ') || chave.startsWith(nome + ' ')
  })
}

export function identidadeImportada(p: PacienteImportado): Partial<LeitoState> {
  let idadeCalculada = ''
  if (p.dataNascimento) {
    const [ano, mes, dia] = p.dataNascimento.split('-').map(Number)
    const hoje = new Date()
    let anos = hoje.getFullYear() - ano
    if (hoje.getMonth() + 1 < mes || (hoje.getMonth() + 1 === mes && hoje.getDate() < dia)) anos--
    if (Number.isFinite(anos) && anos >= 0 && anos < 125) idadeCalculada = String(anos)
  }
  return {
    nomeCompleto: p.nomeCompleto,
    iniciais: p.nomeCompleto.split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase(),
    prontuario: p.prontuario || '',
    diag: p.diag || '',
    ...(p.sexo ? { sexo: p.sexo } : {}),
    ...(p.dataNascimento ? { dataNascimento: p.dataNascimento } : {}),
    ...(p.dataAdmissaoHospital ? { admissaoHospital: p.dataAdmissaoHospital } : {}),
    ...(p.dataAdmissaoSetor ? { admissaoSetor: p.dataAdmissaoSetor } : {}),
    ...(p.peso ? { peso: p.peso.replace(',', '.') } : {}),
    ...(p.idade || idadeCalculada ? { idade: p.idade || idadeCalculada } : {}),
    ...(p.antecedentes ? { antecedentes: p.antecedentes } : {}),
    ...(p.alergias ? { alergias: p.alergias } : {}),
  }
}
