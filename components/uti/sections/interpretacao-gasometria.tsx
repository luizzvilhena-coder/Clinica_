'use client'
import { useState } from 'react'
import { analisarAcidoBase, type EntradaAcidoBase } from '@/lib/acidobasico'
import { fontesAcidoBase, sugerirEtiologiasAcidoBase } from '@/lib/etiologias-acidobasicas'
import type { MedidasGasometria } from '@/lib/gasometria'

const campos: [keyof EntradaAcidoBase, string][] = [
  ['ph', 'pH'], ['pco2', 'PaCO₂ (mmHg)'], ['hco3', 'HCO₃⁻ atual (mmol/L)'],
  ['be', 'Excesso de bases (mmol/L)'], ['sodio', 'Sódio (mmol/L)'], ['cloro', 'Cloro (mmol/L)'],
  ['albumina', 'Albumina (g/dL)'], ['co2Total', 'CO₂ total sérico (mmol/L)'],
  ['limiteGap', 'Limite superior do ânion gap (mmol/L)'], ['limiteCloro', 'Limite superior do cloro (mmol/L)'],
  ['lactato', 'Lactato (mmol/L, opcional)'], ['cetonas', 'β-hidroxibutirato sanguíneo (mmol/L, opcional)'],
  ['cloroUrina', 'Cloro urinário (mmol/L, opcional)'], ['potassio', 'Potássio sérico (mmol/L)'],
]
const vazio: EntradaAcidoBase = {
  ph:'', pco2:'', hco3:'', be:'', sodio:'', cloro:'', albumina:'', co2Total:'', limiteGap:'', limiteCloro:'',
}

export function InterpretacaoGasometria({ atual }: { atual?: MedidasGasometria }) {
  const [entrada, setEntrada] = useState(vazio)
  const [resultado, setResultado] = useState<ReturnType<typeof analisarAcidoBase> | null>(null)
  const [opcionais,setOpcionais]=useState(false)
  const obrigatorios: Array<keyof EntradaAcidoBase>=['ph','pco2','hco3','be','sodio','potassio']
  const preenchidos=obrigatorios.every(k=>String(entrada[k]??'').trim())
  const etiologias = resultado ? sugerirEtiologiasAcidoBase(entrada, resultado) : null
  return <section className="space-y-2 rounded border border-primary/30 p-3" aria-label="Interpretação ácido-base">
    <b>Interpretação ácido-base arterial</b>
    <p className="text-xs">Use pH, PaCO₂ e HCO₃⁻ da mesma gasometria arterial. Para o gap, informe sódio e cloro da mesma avaliação. O CO₂ total sérico é preferível para esse cálculo.</p>
    {atual && <div className="flex justify-end" data-p6-acoes="linha"><button type="button" className="rounded border px-2 py-1.5 text-xs" onClick={() => {
      const {ph,pco2,hco3,be}=atual
      setEntrada({...vazio,ph,pco2,hco3,be})
      setResultado(null)
    }} data-p6-acao="secundaria">Usar gasometria arterial atual</button></div>}
    <div className="grid grid-cols-2 gap-2">
      {[...obrigatorios.map(k=>campos.find(([chave])=>chave===k)!),...(opcionais?campos.filter(([k])=>!obrigatorios.includes(k)):[])].map(([chave, titulo]) => <label className="min-w-0 text-xs font-semibold" key={String(chave)}>
        {titulo}
        <input required={obrigatorios.includes(chave)} aria-label={titulo} inputMode="decimal" className="mt-1 block w-full min-w-0 rounded border bg-card p-2"
          value={entrada[chave] ?? ''} onChange={evento => {
            setEntrada({...entrada,[chave]:evento.target.value})
            setResultado(null)
          }} />
      </label>)}
    </div>
    <div className="flex flex-wrap justify-end gap-2" data-p6-acoes="linha"><button type="button" aria-expanded={opcionais} className="rounded border px-3 py-2 font-semibold" onClick={()=>setOpcionais(v=>!v)}>{opcionais?'Ocultar opcionais':'Adicionar opcionais'}</button><button type="button" disabled={!preenchidos} className="rounded bg-primary disabled:opacity-50 px-3 py-2 font-semibold text-primary-foreground"
      onClick={() => {if(preenchidos)setResultado(analisarAcidoBase(entrada))}} data-p6-acao="secundaria">Ver interpretação</button></div>
    {resultado && <div role="status" className="space-y-2 rounded border bg-muted/30 p-2 text-sm">
      {'erro' in resultado ? <p>{resultado.erro}</p> : <>
        <strong>{resultado.estado} · {resultado.padrao}</strong>
        <ul className="list-disc space-y-1 pl-5">
          {[...resultado.calculos,...resultado.notas].map(nota=><li key={nota}>{nota}</li>)}
        </ul>
        <p className="text-xs">Valores esperados representam compensação fisiológica. Confirme a interpretação no contexto da coleta e do paciente.</p>
        {etiologias && <div className="space-y-3 border-t pt-3">
          <h4 className="font-semibold">Possíveis etiologias e como investigar</h4>
          <p className="text-xs">Hipóteses para orientar a revisão clínica; os valores não confirmam uma causa. Os campos complementares são opcionais e não alteram as fórmulas de compensação.</p>
          {etiologias.avisos.length > 0 && <ul className="list-disc space-y-1 pl-5 text-xs">
            {etiologias.avisos.map(aviso => <li key={aviso}>{aviso}</li>)}
          </ul>}
          {etiologias.grupos.map(grupo => <article key={grupo.id} className="space-y-2 rounded border bg-card p-3">
            <h5 className="font-semibold">{grupo.titulo}</h5>
            <p className="text-xs">{grupo.contexto}</p>
            <b className="block text-xs">Hipóteses a considerar</b>
            <ul className="list-disc space-y-1 pl-5 text-xs">{grupo.hipoteses.map(item => <li key={item}>{item}</li>)}</ul>
            <b className="block text-xs">Como confirmar ou diferenciar</b>
            <ul className="list-disc space-y-1 pl-5 text-xs">{grupo.investigar.map(item => <li key={item}>{item}</li>)}</ul>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs" aria-label="Referências deste painel">
              {grupo.fontes.map(chave => <a key={chave} href={fontesAcidoBase[chave].url} target="_blank" rel="noreferrer" className="underline">{fontesAcidoBase[chave].titulo}</a>)}
            </div>
          </article>)}
        </div>}
      </>}
    </div>}
  </section>
}

