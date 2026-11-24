'use client'
import type { LeitoState } from '@/lib/uti'
import { calcularRevisaoFluidos, dadosFluidosComProntuario, dadosParaCalculoFluidos, entradasFluidos, laboratorioFluidos, planoFluidos, somarEntradasFluidos, pendenciasCalculoFluidos } from '@/lib/revisao-fluidos'
import { ArrowRight } from 'lucide-react'
import { Field, Grid, TextInput, TextArea, SelectInput, Checkbox } from './form'
const causas=['Febre / sudorese','Taquipneia','Perdas gastrointestinais / drenos','Outras perdas','Sem aumento identificado','Não avaliadas']
export function RevisaoFluidos({s,dados,dado,hoje,onPeso}:{s:LeitoState;dados:Record<string,string>;dado:(k:string,v:string)=>void;hoje:string;onPeso?:(peso:string)=>void}){
 const origem=dadosFluidosComProntuario(dados,s)
 const d=dadosParaCalculoFluidos({...origem,fluidosHorasPlano:origem.fluidosHorasPlano??(origem.fluidosHoras||'24')})
 const r=calcularRevisaoFluidos(d,s.peso),lab=laboratorioFluidos(s,hoje),plano=planoFluidos(d,s.peso,lab.alertaRenal),soma=somarEntradasFluidos(dados)
 const faltam=pendenciasCalculoFluidos(d,s.peso)
 const fmt=(n:number)=>n.toLocaleString('pt-BR',{maximumFractionDigits:2})
 const numero=(label:string,key:string)=><Field label={label}><TextInput type="number" min={0} step="any" value={key==='fluidosPesoCalculo'?(d[key]??s.peso??''):(d[key]??'')} onChange={v=>dado(key,v)}/></Field>
 const escolha=(label:string,key:string,options:string[])=><Field label={label}><SelectInput placeholder="Selecionar" value={dados[key]||''} onChange={v=>dado(key,v)} options={options}/></Field>
 const perdas=(dados.fluidosPerdas||'').split('|').filter(Boolean)
 const marcar=(v:string,on:boolean)=>{const exclusivas=['Sem aumento identificado','Não avaliadas'];dado('fluidosPerdas',(on?exclusivas.includes(v)?[v]:[...perdas.filter(x=>!exclusivas.includes(x)),v]:perdas.filter(x=>x!==v)).join('|'))}
 const botao='rounded-md border border-primary/30 bg-background px-3 py-2 text-foreground'
 return <details data-bundle-fluxo="hidratacao"><summary><ArrowRight aria-hidden="true" className="p6-bundle-seta size-4 shrink-0 text-blue-600"/><span className="p6-bundle-alerta" aria-hidden="true">!</span>Revisão da hidratação</summary><div className="p6-bundle-etapas space-y-2 p-2">
 <details><summary><ArrowRight aria-hidden="true" className="p6-bundle-seta size-4 shrink-0 text-blue-600"/>1. Balanço do período</summary><div className="space-y-2 p-2">
 {onPeso?<Field label="Peso do paciente [kg]"><TextInput type="number" min={0} step="any" value={s.peso||''} onChange={onPeso}/></Field>:<p>Peso do paciente: <b>{s.peso||'—'} kg</b>.</p>}
 {s.restricaoHidrica&&<p>Restrição registrada: {s.limiteHidrico24h||'—'} mL/24h.</p>}{s.metaBalanco24h&&<p>Meta de balanço registrada: {s.metaBalanco24h} mL/24h.</p>}
 <Grid>{numero('Período avaliado [h]','fluidosHoras')}{numero('Diurese [mL]','fluidosDiurese')}</Grid>
 <Checkbox checked={dados.fluidosEntradasModo==='detalhar'} onChange={v=>dado('fluidosEntradasModo',v?'detalhar':'total')}>Detalhar entradas e somar automaticamente</Checkbox>
 {dados.fluidosEntradasModo==='detalhar'?<div className="space-y-2"><Grid>{entradasFluidos.map(([key,label])=><div key={key}>{numero(label+' [mL]',key)}</div>)}</Grid><button type="button" className={botao} onClick={()=>entradasFluidos.forEach(([k])=>{if(!dados[k]?.trim())dado(k,'0')})}>Zerar itens não utilizados</button><p>Total administrado: <b>{soma!==null?fmt(soma)+' mL':'preencher os itens, inclusive zero'}</b>.</p></div>:numero('Entradas totais administradas [mL]','fluidosEntradas')}
 <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-2">{numero('Outras perdas medidas [mL]','fluidosOutrasPerdas')}<button type="button" className={botao} onClick={()=>dado('fluidosOutrasPerdas','0')}>Sem perdas (0 mL)</button></div>
 
 {s.ingestaHidrica24h&&<p>Referência do prontuário: ingesta {s.ingestaHidrica24h} mL/24h. Não é somada às entradas acima.</p>}
 <Grid><output className="p6-bundle-resultado block rounded-md border p-2" aria-live="polite"><span>Diurese</span><br/><b>{r.diureseKgHora!==null?fmt(r.diureseKgHora)+' mL/kg/h':'Aguardando dados'}</b>{faltam.diurese.length>0&&<small className="mt-1 block">Preencher: {faltam.diurese.join('; ')}.</small>}</output><output className="p6-bundle-resultado block rounded-md border p-2" aria-live="polite"><span>Balanço medido</span><br/><b>{r.balanco!==null?fmt(r.balanco)+' mL':'Aguardando dados'}</b>{faltam.balanco.length>0&&<small className="mt-1 block">Preencher: {faltam.balanco.join('; ')}.</small>}</output></Grid>
 
 <details><summary><span className="p6-bundle-alerta" aria-hidden="true">!</span>Perdas adicionais / insensíveis · {perdas.join(', ')||'selecionar uma ou mais'}</summary><div className="space-y-2 p-2"><Grid>{Array.from(new Set([...causas,...perdas])).map(c=><Checkbox key={c} checked={perdas.includes(c)} onChange={on=>marcar(c,on)}>{c}</Checkbox>)}</Grid><Grid>{numero('Perdas insensíveis estimadas [mL]','fluidosInsensiveis')}<Field label="Método / justificativa da estimativa"><TextInput value={dados.fluidosMetodo||''} onChange={v=>dado('fluidosMetodo',v)}/></Field></Grid></div></details>
 {r.balancoEstimado!==null&&<p>Balanço estimado com perdas insensíveis: <b>{fmt(r.balancoEstimado)} mL</b>, separado do balanço medido.</p>}
 </div></details>
 <details><summary><ArrowRight aria-hidden="true" className="p6-bundle-seta size-4 shrink-0 text-blue-600"/>2. Perfusão, congestão e laboratório</summary><div className="space-y-2 p-2">
 <div className="rounded-md border bg-background p-2"><b>Laboratório {lab.data||'sem data registrada'}</b><p>{(['creat','ureia','sodio','potassio','magnesio'] as const).map((k,i)=>['Creatinina','Ureia','Sódio','Potássio','Magnésio'][i]+': '+(lab.values[k]||'—')).join(' · ')}</p>{lab.anterior&&<p>Creatinina anterior: {lab.anterior.values.creat||'—'} · {lab.anterior.date}</p>}</div>
 <Grid>{escolha('Perfusão','fluidosPerfusao',['Adequada','Comprometida','Não avaliada'])}{escolha('Avaliação de congestão','fluidosCongestao',['Sem sinais identificados','Sinais de congestão','Indeterminada'])}{escolha('Fase hemodinâmica','fluidosFase',['Estabilizado / sem necessidade de expansão','Expansão necessária / DVA em escalada','Indeterminada'])}{escolha('Responsividade a fluidos · teste dinâmico','fluidosResponsividade',['Responsivo','Não responsivo','Não avaliada'])}</Grid>
 
 {s.dvaSim&&<p><b>Vasoativo registrado:</b> confirmar dose/tendência e necessidade de expansão ao definir a fase hemodinâmica.</p>}
 <Grid>{escolha('Função renal · confirmar avaliação','fluidosRenal',['Sem disfunção identificada','Disfunção renal','Terapia renal substitutiva','Não avaliada'])}{escolha('Eletrólitos · confirmar avaliação','fluidosEletrolitos',['Sem alteração relevante','Alterados','Não avaliados'])}</Grid>
 <details><summary><span className="p6-bundle-alerta" aria-hidden="true">!</span>Complementar avaliação / resposta ao diurético</summary><div className="space-y-2 p-2"><Grid>{escolha('Edema pulmonar / piora respiratória por sobrecarga','fluidosEdemaPulmonar',['Não','Sim','Não avaliado'])}{escolha('Resposta ao diurético no período','fluidosDiureticoResposta',['Não utilizado','Adequada','Insuficiente','Não avaliada'])}</Grid><Field label="Achados clínicos, teste dinâmico e diurético usado"><TextArea compact value={dados.fluidosAvaliacao||''} onChange={v=>dado('fluidosAvaliacao',v)}/></Field></div></details>
 <div className="space-y-1 rounded-md border bg-background p-2"><b>{plano.decisao.titulo}</b>{plano.decisao.orientacoes.map((p,i)=><p key={i}>{p}</p>)}</div>
 </div></details>
 <details><summary><ArrowRight aria-hidden="true" className="p6-bundle-seta size-4 shrink-0 text-blue-600"/>3. Manutenção e aportes planejados</summary><div className="space-y-2 p-2">
 <Grid>{numero('Peso de cálculo [kg]','fluidosPesoCalculo')}{numero('Período do planejamento [h]','fluidosHorasPlano')}</Grid>
 
 {plano.referencias.length>0&&<div className="rounded-md border bg-blue-50 p-2 dark:bg-blue-950/30"><b>Referências calculadas pelo peso</b><div className="grid grid-cols-3 gap-2">{plano.referencias.map(v=><button type="button" key={v.alvo} className={botao+' w-full min-w-0'} onClick={()=>{dado('fluidosAlvoModo','peso');dado('fluidosAlvoKgDia',String(v.alvo))}}>{v.alvo} mL/kg/dia<br/><b>{fmt(v.volume)} mL no período</b><br/>{fmt(v.mlHora)} mL/h</button>)}</div></div>}
 
 <Checkbox checked={dados.fluidosAlvoModo==='total'} onChange={v=>dado('fluidosAlvoModo',v?'total':'peso')}>Definir alvo total em mL no período, em vez de mL/kg/dia</Checkbox>
 <div className="grid min-w-0 grid-cols-3 items-end gap-1.5">{dados.fluidosAlvoModo==='total'?numero('Alvo total no período [mL]','fluidosAlvoTotal'):numero('Alvo definido [mL/kg/dia]','fluidosAlvoKgDia')}{numero('Outros aportes [mL]','fluidosAportePlanejado')}{numero('Reposição adicional [mL]','fluidosReposicao')}</div>
 
 <button type="button" className={botao} onClick={()=>{for(const k of ['fluidosAportePlanejado','fluidosReposicao'])if(!dados[k]?.trim())dado(k,'0')}}>Zerar aportes e reposição não utilizados</button>
 <Checkbox checked={dados.fluidosManutencao==='sim'} onChange={v=>dado('fluidosManutencao',v?'sim':'')}>Confirmo finalidade de manutenção e alvo individual.</Checkbox>
 {escolha('Situação que exige protocolo específico / individualização','fluidosCasoComplexo',['Não','Sim'])}
 {plano.total!==null&&<p>Alvo no período: <b>{fmt(plano.total)} mL</b>.</p>}
 {plano.restante!==null?<div className="rounded-md border border-primary/40 bg-blue-50 p-2 dark:bg-blue-950/30"><b>Restante EV simulado: {fmt(plano.restante)} mL · {fmt(plano.mlHora!)} mL/h</b>{!plano.elegivel&&<p>Simulação aritmética; conferir a avaliação clínica antes de definir o aporte.</p>}{plano.excesso!>0&&<p>Aportes planejados excedem o alvo ajustado em <b>{fmt(plano.excesso!)} mL</b>; revisar os aportes.</p>}</div>:<p role="status">Preencher para calcular: {faltam.manutencao.join('; ')}.</p>}
 </div></details>
 <details><summary><ArrowRight aria-hidden="true" className="p6-bundle-seta size-4 shrink-0 text-blue-600"/>4. Plano e reavaliação</summary><div className="space-y-2 p-2">
 <Field label="Reavaliar em / próximo horário"><TextInput placeholder="Ex.: em 2h; antes se piora" value={dados.fluidosReavaliar||''} onChange={v=>dado('fluidosReavaliar',v)}/></Field>
 <div className="space-y-1 rounded-md border p-2"><b>Plano de revisão</b><p>Reavaliar perfusão, oxigenação, diurese, balanço, peso e eletrólitos após mudanças no aporte ou diurético.</p><button type="button" className={botao} onClick={()=>dado('fluidosPlano',plano.sugestoes.join('\n'))}>Usar sugestão no plano</button></div>
 <Field label="Plano de fluidos e reavaliação · editável"><TextArea compact value={dados.fluidosPlano||''} onChange={v=>dado('fluidosPlano',v)}/></Field>
 </div></details>
 </div></details>
}
