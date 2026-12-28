import {painelPrivado} from './painel-privado'
export const gruposUti2 = [
  { setor: 'UTI 2 - 301', rotulo: 'Ímpares 301 a 319', inicio: 301 },
  { setor: 'UTI 2 - 302', rotulo: 'Pares 302 a 320', inicio: 302 },
  { setor: 'UTI 2 - 321', rotulo: 'Ímpares 321 a 339', inicio: 321 },
  { setor: 'UTI 2 - 322', rotulo: 'Pares 322 a 340', inicio: 322 },
] as const

export const setores = [
  'UTI', 'UTI 2', ...gruposUti2.map(grupo => grupo.setor),
  'Sala Vermelha', 'Sala Amarela', 'Enfermaria', 'Pediatria',
] as const
export type SetorP6 = string

export function nomeSetorP6(setor: string) {
  if (setor === 'UTI 2') return 'UTI 2'
  const privado=painelPrivado(setor);if(privado)return privado.nome
  const grupo = gruposUti2.find(item => item.setor === setor)
  return grupo ? 'UTI 2 • ' + grupo.rotulo : setor
}

export function numeroFisicoLeito(setor: string, numero: number): number {
  const grupo = gruposUti2.find(item => item.setor === setor)
  return grupo && Number.isInteger(numero) && numero >= 1 && numero <= 10
    ? grupo.inicio + (numero - 1) * 2
    : numero
}

export function rotuloLeitoP6(setor: string, numero: number): string {
  const fisico = numeroFisicoLeito(setor, numero)
  return String(fisico >= 300 && fisico < 400 ? fisico - 300 : fisico).padStart(2, '0')
}

export function setorP6(valor: unknown): SetorP6 | null {
  if (valor === 'TI2' || valor === 'UTI2') return 'UTI 2'
  return setores.find(setor => setor === valor) ?? (painelPrivado(valor)?valor as string:null)
}

export function rotaSetor(caminho: string, setor: string) {
  return caminho + (caminho.includes('?') ? '&' : '?') + 'setor=' + encodeURIComponent(setor)
}

export function setorTemPrescricaoP6(_setor: string) {
  // Prescrição deve permanecer acessível em todos os setores, inclusive UTI 2.
  return true
}


/** A Sala Vermelha e as UTIs criadas pelo usuário usam o perfil clínico da UTI.
 * O setor mantém seu próprio nome, suas permissões e seus leitos. */
export function setorEhUtiP6(valor:unknown):boolean {
 const setor=setorP6(valor)
 return !!setor&&(setor==='Sala Vermelha'||setor==='UTI'||setor==='UTI 2'||gruposUti2.some(grupo=>grupo.setor===setor)||!!painelPrivado(setor))
}
