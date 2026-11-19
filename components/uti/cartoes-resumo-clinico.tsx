import { DVAS, SEDATIVOS, glasgowTotal, infusaoAtiva, type LeitoState } from '@/lib/uti'
import { previaGasometria } from '@/lib/previas-clinicas'

export function ResumoGasometria({ s, className }: { s: LeitoState; className?: string }) {
  const previa = previaGasometria(s)
  if (!previa) return null
  return <section aria-label="Gasometria" className={className}>
    <h3 className="text-sm font-extrabold">Gasometria</h3>
    <p className="mt-0.5 break-words text-[13px] leading-snug tabular-nums">{previa}</p>
  </section>
}

export function ResumoSuportes({ s }: { s: LeitoState }) {
  const via = s.o2Interface === 'iot' ? 'IOT' : s.o2Interface === 'tqt' ? 'TQT' : s.o2Interface
  const vm = s.o2Sim && (s.o2Interface === 'iot' || (s.o2Interface === 'tqt' && s.vmAcoplado))
  const oxigenio = s.o2Sim
    ? [via || 'O₂ suplementar', vm ? ['VM', s.vmModo].filter(Boolean).join(' ') : s.o2Litros?.trim() && s.o2Litros + ' L/min'].filter(Boolean).join(' + ')
    : [s.o2Interface === 'tqt' && 'TQT', (s.confirmacoes?.o2 || s.o2Interface === 'tqt') && 'Ar ambiente'].filter(Boolean).join(' · ')
  const drogas = s.dvaStop && !s.dvaSim ? [] : DVAS.filter(droga => infusaoAtiva(s.dva?.[droga.k])).map(droga => droga.n)
  const sedativos = s.sedoSim ? SEDATIVOS.filter(droga => s.sedo?.[droga.k]?.on).map(droga => droga.n) : []
  const glasgow = glasgowTotal(s)
  const neurologia = [
    ...sedativos,
    !s.sedoSim && s.sedoStop && 'Sedação suspensa',
    s.rass && 'RASS ' + s.rass,
    glasgow !== null && 'Glasgow ' + glasgow + (s.glasgowVerbal === 'T' ? 'T' : '/15'),
  ].filter(Boolean).join(' · ')
  const registrados = s.p6Integracoes?.dispositivos || []
  const nomesRegistrados = new Set(registrados.map(item => item.nome?.trim().toLowerCase()))
  const dispositivos = [...new Set([
    ...registrados.filter(item => !item.retirado).map(item => item.nome?.trim()),
    ...[
      s.cvcSim && 'CVC', s.sngSim && 'SNG', s.svdSim && 'SVD',
      s.o2Sim && s.o2Interface === 'iot' && 'TOT', s.o2Interface === 'tqt' && 'TQT',
      ...(s.drenoSim ? s.drenos || [] : []),
      ...(s.outrosDispositivosSim ? s.outrosDispositivos || [] : []),
    ].filter(nome => typeof nome === 'string' && !nomesRegistrados.has(nome.trim().toLowerCase())),
  ].filter(Boolean))]
  const itens = [
    ['Suporte de O₂ e ventilatório', oxigenio],
    ['Drogas vasoativas', drogas.join(' · ') || (s.dvaStop ? 'DVA suspensas' : s.confirmacoes?.dva && !s.dvaSim ? 'Sem DVA' : '')],
    ['Sedação e avaliação neurológica', neurologia],
    ['Cateteres e dispositivos', dispositivos.join(' · ')],
  ]
  return <section aria-label="Suportes intensivos" className="shrink-0 rounded-md border bg-background p-2">
    <h3 className="mb-1.5 text-sm font-extrabold">Suportes intensivos</h3>
    <dl className="grid min-w-0 grid-cols-2 gap-1.5">
      {itens.map(([rotulo, valor]) => <div key={rotulo} className="min-w-0 rounded border px-2 py-1">
        <dt className="text-[11.4px] font-medium leading-snug text-muted-foreground">{rotulo}</dt>
        <dd className="break-words text-[13px] font-bold leading-snug">{valor || '—'}</dd>
      </div>)}
    </dl>
  </section>
}

export function PreviasCompactas({ itens }: { itens: { label: string }[] }) {
  if (!itens.length) return null
  return <span data-p6-previa-copiavel className="p6-previa-compacta">
    {itens.map((item, i) => {const profilaxia=item.label.match(/^(TEV|LAMG) ([+×X])$/);return <span key={i}>{profilaxia?<>{profilaxia[1]} <span data-p6-profilaxia-sinal={profilaxia[2]==='+'?'sim':'nao'}>{profilaxia[2]}</span></>:item.label}</span>})}
  </span>
}
