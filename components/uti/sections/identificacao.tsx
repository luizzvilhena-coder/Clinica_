import {useState} from 'react'
import { FotoClinica } from '../foto-clinica'
import { isIctus } from '@/lib/uti'
import { Field, Grid, SelectInput, TextArea, TextInput } from '../form'
import type { SectionProps } from '../types'

function idadePelaData(data: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return ''
  const [ano, mes, dia] = data.split('-').map(Number)
  const nasc = new Date(ano, mes - 1, dia)
  const hoje = new Date()
  if (nasc.getFullYear() !== ano || nasc.getMonth() !== mes - 1 || nasc.getDate() !== dia || nasc > hoje) return ''
  let idade = hoje.getFullYear() - ano
  if (hoje.getMonth() + 1 < mes || (hoje.getMonth() + 1 === mes && hoje.getDate() < dia)) idade--
  return String(idade)
}

export function Identificacao({ s, set, update, hoje, espelho = false }: SectionProps & {espelho?:boolean}) {
  const [textoImportado,setTextoImportado]=useState('')
  const [sugestao,setSugestao]=useState<Record<string,string>|null>(null)
  const extrair=()=>{
    const obter=(padrao:RegExp)=>textoImportado.match(padrao)?.[1]?.trim()||''
    const data=(valor:string)=>{const m=valor.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+'-'+m[2]+'-'+m[1]:/^\d{4}-\d{2}-\d{2}$/.test(valor)?valor:''}
    setSugestao({nomeCompleto:obter(/(?:PACIENTE|NOME(?: COMPLETO)?)\s*:\s*([^\n]+)/i),prontuario:obter(/(?:PRONTU[AÁ]RIO|REGISTRO)\s*:\s*([^\n]+)/i),diag:obter(/(?:HD|HIP[OÓ]TESE DIAGN[OÓ]STICA|DIAGN[OÓ]STICO)\s*:\s*([^\n]+)/i),dataNascimento:data(obter(/(?:DN|DATA DE NASCIMENTO|NASCIMENTO)\s*:\s*([^\n]+)/i)),admissaoHospital:data(obter(/(?:DIH|ADMISS[AÃ]O HOSPITALAR)\s*:\s*([^\n]+)/i)),admissaoSetor:data(obter(/(?:ADMISS[AÃ]O NO SETOR)\s*:\s*([^\n]+)/i)),diagSecundaria:obter(/(?:DIAGN[OÓ]STICO SECUND[AÁ]RIO|HD SECUND[AÁ]RIA|HIP[OÓ]TESE SECUND[AÁ]RIA)\s*:\s*([^\n]+)/i),cid:obter(/\bCID(?:[- ]?10)?(?: PRINCIPAL)?\s*:\s*([A-Z]\d{2}(?:\.\d{1,2})?)/i),idade:obter(/\bIDADE\s*:\s*(\d{1,3})/i),alergias:obter(/\bALERGIAS?\s*:\s*([^\n]+)/i),antecedentes:obter(/\b(?:ANTECEDENTES(?: PESSOAIS)?|COMORBIDADES|APP)\s*:\s*([^\n]+)/i)})
  }
  return (
    <div className={espelho?"p6-identificacao p6-identificacao-espelho flex flex-col gap-1":"p6-identificacao flex flex-col gap-3"}><details data-p6-importar-admissao className="rounded border p-2"><summary className="cursor-pointer text-xs font-semibold">Importar admissão / identificação de evolução/prontuário (texto)</summary><div className="mt-2 space-y-2"><textarea aria-label="Colar evolução anterior ou prontuário" rows={5} value={textoImportado} onChange={e=>{setTextoImportado(e.target.value);setSugestao(null)}} placeholder="Cole o texto do prontuário..." className="w-full rounded border bg-background p-2 text-xs"/><button type="button" disabled={!textoImportado.trim()} className="rounded bg-primary px-3 py-2 text-xs text-primary-foreground disabled:opacity-40" onClick={extrair}>Interpretar identificação</button>{sugestao&&<div className="space-y-2">{Object.entries(sugestao).filter(([,v])=>v).map(([campo,valor])=><label key={campo} className="block text-xs">{campo}<input className="mt-1 w-full rounded border bg-background p-1.5" value={valor} onChange={e=>setSugestao(prev=>({...prev,[campo]:e.target.value}))}/></label>)}<button type="button" className="rounded border border-primary px-3 py-2 text-xs" onClick={()=>{const novo=Object.fromEntries(Object.entries(sugestao).filter(([,v])=>v.trim()));if(novo.dataNascimento)novo.idade=idadePelaData(novo.dataNascimento);update(st=>({...st,...novo}));setSugestao(null)}}>Confirmar preenchimento dos campos identificados</button></div>}</div></details><FotoClinica tipo="identificacao" s={s} set={set} update={update} hoje={hoje} />
      <Field label="Nome completo do paciente"><TextInput value={s.nomeCompleto ?? ''} onChange={(nomeCompleto) => set({ nomeCompleto })} placeholder="Nome e sobrenome" /></Field>
      <div className={espelho?"grid grid-cols-[minmax(0,1.5fr)_minmax(0,.8fr)_minmax(0,.7fr)_minmax(0,.7fr)] gap-1":"grid grid-cols-2 gap-1.5 sm:grid-cols-4"}>
        <Field label="Prontuário"><TextInput value={s.prontuario ?? ''} onChange={(prontuario) => set({ prontuario })} placeholder="Número" /></Field>
        <Field label="Sexo"><SelectInput value={s.sexo} onChange={(v) => set({ sexo: v as 'Masculino' | 'Feminino' })} options={[{value:'Masculino',label:'M'},{value:'Feminino',label:'F'}]} /></Field>
        <Field label="Peso (kg)"><TextInput type="number" value={s.peso} onChange={(peso) => set({ peso })} placeholder="kg" /></Field>
        <Field label="Idade (anos)"><TextInput type="number" value={s.idade} onChange={(idade) => set({ idade })} placeholder="anos" /></Field>
      </div>
      <Field label="Hipótese diagnóstica (HD)">
        <TextInput value={s.diag} onChange={(diag) => set({ diag })} placeholder="Diagnóstico principal" />
      </Field>
      <Field label="Hipótese diagnóstica secundária (opcional)"><TextInput value={s.diagSecundaria||''} onChange={(diagSecundaria)=>set({diagSecundaria})} placeholder="Segundo diagnóstico" /></Field>
      {isIctus(s.diag) && (
        <div className="rounded-md border border-warning/40 bg-warning/15 p-3">
          <Field label="Data do Ictus (AVCH / AVCI)">
            <TextInput type="date" value={s.dataIctus} onChange={(dataIctus) => set({ dataIctus })} />
          </Field>
        </div>
      )}
      <div className={espelho?"grid grid-cols-3 gap-1 [&>*]:min-w-0":"grid grid-cols-1 gap-1.5 sm:grid-cols-3"}>
        <Field label="Data de nascimento"><TextInput type="date" value={s.dataNascimento ?? ''} onChange={(dataNascimento) => set({ dataNascimento, idade: idadePelaData(dataNascimento) })} /></Field>
        <Field label="Admissão no hospital"><TextInput type="date" value={s.admissaoHospital ?? ''} onChange={(admissaoHospital) => set({ admissaoHospital })} /></Field>
        <Field label="Admissão no setor"><TextInput type="date" value={s.admissaoSetor ?? ''} onChange={(admissaoSetor) => set({ admissaoSetor })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-1.5 [&_textarea]:min-h-10 [&_textarea]:h-12 [&_textarea]:resize-y">
        <Field label="Antecedentes pessoais"><TextArea value={s.antecedentes} onChange={(antecedentes) => set({ antecedentes })} placeholder="Antecedentes pessoais..." /></Field>
        <Field label="Alergias"><TextArea value={s.alergias} onChange={(alergias) => set({ alergias })} placeholder="Alergias..." /></Field>
      </div>
    </div>
  )
}
