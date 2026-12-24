'use client'
import {useId} from 'react'
import './hidratacao-layout.css'
import type {LeitoState} from '@/lib/uti'
import {avaliarHidratacaoIntegradaP6,relatoHidratacaoIntegradaP6,validarCondutaHidricaP6,numeroHidratacaoP6,ajustarRestricaoHidricaPrescritaP6} from '@/lib/hidratacao-integrada-bundle-p6'
import {prepararRevisaoHidricaSimplesP6} from '@/lib/revisao-hidrica-simples-p6'
import {campoCondutaBundle,campoMotivoBundle} from '@/lib/condutas-bundle-p6'
import {criteriosTrs,statusUrgenciaTrs} from '@/lib/revisao-fluidos'
import {Field,TextInput,TextArea,SelectInput,Checkbox} from './form'
import {RevisaoRenalHidratacaoP6} from './revisao-renal-hidratacao-p6'
import {PlanejamentoHidricoP6} from './planejamento-hidrico-p6'
const acoes=['Mantenho a hidratação atual','Ajusto a hidratação','Aumento a hidratação venosa','Reduzo a hidratação venosa','Suspendo a hidratação venosa','Ajusto a oferta hídrica oral / enteral','Mantenho a restrição hídrica','Restrinjo o aporte hídrico','Administro diurético','Realizo teste de responsividade','Programo reavaliação hídrica','Solicito avaliação da nefrologia / TRS','Mantenho acompanhamento do balanço']
const fmt=(v:number|null)=>v===null?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:1})
export function RevisaoFluidos({s,dados,dado,hoje,onPeso,onPrescricao,premium=false}:{premium?:boolean;s:LeitoState;dados:Record<string,string>;dado:(k:string,v:string)=>void;hoje:string;onPeso?:(peso:string)=>void;onPrescricao?:(p:Partial<LeitoState>)=>void;numero?:number;setor?:string}){
 const grupo='p6-revisao-hidrica-'+useId()
 const r=avaliarHidratacaoIntegradaP6(s,prepararRevisaoHidricaSimplesP6(dados),hoje),f=r.d,pr=r.prescricao
 const mudar=(k:string,v:string)=>{dado('fluidosRevisaoSimplificada','sim');dado(k,v)}
 const key=campoCondutaBundle('bundle-hidratacao'),motivoKey=campoMotivoBundle('bundle-hidratacao'),acao=f[key]||''
 const intervencao=/Aumento|Reduzo|Ajusto|diurético|teste de|Suspendo/.test(acao)
 const selecionar=(v:string)=>{mudar(key,v);mudar('fluidosVazaoAntes',pr.vazao===null?'':String(pr.vazao));mudar('fluidosEstadoConduta','Planejada')}
 const numero=(label:string,k:string,base='',max?:number)=><Field label={label} optional><TextInput aria-label={label} type="number" min={0} max={max} step="any" value={f[k]??base} onChange={v=>mudar(k,v)}/></Field>
 const escolha=(label:string,k:string,opcoes:string[],placeholder='Não avaliado')=><Field label={label} optional><SelectInput aria-label={label} value={f[k]||''} placeholder={placeholder} options={opcoes} onChange={v=>mudar(k,v)}/></Field>
 const pendencias=validarCondutaHidricaP6(f,acao),previa=relatoHidratacaoIntegradaP6(s,f,hoje)
 if(Number(s.idade)>0&&Number(s.idade)<18)return <p>Revisão para adultos; utilizar protocolo pediátrico.</p>
 return <section data-bundle-fluxo="hidratacao" className="p6-hidratacao-compacta p6-bundle-etapas-respiro">
 {premium?<>
 <div data-p6-bundle-tratamento-atual className="rounded border p-2 text-xs"><b>Hidratação atual</b>{pr.linhas.length?pr.linhas.map((v,i)=><p key={i}>{v}</p>):<p>Sem hidratação identificada na prescrição.</p>}{pr.vazao!==null&&<p>EV: {fmt(pr.vazao)} mL/h.</p>}{pr.restricao&&<p>Restrição de todas as vias: {fmt(pr.limite24h)} mL/24h.</p>}</div>
 <section data-p6-hidratacao-calculos><PlanejamentoHidricoP6 s={s} dados={f} dado={mudar} onPeso={onPeso} alertaRenal={r.renal.piora}/></section>
 <details name={grupo} className="p6-bundle-etapa"><summary>Avaliação para orientar a oferta</summary><div className="space-y-2 p-2 p6-bundle-espaco-campos"><div className="p6-hidro-linha">{escolha('Estado volêmico','fluidosVolemia',['Hipovolêmico','Euvolêmico','Congesto','Indeterminado'])}{escolha('Perfusão / estabilidade','fluidosPerfusaoClinica',['Adequada e estável','Comprometida / instável'])}</div>{f.fluidosEdemaPulmonar==='Sim'&&<p role="alert">Há edema pulmonar registrado. Reavalie a tolerância a líquidos; o registro pode ser atualizado em “Restrição prescrita e urgências renais”.</p>}<RevisaoRenalHidratacaoP6 renal={r.renal} dados={f} dado={mudar}/>
 <div data-p6-orientacao-hidrica role="status" className="rounded border bg-primary/5 p-2" data-p6-acoes="bloco"><b>Orientação conforme a avaliação</b><p>{r.sugestao.motivo}.</p><p>{r.sugestao.texto}</p><button type="button" className="min-h-10 rounded border px-3 py-2" onClick={()=>{selecionar(r.sugestao.acao);mudar(motivoKey,r.sugestao.motivo)}} data-p6-acao="principal">Aplicar sugestão como planejada</button></div></div></details>

 <details open={statusUrgenciaTrs(f)==='Sim'?true:undefined}><summary>Restrição prescrita e urgências renais (opcional)</summary><div className="space-y-2 p-2 p6-bundle-espaco-campos">{onPrescricao&&<div className="p6-bundle-fila p6-bundle-fila-form p6-bundle-fila-limites" role="region" aria-label="Restrição e limite prescritos" tabIndex={0} data-p6-no-swipe data-p6-rolagem-horizontal><Checkbox checked={!!s.restricaoHidrica} onChange={v=>onPrescricao(ajustarRestricaoHidricaPrescritaP6(s,{restricaoHidrica:v}))}>Restrição hídrica</Checkbox><Field label="Limite de todas as vias (mL/24h)" optional><TextInput type="number" min={0} value={s.limiteHidrico24h||''} onChange={v=>onPrescricao(ajustarRestricaoHidricaPrescritaP6(s,{limiteHidrico24h:v}))}/></Field></div>}{(s.hdSim||f.fluidosRenal==='Terapia renal substitutiva')&&<p>Paciente com terapia renal substitutiva registrada.</p>}<div className="p6-bundle-fila p6-bundle-fila-form p6-bundle-fila-renal" role="region" aria-label="Urgências renais: critérios AEIOU" tabIndex={0} data-p6-no-swipe data-p6-rolagem-horizontal>{escolha('Edema pulmonar atual','fluidosEdemaPulmonar',['Sim','Não'])}{criteriosTrs.map(([k,label])=><div key={k}>{escolha(label,k,['Sim','Não'])}</div>)}</div></div></details>
 {r.tetoEv!==null&&numeroHidratacaoP6(f.fluidosNovaVazao)!>r.tetoEv&&<p role="status">A vazão informada excede o limite calculado pela restrição prescrita. Rever todos os aportes.</p>}
 </>:<div className="space-y-2 rounded border p-2"><b>Peso</b><Field label="Peso (kg)" optional><TextInput aria-label="Peso (kg)" type="number" min={0} step="any" value={f.fluidosPesoCalculo??s.peso??''} onChange={v=>mudar('fluidosPesoCalculo',v)}/></Field></div>}
 <div data-p6-frame="none" className="p6-bundle-seletor-conduta space-y-2 p6-bundle-espaco-campos"><Field label="Conduta hídrica"><SelectInput aria-label="Conduta hídrica" placeholder="Escolher a conduta" value={acao} options={acoes} onChange={selecionar}/></Field>
 {premium&&<>
 <Field label="Motivo da conduta (opcional)" optional><TextArea compact aria-label="Motivo da conduta" value={f[motivoKey]||''} placeholder="Ex.: perdas aumentadas; piora renal com déficit; congestão" onChange={v=>mudar(motivoKey,v)}/></Field>
 {/Aumento|Reduzo|Ajusto a hidratação/.test(acao)&&numero('Nova vazão EV (mL/h, se definida)','fluidosNovaVazao')}
 {acao==='Ajusto a oferta hídrica oral / enteral'&&numero('Volume adicional oral / enteral (mL, se definido)','fluidosReposicao')}
 {acao==='Administro diurético'&&<div className="p6-hidro-linha"><Field label="Diurético (se definido)" optional><TextInput value={f.fluidosDiureticoNome||''} onChange={v=>mudar('fluidosDiureticoNome',v)}/></Field><Field label="Dose (se definida)" optional><TextInput value={f.fluidosDiureticoDose||''} onChange={v=>mudar('fluidosDiureticoDose',v)}/></Field>{escolha('Via do diurético','fluidosDiureticoVia',['EV','VO','SNG/SNE'])}</div>}
 </>}
 <div className="p6-hidro-linha"><Field label={premium?"Meta de BH (mL) — 0 = neutro":"Meta de BH do dia (mL) — 0 = neutro"} optional><TextInput aria-label="Meta de BH (mL)" value={f.fluidosMetaBalanco||''} placeholder="0, -500 ou +500" onChange={v=>{if(/^[+-]?\d*(?:[.,]\d*)?$/.test(v)){mudar('fluidosMetaBalanco',v);if(!premium){mudar('fluidosHorasPlano','24');mudar('fluidosMetaTipo','medido')}}}}/></Field>{premium&&<>{numero('Período da meta (h)','fluidosHorasPlano','24',24)}<Field label="Tipo de balanço da meta" optional><SelectInput aria-label="Tipo de balanço da meta" value={f.fluidosMetaTipo||'medido'} options={[{value:'medido',label:'Medido'},{value:'estimado',label:'Incluindo perdas estimadas'}]} onChange={v=>mudar('fluidosMetaTipo',v)}/></Field></>}</div>
 {premium&&intervencao&&<details><summary>Execução e reavaliação (opcional)</summary><div className="space-y-2 p-2 p6-bundle-espaco-campos">{escolha('Situação da intervenção','fluidosEstadoConduta',['Planejada','Realizada','Não realizada'],'Planejada')}{f.fluidosEstadoConduta==='Não realizada'&&<Field label="Motivo de não realização" optional><TextArea compact value={f.fluidosImpedimento||''} onChange={v=>mudar('fluidosImpedimento',v)}/></Field>}{acao==='Realizo teste de responsividade'&&<><Field label="Teste utilizado (se definido)" optional><TextInput value={f.fluidosTeste||''} onChange={v=>mudar('fluidosTeste',v)}/></Field>{escolha('Resposta ao teste','fluidosResponsividade',['Responsivo','Não responsivo','Não avaliada'])}</>}<Field label="Reavaliar em (opcional)" optional><TextInput value={f.fluidosReavaliar||''} onChange={v=>mudar('fluidosReavaliar',v)}/></Field></div></details>}
 <output data-p6-hidratacao-previa aria-live="polite" className="block rounded border bg-primary/5 p-2"><b>Texto no bundle</b><p>{previa.join('. ')||'Escolha a conduta para aparecer no bundle.'}</p></output>
 {premium&&acao&&pendencias.length>0&&<p className="text-xs">Você pode detalhar: {pendencias.join('; ')}. A conduta permanece no bundle. Sem confirmação de execução, aparece como planejada.</p>}
 </div>
 </section>
}

