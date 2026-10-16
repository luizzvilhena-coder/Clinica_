'use client'

import { useState } from 'react'
import { MEDICAMENTOS, prescricaoAuto, setGrowingList } from '@/lib/uti'
import { AutoCompleteInput, Section, TextInput } from '../form'
import type { SectionProps } from '../types'


type MedicamentoOrganizado = { medicamento: string; dose: string; via: string; aprazamento: string }
const vias = /\\b(EV|IV|VO|IM|SC|SL|SNE|SNG|INALAT[ÓO]RIA|TOPICA|TÓPICA|ORAL|ENDOVENOSA|INTRAVENOSA|SUBCUT[ÂA]NEA)\\b/i
const dosePattern = /\\b\\d+(?:[.,]\\d+)?\\s*(?:mg|mcg|µg|g|kg|ml|mL|UI|U|ampolas?|comprimidos?|cp|gotas?)\\b/i
const aprazPattern = /\\b(?:\\d{1,2}\\s*\\/\\s*\\d{1,2}\\s*h?|\\d{1,2}\\s*em\\s*\\d{1,2}\\s*h?|\\d{1,2}\\s*h\\s*(?:e|,|-)\\s*\\d{1,2}\\s*h|\\d{1,2}:\\d{2}(?:\\s*[-,/]\\s*\\d{1,2}:\\d{2})*|(?:de|a cada)\\s*\\d{1,2}\\s*horas?|(?:1|2|3|4)\\s*x\\s*(?:ao|por)\\s*dia|di[áa]rio|semanal)\\b/i
const removerCondicionais = (txt:string) => txt.replace(/\\b(?:ACM|SOS|S\\/?N)\\b/gi,'').replace(/\\s{2,}/g,' ').trim()
function organizarLinha(linha:string): MedicamentoOrganizado | null {
  let t=removerCondicionais(linha.replace(/^\\s*(?:\\d+[.)-]|[-•*])\\s*/, '').trim())
  if (!t || /^(?:ACM|SOS|S\\/?N)$/i.test(t)) return null
  // Colunas copiadas de tabelas (tabulação, ponto e vírgula ou barras verticais).
  const col=t.split(/\\s*(?:\\t|;|\\|)\\s*/).map(removerCondicionais).filter(Boolean)
  if(col.length>=4) return {medicamento:col[0],dose:col[1],via:col[2],aprazamento:col.slice(3).join(' ')}
  const ap=t.match(aprazPattern)?.[0]||''
  if(ap) t=t.replace(ap,' ')
  const via=t.match(vias)?.[0]||''
  if(via) t=t.replace(vias,' ')
  const dose=t.match(dosePattern)?.[0]||''
  if(dose) t=t.replace(dosePattern,' ')
  const medicamento=t.replace(/^[\\s,;:—-]+|[\\s,;:—-]+$/g,'').replace(/\\s{2,}/g,' ')
  if(!medicamento) return null
  return {medicamento,dose,via,aprazamento:ap}
}
const montarLinha=(m:MedicamentoOrganizado)=>[m.medicamento,m.dose,m.via,m.aprazamento].filter(Boolean).join(' — ')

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
  const [textoInteligente,setTextoInteligente]=useState('')
  const [aviso,setAviso]=useState('')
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
          <label htmlFor="prescricao-inteligente" className="text-xs font-semibold">Prescrição escrita inteligente</label>
          <textarea id="prescricao-inteligente" value={textoInteligente} onChange={e=>setTextoInteligente(e.target.value)} rows={5} className="mt-1 w-full rounded-md border bg-background p-2 text-xs" placeholder={"Cole uma medicação por linha. Ex.: Ceftriaxona 2 g EV 12/12h\\nDipirona 1 g EV 6/6h"} />
          <button type="button" className="mt-2 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground" onClick={()=>{
            const itens=textoInteligente.split(/\\r?\\n/).map(organizarLinha).filter((x):x is MedicamentoOrganizado=>Boolean(x))
            if(!itens.length){setAviso('Nenhum medicamento identificado. Confira o texto.');return}
            const novos=itens.map(montarLinha)
            update(p=>({...p,prescManual:[...p.prescManual.filter(x=>x.trim()),...novos,'']}))
            setTextoInteligente('')
            setAviso(itens.length+' medicamento(s) organizado(s). Confira dose, via e aprazamento antes de usar.')
          }}>Organizar medicações</button>
          {aviso&&<p role="status" className="mt-1 text-xs text-muted-foreground">{aviso}</p>}
          {textoInteligente.trim()&&<div className="mt-2 overflow-x-auto"><table className="w-full text-left text-[10px]"><thead><tr>{['Medicação','Dose','Via','Aprazamento'].map(h=><th key={h} className="border-b p-1">{h}</th>)}</tr></thead><tbody>{textoInteligente.split(/\\r?\\n/).map(organizarLinha).filter((x):x is MedicamentoOrganizado=>Boolean(x)).map((m,i)=><tr key={i}>{[m.medicamento,m.dose,m.via,m.aprazamento].map((v,j)=><td key={j} className="border-b p-1">{v||'—'}</td>)}</tr>)}</tbody></table></div>}
        </div>
        <div className="mt-2 border-t border-primary/20 pt-2">
          <ol className="flex flex-col gap-2">
            {s.prescManual.map((value,i)=><li key={i} className="flex items-center gap-2"><span className="w-7 shrink-0 text-right text-[11px] font-semibold text-primary">{autoComHidratacao.length+i+1}.</span><div className="min-w-0 flex-1"><AutoCompleteInput value={value} onChange={(v)=>update(p=>({...p,prescManual:setGrowingList(p.prescManual,i,v)}))} options={MEDICAMENTOS} placeholder="Medicamento — depois complete dose, intervalo e via livremente" ariaLabel={`Item de prescrição ${autoComHidratacao.length+i+1}`}/></div></li>)}
          </ol>
        </div>
      </div>
    </Section>
  )
}
