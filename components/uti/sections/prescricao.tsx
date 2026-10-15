'use client'
import { useState } from 'react'
import { doseAutocompleteOptions } from '@/lib/medication-options'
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
          {wide ? <textarea aria-label={`${label} ${offset + i + 1}`} value={value} onChange={(e)=>onChange(i,e.target.value)} onBlur={e=>onChange(i,e.target.value.toLocaleUpperCase('pt-BR'))} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();onChange(i,e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}} rows={1} placeholder={`${label} ${offset + i + 1}`} className="min-h-10 w-full min-w-0 flex-1 resize-y rounded-md border border-input bg-background px-2 py-1.5 text-sm leading-6" /> : <TextInput aria-label={`${label} ${offset + i + 1}`} value={value} onChange={(v) => onChange(i, v)} placeholder={`${label} ${offset + i + 1}`} />}
        </li>
      ))}
    </ol>
  )
}

type MedicamentoImportado={original:string;nome:string;apresentacao:string;quantidade:string;via:string;frequencia:string;horarios:string;status:string;revisar:boolean;selecionado:boolean}
function interpretarPrescricao(texto:string):MedicamentoImportado[]{
 return texto.split(/\\r?\\n/).map(l=>l.trim()).filter(Boolean).map(original=>{
  const linha=original.replace(/^\\s*\\d+[.)-]\\s*/,'').toLocaleUpperCase('pt-BR')
  const dose=linha.match(/\\b\\d+(?:[.,]\\d+)?\\s*(?:MCG|MG|G|UI|MEQ|ML)\\b/)
  const qtd=linha.match(/\\b\\d+(?:[.,]\\d+)?\\s*(?:CP|COMPRIMIDOS?|AMP|AMPOLAS?|FR|FRASCOS?|GOTAS?)\\b/)
  const via=linha.match(/\\b(?:VO|EV|IV|IM|SC|SL|SNE|SNG|IN|INALATÓRIA|TÓPICA)\\b/)
  const frequencia=linha.match(/\\b(?:\\d{1,2}\\s*\[/]\\s*\\d{1,2}\\s*H|\\d{1,2}\\s*X\\s*\[/]\\s*DIA|\\d{1,2}\\s*X\\s*AO\\s*DIA|DOSE ÚNICA)\\b/)
  const horarios=linha.match(/\\b(?:ÀS?\\s*)?\\d{1,2}:\\d{2}(?:\\s*[,/;-]\\s*\\d{1,2}:\\d{2})*\\b/)
  const status=/\\b(?:SUSPENS[OA]|SUSPENDER|NÃO ADMINISTRAR)\\b/.test(linha)?'SUSPENSO':/\\b(?:SOS|S\[/]?N|SE NECESSÁRIO|ACM|SE DOR)\\b/.test(linha)?'SE NECESSÁRIO':'PROGRAMADO'
  const nome=linha.split(/\\s+[-–—:]\\s+|\\s+\\d+(?:[.,]\\d+)?\\s*(?:MCG|MG|G|UI|MEQ|ML)\\b/)[0].trim()
  return {original,nome,apresentacao:dose?.[0]||'',quantidade:qtd?.[0]||'',via:via?.[0]||'',frequencia:frequencia?.[0]||'',horarios:horarios?.[0]||'',status,revisar:!nome||!dose||!via||(!frequencia&&!horarios&&status==='PROGRAMADO'),selecionado:true}
 })
}
function resumir(m:MedicamentoImportado){return [m.nome,m.apresentacao,m.quantidade,m.via,m.frequencia,m.horarios,m.status==='PROGRAMADO'?'':m.status].filter(Boolean).join(' — ').toLocaleUpperCase('pt-BR')}
function normalizar(v:string){return v.toLocaleUpperCase('pt-BR').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^A-Z0-9]+/g,' ').trim()}
const aliases:Record<string,string>={MIDAZOAM:'MIDAZOLAM',MIDAZOLAN:'MIDAZOLAM',DORMONID:'MIDAZOLAM',DORMICUM:'MIDAZOLAM'}
function nomeCanonico(v:string){
 const n=normalizar(v).replace(/^(ANTIBIOTICO|PROFILAXIA TEV|PROFILAXIA LAMG)\\s+/,'')
 const primeiro=n.split(' ')[0]||''
 return aliases[primeiro]||primeiro
}
function dadosPrescricao(v:string){
 const n=normalizar(v)
 const dose=n.match(/\\b\\d+(?:[.,]\\d+)?\\s*(?:MCG|MG|G|UI|MEQ|ML)\\b/)?.[0]||''
 const via=n.match(/\\b(?:VO|EV|IV|IM|SC|SL|SNE|SNG|INALATORIA|TOPICA)\\b/)?.[0]||''
 const freq=n.match(/\\b\\d{1,2}\\s*\[/]\\s*\\d{1,2}\\s*H\\b/)?.[0]||''
 const continua=/\\b(?:VAZAO|INFUSAO CONTINUA|ML H|BIC|BOMBA)\\b/.test(n)
 const sos=/\\b(?:SOS|SN|SE NECESSARIO|ACM)\\b/.test(n)
 return {dose,via,freq,continua,sos}
}
function verificarDuplicidade(m:MedicamentoImportado,existentes:string[]){
 const nome=nomeCanonico(m.nome)
 if(!nome||nome.length<4)return {tipo:'revisar' as const,comparacao:''}
 const iguais=existentes.filter(v=>nomeCanonico(v)===nome||normalizar(v).split(' ').includes(nome))
 if(!iguais.length)return {tipo:'novo' as const,comparacao:''}
 const novo=dadosPrescricao(resumir(m))
 const exato=iguais.find(v=>{
  const a=dadosPrescricao(v)
  if(a.continua!==novo.continua||a.sos!==novo.sos)return false
  if(!a.dose||!novo.dose||!a.via||!novo.via)return false
  return a.dose===novo.dose&&a.via===novo.via&&a.freq===novo.freq
 })
 if(exato)return {tipo:'duplicado' as const,comparacao:exato}
 return {tipo:'divergencia' as const,comparacao:iguais[0]}
}
const OPCOES_MEDICAMENTOS = doseAutocompleteOptions(MEDICAMENTOS)
export function Prescricao({ s, update }: SectionProps) {
  const [colarAberto,setColarAberto]=useState(false)
  const [textoColado,setTextoColado]=useState('')
  const [importados,setImportados]=useState<MedicamentoImportado[]>([])
  const [revisao,setRevisao]=useState(false)
  const auto = prescricaoAuto(s)
  const manuais = s.prescManual.filter((item) => item.trim() !== '')
  const hidratacao = s.hidroVia ? `Hidratação ${s.hidroVia === 'venosa' ? 'Venosa' : 'Oral/Gavagem'}${s.hidroVia === 'venosa' && s.hidroSol ? `: ${s.hidroSol}` : ''}${s.hidroVol ? ` — ${s.hidroVol} ml/24h` : ''}${s.hidroMlH ? ` — ${s.hidroMlH} ml/h` : ''}` : ''
  const autoComHidratacao = hidratacao && !auto.some(x => x.startsWith('Hidratação')) ? [...auto, hidratacao] : auto
  const todos = [...autoComHidratacao, ...manuais]
  const existentes=[...autoComHidratacao,...manuais]
  const avaliacoes=importados.map(m=>verificarDuplicidade(m,existentes))

  return (
    <Section index={4} title="Prescrição Médica">
      <div className="mb-2 rounded-md border border-sky-600/30 p-2">
        <button type="button" className="rounded bg-sky-700 px-3 py-2 text-xs font-bold text-white" onClick={()=>setColarAberto(v=>!v)}>Importar prescrição — leitura inteligente</button>
        {colarAberto&&<div className="mt-2 grid gap-2">
          <label className="text-xs font-semibold">Cole a prescrição completa, uma medicação por linha</label>
          <textarea rows={7} value={textoColado} onChange={e=>setTextoColado(e.target.value)} className="w-full rounded border bg-background p-2 text-sm" placeholder="LOSARTANA 50 MG — 1 CP VO 12/12H"/>
          <button type="button" className="rounded bg-sky-700 px-3 py-2 text-xs font-bold text-white" onClick={()=>{setImportados(interpretarPrescricao(textoColado).map(m=>({...m,selecionado:verificarDuplicidade(m,existentes).tipo==='novo'})));setRevisao(true)}}>Ler e organizar medicamentos</button>
          {revisao&&<div className="grid gap-2">
            <p className="text-xs font-semibold">CONFIRA TODOS OS ITENS ANTES DE IMPORTAR. LEITURA AUTOMÁTICA POR PADRÕES, NÃO É VALIDAÇÃO FARMACOLÓGICA.</p>
            {importados.map((m,i)=><div key={i} className="grid gap-1 rounded border p-2 text-xs">
              <label className="flex items-center gap-2"><input type="checkbox" checked={m.selecionado} onChange={e=>setImportados(p=>p.map((x,j)=>j===i?{...x,selecionado:e.target.checked}:x))}/><b>{m.revisar?'⚠ CONFERIR — ':''}{avaliacoes[i]?.tipo==='duplicado'?'JÁ EXISTE — NÃO IMPORTAR':avaliacoes[i]?.tipo==='divergencia'?'DIVERGÊNCIA — CONFERIR':avaliacoes[i]?.tipo==='revisar'?'IDENTIFICAÇÃO INCERTA':m.status}</b></label>
              <input aria-label={'Resumo do medicamento '+(i+1)} value={resumir(m)} onChange={e=>setImportados(p=>p.map((x,j)=>j===i?{...x,nome:e.target.value,apresentacao:'',quantidade:'',via:'',frequencia:'',horarios:'',status:'PROGRAMADO',revisar:false}:x))} className="w-full rounded border bg-background px-2 py-1.5 text-xs"/>
              {avaliacoes[i]?.comparacao&&<span className="break-words font-semibold text-amber-700 dark:text-amber-300">CADASTRADO: {avaliacoes[i].comparacao}</span>}
              <span className="break-words text-muted-foreground">ORIGINAL: {m.original}</span>
            </div>)}
            <button type="button" className="rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white" onClick={()=>{
              const itens=importados.filter((m,i)=>m.selecionado&&avaliacoes[i]?.tipo!=='duplicado').map(resumir).filter(Boolean)
              if(!itens.length){window.alert('Nenhum medicamento novo selecionado. Duplicatas idênticas não são importadas.');return}
              if(importados.some((m,i)=>m.selecionado&&avaliacoes[i]?.tipo==='divergencia')&&!window.confirm('Há medicamentos com mesmo nome e esquema diferente. Confirme que não é uma duplicidade indevida. Deseja continuar?'))return
              if(!window.confirm('Confirmar a importação dos medicamentos selecionados? Confira dose, via, horários e status antes de utilizar.'))return
              update(p=>({...p,prescManual:[...p.prescManual.filter(t=>t.trim()),...itens]}))
              setRevisao(false);setColarAberto(false);setTextoColado('');setImportados([])
            }}>Confirmar e adicionar à prescrição</button>
          </div>}
        </div>}
      </div>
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
            {s.prescManual.map((value,i)=><li key={i} className="flex items-center gap-2"><span className="w-7 shrink-0 text-right text-[11px] font-semibold text-primary">{autoComHidratacao.length+i+1}.</span><div className="min-w-0 flex-1"><AutoCompleteInput value={value} onChange={(v)=>update(p=>({...p,prescManual:setGrowingList(p.prescManual,i,v)}))} options={OPCOES_MEDICAMENTOS} placeholder="Selecione medicamento e dose; complete intervalo e via" ariaLabel={`Item de prescrição ${autoComHidratacao.length+i+1}`}/></div></li>)}
          </ol>
        </div>
      </div>
    </Section>
  )
}
