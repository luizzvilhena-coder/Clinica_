'use client'
import {useState} from 'react'
import {CONDUTAS_TOX_PED,calcularCondutaToxPed} from '@/lib/pediatria-intoxicacoes'

const formato=(v:number)=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3}).format(v)
const rch='https://www.rch.org.au/clinicalguide/guideline_index/'
export function PediatriaIntoxicacoes({peso,idadeMeses}:{peso:string|number|undefined;idadeMeses:number|null}){
 const [busca,setBusca]=useState('')
 const kg=Number(String(peso??'').replace(',','.'))
 const normalizar=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const lista=CONDUTAS_TOX_PED.filter(p=>normalizar([p.sintoma,p.medicamento,p.agentes].join(' ')).includes(normalizar(busca)))
 return <details className="mb-3 rounded border border-amber-400 bg-amber-50/30 p-3 dark:bg-amber-950/20">
  <summary className="cursor-pointer py-2 font-bold">Intoxicações pediátricas — suporte, sintomáticos e doses por peso</summary>
  <div className="mt-3 space-y-3">
   <p className="text-sm">Peso da identificação: <b>{Number.isFinite(kg)&&kg>0?`${formato(kg)} kg`:'não informado'}</b>. Doses por administração, salvo indicação explícita. Confira agente, idade, apresentação e doses já recebidas antes de administrar.</p>
   <div className="rounded border bg-background p-3 text-sm">
    <b>Avaliação e suporte inicial</b>
    <p>Identificar substância, apresentação, horário, quantidade máxima possível e coingestões. Avaliar via aérea, ventilação, perfusão, consciência, temperatura e glicemia. ECG conforme agente/quadro; nas ingestões intencionais, investigar paracetamol. Rebaixamento ou hipoventilação exige suporte imediato.</p>
    <a className="underline" href={rch+'Poisoning_initial_management/'} target="_blank" rel="noreferrer">Diretriz de avaliação inicial</a>
   </div>
   <div className="rounded border bg-background p-3 text-sm">
    <b>Risperidona e manifestações cervicais</b>
    <p>Torcicolo doloroso, contração sustentada ou crise oculógira sugerem distonia. Cabeça caída por hipotonia/sonolência requer avaliação neurológica e respiratória; biperideno não reverte depressão do SNC. Estridor/disfagia: avaliar via aérea. ECG na chegada e em 4 h; recorrência extrapiramidal pode ocorrer até 3 dias. Sintomáticos exigem observação individualizada.</p>
    <a className="underline" href={rch+'Risperidone_Poisoning/'} target="_blank" rel="noreferrer">Diretriz de risperidona</a>
   </div>
   <label className="grid gap-1 text-sm font-semibold">Buscar sintoma, medicamento ou agente
    <input type="search" className="w-full rounded border bg-background p-3" placeholder="Ex.: risperidona, convulsão, hipoglicemia, QRS…" value={busca} onChange={e=>setBusca(e.target.value)}/>
   </label>
   <div className="grid gap-3 lg:grid-cols-2">
    {lista.map(p=>{const resultado=calcularCondutaToxPed(p,kg,idadeMeses);return <article key={p.id} className="min-w-0 space-y-2 rounded border bg-background p-3 text-sm">
     <h4 className="font-bold">{p.sintoma}</h4><p><b>{p.medicamento}</b> · {p.via}</p>
     <p className="text-xs text-muted-foreground">{p.agentes}</p>
     <p>{p.doseFixa!==undefined?`${formato(p.doseFixa)} ${p.unidade} (dose fixa)`:`${formato(p.doseKg)} ${p.unidade}/kg/dose`}{p.maxDose!==undefined?` · máximo ${formato(p.maxDose)} ${p.unidade}/dose`:''}</p>
     <div className="rounded bg-primary/10 p-2 font-semibold" aria-live="polite">{resultado.ok?`Para ${formato(kg)} kg: ${formato(resultado.dose)} ${p.unidade}${resultado.limitado?' (limitado ao máximo por dose)':''}`:resultado.motivo}</div>
     {p.id==='bicarbonato-qrs-tox'&&resultado.ok&&<p>Volume da solução {(idadeMeses??0)<24?'4,2% (0,5 mmol/mL)':'8,4% (1 mmol/mL)'}: <b>{formato(resultado.dose/((idadeMeses??0)<24?0.5:1))} mL</b>. Confirmar concentração antes de usar.</p>}
     <p><b>Administração:</b> {p.administracao}</p>
     <p className="text-xs"><b>Cuidados:</b> {p.cuidados}</p>
     <a className="text-xs underline" href={p.fonte} target="_blank" rel="noreferrer">Fonte da dose e indicação</a>
    </article>})}
   </div>
   {!lista.length&&<p role="status">Nenhuma conduta encontrada para esta busca.</p>}
   <div className="rounded border bg-background p-3 text-sm">
    <b>Outras medidas e tratamentos específicos</b>
    <ul className="mt-2 list-disc space-y-2 pl-5">
     <li>Hipertermia tóxica: resfriamento externo; antitérmicos não corrigem o mecanismo da hipertermia anticolinérgica. <a className="underline" href={rch+'Anticholinergic_Syndrome/'} target="_blank" rel="noreferrer">Fonte</a></li>
     <li>Carvão ativado tem indicação restrita, após discussão com toxicologia. Evitar em via aérea desprotegida, corrosivos, hidrocarbonetos, álcoois e metais. Não induzir vômitos. <a className="underline" href={rch+'Use_of_Activated_Charcoal_in_Poisonings/'} target="_blank" rel="noreferrer">Fonte</a></li>
     <li>Opioide com hipoventilação: ventilar e considerar naloxona. Paracetamol: avaliar indicação de acetilcisteína. Organofosforado: atropinização e considerar pralidoxima. Os perfis por peso já estão disponíveis em “Protocolo por indicação”, categoria Intoxicação.</li>
     <li>Flumazenil não é reversor de coma indiferenciado: pode precipitar convulsão em exposição mista ou dependência de benzodiazepínicos. Uso selecionado com toxicologia. <a className="underline" href={rch+'Benzodiazepine_poisoning/'} target="_blank" rel="noreferrer">Fonte</a></li>
     <li>Choque por betabloqueador/bloqueador de cálcio, intoxicação por digoxina, álcool tóxico ou salicilato grave: acionar UTI/CIATox para tratamento específico e eventual depuração. Não aplicar um esquema único a todos os agentes.</li>
    </ul>
   </div>
   <p className="text-xs text-muted-foreground">Referências conferidas em 03/12/2026. Este painel oferece consulta e cálculo; a escolha do tratamento depende do quadro clínico e do protocolo do serviço.</p>
  </div>
 </details>
}
