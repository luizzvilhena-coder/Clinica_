'use client'
import { CircleAlert } from 'lucide-react'
import type { LeitoState } from '@/lib/uti'
import { calcularRevisaoFluidos, dadosFluidosComProntuario, laboratorioFluidos, planoFluidos } from '@/lib/revisao-fluidos'
import { Field, Grid, TextInput, TextArea, SelectInput, Alert, Checkbox } from './form'
const causas=['Febre / sudorese','Taquipneia','Perdas gastrointestinais / drenos','Outras perdas','Sem aumento identificado','Não avaliadas']
export function RevisaoFluidos({s,dados,dado,hoje}:{s:LeitoState;dados:Record<string,string>;dado:(k:string,v:string)=>void;hoje:string}){
 const d=dadosFluidosComProntuario(dados,s),r=calcularRevisaoFluidos(d,s.peso),lab=laboratorioFluidos(s,hoje),plano=planoFluidos(d,s.peso,lab.alertaRenal)
 const fmt=(n:number)=>n.toLocaleString('pt-BR',{maximumFractionDigits:2})
 const numero=(label:string,key:string)=><Field label={label}><TextInput type="number" min={0} step="any" value={key==='fluidosPesoCalculo'?(d[key]??s.peso??''):(d[key]??'')} onChange={v=>dado(key,v)}/></Field>
 const escolha=(label:string,key:string,options:string[])=><Field label={label}><SelectInput placeholder="Selecionar" value={dados[key]||''} onChange={v=>dado(key,v)} options={options}/></Field>
 const perdas=(dados.fluidosPerdas||'').split('|').filter(Boolean)
 const marcar=(v:string,on:boolean)=>{const exclusivas=['Sem aumento identificado','Não avaliadas'];dado('fluidosPerdas',(on?exclusivas.includes(v)?[v]:[...perdas.filter(x=>!exclusivas.includes(x)),v]:perdas.filter(x=>x!==v)).join('|'))}
 return <details><summary><CircleAlert aria-hidden="true" className="p6-bundle-alerta size-4 shrink-0"/>Revisão da hidratação</summary><div className="space-y-2 p-2">
 <p>Peso registrado: {s.peso||'—'} kg · ingesta 24h: {s.ingestaHidrica24h||'—'} mL · BH registrado: {s.balanco||'—'} mL.</p>
 <p>Diurese e período abaixo usam os registros do suporte intensivo até você editar estes campos. Entradas e perdas devem corresponder ao mesmo período.</p>
 {s.febreSim&&<Alert tone="warning">Febre registrada · temperatura {s.temp||'não informada'}. Rever perdas insensíveis e evolução clínica.</Alert>}
 <Grid>{numero('Período avaliado [h]','fluidosHoras')}{numero('Diurese [mL]','fluidosDiurese')}{numero('Entradas totais administradas [mL]','fluidosEntradas')}{numero('Outras perdas medidas [mL]','fluidosOutrasPerdas')}</Grid>
 <p>Entradas: incluir água/dieta, soluções EV, medicações, nutrição parenteral e hemocomponentes. Informe zero quando não houver outras perdas.</p>
 {r.diureseKgHora!==null&&<p>Diurese: <b>{fmt(r.diureseKgHora)} mL/kg/h</b></p>}
 {r.balanco!==null&&<p>Balanço medido: <b>{fmt(r.balanco)} mL</b> · exclui perdas insensíveis.</p>}
 <details><summary>Perdas adicionais / insensíveis · {perdas.join(', ')||'selecionar uma ou mais'}</summary><div className="space-y-1 p-2">{Array.from(new Set([...causas,...perdas])).map(c=><Checkbox key={c} checked={perdas.includes(c)} onChange={on=>marcar(c,on)}>{c}</Checkbox>)}</div></details>
 <Grid>{numero('Perdas insensíveis estimadas [mL]','fluidosInsensiveis')}<Field label="Método / justificativa da estimativa"><TextInput value={dados.fluidosMetodo||''} onChange={v=>dado('fluidosMetodo',v)}/></Field></Grid>
 {r.balancoEstimado!==null&&<p>Balanço estimado com perdas insensíveis: <b>{fmt(r.balancoEstimado)} mL</b>, separado do balanço medido.</p>}
 <div className="rounded-md border p-2"><b>Laboratório {lab.data||'sem data registrada'}</b><p>{(['creat','ureia','sodio','potassio','magnesio'] as const).map((k,i)=>['Creatinina','Ureia','Sódio','Potássio','Magnésio'][i]+': '+(lab.values[k]||'—')).join(' · ')}</p>{lab.anterior&&<p>Creatinina anterior: {lab.anterior.values.creat||'—'} · {lab.anterior.date}</p>}{lab.alertaRenal&&<Alert tone="warning">Elevação recente de creatinina: confirmar valores, horários das coletas e critérios de lesão renal aguda; não definir volume apenas por esse achado.</Alert>}</div>
 <Grid>{escolha('Perfusão','fluidosPerfusao',['Adequada','Comprometida','Não avaliada'])}{escolha('Avaliação de congestão','fluidosCongestao',['Sem sinais identificados','Sinais de congestão','Indeterminada'])}{escolha('Função renal · confirmar avaliação','fluidosRenal',['Sem disfunção identificada','Disfunção renal','Terapia renal substitutiva','Não avaliada'])}{escolha('Eletrólitos · confirmar avaliação','fluidosEletrolitos',['Sem alteração relevante','Alterados','Não avaliados'])}</Grid>
 <Field label="Complemento da avaliação clínica"><TextArea compact value={dados.fluidosAvaliacao||''} onChange={v=>dado('fluidosAvaliacao',v)}/></Field>
 <details><summary>Calculadora de manutenção e aportes planejados</summary><div className="space-y-2 p-2">
 <Checkbox checked={dados.fluidosManutencao==='sim'} onChange={v=>dado('fluidosManutencao',v?'sim':'')}>Cálculo de manutenção em adulto; alvo individual definido, sem usar esta fórmula como expansão.</Checkbox>
 {escolha('Situação que exige protocolo específico / individualização','fluidosCasoComplexo',['Não','Sim'])}
 <p>Marcar “Sim” em choque/DVA, queimaduras, neurocrítico, disfunção renal/cardíaca/hepática importante ou distúrbio complexo de água/eletrólitos. Não extrapolar manutenção geral para essas situações.</p>
 <Grid>{numero('Peso de cálculo [kg]','fluidosPesoCalculo')}{numero('Alvo definido [mL/kg/dia]','fluidosAlvoKgDia')}{numero('Outros aportes já planejados no período [mL]','fluidosAportePlanejado')}{numero('Reposição adicional definida para perdas anormais [mL]','fluidosReposicao')}</Grid>
 <p>Referência geral para manutenção isolada: 25–30 mL/kg/dia; em idosos/frágeis ou disfunção renal/cardíaca, frequentemente 20–25, com avaliação individual. Na obesidade, definir peso ideal. Não somar diurese e perdas insensíveis usuais novamente ao volume basal. Esta referência não define o alvo de um paciente crítico.</p>
 {plano.restante!==null?<p>Total basal no período: <b>{fmt(plano.total!)} mL</b> · restante EV de referência: <b>{fmt(plano.restante)} mL ({fmt(plano.mlHora!)} mL/h)</b>.</p>:<p>Para converter: confirmar manutenção, perfusão adequada, ausência de congestão/disfunção relevante ou situação complexa, peso/alvo, período de até 24h e os dois aportes (inclusive zero). Oligúria ou alerta renal exige reavaliação individual.</p>}
 </div></details>
 <div className="space-y-1 rounded-md border p-2"><b>Sugestão de revisão e reavaliação</b>{plano.sugestoes.map((p,i)=><p key={i}>{p}</p>)}<button type="button" className="rounded border px-3 py-2" onClick={()=>dado('fluidosPlano',plano.sugestoes.join('\n'))}>Usar sugestão no plano</button></div>
 <Field label="Plano de fluidos e reavaliação · editável"><TextArea compact value={dados.fluidosPlano||''} onChange={v=>dado('fluidosPlano',v)}/></Field>
 </div></details>
}
