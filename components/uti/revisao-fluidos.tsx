'use client'
import type { LeitoState } from '@/lib/uti'
import { calcularRevisaoFluidos, dadosFluidosComProntuario, dadosParaCalculoFluidos, entradasFluidos, laboratorioFluidos, planoFluidos, somarEntradasFluidos } from '@/lib/revisao-fluidos'
import { Field, Grid, TextInput, TextArea, SelectInput, Alert, Checkbox } from './form'
const causas=['Febre / sudorese','Taquipneia','Perdas gastrointestinais / drenos','Outras perdas','Sem aumento identificado','Não avaliadas']
export function RevisaoFluidos({s,dados,dado,hoje}:{s:LeitoState;dados:Record<string,string>;dado:(k:string,v:string)=>void;hoje:string}){
 const origem=dadosFluidosComProntuario(dados,s)
 const d=dadosParaCalculoFluidos({...origem,fluidosHorasPlano:origem.fluidosHorasPlano??(origem.fluidosHoras||'24')})
 const r=calcularRevisaoFluidos(d,s.peso),lab=laboratorioFluidos(s,hoje),plano=planoFluidos(d,s.peso,lab.alertaRenal),soma=somarEntradasFluidos(dados)
 const ler=(v:string|undefined)=>v?.trim()&&/^\d+(?:[.,]\d+)?$/.test(v.trim())?Number(v.replace(',','.')):NaN
 const limitePeriodo=s.restricaoHidrica&&ler(s.limiteHidrico24h)>0?ler(s.limiteHidrico24h)*ler(d.fluidosHorasPlano)/24:null
 const aporteSimulado=plano.total!==null?plano.total+ler(d.fluidosReposicao):NaN
 const fmt=(n:number)=>n.toLocaleString('pt-BR',{maximumFractionDigits:2})
 const numero=(label:string,key:string)=><Field label={label}><TextInput type="number" min={0} step="any" value={key==='fluidosPesoCalculo'?(d[key]??s.peso??''):(d[key]??'')} onChange={v=>dado(key,v)}/></Field>
 const escolha=(label:string,key:string,options:string[])=><Field label={label}><SelectInput placeholder="Selecionar" value={dados[key]||''} onChange={v=>dado(key,v)} options={options}/></Field>
 const perdas=(dados.fluidosPerdas||'').split('|').filter(Boolean)
 const marcar=(v:string,on:boolean)=>{const exclusivas=['Sem aumento identificado','Não avaliadas'];dado('fluidosPerdas',(on?exclusivas.includes(v)?[v]:[...perdas.filter(x=>!exclusivas.includes(x)),v]:perdas.filter(x=>x!==v)).join('|'))}
 const botao='rounded-md border border-primary/30 bg-background px-3 py-2 text-foreground'
 return <details><summary><span className="p6-bundle-alerta" aria-hidden="true">!</span>Revisão da hidratação</summary><div className="space-y-3 p-2">
 <div className="rounded-md border bg-blue-50 p-2 dark:bg-blue-950/30"><b>Peso do paciente: {s.peso||'—'} kg</b><p>Diurese e período usam os controles registrados até você editar estes campos. Os cálculos são atualizados com o preenchimento.</p>{s.restricaoHidrica&&<p>Restrição registrada: {s.limiteHidrico24h||'—'} mL/24h.</p>}{s.metaBalanco24h&&<p>Meta de balanço registrada: {s.metaBalanco24h} mL/24h.</p>}</div>
 {s.febreSim&&<Alert tone="warning">Febre registrada · temperatura {s.temp||'não informada'}. Rever perdas insensíveis; sem acréscimo automático de soro.</Alert>}
 <div className="space-y-2 rounded-md border bg-background p-2"><b>Controles do período</b>
 <Grid>{numero('Período avaliado [h]','fluidosHoras')}{numero('Diurese [mL]','fluidosDiurese')}</Grid>
 <Checkbox checked={dados.fluidosEntradasModo==='detalhar'} onChange={v=>dado('fluidosEntradasModo',v?'detalhar':'total')}>Detalhar entradas e somar automaticamente</Checkbox>
 {dados.fluidosEntradasModo==='detalhar'?<div className="space-y-2"><Grid>{entradasFluidos.map(([key,label])=><div key={key}>{numero(label+' [mL]',key)}</div>)}</Grid><button type="button" className={botao} onClick={()=>entradasFluidos.forEach(([k])=>{if(!dados[k]?.trim())dado(k,'0')})}>Zerar itens não utilizados</button><p>Total administrado: <b>{soma!==null?fmt(soma)+' mL':'preencher os itens, inclusive zero'}</b>.</p></div>:numero('Entradas totais administradas [mL]','fluidosEntradas')}
 {numero('Outras perdas medidas [mL]','fluidosOutrasPerdas')}
 <p>Somente volumes realmente administrados no período. Não contar duas vezes dieta, diluentes ou soluções EV. Informe zero quando não houver outras perdas.</p>
 {s.ingestaHidrica24h&&<p>Referência do prontuário: ingesta {s.ingestaHidrica24h} mL/24h. Não é somada às entradas acima.</p>}
 <Grid><div className="rounded-md border bg-blue-50 p-2 text-center dark:bg-blue-950/30">Diurese<br/><b>{r.diureseKgHora!==null?fmt(r.diureseKgHora)+' mL/kg/h':'—'}</b></div><div className="rounded-md border p-2 text-center">Balanço medido<br/><b>{r.balanco!==null?fmt(r.balanco)+' mL':'—'}</b></div></Grid>
 <p>O balanço medido exclui perdas insensíveis. Valores ausentes não equivalem a zero.</p>
 <details><summary>Perdas adicionais / insensíveis · {perdas.join(', ')||'selecionar uma ou mais'}</summary><div className="space-y-2 p-2">{Array.from(new Set([...causas,...perdas])).map(c=><Checkbox key={c} checked={perdas.includes(c)} onChange={on=>marcar(c,on)}>{c}</Checkbox>)}<Grid>{numero('Perdas insensíveis estimadas [mL]','fluidosInsensiveis')}<Field label="Método / justificativa da estimativa"><TextInput value={dados.fluidosMetodo||''} onChange={v=>dado('fluidosMetodo',v)}/></Field></Grid></div></details>
 {r.balancoEstimado!==null&&<p>Balanço estimado com perdas insensíveis: <b>{fmt(r.balancoEstimado)} mL</b>, separado do balanço medido.</p>}
 </div>
 <div className="space-y-2 rounded-md border bg-blue-50 p-2 dark:bg-blue-950/30"><b>Avaliação para ajustar fluidos</b>
 <div className="rounded-md border bg-background p-2"><b>Laboratório {lab.data||'sem data registrada'}</b><p>{(['creat','ureia','sodio','potassio','magnesio'] as const).map((k,i)=>['Creatinina','Ureia','Sódio','Potássio','Magnésio'][i]+': '+(lab.values[k]||'—')).join(' · ')}</p>{lab.anterior&&<p>Creatinina anterior: {lab.anterior.values.creat||'—'} · {lab.anterior.date}</p>}{lab.alertaRenal&&<Alert tone="warning">Elevação recente de creatinina: confirmar valores, horários das coletas e critérios de lesão renal aguda.</Alert>}</div>
 <Grid>{escolha('Perfusão','fluidosPerfusao',['Adequada','Comprometida','Não avaliada'])}{escolha('Avaliação de congestão','fluidosCongestao',['Sem sinais identificados','Sinais de congestão','Indeterminada'])}{escolha('Fase hemodinâmica','fluidosFase',['Estabilizado / sem necessidade de expansão','Expansão necessária / DVA em escalada','Indeterminada'])}{escolha('Responsividade a fluidos · teste dinâmico','fluidosResponsividade',['Responsivo','Não responsivo','Não avaliada'])}</Grid>
 <p>Congestão: considerar edema, evolução do peso, oxigenação e ultrassom pulmonar/venoso quando disponível. Responsividade deve ser medida; pressão ou diurese isoladas não bastam.</p>
 {s.dvaSim&&<p><b>Vasoativo registrado:</b> confirmar dose/tendência e necessidade de expansão ao definir a fase hemodinâmica.</p>}
 <Grid>{escolha('Função renal · confirmar avaliação','fluidosRenal',['Sem disfunção identificada','Disfunção renal','Terapia renal substitutiva','Não avaliada'])}{escolha('Eletrólitos · confirmar avaliação','fluidosEletrolitos',['Sem alteração relevante','Alterados','Não avaliados'])}</Grid>
 <details><summary>Complementar avaliação / resposta ao diurético</summary><div className="space-y-2 p-2"><Grid>{escolha('Edema pulmonar / piora respiratória por sobrecarga','fluidosEdemaPulmonar',['Não','Sim','Não avaliado'])}{escolha('Resposta ao diurético no período','fluidosDiureticoResposta',['Não utilizado','Adequada','Insuficiente','Não avaliada'])}</Grid><Field label="Achados clínicos, teste dinâmico e diurético usado"><TextArea compact value={dados.fluidosAvaliacao||''} onChange={v=>dado('fluidosAvaliacao',v)}/></Field></div></details>
 <Alert tone={plano.decisao.tom}><b>{plano.decisao.titulo}</b>{plano.decisao.orientacoes.map((p,i)=><p key={i}>{p}</p>)}</Alert>
 </div>
 <details><summary>Calculadora de manutenção e aportes planejados</summary><div className="space-y-2 p-2">
 <Grid>{numero('Peso de cálculo [kg]','fluidosPesoCalculo')}{numero('Período do planejamento [h]','fluidosHorasPlano')}</Grid>
 <p>O peso registrado já é utilizado. Na obesidade, definir peso ideal. Este planejamento é separado das entradas já administradas acima.</p>
 {plano.referencias.length>0&&<div className="rounded-md border bg-blue-50 p-2 dark:bg-blue-950/30"><b>Referências calculadas pelo peso</b><div className="flex flex-wrap gap-2">{plano.referencias.map(v=><button type="button" key={v.alvo} className={botao} onClick={()=>{dado('fluidosAlvoModo','peso');dado('fluidosAlvoKgDia',String(v.alvo))}}>{v.alvo} mL/kg/dia<br/><b>{fmt(v.volume)} mL no período</b><br/>{fmt(v.mlHora)} mL/h</button>)}</div><p>Escolher uma referência preenche o alvo para simulação, sem alterar a prescrição.</p></div>}
 <p>Manutenção isolada em adultos: referência geral de 25–30 mL/kg/dia; considerar 20–25 em idosos/frágeis ou disfunção renal/cardíaca. Em paciente crítico, definir alvo individual conforme congestão, perfusão e perdas.</p>
 <Checkbox checked={dados.fluidosAlvoModo==='total'} onChange={v=>dado('fluidosAlvoModo',v?'total':'peso')}>Definir alvo total em mL no período, em vez de mL/kg/dia</Checkbox>
 {dados.fluidosAlvoModo==='total'?numero('Alvo total no período [mL]','fluidosAlvoTotal'):numero('Alvo definido [mL/kg/dia]','fluidosAlvoKgDia')}
 <Grid>{numero('Outros aportes já planejados no período [mL]','fluidosAportePlanejado')}{numero('Reposição adicional definida para perdas anormais [mL]','fluidosReposicao')}</Grid>
 <p>Descontar dieta/água, medicações, diluentes e outras infusões que já compõem o alvo. Não somar diurese e perdas insensíveis usuais novamente ao basal. A reposição adicional é só para perdas anormais avaliadas.</p>
 <Checkbox checked={dados.fluidosManutencao==='sim'} onChange={v=>dado('fluidosManutencao',v?'sim':'')}>Confirmo finalidade de manutenção e alvo individual.</Checkbox>
 {escolha('Situação que exige protocolo específico / individualização','fluidosCasoComplexo',['Não','Sim'])}
 {limitePeriodo!==null&&Number.isFinite(aporteSimulado)&&aporteSimulado>limitePeriodo&&<Alert tone="warning">Alvo + reposição adicional ({fmt(aporteSimulado)} mL) supera o limite hídrico registrado, proporcional ao planejamento ({fmt(limitePeriodo)} mL). Rever o alvo e a restrição antes de prescrever.</Alert>}
 {plano.total!==null&&<p>Alvo no período: <b>{fmt(plano.total)} mL</b>.</p>}
 {plano.restante!==null?<div className="rounded-md border border-primary/40 bg-blue-50 p-2 dark:bg-blue-950/30"><b>Restante EV simulado: {fmt(plano.restante)} mL · {fmt(plano.mlHora!)} mL/h</b>{plano.excesso!>0&&<p>Aportes planejados excedem o alvo ajustado em <b>{fmt(plano.excesso!)} mL</b>; revisar os aportes.</p>}{!plano.elegivel&&<p>Simulação aritmética. Há avaliações pendentes ou fatores que exigem individualização; confira as orientações clínicas acima.</p>}<p>Não é expansão volêmica nem prescrição automática.</p></div>:<p>Para calcular: peso e alvo (ou alvo total), período de até 24h, outros aportes e reposição adicional — inclusive zero.</p>}
 </div></details>
 <Field label="Reavaliar em / próximo horário"><TextInput placeholder="Ex.: em 2h; antes se piora" value={dados.fluidosReavaliar||''} onChange={v=>dado('fluidosReavaliar',v)}/></Field>
 <div className="space-y-1 rounded-md border p-2"><b>Plano de revisão</b><p>Reavaliar perfusão, oxigenação, diurese, balanço, peso e eletrólitos após mudanças no aporte ou diurético.</p><button type="button" className={botao} onClick={()=>dado('fluidosPlano',plano.sugestoes.join('\n'))}>Usar sugestão no plano</button></div>
 <Field label="Plano de fluidos e reavaliação · editável"><TextArea compact value={dados.fluidosPlano||''} onChange={v=>dado('fluidosPlano',v)}/></Field>
 </div></details>
}
