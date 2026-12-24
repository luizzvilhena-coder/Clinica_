'use client'
import {useId} from 'react'
import type {LeitoState} from '@/lib/uti'
import {entradasFluidos} from '@/lib/revisao-fluidos'
import {planejamentoHidricoP6,perfisHidricosP6} from '@/lib/planejamento-hidrico-p6'
import {Field,TextInput,SelectInput,Checkbox} from './form'
import {CalculadoraInsensiveis} from './calculadora-insensiveis'

const fmt=(v:number|null)=>v===null?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:1})
export function PlanejamentoHidricoP6({s,dados,dado,onPeso,alertaRenal=false}:{s:LeitoState;dados:Record<string,string>;dado:(k:string,v:string)=>void;onPeso?:(peso:string)=>void;alertaRenal?:boolean}){
 const grupo='p6-etapas-hidricas-'+useId()
 const r=planejamentoHidricoP6(dados,s.peso)
 const numero=(label:string,k:string,base='',max?:number)=><Field label={label} optional><TextInput aria-label={label} type="number" min={0} max={max} step="any" value={dados[k]??base} onChange={v=>dado(k,v)}/></Field>
 const perfil=(v:string)=>{dado('fluidosPerfil',v);dado('fluidosAlvoKgDia',!v||v==='Individualizado'?'':v==='Adulto jovem / sem fragilidade'?'25':'20')}
 return <div data-p6-planejamento-hidrico className="p6-bundle-etapas-respiro">
 <details name={grupo} className="p6-bundle-etapa"><summary>1. Peso, perfil e manutenção basal</summary><div className="space-y-2 p-2 p6-bundle-espaco-campos">
 <div className="p6-hidro-linha"><Field label="Peso para cálculo (kg)" optional><TextInput aria-label="Peso para cálculo (kg)" type="number" min={0} step="any" value={dados.fluidosPesoCalculo??s.peso??''} onChange={v=>dado('fluidosPesoCalculo',v)}/></Field><Field label="Perfil do paciente" optional><SelectInput aria-label="Perfil do paciente" placeholder="Selecionar perfil" value={dados.fluidosPerfil||''} options={perfisHidricosP6} onChange={perfil}/></Field></div>
 <output aria-live="polite" className="block rounded border bg-primary/5 p-2">{r.faixa?<><b>Referência basal: {r.min}–{r.max} mL/kg/dia = {fmt(r.faixa[0])}–{fmt(r.faixa[1])} mL/24h</b><p>Inclui todas as vias e as perdas insensíveis basais. Não somar a perda basal outra vez.</p></>:<p>Informe peso e perfil para calcular a referência basal.</p>}</output>
 <details><summary>Sobre a referência de manutenção</summary><p>{r.estrategia}</p>{(r.individualizar||alertaRenal)&&<p>Individualizar pela perfusão, função renal, eletrólitos e perdas; não é indicação automática de soro ou diurético.</p>}</details>
 </div></details>
 <details name={grupo} className="p6-bundle-etapa"><summary>2. Entradas, saídas e balanço realizado</summary><div className="space-y-2 p-2 p6-bundle-espaco-campos">
 <div className="p6-hidro-linha p6-hidro-controles">
 {dados.fluidosEntradasModo==='detalhar'?<Field label="Entradas totais (mL)" optional><output className="p6-hidro-total">{fmt(r.entradas)}</output></Field>:numero('Entradas totais (mL)','fluidosEntradas')}
 {numero('Diurese (mL)','fluidosDiurese')}{numero('Outras perdas (mL)','fluidosOutrasPerdas')}{numero('Período dos controles (h)','fluidosHoras','',168)}
 </div>
 <div className="p6-bundle-acao-direita"><Checkbox checked={dados.fluidosEntradasModo==='detalhar'} onChange={v=>dado('fluidosEntradasModo',v?'detalhar':'total')}>Detalhar entradas e somar automaticamente</Checkbox></div>
 {dados.fluidosEntradasModo==='detalhar'&&<><div className="p6-bundle-fila p6-bundle-fila-form" role="region" aria-label="Entradas detalhadas" tabIndex={0} data-p6-no-swipe data-p6-rolagem-horizontal>{entradasFluidos.map(([k,label])=><div key={k}>{numero(label+' (mL)',k)}</div>)}</div><button type="button" className="rounded border px-3 py-2" onClick={()=>entradasFluidos.forEach(([k])=>{if(!dados[k]?.trim())dado(k,'0')})} data-p6-acao="secundaria">Zerar entradas não utilizadas</button></>}
 <p className="text-xs">O período vale para todas as entradas e perdas. Inclua todas as vias, medicações e diluentes; informe 0 nas perdas ausentes.</p>
 <output aria-live="polite" className="block rounded border bg-primary/5 p-2"><p>Entradas: <b>{fmt(r.entradas)} mL</b> · saídas medidas: <b>{fmt(r.perdasMedidas)} mL</b>.</p><p>BH medido calculado: <b>{fmt(r.controles.balanco)} mL</b> · diurese: <b>{fmt(r.controles.diureseKgHora)} mL/kg/h</b>.</p>{r.divergencia&&<p>O balanço informado difere do calculado. Conferir entradas, saídas e período.</p>}{r.controles.balanco===null&&<p>Complete entradas, diurese, outras perdas e período para calcular.</p>}</output>
 </div></details>
 <details name={grupo} className="p6-bundle-etapa"><summary>3. Febre e perdas estimadas</summary><div className="space-y-2 p-2 p6-bundle-espaco-campos"><CalculadoraInsensiveis simplificada dados={dados} peso={dados.fluidosPesoCalculo??s.peso} temperatura={s.temp} dado={(k,v)=>{dado(k,v);if(k.startsWith('pi'))dado('fluidosInsensiveisModo','calculado')}}/>
 <output aria-live="polite" className="block rounded border bg-primary/5 p-2"><p>Saídas medidas + perdas estimadas: <b>{fmt(r.perdasTotais)} mL</b> · BH incluindo estimativas: <b>{fmt(r.estimado)} mL</b>.</p></output>
 </div></details>
 <details name={grupo} className="p6-bundle-etapa"><summary>4. Meta de balanço e oferta planejada</summary><div className="space-y-2 p-2 p6-bundle-espaco-campos">
 <p>Meta definida na conduta: <b>{r.meta===null?'não informada':r.meta===0?'neutro':fmt(r.meta)+' mL'}</b> em {r.h||'—'} h ({r.tipoMeta==='estimado'?'incluindo perdas estimadas':'balanço medido'}).</p>
 <div className="p6-hidro-linha"><Field label="Como calcular a oferta planejada"><SelectInput aria-label="Como calcular a oferta planejada" value={dados.fluidosPlanejamentoModo||'manutencao'} options={[{value:'manutencao',label:'Manutenção por peso + reposições adicionais'},{value:'meta',label:'Saídas previstas + meta de balanço'}]} onChange={v=>dado('fluidosPlanejamentoModo',v)}/></Field>{!r.porMeta&&<>{dados.fluidosPerfil==='Individualizado'&&numero('Referência individualizada (mL/kg/dia)','fluidosAlvoKgDia','',100)}{numero('Reposição adicional (mL)','fluidosReposicao','0')}</>}{numero('Outros aportes planejados (mL)','fluidosAportePlanejado')}</div>
 {r.porMeta?<><div className="p6-hidro-linha">{numero('Saídas medidas previstas (mL)','fluidosSaidasPrevistas')}{r.tipoMeta==='estimado'&&numero('Perdas não medidas previstas (mL)','fluidosInsensiveisPrevistas')}</div><button type="button" className="rounded border px-3 py-2" disabled={r.perdasMedidas===null||!r.h||!Number(dados.fluidosHoras)} onClick={()=>{const fator=r.h!/Number(dados.fluidosHoras);dado('fluidosSaidasPrevistas',String(r.perdasMedidas!*fator));if(r.pi.total!==null)dado('fluidosInsensiveisPrevistas',String(r.pi.total*fator))}} data-p6-acao="secundaria">Usar o mesmo padrão de perdas do período avaliado</button><p className="text-xs">Confirme a previsão: a diurese pode mudar. Pela meta, não se soma manutenção basal novamente. {r.tipoMeta==='estimado'?'Somam-se as perdas não medidas previstas.':'A meta de BH medido não inclui perdas insensíveis.'}</p></>:<div className="p6-bundle-acao-direita"><Checkbox checked={dados.fluidosProjetarExtras==='sim'} onChange={v=>dado('fluidosProjetarExtras',v?'sim':'nao')}>Projetar o mesmo padrão de febre/sudorese para o planejamento</Checkbox></div>}
 <details><summary>Como contar os aportes e a reposição</summary><p>Nos outros aportes, conte dieta/água, sedativos, glicose e diluições uma única vez. A reposição adicional não inclui a febre/sudorese projetadas abaixo. O complemento é o volume que ainda falta.</p></details>
 {!r.porMeta&&dados.piFebre==='sim'&&<p role="status">Adicional de febre calculado na etapa 3: <b>{fmt(r.pi.febre)} mL</b>. {r.pi.febre===null?'Complete temperatura, duração e fator da febre.':dados.fluidosProjetarExtras==='sim'?'O padrão foi projetado para o período do planejamento.':'Para incluí-lo na oferta futura, confirme “Projetar o mesmo padrão de febre/sudorese para o planejamento”.'}</p>}
 <output aria-live="polite" className="block rounded border bg-primary/5 p-2"><p>Manutenção basal no planejamento: <b>{fmt(r.basal)} mL</b>.</p><p>Extras projetados de febre/sudorese: <b>{fmt(r.extrasPlano)} mL</b>.</p><p>{r.porMeta?'Oferta total simulada pela meta de balanço:':'Oferta total simulada, com reposição adicional:'} <b>{fmt(r.total)} mL</b>.</p><p>Descontando os outros aportes: complemento <b>{fmt(r.restante)} mL</b> · <b>{fmt(r.mlHora)} mL/h</b>.</p>{r.excesso!==null&&r.excesso>0&&<p>Os outros aportes excedem a simulação em {fmt(r.excesso)} mL.</p>}<p className="text-xs">Simulação sujeita à avaliação médica; não é bolus nem volume automaticamente prescrito. O modo por meta exige previsão de perdas e meta numérica.</p></output>
 </div></details>
 </div>
}

