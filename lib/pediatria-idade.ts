import type { LeitoState } from './uti'

export function mesesPelaData(data: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return null
  const [ano, mes, dia] = data.split('-').map(Number)
  const nasc = new Date(ano, mes - 1, dia)
  const hoje = new Date()
  if (nasc.getFullYear() !== ano || nasc.getMonth() !== mes - 1 || nasc.getDate() !== dia || nasc > hoje) return null
  return Math.max(0, (hoje.getFullYear() - ano) * 12 + hoje.getMonth() - (mes - 1) - (hoje.getDate() < dia ? 1 : 0))
}

export function idadePediatricaMeses(s: Pick<LeitoState, 'dataNascimento' | 'idade' | 'idadeMesesPediatria'>): number | null {
  const nascimento = mesesPelaData(s.dataNascimento)
  if (nascimento !== null) return nascimento
  if (s.idadeMesesPediatria !== undefined && s.idadeMesesPediatria !== '' && Number.isFinite(Number(s.idadeMesesPediatria))) return Number(s.idadeMesesPediatria)
  if (s.idade !== '' && Number.isFinite(Number(s.idade))) return Math.floor(Number(s.idade) * 12)
  return null
}
