'use client'

import { Section } from '../form'
import type { SectionProps } from '../types'
import type { DesfechoTipo } from '@/lib/uti'

const opcoes: DesfechoTipo[] = ['Óbito','Transferência externa','Transferência interna','Transferência à UTI','Alta']

export function Desfecho({s,set}:SectionProps){
  const atual=s.desfecho??{tipo:'',data:'',hora:'',observacoes:''}
  const alterar=(patch:Partial<typeof atual>)=>set({desfecho:{...atual,...patch}})
  return <Section index={13} title="Desfecho">
    <div className="flex flex-col gap-3 text-xs">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{opcoes.map(tipo=><label key={tipo} className="flex min-h-10 items-center gap-2 rounded-md border border-border bg-card px-3 py-2"><input type="radio" name={'desfecho-'+s.iniciais} checked={atual.tipo===tipo} onChange={()=>alterar({tipo})}/><span>{tipo}</span></label>)}</div>
      <div className="flex flex-wrap gap-2"><label className="flex min-w-0 flex-1 flex-col gap-1">Data do desfecho<input type="date" value={atual.data} onChange={e=>alterar({data:e.target.value})} className="min-h-10 min-w-0 rounded-md border border-border bg-background px-2"/></label><label className="flex min-w-0 flex-1 flex-col gap-1">Horário<input type="time" value={atual.hora} onChange={e=>alterar({hora:e.target.value})} className="min-h-10 min-w-0 rounded-md border border-border bg-background px-2"/></label></div>
      <label className="flex flex-col gap-1">Observações / relato livre<textarea value={atual.observacoes} onChange={e=>alterar({observacoes:e.target.value})} rows={4} className="w-full min-w-0 rounded-md border border-border bg-background p-3" placeholder="Descreva as circunstâncias, destino e demais informações relevantes"/></label>
      <div className="rounded-lg border border-amber-500/50 bg-amber-500/5 p-3"><p className="mb-2 font-bold">Destino do paciente — obrigatório para salvar e limpar o leito</p><label className="flex flex-col gap-1">Destino de saída<select value={s.destinoSaida??''} onChange={e=>set({destinoSaida:e.target.value,detalheDestinoSaida:''})} className="min-h-10 rounded-md border bg-background px-2"><option value="">Selecione o destino</option>{['Alta hospitalar','Transferência interna','Transferência externa','Óbito','Evasão','Outro'].map(x=><option key={x} value={x}>{x}</option>)}</select></label>{['Transferência externa','Outro'].includes(s.destinoSaida??'')&&<label className="mt-2 flex flex-col gap-1">Especifique o destino / unidade<input value={s.detalheDestinoSaida??''} onChange={e=>set({detalheDestinoSaida:e.target.value})} className="min-h-10 rounded-md border bg-background px-2" placeholder="Informe o destino" /></label>}<p className="mt-2 text-muted-foreground">Sem destino válido, o sistema não libera a limpeza do paciente.</p></div>
      {atual.tipo&&<button type="button" className="self-start rounded-md border border-border px-3 py-2 text-xs" onClick={()=>alterar({tipo:''})}>Desmarcar desfecho</button>}
    </div>
  </Section>
}
