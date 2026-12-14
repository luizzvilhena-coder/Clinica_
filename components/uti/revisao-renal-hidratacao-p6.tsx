'use client'
import type {revisarRimHidratacaoP6} from '@/lib/revisao-renal-hidratacao-p6'
import {Field,Grid,SelectInput} from './form'
type Revisao=ReturnType<typeof revisarRimHidratacaoP6>
const fmt=(v:number|null)=>v===null?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:2})
export function RevisaoRenalHidratacaoP6({renal,dados,dado}:{renal:Revisao;dados:Record<string,string>;dado:(k:string,v:string)=>void}){
 return <section data-p6-revisao-renal className="space-y-2 rounded border p-2"><b>Função renal</b>
 <output className="block" aria-live="polite"><p>Creatinina: {fmt(renal.ca)} → <b>{fmt(renal.c)} mg/dL</b> · ureia: {fmt(renal.ua)} → <b>{fmt(renal.u)} mg/dL</b>.</p><p className="text-xs">Comparação dos exames: {renal.pioraAutomatica?'piora / alteração que requer revisão':renal.deltaCreat!==null&&renal.deltaCreat<0?'melhora':renal.deltaCreat===0?'estável':'sem comparação suficiente'}.</p>{renal.lab.alertaRenal&&<p className="text-xs">Elevação de creatinina compatível com critério de IRA; avaliar causa e contexto.</p>}{renal.oliguria&&<p className="text-xs">Diurese baixa no período: reavaliar perfusão, congestão e outras causas.</p>}</output>
 <Grid><Field label="Evolução renal — avaliação clínica (opcional)" optional><SelectInput aria-label="Evolução renal — avaliação clínica" value={dados.fluidosTendenciaRenal||''} placeholder="Usar comparação dos exames" options={['Piora','Estável','Melhora']} onChange={v=>dado('fluidosTendenciaRenal',v)}/></Field><Field label="Oferta hídrica insuficiente para as perdas?" optional><SelectInput aria-label="Oferta hídrica insuficiente para as perdas?" value={dados.fluidosOfertaInsuficiente||''} placeholder="Não avaliada" options={['Sim','Não']} onChange={v=>dado('fluidosOfertaInsuficiente',v)}/></Field></Grid>
 <p className="text-xs">A comparação é automática. A avaliação clínica, quando preenchida, aparece identificada na orientação; os exames continuam visíveis.</p>
 </section>
}
