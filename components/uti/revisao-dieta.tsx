'use client'
import {MetasNutricionais} from './metas-nutricionais'
import type {LeitoState} from '@/lib/uti'
import {dietaZeroExclusiva} from '@/lib/avaliacao-nutricional'
import {criteriosAdiarDieta,CRITERIOS_RETORNO} from '@/lib/revisao-dieta'
import {Checkbox} from './form'
export {CRITERIOS_RETORNO} from '@/lib/revisao-dieta'
export function RevisaoDieta({s,dados,dado,hoje}:{s:LeitoState;dados:Record<string,string>;dado:(k:string,v:string)=>void;hoje:string}){
 const idade=parseFloat(s.idade||'')
 if(Number.isFinite(idade)&&idade<18)return <p>Revisão nutricional disponível para adultos; utilizar protocolo pediátrico nesta faixa etária.</p>
 if(!s.dietaVia.trim())return <p className="text-xs">Selecione a dieta na prescrição para calcular o VET e a oferta recebida.</p>
 const zero=dietaZeroExclusiva(s.dietaVia),data=dados.dietaDataRevisao??hoje
 const confirmados=CRITERIOS_RETORNO.filter(([k])=>dados[k]==='sim').length
 const impedimentos=criteriosAdiarDieta.filter(([k])=>dados[k]==='sim')
 return <section aria-label="Tópicos da revisão da dieta" className="p6-bundle-etapas-respiro">
 <details className="p6-bundle-etapa p6-bundle-data-avaliacao"><summary>Data da avaliação</summary><div className="p-2"><label className="flex max-w-52 flex-col gap-1 text-[11px] font-semibold">Data da avaliação<input aria-label="Data da revisão da dieta" type="date" className="h-9 rounded-md border bg-background px-2 text-xs" value={data} onChange={e=>{dado('dietaDataRevisao',e.target.value);dado('dietaPodeProgredir','');for(const [k] of CRITERIOS_RETORNO)dado(k,'')}}/></label></div></details>
 {zero?<>
 <details className="p6-bundle-etapa"><summary>1 · Critérios para retornar a alimentação</summary><div className="space-y-2 p-2"><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{CRITERIOS_RETORNO.map(([k,label])=><Checkbox key={k} checked={dados[k]==='sim'} onChange={v=>{dado(k,v?'sim':'nao');dado('dietaPodeProgredir','')}}>{label}</Checkbox>)}</div><p>{confirmados}/{CRITERIOS_RETORNO.length} critérios confirmados.</p>{impedimentos.length>0&&<p className="font-semibold">Impedimentos ainda registrados: {impedimentos.map(([,label])=>label).join('; ')}. Reavaliar antes de liberar a dieta.</p>}</div></details>
 <details className="rounded-lg border p-2 text-xs"><summary>2 · Critérios para manter dieta zero</summary><div className="mt-2 grid gap-2 sm:grid-cols-2">{criteriosAdiarDieta.map(([k,label])=><Checkbox key={k} checked={dados[k]==='sim'} onChange={v=>{dado(k,v?'sim':'nao');dado('dietaPodeProgredir','')}}>{label}</Checkbox>)}</div></details>
 <details className="p6-bundle-etapa"><summary>3 · Pode progredir a dieta?</summary><div className="p-2"><div className="mt-2 flex gap-2">{['Sim','Não'].map(v=><button key={v} type="button" aria-pressed={dados.dietaPodeProgredir===v} className={'flex-1 rounded-md border px-3 py-2 text-xs font-bold '+(dados.dietaPodeProgredir===v?'border-blue-700 bg-blue-700 text-white':'bg-background')} onClick={()=>dado('dietaPodeProgredir',dados.dietaPodeProgredir===v?'':v)}>{v}</button>)}</div>{dados.dietaPodeProgredir==='Sim'&&(confirmados<CRITERIOS_RETORNO.length||impedimentos.length>0)&&<p className="mt-2 text-xs">Há critérios não confirmados ou impedimentos registrados; revisar a decisão e o plano.</p>}<p className="mt-2 text-[11px]">Decisão registrada para {data}. Retorno progressivo conforme via, perfusão e tolerância; a escolha não altera automaticamente a dieta nem a prescrição.</p></div></details>
 </>:<><details className="p6-bundle-etapa"><summary>1 · Evolução e tolerância da dieta</summary><div className="grid grid-cols-2 gap-2 p-2">{[['dietaProgressao','Evolução da dieta',['Mantida','Progredida','Reduzida','Suspensa','Retomada']],['dietaVomitos','Vômitos no período',['Não','Sim']]].map(([k,t,opcoes])=><label key={k as string} className="flex min-w-0 flex-col gap-1 text-[11px] font-semibold">{t as string}<select aria-label={t as string} className="h-9 min-w-0 rounded-md border bg-background px-2 text-xs" value={dados[k as string]||''} onChange={e=>dado(k as string,e.target.value)}><option value="">Não registrado</option>{(opcoes as string[]).map(o=><option key={o}>{o}</option>)}</select></label>)}</div></details><MetasNutricionais s={s} dados={dados} dado={dado}/></>}
 <details className="p6-bundle-etapa"><summary>{zero?4:6} · Plano nutricional</summary><div className="p-2"><label className="flex flex-col gap-1 text-[11px] font-semibold">Plano nutricional<textarea aria-label="Plano nutricional" rows={2} className="w-full rounded-md border bg-background p-2 text-xs font-normal" value={dados.dietaMotivo||''} onChange={e=>{dado('dietaMotivo',e.target.value);dado('dietaMotivoVia',s.dietaVia)}}/></label></div></details>
 <details className="text-[11px]"><summary>Referências da revisão</summary><a className="block underline" href="https://braspenjournal.org/journal/braspen/article/doi/10.37111/braspenj.diretrizDOENTEGRAVE" target="_blank" rel="noreferrer">BRASPEN — paciente grave</a><a className="block underline" href="https://www.espen.org/files/ESPEN-Guidelines/ESPEN_practical_and_partially_revised_guideline_Clinical_nutrition_in_the_intensive_care_unit.pdf" target="_blank" rel="noreferrer">ESPEN 2023 — UTI</a><a className="block underline" href="https://link.springer.com/article/10.1007/s00134-016-4665-0" target="_blank" rel="noreferrer">ESICM — início / adiamento da nutrição enteral</a></details>
 </section>
}



