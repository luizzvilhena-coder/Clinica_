'use client'
import type { LeitoState } from '@/lib/uti'
import { calcularRevisaoFluidos } from '@/lib/revisao-fluidos'
import { Field, Grid, TextInput, TextArea, SelectInput, Alert } from './form'
export function RevisaoFluidos({s,dados,dado}:{s:LeitoState;dados:Record<string,string>;dado:(k:string,v:string)=>void}){
 const r=calcularRevisaoFluidos(dados,s.peso),x=s.p6Integracoes||{}
 const fmt=(n:number)=>n.toLocaleString('pt-BR',{maximumFractionDigits:2})
 const numero=(label:string,key:string)=><Field label={label}><TextInput type="number" min={0} step="any" value={dados[key]??''} onChange={v=>dado(key,v)}/></Field>
 return <details><summary>Revisão de fluidos e perdas insensíveis</summary><div className="space-y-2 p-2">
 <p>Referências do prontuário: peso {s.peso||'—'} kg · ingesta em 24h {s.ingestaHidrica24h||'—'} mL · diurese {x.diureseMl||'—'} mL em {x.diureseHoras||'—'} h · BH registrado {s.balanco||'—'} mL. Confira o período antes de comparar.</p>
 {s.febreSim&&<Alert tone="warning">Febre registrada · temperatura {s.temp||'não informada'}. Revisar perdas insensíveis, aporte e evolução clínica; não implica expansão automática.</Alert>}
 <Grid>{numero('Período avaliado [h]','fluidosHoras')}{numero('Entradas totais administradas no período [mL]','fluidosEntradas')}{numero('Diurese no mesmo período [mL]','fluidosDiurese')}{numero('Outras perdas medidas no período [mL]','fluidosOutrasPerdas')}</Grid>
 <p>Somar dieta/água, soluções EV, medicações, nutrição parenteral e hemocomponentes nas entradas; não usar apenas o volume de soro prescrito. Zero deve ser preenchido explicitamente quando uma perda estiver ausente.</p>
 {r.diureseKgHora!==null&&<p>Diurese: <b>{fmt(r.diureseKgHora)} mL/kg/h</b></p>}
 {r.diureseKgHora!==null&&r.diureseKgHora<.5&&<Alert tone="warning">Diurese abaixo de 0,5 mL/kg/h neste período: conferir aferição, obstrução, perfusão, função renal e congestão. O dado isolado não define reposição.</Alert>}
 {r.balanco!==null&&<p>Balanço das entradas e perdas medidas: <b>{fmt(r.balanco)} mL</b> · exclui perdas insensíveis.</p>}
 <Grid><Field label="Perdas adicionais / insensíveis"><SelectInput value={dados.fluidosPerdas||''} onChange={v=>dado('fluidosPerdas',v)} placeholder="Selecionar" options={['Sem aumento identificado','Febre / sudorese','Taquipneia','Perdas gastrointestinais / drenos','Múltiplas causas','Não avaliadas']}/></Field>{numero('Perdas insensíveis estimadas no mesmo período [mL] · opcional','fluidosInsensiveis')}<Field label="Método / justificativa da estimativa"><TextInput value={dados.fluidosMetodo||''} onChange={v=>dado('fluidosMetodo',v)}/></Field><Field label="Avaliação de congestão"><SelectInput value={dados.fluidosCongestao||''} onChange={v=>dado('fluidosCongestao',v)} placeholder="Selecionar" options={['Sem sinais identificados','Sinais de congestão','Indeterminada']}/></Field></Grid>
 {r.balancoEstimado!==null&&<p>Balanço estimado incluindo perdas insensíveis: <b>{fmt(r.balancoEstimado)} mL</b>. Estimativa clínica, separada do balanço medido.</p>}
 <Field label="Perfusão, função renal, eletrólitos e avaliação clínica"><TextArea compact value={dados.fluidosAvaliacao||''} onChange={v=>dado('fluidosAvaliacao',v)}/></Field>
 <Field label="Plano de fluidos e reavaliação"><TextArea compact value={dados.fluidosPlano||''} onChange={v=>dado('fluidosPlano',v)}/></Field>
 <p>Não se calcula acréscimo fixo de soro pela febre. Registrar a estimativa e decidir o plano conforme perdas, perfusão, congestão e restrições do paciente.</p>
 </div></details>
}
