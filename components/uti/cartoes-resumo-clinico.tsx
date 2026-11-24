import {escalaNeurologica} from '@/lib/escala-neurologica'
import { DVAS, SEDATIVOS, glasgowTotal, infusaoAtiva, doseDva, type LeitoState } from '@/lib/uti'
import { doseSedo, unidadeDoseDva, referenciaSedo } from '@/lib/preparos-infusao'
import { previaGasometria } from '@/lib/previas-clinicas'

export function ResumoGasometria({ s, className }: { s: LeitoState; className?: string }) {
  const previa = previaGasometria(s)
  if (!previa) return null
  return <section aria-label="Gasometria" className={className}>
    <h3 className="text-sm font-extrabold">Gasometria</h3>
    <p className="mt-0.5 break-words text-[13px] leading-snug tabular-nums">{previa}</p>
  </section>
}

export function ResumoSuportes({ s, compacto=false }: { s: LeitoState; compacto?: boolean }) {
  const via = s.o2Interface === 'iot' ? 'IOT' : s.o2Interface === 'tqt' ? 'TQT' : s.o2Interface
  const vm = s.o2Sim && (s.o2Interface === 'iot' || (s.o2Interface === 'tqt' && s.vmAcoplado))
  const oxigenio = s.o2Sim
    ? [via || 'O₂ suplementar', vm ? ['VM', s.vmModo].filter(Boolean).join(' ') : s.o2Litros?.trim() && s.o2Litros + ' L/min'].filter(Boolean).join(' + ')
    : [s.o2Interface === 'tqt' && 'TQT', (s.confirmacoes?.o2 || s.o2Interface === 'tqt') && 'Ar ambiente'].filter(Boolean).join(' · ')
  const parametros=s.vmParametrosP6
  const parametrosVM=vm?[
    parametros?.fio2?.trim()&&`FiO₂ ${parametros.fio2}${parametros.fio2.includes('%')?'':'%'}`,
    parametros?.peep?.trim()&&`PEEP ${parametros.peep}`,
    parametros?.pressaoSuporte?.trim()&&`PS ${parametros.pressaoSuporte}`,
    parametros?.pressaoInspiratoria?.trim()&&`Pinsp ${parametros.pressaoInspiratoria}`,
    parametros?.pressaoPico?.trim()&&`PIP ${parametros.pressaoPico}`,
    parametros?.pressaoPlato?.trim()&&`Pplat ${parametros.pressaoPlato}`,
    parametros?.frequencia?.trim()&&`FR ${parametros.frequencia}`,
    parametros?.volumeCorrente?.trim()&&`VC ${parametros.volumeCorrente} mL`,
    parametros?.relacaoIE?.trim()&&`I:E ${parametros.relacaoIE}`,
    parametros?.volumeMinuto?.trim()&&`VM ${parametros.volumeMinuto} L/min`,
    s.vmParams?.trim(),
  ].filter(Boolean).join(' · '):''
  // Espelha as doses reais dos editores, sem inferir concentração ou usar dose-alvo.
  const infusao=(nome:string,vazao?:string,dose?:string)=>{
    const valor=vazao?.trim()
    return [nome,valor?(/^[0-9]+(?:[.,][0-9]+)?$/.test(valor)?valor+' mL/h':valor):'',dose].filter(Boolean).join(' · ')
  }
  const drogas = s.dvaStop && !s.dvaSim ? [] : DVAS.filter(droga => infusaoAtiva(s.dva?.[droga.k])).map(droga => {
    const registro=s.dva[droga.k]
    const dose=doseDva(droga.k,registro.conc||'',registro.vazao||'',s.peso||'')
    const calculada=dose!==null&&Number.isFinite(dose)?dose.toFixed(droga.k==='vasopressina'?3:2)+' '+unidadeDoseDva(droga.k):undefined
    return infusao(droga.n,registro.vazao,calculada)
  })
  const sedativos = s.sedoSim ? SEDATIVOS.filter(droga => s.sedo?.[droga.k]?.on).map(droga => {
    const registro=s.sedo[droga.k]
    const cfg=referenciaSedo(droga.k)
    const dose=doseSedo(droga.k,registro.conc||'',registro.vazao||'',s.peso||'')
    const calculada=cfg&&dose!==null&&Number.isFinite(dose)?dose.toFixed(3)+' '+cfg.unit:undefined
    return infusao(droga.n,registro.vazao,calculada)
  }) : []
  const glasgow = glasgowTotal(s)
  const neurologia = [
    ...sedativos,
    !s.sedoSim && s.sedoStop && 'Sedação suspensa',
    escalaNeurologica(s)==='rass' && s.rass && 'RASS ' + s.rass,
    escalaNeurologica(s)==='glasgow' && glasgow !== null && 'Glasgow ' + glasgow + (s.glasgowVerbal === 'T' ? 'T' : '/15'),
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
    ['Suporte de O₂ e ventilatório', [oxigenio,parametrosVM].filter(Boolean).join(' · ')],
    ['Drogas vasoativas', drogas.join(' · ') || (s.dvaStop ? 'DVA suspensas' : s.confirmacoes?.dva && !s.dvaSim ? 'Sem DVA' : '')],
    ['Sedação e avaliação neurológica', neurologia],
    ['Cateteres e dispositivos', dispositivos.join(' · ')],
  ]
  return <section aria-label="Suportes intensivos" className={compacto?'p6-resumo-card p6-suportes-intensivos rounded-md border border-border/70 bg-muted/20 p-2 lg:p-4':'p6-suportes-intensivos shrink-0 rounded-md border bg-background p-2'}>
    {compacto?<b className="mb-1 block text-[10px] lg:text-sm uppercase text-primary">Suportes intensivos</b>:<h3 className="mb-1.5 text-sm font-extrabold">Suportes intensivos</h3>}
    <dl className="grid min-w-0 grid-cols-2 gap-1.5">
      {itens.map(([rotulo, valor]) => <div key={rotulo} className="min-w-0 rounded border px-2 py-1">
        <dt className="p6-suporte-rotulo text-sm font-extrabold leading-snug">{rotulo}</dt>
        <dd className="p6-suporte-dados break-words text-[12px] font-normal leading-snug">{valor || '—'}</dd>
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
