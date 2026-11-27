// Cálculo sem doses embutidas: recebe apenas os esquemas da consulta autenticada.
export type FonteDosePediatrica = { titulo: string; url: string }
type Unidade = 'mg' | 'mcg'
export type RegimeDosePediatrica = {
  id: string; protocolos: string[]; medicamento: string; nomeCompleto?: boolean
  indicacao: string; minimoMeses: number; maximoMeses?: number
  porKg: number; porKgMax?: number; unidade?: Unidade; componente?: string
  base: 'dose' | 'dia'; tomadasDia?: number; maximoDose?: number; maximoDia?: number
  maximoDiaPorKg?: number; via: string; intervalo: string; condicoes: string; fonte: FonteDosePediatrica
}

const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
export function regimesPediatricosDaMedicacao(protocoloId: string, nome: string, regimes: readonly RegimeDosePediatrica[]) {
  const completo = normalizar(nome), principal = completo.split(/\s+[—–]\s+/)[0]
  return regimes.filter(r => r.protocolos.includes(protocoloId) && normalizar(r.medicamento) === (r.nomeCompleto ? completo : principal))
}
export const MOTIVO_SEM_REGIME_PEDIATRICO = 'Sem cálculo pediátrico padronizado para esta medicação nesta indicação. Consultar protocolo pediátrico específico; a dose adulta não deve ser multiplicada pelo peso.'
export type ResultadoDosePediatrica =
  | { ok: false; motivo: string }
  | { ok: true; regimeId: string; indicacao: string; pesoKg: number; idadeMeses: number; unidade: Unidade; componente?: string; base: 'dose' | 'dia'; dose: number; doseMax: number; totalDia?: number; totalDiaMax?: number; tomadasDia?: number; maximoDose?: number; maximoDia?: number; limitado: boolean; esquema: string; via: string; intervalo: string; condicoes: string; fonte: FonteDosePediatrica }

// Parsing integral: não aceita unidades, expoente, sinal, agrupamento de milhar ou sufixo.
function numeroEstrito(valor: unknown): number | null {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null
  if (typeof valor !== 'string' || !/^\d+(?:[.,]\d+)?$/.test(valor.trim())) return null
  const n = Number(valor.trim().replace(',', '.'))
  return Number.isFinite(n) ? n : null
}
export function calcularDosePediatrica(protocoloId: string, nomeMed: string, peso: unknown, idadeMeses: unknown, regimes: readonly RegimeDosePediatrica[]): ResultadoDosePediatrica {
  const kg = numeroEstrito(peso), meses = numeroEstrito(idadeMeses)
  if (kg === null || kg < 0.5 || kg > 200) return { ok: false, motivo: 'Informe peso válido entre 0,5 e 200 kg, usando somente números. Fora desta faixa, usar cálculo pediátrico individualizado.' }
  if (meses === null || meses < 0 || meses >= 216) return { ok: false, motivo: 'Informe idade válida em meses, de 0 a menos de 216 (18 anos).' }
  if (meses < 1) return { ok: false, motivo: 'Recém-nascidos não estão contemplados. Usar protocolo neonatal com idade gestacional, pós-natal e função orgânica.' }
  const candidatos = regimesPediatricosDaMedicacao(protocoloId, nomeMed, regimes)
  if (!candidatos.length) return { ok: false, motivo: MOTIVO_SEM_REGIME_PEDIATRICO }
  const r = candidatos.find(x => meses >= x.minimoMeses && (x.maximoMeses === undefined || meses < x.maximoMeses))
  if (!r) return { ok: false, motivo: 'Não há esquema validado aqui para esta faixa etária. Conferir a idade e consultar o protocolo pediátrico específico.' }
  const n = r.tomadasDia ?? 1, unidade = r.unidade ?? 'mg'
  const bruto = kg * r.porKg, brutoMax = kg * (r.porKgMax ?? r.porKg)
  const tetoDia = Math.min(r.maximoDia ?? Infinity, r.maximoDiaPorKg === undefined ? Infinity : r.maximoDiaPorKg * kg)
  const tetoPorDose = Math.min(r.maximoDose ?? Infinity, tetoDia / n)
  const dose = Math.min(r.base === 'dia' ? bruto / n : bruto, tetoPorDose)
  const doseMax = Math.min(r.base === 'dia' ? brutoMax / n : brutoMax, tetoPorDose)
  const totalDia = r.tomadasDia ? dose * n : undefined, totalDiaMax = r.tomadasDia ? doseMax * n : undefined
  const faixa = r.porKgMax ? `${r.porKg}–${r.porKgMax}` : String(r.porKg)
  return { ok: true, regimeId: r.id, indicacao: r.indicacao, pesoKg: kg, idadeMeses: meses, unidade, componente: r.componente, base: r.base, dose, doseMax, totalDia, totalDiaMax, tomadasDia: r.tomadasDia, maximoDose: r.maximoDose, maximoDia: Number.isFinite(tetoDia) ? tetoDia : undefined, limitado: dose < (r.base === 'dia' ? bruto / n : bruto) || doseMax < (r.base === 'dia' ? brutoMax / n : brutoMax), esquema: `${faixa} ${unidade}/kg/${r.base === 'dia' ? 'dia' : 'dose'}${r.componente ? ` de ${r.componente}` : ''}${r.base === 'dia' ? `, dividido em ${n} administração(ões)` : ''}`, via: r.via, intervalo: r.intervalo, condicoes: r.condicoes, fonte: r.fonte }
}

export function formatarNumeroDosePediatrica(n: number) {
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 4 })
}
