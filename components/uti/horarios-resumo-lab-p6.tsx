import type {LinhaHorarioLabP6} from '@/lib/laboratorio-resumo-por-data-p6'

export function HorariosResumoLabP6({linhas}:{linhas:LinhaHorarioLabP6[]}){
 if(!linhas.length)return null
 return <dl className="grid w-full min-w-0 grid-cols-[auto_1fr] items-baseline gap-x-2 gap-y-1 leading-snug tabular-nums">
  {linhas.map(({hora,exames})=><div className="contents" key={hora}>
   <dt className="whitespace-nowrap font-semibold text-primary">{hora}</dt>
   <dd className="flex min-w-0 flex-wrap gap-x-2 gap-y-0.5">
    {exames.map((exame,i)=><span key={i} className="max-w-full break-words border-r border-border/60 pr-2 font-semibold last:border-0">{exame}</span>)}
   </dd>
  </div>)}
 </dl>
}
