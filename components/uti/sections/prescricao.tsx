import { MEDICAMENTOS, prescricaoAuto, setGrowingList } from '@/lib/uti'
import { AutoCompleteInput, Section, TextInput } from '../form'
import type { SectionProps } from '../types'

export function NumberedList({
  items,
  offset = 0,
  label,
  onChange,
  wide = false,
}: {
  items: string[]
  offset?: number
  label: string
  onChange: (index: number, value: string) => void
  wide?: boolean
}) {
  return (
    <ol className={wide ? "flex flex-col gap-1" : "flex flex-col gap-2"}>
      {items.map((value, i) => (
        <li key={i} className="flex w-full min-w-0 items-start gap-1">
          <span className="w-5 shrink-0 pt-2 text-right text-sm font-semibold tabular-nums text-primary">
            {offset + i + 1}.
          </span>
          {wide ? <textarea aria-label={`${label} ${offset + i + 1}`} value={value} onChange={(e)=>onChange(i,e.target.value.toUpperCase())} rows={1} placeholder={`${label} ${offset + i + 1}`} className="min-h-10 w-full min-w-0 flex-1 resize-y rounded-md border border-input bg-background px-2 py-1.5 text-sm leading-6" /> : <TextInput aria-label={`${label} ${offset + i + 1}`} value={value} onChange={(v) => onChange(i, v)} placeholder={`${label} ${offset + i + 1}`} />}
        </li>
      ))}
    </ol>
  )
}

const DOSES:Record<string,string[]>={ 'ÁCIDO ACETILSALICÍLICO':['100 mg','165 mg'], 'AAS':['100 mg','165 mg'], 'NIFEDIPINO':['10 mg','20 mg'], 'OMEPRAZOL':['20 mg','40 mg'], 'PANTOPRAZOL':['20 mg','40 mg'], 'LOSARTANA':['25 mg','50 mg','100 mg'], 'AMLODIPINO':['2,5 mg','5 mg','10 mg'], 'FUROSEMIDA':['20 mg','40 mg'], 'ATORVASTATINA':['10 mg','20 mg','40 mg','80 mg'], 'ROSUVASTATINA':['5 mg','10 mg','20 mg','40 mg'], 'CLOPIDOGREL':['75 mg','300 mg'], 'METOPROLOL':['25 mg','50 mg','100 mg'], 'CARVEDILOL':['3,125 mg','6,25 mg','12,5 mg','25 mg'], 'CAPTOPRIL':['12,5 mg','25 mg','50 mg'], 'ENALAPRIL':['5 mg','10 mg','20 mg'], 'ESPIRONOLACTONA':['25 mg','50 mg','100 mg'], 'HIDROCLOROTIAZIDA':['12,5 mg','25 mg'], 'PARACETAMOL':['500 mg','750 mg'], 'DIPIRONA':['500 mg','1 g'] }
const doseOptions=(v:string)=>{const normalized=String(v||'').trim().toLocaleUpperCase('pt-BR');return DOSES[normalized]||[]}
export function Prescricao({ s, update }: SectionProps) {
  const auto = prescricaoAuto(s)
  const manuais = s.prescManual.filter((item) => item.trim() !== '')
  const hidratacao = s.hidroVia ? `Hidratação ${s.hidroVia === 'venosa' ? 'Venosa' : 'Oral/Gavagem'}${s.hidroVia === 'venosa' && s.hidroSol ? `: ${s.hidroSol}` : ''}${s.hidroVol ? ` — ${s.hidroVol} ml/24h` : ''}${s.hidroMlH ? ` — ${s.hidroMlH} ml/h` : ''}` : ''
  const autoComHidratacao = hidratacao && !auto.some(x => x.startsWith('Hidratação')) ? [...auto, hidratacao] : auto
  const todos = [...autoComHidratacao, ...manuais]

  return (
    <Section index={4} title="Prescrição Médica">
      <div className="rounded-md border border-primary/20 bg-primary/5 p-2">
        <p className="text-[9px] font-semibold text-primary">Itens da prescrição</p>
        {todos.length === 0 ? (
          <p className="mt-1.5 text-sm italic text-muted-foreground">
            Preencha os tópicos acima ou adicione um item para carregar a prescrição...
          </p>
        ) : (
          <ol className="mt-1.5 flex flex-col gap-1 text-[9px] leading-tight">
            {todos.map((txt, i) => (
              <li key={i} className="flex gap-2">
                <span className="w-5 shrink-0 text-right font-semibold tabular-nums">{i + 1}.</span>
                <span>{txt}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-2 border-t border-primary/20 pt-2">
          <ol className="flex flex-col gap-2">
            {s.prescManual.map((value,i)=><li key={i} className="flex items-center gap-2"><span className="w-7 shrink-0 text-right text-[11px] font-semibold text-primary">{autoComHidratacao.length+i+1}.</span><div className="min-w-0 flex-1"><AutoCompleteInput value={value} onChange={(v)=>update(p=>({...p,prescManual:setGrowingList(p.prescManual,i,v)}))} options={[...MEDICAMENTOS,'Nifedipino','AAS']} placeholder="Medicamento — depois complete dose, intervalo e via livremente" ariaLabel={`Item de prescrição ${autoComHidratacao.length+i+1}`}/>{doseOptions(value).length>0&&<SelectInput value="" onChange={dose=>{if(!dose)return;update(p=>({...p,prescManual:setGrowingList(p.prescManual,i,String(value||'').trim()+' '+dose)}))}} placeholder="Escolher dose" options={doseOptions(value)}/>}</div></li>)}
          </ol>
        </div>
      </div>
    </Section>
  )
}
