'use client'
import {MetasNutricionais} from './metas-nutricionais'
import type {LeitoState} from '@/lib/uti'
import {dietaZeroExclusiva} from '@/lib/avaliacao-nutricional'
import {criteriosAdiarDieta} from '@/lib/revisao-dieta'
import {Checkbox} from './form'
export const CRITERIOS_RETORNO=[
 ['retornoPerfusao','Perfusão restabelecida e choque controlado'],
 ['retornoRespiratorio','Sem hipoxemia, hipercapnia ou acidose ameaçadoras não controladas'],
 ['retornoSangramento','Sem sangramento digestivo ativo não controlado'],
 ['retornoIntestinal','Sem isquemia, obstrução ou síndrome compartimental abdominal'],
 ['retornoAcesso','Via planejada viável; deglutição segura para VO ou acesso enteral adequado'],
 ['retornoProcedimento','Jejum de procedimento encerrado ou com liberação definida'],
 ['retornoTolerancia','Tolerância, eletrólitos e risco de realimentação avaliados'],
] as const
export function RevisaoDieta({s,dados,dado,hoje}:{s:LeitoState;dados:Record<string,string>;dado:(k:string,v:string)=>void;hoje:string}){
 const idade=parseFloat(s.idade||'')
 if(Number.isFinite(idade)&&idade<18)return <p>Revisão nutricional disponível para adultos; utilizar protocolo pediátrico nesta faixa etária.</p>
 if(!s.dietaVia.trim())return null
 const zero=dietaZeroExclusiva(s.dietaVia),data=dados.dietaDataRevisao??hoje
 const confirmados=CRITERIOS_RETORNO.filter(([k])=>dados[k]==='sim').length
 const impedimentos=criteriosAdiarDieta.filter(([k])=>dados[k]==='sim')
 return <details className="mt-2 rounded-lg border border-blue-300/60 p-2"><summary className="text-xs font-bold">{zero?'Dieta zero · critérios de retorno':'Revisão da dieta · VET e proteína'}</summary><div className="mt-2 space-y-3">
 <label className="flex max-w-52 flex-col gap-1 text-[11px] font-semibold">Data da avaliação<input aria-label="Data da revisão da dieta" type="date" className="h-9 rounded-md border bg-background px-2 text-xs" value={data} onChange={e=>{dado('dietaDataRevisao',e.target.value);dado('dietaPodeProgredir','');for(const [k] of CRITERIOS_RETORNO)dado(k,'')}}/></label>
 {zero?<>
 <section className="space-y-2 rounded-lg border bg-blue-50/50 p-2.5 text-xs dark:bg-blue-950/20"><b>CRITÉRIOS PARA RETORNAR A ALIMENTAÇÃO</b><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{CRITERIOS_RETORNO.map(([k,label])=><Checkbox key={k} checked={dados[k]==='sim'} onChange={v=>{dado(k,v?'sim':'nao');dado('dietaPodeProgredir','')}}>{label}</Checkbox>)}</div><p>{confirmados}/{CRITERIOS_RETORNO.length} critérios confirmados.</p>{impedimentos.length>0&&<p className="font-semibold">Impedimentos ainda registrados: {impedimentos.map(([,label])=>label).join('; ')}. Reavaliar antes de liberar a dieta.</p>}</section>
 <details className="rounded-lg border p-2 text-xs"><summary>Critérios para manter dieta zero</summary><div className="mt-2 grid gap-2 sm:grid-cols-2">{criteriosAdiarDieta.map(([k,label])=><Checkbox key={k} checked={dados[k]==='sim'} onChange={v=>{dado(k,v?'sim':'nao');dado('dietaPodeProgredir','')}}>{label}</Checkbox>)}</div></details>
 <div className="rounded-lg border p-2.5"><b className="text-xs">PODE PROGREDIR A DIETA?</b><div className="mt-2 flex gap-2">{['Sim','Não'].map(v=><button key={v} type="button" aria-pressed={dados.dietaPodeProgredir===v} className={'flex-1 rounded-md border px-3 py-2 text-xs font-bold '+(dados.dietaPodeProgredir===v?'border-blue-700 bg-blue-700 text-white':'bg-background')} onClick={()=>dado('dietaPodeProgredir',dados.dietaPodeProgredir===v?'':v)}>{v}</button>)}</div>{dados.dietaPodeProgredir==='Sim'&&(confirmados<CRITERIOS_RETORNO.length||impedimentos.length>0)&&<p className="mt-2 text-xs">Há critérios não confirmados ou impedimentos registrados; revisar a decisão e o plano.</p>}<p className="mt-2 text-[11px]">Decisão registrada para {data}. Retorno progressivo conforme via, perfusão e tolerância; a escolha não altera automaticamente a dieta nem a prescrição.</p></div>
 </>:<><div className="grid grid-cols-2 gap-2">{[['dietaProgressao','Evolução da dieta',['Mantida','Progredida','Reduzida','Suspensa','Retomada']],['dietaVomitos','Vômitos no período',['Não','Sim']]].map(([k,t,opcoes])=><label key={k as string} className="flex min-w-0 flex-col gap-1 text-[11px] font-semibold">{t as string}<select aria-label={t as string} className="h-9 min-w-0 rounded-md border bg-background px-2 text-xs" value={dados[k as string]||''} onChange={e=>dado(k as string,e.target.value)}><option value="">Não registrado</option>{(opcoes as string[]).map(o=><option key={o}>{o}</option>)}</select></label>)}</div><MetasNutricionais s={s} dados={dados} dado={dado}/></>}
 <label className="flex flex-col gap-1 text-[11px] font-semibold">Plano nutricional<textarea aria-label="Plano nutricional" rows={2} className="w-full rounded-md border bg-background p-2 text-xs font-normal" value={dados.dietaMotivo||''} onChange={e=>dado('dietaMotivo',e.target.value)}/></label>
 <details className="text-[11px]"><summary>Referências da revisão</summary><a className="block underline" href="https://braspenjournal.org/journal/braspen/article/doi/10.37111/braspenj.diretrizDOENTEGRAVE" target="_blank" rel="noreferrer">BRASPEN — paciente grave</a><a className="block underline" href="https://www.espen.org/files/ESPEN-Guidelines/ESPEN_practical_and_partially_revised_guideline_Clinical_nutrition_in_the_intensive_care_unit.pdf" target="_blank" rel="noreferrer">ESPEN 2023 — UTI</a><a className="block underline" href="https://link.springer.com/article/10.1007/s00134-016-4665-0" target="_blank" rel="noreferrer">ESICM — início / adiamento da nutrição enteral</a></details>
 </div></details>
}
