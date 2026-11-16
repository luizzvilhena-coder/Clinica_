import type { ScoreDef } from './escores-referencia'

export type Regra = Omit<ScoreDef, 'meaning'> & {
  interpretar: (pontos: number[]) => string
  parcial?: (pontos: (number | undefined)[]) => string | undefined
}

export const pesos = (key: string, label: string, alternativas: [string, number][]) => ({
  key, label, choices: alternativas.map(([label, points]) => ({ label, points })),
})
export const fator = (key: string, label: string, pontos = 1) =>
  pesos(key, label, [['Não', 0], ['Sim', pontos]])
export const binario = (label: string, index: number) => fator(String(index), label)
export const opcoes = (key: string, label: string, alternativas: string[]) =>
  pesos(key, label, alternativas.map((texto, pontos) => [texto, pontos]))
export const soma = (
  name: string, description: string, source: string, items: ScoreDef['items'], meaning: ScoreDef['meaning'],
): ScoreDef => ({ name, description, source, items, meaning })
export const fatores = (itens: [string, number][]) =>
  itens.map(([label, pontos], index) => fator(String(index), label, pontos))
