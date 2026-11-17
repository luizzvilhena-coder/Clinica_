import type { LeitoState } from './uti'

export const camposIdentificacaoProntuario = ['nomeCompleto', 'dataNascimento', 'prontuario'] as const
export type IdentidadeProntuario = Partial<Pick<LeitoState, typeof camposIdentificacaoProntuario[number]>>

const normalizar = (valor?: string) =>
  (valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toUpperCase()

export function identificacaoDivergente(atual: IdentidadeProntuario, importada: IdentidadeProntuario) {
  return camposIdentificacaoProntuario.some(campo => {
    const existente = normalizar(atual[campo])
    const recebido = normalizar(importada[campo])
    return existente && recebido && existente !== recebido
  })
}
