'use client'

import { useId, useState } from 'react'
import type { MedicacaoConduta } from '@/lib/condutas-especificas/types'
import { calcularDosePediatrica, formatarNumeroDosePediatrica as numero, MOTIVO_SEM_REGIME_PEDIATRICO, regimesPediatricosDaMedicacao, type ResultadoDosePediatrica, type RegimeDosePediatrica } from '@/lib/condutas-especificas/pediatria-calculo'

export function DosePediatricaConduta({ protocoloId, medicacao, regimesPediatricos }: { protocoloId: string; medicacao: MedicacaoConduta; regimesPediatricos: readonly RegimeDosePediatrica[] }) {
  const id = useId()
  const [aberto, setAberto] = useState(false)
  const [peso, setPeso] = useState('')
  const [idade, setIdade] = useState('')
  const [confirmado, setConfirmado] = useState<{ chave: string; peso: string; idade: string; resultado: ResultadoDosePediatrica } | null>(null)
  const chave = `${protocoloId}:${medicacao.nome}`
  const regimes = regimesPediatricosDaMedicacao(protocoloId, medicacao.nome, regimesPediatricos)
  if (!regimes.length) return null
  // Além dos handlers, a chave impede que um resultado de outro card reapareça.
  const resultado = confirmado?.chave === chave && confirmado.peso === peso && confirmado.idade === idade ? confirmado.resultado : null
  const faixa = (a: number, b: number) => a === b ? numero(a) : `${numero(a)}–${numero(b)}`
  return <div className="mt-2 text-sm">
    <button type="button" aria-expanded={aberto} aria-controls={`${id}-form`} className="rounded-md border border-sky-200 bg-sky-50 px-2 py-1 font-medium text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-200" onClick={() => setAberto(!aberto)}>Dose pediátrica</button>
    {aberto && <div id={`${id}-form`} className="mt-2 space-y-2 rounded-md border border-sky-200 p-2 dark:border-sky-900">
      {!regimes.length ? <p className="text-muted-foreground">{MOTIVO_SEM_REGIME_PEDIATRICO}</p> : <>
        <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); setConfirmado({ chave, peso, idade, resultado: calcularDosePediatrica(protocoloId, medicacao.nome, peso, idade, regimesPediatricos) }) }} data-p6-acoes="campo">
          <label htmlFor={`${id}-peso`} className="flex flex-col gap-1">Peso (kg)
            <input id={`${id}-peso`} name="pesoKg" type="text" inputMode="decimal" autoComplete="off" value={peso} placeholder="Ex.: 20" className="w-24 rounded border bg-background px-2 py-1" onChange={e => { setPeso(e.target.value); setConfirmado(null) }} />
          </label>
          <label htmlFor={`${id}-idade`} className="flex flex-col gap-1">Idade (meses)
            <input id={`${id}-idade`} name="idadeMeses" type="text" inputMode="decimal" autoComplete="off" value={idade} placeholder="Ex.: 72" className="w-28 rounded border bg-background px-2 py-1" onChange={e => { setIdade(e.target.value); setConfirmado(null) }} />
          </label>
          <button type="submit" className="rounded bg-sky-700 px-3 py-1.5 font-medium text-white hover:bg-sky-800" data-p6-acao="principal">Confirmar</button>
        </form>
        <p className="text-xs text-muted-foreground">Para esta indicação: {regimes.map(r => `${r.indicacao} (a partir de ${r.minimoMeses} meses${r.maximoMeses ? ` e antes de ${r.maximoMeses} meses` : ', antes de 18 anos'})`).join('; ')}. Peso de cálculo deve ser conferido; prematuridade, obesidade ou disfunção orgânica exigem revisão individual.</p>
      </>}
      {resultado && <div aria-live="polite" className="rounded bg-sky-50 p-2 dark:bg-sky-950/40">
        {!resultado.ok ? <p role="alert">{resultado.motivo}</p> : <>
          <p className="font-semibold text-sky-950 dark:text-sky-100">Dose pediátrica: {faixa(resultado.dose, resultado.doseMax)} {resultado.unidade}{resultado.unidade === 'mcg' ? ` (${faixa(resultado.dose / 1000, resultado.doseMax / 1000)} mg)` : ''}{resultado.componente ? ` de ${resultado.componente}` : ''} por dose · {resultado.intervalo} · {resultado.via}</p>
          <p>{resultado.esquema}. Calculado para {numero(resultado.pesoKg)} kg e {numero(resultado.idadeMeses)} meses.</p>
          {resultado.totalDia !== undefined && <p>Total no esquema: {faixa(resultado.totalDia, resultado.totalDiaMax!)} {resultado.unidade}{resultado.componente ? ` de ${resultado.componente}` : ''}/dia.</p>}
          {(resultado.maximoDose !== undefined || resultado.maximoDia !== undefined) && <p>Máximo do esquema: {resultado.maximoDose !== undefined ? `${numero(resultado.maximoDose)} ${resultado.unidade}/dose` : ''}{resultado.maximoDose !== undefined && resultado.maximoDia !== undefined ? '; ' : ''}{resultado.maximoDia !== undefined ? `${numero(resultado.maximoDia)} ${resultado.unidade}/dia` : ''}{resultado.limitado ? ' (limite aplicado)' : ''}.</p>}
          <p className="mt-1">{resultado.condicoes}</p>
          <a href={resultado.fonte.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block underline">{resultado.fonte.titulo}</a>
        </>}
      </div>}
    </div>}
  </div>
}
