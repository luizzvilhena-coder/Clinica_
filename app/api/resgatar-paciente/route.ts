import {comAutorRota} from '@/lib/contexto-profissional-server'
import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { createLeito } from '@/lib/uti'
import { normalizarNomePaciente, normalizarNascimento } from '@/lib/historico-pacientes'

type Dados = Record<string, unknown>
const valor = (dados: Dados, chave: string) => String(dados[chave] ?? '').trim()
const identidade = (dados: Dados) => ({
  nome: normalizarNomePaciente(valor(dados, 'nomeCompleto')),
  nascimento: normalizarNascimento(valor(dados, 'dataNascimento')),
  prontuario: valor(dados, 'prontuario'),
})
function mesmaPessoa(a: Dados, b: Dados) {
  const x = identidade(a), y = identidade(b)
  return Boolean(x.nome && x.nome === y.nome &&
    ((x.nascimento && y.nascimento && x.nascimento === y.nascimento) ||
     (x.prontuario && y.prontuario && x.prontuario === y.prontuario)))
}
// Só ocupa um leito cujos campos correspondem ao estado inicial do painel.
// Campos desconhecidos ou preenchidos bloqueiam o resgate para não descartar dados.
function temDadosClinicos(atual: unknown, inicial: unknown): boolean {
  if (atual === null || atual === undefined || atual === '') return false
  if (Array.isArray(atual)) {
    return atual.some((item, indice) => temDadosClinicos(item, Array.isArray(inicial) ? inicial[indice] : undefined))
  }
  if (typeof atual === 'object') {
    const base = inicial && typeof inicial === 'object' ? inicial as Dados : {}
    return Object.entries(atual as Dados).some(([chave, item]) => temDadosClinicos(item, base[chave]))
  }
  return atual !== inicial && atual !== false
}
function falha(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } })
}
async function GETAutenticado(req: NextRequest) {
  try {
    const busca = normalizarNomePaciente(req.nextUrl.searchParams.get('q') || '')
    if (busca.length < 3) return NextResponse.json({ registros: [] }, { headers: { 'Cache-Control': 'no-store' } })
    const db = supabaseServer()
    const { data, error } = await db.from('uti_historico')
      .select('id,numero,salvo_em,hospital,dados')
      .gt('expira_em', new Date().toISOString())
      .order('salvo_em', { ascending: false }).limit(1000)
    if (error) throw error
    const registros = (data || []).filter(item => {
      const dados = item.dados as Dados | null
      return dados && !dados.ocultoHistorico && normalizarNomePaciente(valor(dados, 'nomeCompleto')).includes(busca)
    }).map(item => {
      const dados = item.dados as Dados
      return {
        id: item.id, numero: item.numero, salvo_em: item.salvo_em, hospital: item.hospital,
        nomeCompleto: valor(dados, 'nomeCompleto'),
        dataNascimento: valor(dados, 'dataNascimento'),
        prontuario: valor(dados, 'prontuario'),
      }
    })
    return NextResponse.json({ registros }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    return falha(e instanceof Error ? e.message : 'Falha ao buscar prontuários', 500)
  }
}
async function POSTAutenticado(req: NextRequest) {
  try {
    if (req.cookies.get('clinica_mode')?.value === 'visualizacao')
      return falha('Acesso somente para visualização.', 403)
    const { id, destino } = await req.json().catch(() => ({}))
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id) ||
        !Number.isInteger(destino) || destino < 1 || destino > 10)
      return falha('Selecione um prontuário e um leito válidos.', 400)
    const db = supabaseServer()
    const [historico, painel, leitos] = await Promise.all([
      db.from('uti_historico').select('id,numero,dados').eq('id', id)
        .gt('expira_em', new Date().toISOString()).maybeSingle(),
      db.from('uti_painel_estado').select('geracao').eq('id', 1).single(),
      db.from('uti_leitos').select('numero,dados,versao'),
    ])
    if (historico.error) throw historico.error
    if (painel.error) throw painel.error
    if (leitos.error) throw leitos.error
    const dados = historico.data?.dados as Dados | null
    if (!dados || dados.ocultoHistorico || !identidade(dados).nome)
      return falha('Prontuário não encontrado no histórico disponível.', 404)
    const ocupacao = (leitos.data || []).find(item => item.numero === destino)
    if (ocupacao?.dados && temDadosClinicos(ocupacao.dados, createLeito()))
      return falha('O leito de destino contém dados. Confira e libere o leito antes do resgate.', 409)
    const outroLeito = (leitos.data || []).find(item =>
      item.numero !== destino && item.dados && mesmaPessoa(dados, item.dados as Dados))
    if (outroLeito)
      return falha('Este paciente já está no leito ' + outroLeito.numero + '. Use a transferência entre leitos.', 409)
    const { data: salvo, error } = await db.rpc('p6_salvar_leito', {
      p_numero: destino, p_dados: dados, p_saved_at: Date.now(),
      p_versao: Number(ocupacao?.versao) || 0,
      p_geracao: Number(painel.data?.geracao),
    })
    if (error) throw error
    if (!salvo?.ok) return falha(
      salvo?.error === 'conflito' || salvo?.error === 'painel_atualizado'
        ? 'O leito mudou em outro dispositivo. Atualize e confira antes de tentar novamente.'
        : 'O banco não confirmou o resgate.', 409)
    return NextResponse.json({ ok: true, destino, versao: salvo.versao, dados },
      { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    return falha(e instanceof Error ? e.message : 'Não foi possível resgatar o paciente.', 500)
  }
}


export const GET=comAutorRota(GETAutenticado)
export const POST=comAutorRota(POSTAutenticado)
