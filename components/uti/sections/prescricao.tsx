import { MEDICAMENTOS, prescricaoAuto, setGrowingList } from '@/lib/uti'
import { AutoCompleteInput, Section, TextInput } from '../form'
import type { SectionProps } from '../types'

export function NumberedList({
  items,
  offset = 0,
  label,
  onChange,
}: {
  items: string[]
  offset?: number
  label: string
  onChange: (index: number, value: string) => void
}) {
  return (
    <ol className="flex flex-col gap-2">
      {items.map((value, i) => (
        <li key={i} className="flex items-center gap-2">
          <span className="w-7 shrink-0 text-right text-sm font-semibold tabular-nums text-primary">
            {offset + i + 1}.
          </span>
          <TextInput aria-label={`${label} ${offset + i + 1}`} value={value} onChange={(v) => onChange(i, v)} placeholder={`${label} ${offset + i + 1}`} />
        </li>
      ))}
    </ol>
  )
}

export function Prescricao({ s, update }: SectionProps) {
  const auto = prescricaoAuto(s)
  const manuais = s.prescManual.filter((item) => item.trim() !== '')
  const todos = [...auto, ...manuais]

  return (
    <Section index={4} title="Prescrição Médica">
      <div className="rounded-md border border-primary/20 bg-primary/5 p-3">
        <p className="text-sm font-semibold text-primary">Itens da prescrição</p>
        {todos.length === 0 ? (
          <p className="mt-1.5 text-sm italic text-muted-foreground">
            Preencha os tópicos acima ou adicione um item para carregar a prescrição...
          </p>
        ) : (
          <ol className="mt-2 flex flex-col gap-1.5 text-sm">
            {todos.map((txt, i) => (
              <li key={i} className="flex gap-2">
                <span className="w-5 shrink-0 text-right font-semibold tabular-nums">{i + 1}.</span>
                <span>{txt}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-3 border-t border-primary/20 pt-3">
          <ol className="flex flex-col gap-2">
            {s.prescManual.map((value,i)=><li key={i} className="flex items-center gap-2"><span className="w-7 shrink-0 text-right text-[11px] font-semibold text-primary">{auto.length+i+1}.</span><div className="min-w-0 flex-1"><AutoCompleteInput value={value} onChange={(v)=>update(p=>({...p,prescManual:setGrowingList(p.prescManual,i,v)}))} options={MEDICAMENTOS} placeholder="Medicamento — depois complete dose, intervalo e via livremente" ariaLabel={`Item de prescrição ${auto.length+i+1}`}/></div></li>)}
          </ol>
        </div>
      </div>
    </Section>
  )
}
