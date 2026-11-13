'use client'

import { useMemo } from 'react'
import type { LeitoState, PediatriaVacina } from '@/lib/uti'

type Props = { s:LeitoState; update:(patch:Partial<LeitoState>)=>void; readonly?:boolean }
const campos = [
  ['appearance','Aparência'],['breathing','Respiração'],['circulation','Circulação'],['notes','Observações'],
] as const
const vacinasBase = [
  ['BCG','nascimento'],['Hepatite B','nascimento'],['Pentavalente','2, 4 e 6 meses'],['Poliomielite','2, 4 e 6 meses'],['Rotavírus','2 e 4 meses'],['Pneumocócica 10V','2, 4 e 12 meses'],['Meningocócica C/ACWY','3, 5 e 12 meses'],['Febre amarela','9 e 15 meses'],['Tríplice viral','12 e 15 meses'],['Hepatite A','15 meses'],['DTP','15 meses e 4 anos'],['Varicela','15 meses e 4 anos'],
] as const

const n=(value:string)=>{const x=Number(String(value).replace(',','.'));return Number.isFinite(x)?x:0}

export function Pediatria({s,update,readonly=false}:Props){
  const pat=s.pediatricPAT||{appearance:'',breathing:'',circulation:'',notes:''}
  const hist=s.pediatricHistory||{gestacao:'',parto:'',prematuridade:'',apgar1:'',apgar5:'',desenvolvimento:'',alimentacao:'',antecedentes:''}
  const vit=s.pediatricVitals||{fc:'',fr:'',pas:'',spo2:'',temp:''}
  const calc=s.pediatricCalc||{medicamento:'',pesoKg:'',doseMgKg:'',concentracaoMgMl:'',volumeFinalMl:'',diluente:'',tempoMin:'',resultadoMl:'',observacoes:''}
  const vacinas=useMemo(()=>{const atual=s.pediatricVaccines||[];return vacinasBase.map(([nome,idade])=>atual.find(x=>x.nome===nome)||({nome,idade,status:'nao_informada'} as PediatriaVacina))},[s.pediatricVaccines])
  const patch=(key:string,value:string)=>update({pediatricPAT:{...pat,[key]:value}})
  const patchHist=(key:string,value:string)=>update({pediatricHistory:{...hist,[key]:value}})
  const patchVit=(key:string,value:string)=>update({pediatricVitals:{...vit,[key]:value}})
  const patchCalc=(key:string,value:string)=>{
    const next={...calc,[key]:value}
    const peso=n(next.pesoKg), dose=n(next.doseMgKg), conc=n(next.concentracaoMgMl)
    next.resultadoMl=peso>0&&dose>0&&conc>0?(peso*dose/conc).toFixed(2):''
    update({pediatricCalc:next})
  }
  const setVac=(nome:string,status:PediatriaVacina['status'])=>update({pediatricVaccines:vacinas.map(v=>v.nome===nome?{...v,status}:v)})
  return <div className="space-y-3 rounded-lg border border-rose-200 bg-rose-50/30 p-3 dark:border-rose-900 dark:bg-rose-950/20">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-base font-bold text-rose-800 dark:text-rose-200">Modo pediátrico</h3><span className="text-[12.1px] text-muted-foreground">estrutura clínica separada do adulto</span></div>
    <section className="rounded-md border bg-background p-2"><h4 className="mb-2 font-semibold">Avaliação inicial — PAT</h4><div className="grid gap-2 sm:grid-cols-2">{campos.map(([key,label])=><label key={key} className="grid gap-1 text-xs font-medium">{label}<input disabled={readonly} className="rounded border bg-background px-2 py-2" value={pat[key]} onChange={e=>patch(key,e.target.value)} placeholder="Registrar"/></label>)}</div></section>
    <section className="rounded-md border bg-background p-2"><h4 className="mb-2 font-semibold">História pediátrica</h4><div className="grid gap-2 sm:grid-cols-2">{Object.entries({gestacao:'Gestação',parto:'Parto',prematuridade:'Prematuridade',apgar1:'Apgar 1 min',apgar5:'Apgar 5 min',desenvolvimento:'Desenvolvimento',alimentacao:'Alimentação',antecedentes:'Antecedentes pediátricos'}).map(([key,label])=><label key={key} className="grid gap-1 text-xs font-medium">{label}<input disabled={readonly} className="rounded border bg-background px-2 py-2" value={(hist as any)[key]||''} onChange={e=>patchHist(key,e.target.value)}/></label>)}</div></section>
    <section className="rounded-md border bg-background p-2"><h4 className="mb-2 font-semibold">Vacinas — confirmar uma a uma</h4><p className="mb-2 text-[12.1px] text-amber-700">A lista é uma checklist de conferência; não registra aplicação sem confirmação explícita.</p><div className="space-y-1">{vacinas.map(v=><div key={v.nome} className="grid items-center gap-2 rounded border p-2 sm:grid-cols-[1fr_auto]"> <span className="text-xs"><b>{v.nome}</b><span className="ml-2 text-muted-foreground">{v.idade}</span></span><select disabled={readonly} className="rounded border bg-background px-2 py-1 text-xs" value={v.status} onChange={e=>setVac(v.nome,e.target.value as PediatriaVacina['status'])}><option value="nao_informada">Não confirmada</option><option value="confirmada">Confirmada</option><option value="atrasada">Atrasada</option><option value="nao_aplicada">Não aplicada</option></select></div>)}</div></section>
    <section className="rounded-md border bg-background p-2"><h4 className="mb-2 font-semibold">Sinais vitais e cálculo por peso</h4><div className="grid gap-2 sm:grid-cols-5">{Object.entries({fc:'FC',fr:'FR',pas:'PAS',spo2:'SpO₂',temp:'Temperatura'}).map(([key,label])=><label key={key} className="grid gap-1 text-xs font-medium">{label}<input disabled={readonly} inputMode="decimal" className="rounded border bg-background px-2 py-2" value={(vit as any)[key]||''} onChange={e=>patchVit(key,e.target.value)}/></label>)}</div><div className="mt-3 grid gap-2 sm:grid-cols-3">{Object.entries({medicamento:'Medicamento',pesoKg:'Peso (kg)',doseMgKg:'Dose (mg/kg)',concentracaoMgMl:'Concentração (mg/mL)',volumeFinalMl:'Volume final (mL)',diluente:'Diluente',tempoMin:'Tempo (min)',observacoes:'Observações'}).map(([key,label])=><label key={key} className="grid gap-1 text-xs font-medium">{label}<input disabled={readonly} inputMode="decimal" className="rounded border bg-background px-2 py-2" value={(calc as any)[key]||''} onChange={e=>patchCalc(key,e.target.value)}/></label>)}</div><div className="mt-2 rounded bg-rose-100 p-2 text-sm font-semibold text-rose-900 dark:bg-rose-950/50 dark:text-rose-100">Volume calculado: {calc.resultadoMl||'—'} mL <span className="ml-2 text-[12.1px] font-normal">(peso × dose ÷ concentração; conferir protocolo e apresentação antes de prescrever)</span></div></section>
  </div>
}
