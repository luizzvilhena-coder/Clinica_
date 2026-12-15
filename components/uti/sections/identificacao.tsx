import {juntarLinhaUnicaP6} from '@/lib/itens-linha-unica-p6'
import { FotoClinica } from '../foto-clinica'
import { isIctus } from '@/lib/uti'
import { Field, Grid, SelectInput, TextArea, TextInput } from '../form'
import type { SectionProps } from '../types'
import { mesesPelaData } from '@/lib/pediatria-idade'
import {pesoCaloricoPediatrico,formatarPcalPediatrico} from '@/lib/peso-calorico-pediatria'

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

export function Identificacao({ s, set, update, hoje, espelho = false, pediatria = false,onPerfilEditar }: SectionProps & {espelho?:boolean;pediatria?:boolean;onPerfilEditar?:()=>void}) {
  const pcal=pediatria?pesoCaloricoPediatrico(s.peso):null
  return (
    <div className={espelho?"p6-identificacao p6-identificacao-espelho flex flex-col gap-1":"p6-identificacao flex flex-col gap-3"}>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
        <Field label="Nome completo do paciente"><TextInput value={s.nomeCompleto ?? ''} onChange={(nomeCompleto) => set({ nomeCompleto })} placeholder="Nome e sobrenome" /></Field>
        {onPerfilEditar&&s.nomeCompleto?.trim()&&<button type="button" onClick={onPerfilEditar} className="h-10 shrink-0 rounded-lg border border-sky-400 bg-sky-100 px-2 text-xs font-extrabold text-sky-900" aria-label="Editar perfil e prioridade do paciente">Perfil +</button>}
      </div>
      <div className="grid grid-cols-2 gap-2"><Field label="Nome da mãe"><TextInput value={s.nomeMae||''} onChange={nomeMae=>set({nomeMae})}/></Field><Field label="Cartão SUS (CNS)"><TextInput value={s.cartaoSus||''} onChange={cartaoSus=>set({cartaoSus})}/></Field></div>
      <FotoClinica tipo="identificacao" s={s} set={set} update={update} hoje={hoje} />
      <div className={espelho?"grid grid-cols-[minmax(0,1.5fr)_minmax(0,.8fr)_minmax(0,.7fr)_minmax(0,.7fr)] gap-1":"grid grid-cols-[minmax(0,1.45fr)_minmax(0,.7fr)_minmax(0,.85fr)_minmax(0,.85fr)] gap-1"}>
        <Field label="Prontuário"><TextInput value={s.prontuario ?? ''} onChange={(prontuario) => set({ prontuario })} placeholder="Número" /></Field>
        <Field label="Sexo"><SelectInput value={s.sexo} onChange={(v) => set({ sexo: v as 'Masculino' | 'Feminino' })} options={[{value:'Masculino',label:'M'},{value:'Feminino',label:'F'}]} /></Field>
        <Field label="Peso (kg)"><TextInput type="number" min={0} step="any" value={String(s.peso??'').replace(',','.')} onChange={(peso) => set({ peso })} placeholder="kg" /></Field>
        {pediatria?<Field label="Idade pediátrica"><div className="flex min-w-0 gap-1"><TextInput type="number" min={0} value={s.idadeUnidadePediatria==='anos'?s.idade:s.idadeMesesPediatria ?? (s.idade ? String(Number(s.idade)*12) : '')} onChange={(valor) => set(s.idadeUnidadePediatria==='anos'?{idade:valor,idadeMesesPediatria:valor!==''?String(Math.round(Number(valor)*12)):''}:{idadeMesesPediatria:valor,idade:valor!==''?String(Math.floor(Number(valor)/12)):''})} placeholder={s.idadeUnidadePediatria==='anos'?'anos':'meses'} /><select aria-label="Unidade da idade pediátrica" value={s.idadeUnidadePediatria||'meses'} onChange={e=>set({idadeUnidadePediatria:e.target.value as 'anos'|'meses'})} className="rounded border bg-background px-1 text-xs"><option value="meses">meses</option><option value="anos">anos</option></select></div></Field>:<Field label="Idade (anos)"><TextInput type="number" value={s.idade} onChange={(idade) => set({ idade })} placeholder="anos" /></Field>}
      </div>
      {pediatria&&<div className="grid grid-cols-2 gap-1"><label className="flex min-w-0 flex-col gap-1 text-xs font-semibold">PCAL (×100 kcal) · automático<input readOnly aria-label="Peso calórico calculado" className="h-10 min-w-0 rounded border bg-muted px-2" value={pcal?formatarPcalPediatrico(pcal.pcal):''} placeholder="Informe o peso"/></label><label className="flex min-w-0 flex-col gap-1 text-xs font-semibold">Manutenção de referência (mL/24h)<input readOnly className="h-10 min-w-0 rounded border bg-muted px-2" value={pcal?formatarPcalPediatrico(pcal.manutencaoMlDia):''}/></label></div>}
      <Field label="Hipótese diagnóstica (HD)">
        <TextInput normalizarAoConfirmar={pediatria?juntarLinhaUnicaP6:undefined} value={s.diag} onChange={(diag) => set({ diag })} placeholder="Diagnóstico principal" />
      </Field>

      <Field label="HDs secundárias">
        <TextInput normalizarAoConfirmar={juntarLinhaUnicaP6} value={s.diagSecundaria||''} onChange={diagSecundaria=>set({diagSecundaria})} placeholder="Hipóteses diagnósticas secundárias" />
      </Field>

      {isIctus(s.diag) && (
        <div className="rounded-md border border-warning/40 bg-warning/15 p-3">
          <Field label="Data do Ictus (AVCH / AVCI)">
            <TextInput type="date" value={s.dataIctus} onChange={(dataIctus) => set({ dataIctus })} />
          </Field>
        </div>
      )}
      <div className={"p6-identificacao-datas grid grid-cols-3 gap-1 [&>*]:min-w-0"}>
        <Field label="Data de nascimento"><TextInput type="date" value={s.dataNascimento ?? ''} onChange={(dataNascimento) => set({ dataNascimento, idade: idadePelaData(dataNascimento), ...(pediatria?{idadeMesesPediatria:mesesPelaData(dataNascimento)?.toString()??''}:{}) })} /></Field>
        <Field label="Admissão no hospital"><TextInput type="date" value={s.admissaoHospital ?? ''} onChange={(admissaoHospital) => set({ admissaoHospital })} /></Field>
        <Field label="Admissão no setor"><TextInput type="date" value={s.admissaoSetor ?? ''} onChange={(admissaoSetor) => set({ admissaoSetor })} /></Field>
      </div>
      <div className="grid w-full grid-cols-2 gap-1.5 items-stretch [&>*]:min-w-0 [&_textarea]:min-h-10 [&_textarea]:h-12 [&_textarea]:resize-y">
        <Field label="Antecedentes pessoais"><TextArea normalizarAoConfirmar={juntarLinhaUnicaP6} value={s.antecedentes} onChange={(antecedentes) => set({ antecedentes })} placeholder="Antecedentes pessoais..." /></Field>
        <Field label="Alergias"><TextArea normalizarAoConfirmar={juntarLinhaUnicaP6} value={s.alergias} onChange={(alergias) => set({ alergias })} placeholder="Alergias..." /></Field>
      </div>
      <div className="grid grid-cols-2 gap-1.5 items-stretch [&>*]:min-w-0 [&_textarea]:h-12 [&_textarea]:min-h-12">
        <div><Field label="Procedência"><TextArea normalizarAoConfirmar={juntarLinhaUnicaP6} value={s.procedencia ?? ''} onChange={(procedencia) => set({ procedencia })} placeholder="Serviço ou local de origem" /></Field></div>
        <div><Field label="Reconciliação medicamentosa"><TextArea normalizarAoConfirmar={juntarLinhaUnicaP6} value={s.reconciliacaoMedicamentosa ?? ''} onChange={(reconciliacaoMedicamentosa) => set({ reconciliacaoMedicamentosa })} placeholder="Medicações, doses e horários de uso..." /></Field></div>
      </div>
    </div>
  )
}


