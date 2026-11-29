'use client'
import {MetasNutricionais} from './metas-nutricionais'
import type {LeitoState} from '@/lib/uti'
import {criteriosAdiarDieta,revisarDieta} from '@/lib/revisao-dieta'
import {Field,Grid,SelectInput,TextInput,TextArea,Checkbox} from './form'
export function RevisaoDieta({s,dados,dado,hoje}:{s:LeitoState;dados:Record<string,string>;dado:(k:string,v:string)=>void;hoje:string}){
 const idade=parseFloat(s.idade||'')
 if(Number.isFinite(idade)&&idade<18)return <p>Revisão nutricional por estas diretrizes disponível para adultos; utilizar protocolo pediátrico nesta faixa etária.</p>
 const data=dados.dietaDataRevisao||hoje
 const r=revisarDieta(s,dados,data)
 return <details><summary>Revisão da dieta</summary><div className="space-y-2 p-2">
 <p>Dieta registrada: {s.dietaVia||'não informada'} · {s.dietaTipo||'tipo não informado'}{s.dietaVazao?' · '+s.dietaVazao+' mL/h':''}.</p>
 <Grid><Field label="Data da avaliação"><TextInput type="date" value={data} onChange={v=>{dado('dietaDataRevisao',v);dado('dietaRevisada','')}}/></Field><Field label="Tolerância da dieta"><SelectInput value={dados.dietaTolerancia||''} placeholder="Selecionar" options={['Tolerada','Não tolerada','Interrompida','Em jejum / dieta zero','Não se aplica']} onChange={v=>dado('dietaTolerancia',v)}/></Field></Grid>
 <Grid><Field label="Evacuação — tipo"><SelectInput value={dados.dietaEvacTipo??(s.evac==='sim'?s.evacAspecto:'')} placeholder="Selecionar / conferir registro" options={['Formada','Pastosa','Diarreica','Sem evacuação no período']} onChange={v=>{dado('dietaEvacTipo',v);dado('dietaRevisada','')}}/></Field><Field label="Data da evacuação"><TextInput type="date" value={r.dataEvac} onChange={v=>{dado('dietaEvacData',v);dado('dietaRevisada','')}}/></Field></Grid>
 <p>O tipo de evacuação só participa da orientação se a data coincidir com a avaliação.</p>
 <details><summary>Indicações para adiar a dieta e critérios de retorno</summary><div className="space-y-2 p-2">
 <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">{criteriosAdiarDieta.map(([key,label])=><Checkbox key={key} checked={dados[key]==='sim'} onChange={v=>{dado(key,v?'sim':'nao');dado('dietaRevisada','')}}>{label}</Checkbox>)}</div>
 <Checkbox checked={dados.dietaRevisada==='sim'} onChange={v=>dado('dietaRevisada',v?'sim':'')}>Critérios revisados para esta data</Checkbox>
 <div role="status" className="rounded border bg-blue-50 p-2 dark:bg-blue-950/20"><b>{r.titulo}</b>{r.orientacoes.map((p,i)=><p key={i}>{p}</p>)}</div>
 <p>Reiniciar após controle do choque e perfusão, interrupção do sangramento sem ressangramento e resolução do impedimento intestinal; começar com oferta baixa e monitorar tolerância.</p>
 </div></details>
 <MetasNutricionais s={s} dados={dados} dado={dado}/>
 <Field label="Motivo / plano nutricional"><TextArea value={dados.dietaMotivo||''} onChange={v=>dado('dietaMotivo',v)}/></Field>
 <button type="button" className="rounded border px-3 py-2" onClick={()=>dado('dietaMotivo',data+' — '+r.titulo+'\n'+r.orientacoes.join('\n'))}>Usar orientação no plano nutricional</button>
 <details><summary>Referências — dieta</summary><p>ESPEN 2023 e ESICM 2017, conferidas em 26/11/2026.</p><a className="underline" href="https://www.espen.org/files/ESPEN-Guidelines/ESPEN_practical_and_partially_revised_guideline_Clinical_nutrition_in_the_intensive_care_unit.pdf" target="_blank" rel="noreferrer">ESPEN — nutrição na UTI</a><p><a className="underline" href="https://link.springer.com/article/10.1007/s00134-016-4665-0" target="_blank" rel="noreferrer">ESICM — nutrição enteral precoce, inclusive na diarreia</a></p></details>
 </div></details>
}


