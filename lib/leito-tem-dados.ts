import { createLeito, type LeitoState } from './uti'

const leitoVazio = createLeito()

function foiPreenchido(valor: unknown, padrao: unknown): boolean {
  if (valor == null || valor === padrao) return false
  if (typeof valor === 'string') return Boolean(valor.trim()) && valor.trim() !== padrao
  if (typeof valor === 'boolean') return valor
  if (typeof valor === 'number') return Number.isFinite(valor)
  if (Array.isArray(valor)) return valor.some((item, i) => foiPreenchido(item, Array.isArray(padrao) ? padrao[i] : undefined))
  if (typeof valor !== 'object') return false
  const base = padrao && typeof padrao === 'object' ? padrao as Record<string, unknown> : {}
  return Object.entries(valor).some(([campo, item]) => campo !== 'id' && foiPreenchido(item, base[campo]))
}

export function leitoTemDados(dados?: Partial<LeitoState> | null) {
  return foiPreenchido(dados, leitoVazio)
}
