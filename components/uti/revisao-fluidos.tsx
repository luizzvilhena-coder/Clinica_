'use client'
import {RevisaoRenalHidratacaoP6} from './revisao-renal-hidratacao-p6'
import {FotoSinaisVitaisResumo} from './foto-sinais-vitais-resumo'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {avaliarHidratacaoIntegradaP6,validarCondutaHidricaP6,numeroHidratacaoP6,ajustarRestricaoHidricaPrescritaP6} from '@/lib/hidratacao-integrada-bundle-p6'
import {campoCondutaBundle,campoMotivoBundle} from '@/lib/condutas-bundle-p6'
import {motivosCondutaBundleP6} from '@/lib/motivos-conduta-bundle-p6'
import {Field,Grid,TextInput,TextArea,SelectInput,Checkbox} from './form'
import {MotivoCondutaBundle} from './motivo-conduta-bundle'
import {PlanejamentoHidricoP6} from './planejamento-hidrico-p6'
import {RevisaoFluidosAvancada} from './revisao-fluidos-avancada'
const acoes=['Mantenho a hidratação atual','Mantenho a restrição hídrica','Ajusto a hidratação','Ajusto a oferta hídrica oral / enteral','Aumento a hidratação venosa','Reduzo a hidratação venosa','Restrinjo o aporte hídrico','Suspendo a hidratação venosa','Realizo teste de responsividade','Administro diurético','Programo reavaliação hídrica','Solicito avaliação da nefrologia / TRS','Mantenho acompanhamento do balanço']
const fmt=(v:number|null)=>v===null?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:2})
export function RevisaoFluidos({s,dados,dado,hoje,onPeso,onPrescricao,numero=1,setor='UTI'}:{s:LeitoState;dados:Record<string,string>;dado:(k:string,v:string)=>void;hoje:string;onPeso?:(peso:string)=>void;onPrescricao?:(p:Partial<LeitoState>)=>void;numero?:number;setor?:string}){
 const [avancado,setAvancado]=useState(false),r=avaliarHidratacaoIntegradaP6(s,dados,hoje),f=r.d,pr=r.prescricao
 const key=campoCondutaBundle('bundle-hidratacao'),acao=dados[key]||'',mudaVazao=/Aumento|Reduzo|Ajusto a hidratação/.test(acao)
 const n=(label:string,k:string,base=f[k]||'')=><Field label={label}><TextInput aria-label={label} type="number" min={0} step="any" value={dados[k]??base} onChange={v=>dado(k,v)}/></Field>
 const escolha=(label:string,k:string,opcoes:string[])=><Field label={label}><SelectInput aria-label={label} placeholder="Selecionar" value={dados[k]||''} options={opcoes} onChange={v=>dado(k,v)}/></Field>
 const selecionar=(v:string)=>{dado(key,v);dado('fluidosVazaoAntes',pr.vazao===null?'':String(pr.vazao));dado('fluidosEstadoConduta','');dado('fluidosNovaVazao','')}
 const faltam=validarCondutaHidricaP6(dados,acao),motivos=motivosCondutaBundleP6(s,'bundle-hidratacao',dados,acao)
 if(Number(s.idade)>0&&Number(s.idade)<18)return <p>Revisão para adultos; utilizar protocolo pediátrico.</p>
 return <section data-bundle-fluxo="hidratacao" className="space-y-3">
 <div data-p6-bundle-tratamento-atual className="space-y-1 rounded border bg-card p-2 text-xs"><b>Prescrição e limite hídrico atuais</b>
 {pr.linhas.length?pr.linhas.map((v,i)=><p key={i}>{v}</p>):<p>{s.confirmacoes?.hidro?'Sem hidratação prescrita':'Hidratação não identificada na prescrição'}</p>}
 {pr.vazao!==null&&<p>EV: <b>{fmt(pr.vazao)} mL/h</b> · referência prescrita <b>{fmt(pr.volume24h)} mL/24h</b></p>}
 {pr.restricao&&<p className="font-semibold">Restrição hídrica: {pr.limite24h!==null?fmt(pr.limite24h)+' mL/24h em todas as vias':pr.conflitoLimite?'limites divergentes — conferir a prescrição':'informar limite em mL/24h'}</p>}
 {r.excede&&<p role="status">O aporte EV prescrito isoladamente supera o limite hídrico informado.</p>}
 {onPrescricao&&<details><summary>Ajustar restrição hídrica</summary><div className="space-y-1 p-2"><Checkbox checked={!!s.restricaoHidrica} onChange={v=>onPrescricao(ajustarRestricaoHidricaPrescritaP6(s,{restricaoHidrica:v}))}>Restrição hídrica</Checkbox><Field label="Limite de todas as vias (mL/24h)"><TextInput aria-label="Limite hídrico de todas as vias" type="number" min={0} value={s.limiteHidrico24h||''} onChange={v=>onPrescricao(ajustarRestricaoHidricaPrescritaP6(s,{limiteHidrico24h:v}))}/></Field></div></details>}
 </div>
 <div className="rounded border p-2 text-xs"><b>Controles e função renal</b><FotoSinaisVitaisResumo s={s} numero={numero} setor={setor}/>{s.hdSim&&<p>Em terapia renal substitutiva{s.hdTxt?' · '+s.hdTxt:''}.</p>}<p>Ureia {r.lab.values.ureia||'—'}{r.lab.datas.ureia?' ('+r.lab.datas.ureia.split('-').reverse().join('/')+')':''} · creatinina {r.lab.values.creat||'—'}{r.lab.datas.creat?' ('+r.lab.datas.creat.split('-').reverse().join('/')+')':''}</p><p>Na {r.lab.values.sodio||'—'} · K {r.lab.values.potassio||'—'} · Mg {r.lab.values.magnesio||'—'}</p>{r.lab.anterior&&<p>Creatinina anterior {r.lab.anterior.values.creat||'—'} · {r.lab.anterior.date.split('-').reverse().join('/')}</p>}{r.lab.alertaRenal&&<p className="font-semibold">Piora recente da creatinina: individualizar o ajuste e rever a resposta clínica.</p>}</div>
 <PlanejamentoHidricoP6 s={s} dados={f} dado={dado} onPeso={onPeso} alertaRenal={r.renal.piora}/>
 <Grid>{escolha('Perfusão','fluidosPerfusao',['Adequada','Comprometida','Não avaliada'])}{escolha('Congestão','fluidosCongestao',['Sem sinais identificados','Sinais de congestão','Indeterminada'])}{escolha('Fase hemodinâmica','fluidosFase',['Estabilizado / sem necessidade de expansão','Expansão necessária / DVA em escalada','Indeterminada'])}</Grid>
 <RevisaoRenalHidratacaoP6 renal={r.renal} dados={f} dado={dado}/>
 <Checkbox checked={dados.fluidosPosOperatorio==='sim'} onChange={v=>dado('fluidosPosOperatorio',v?'sim':'')}>Pós-operatório: considerar retenção / redistribuição e perdas por drenos</Checkbox>
 <div className="space-y-1 rounded border border-primary/30 bg-primary/5 p-2"><b>Sugestão para a revisão</b><p>{r.sugestao.acao}: {r.sugestao.motivo}.</p><p className="text-xs">{r.sugestao.texto}</p><button type="button" className="rounded border px-3 py-2" onClick={()=>{selecionar(r.sugestao.acao);dado(campoMotivoBundle('bundle-hidratacao'),r.sugestao.motivo);dado('fluidosEstadoConduta','Planejada')}}>Usar como conduta planejada</button></div>
 <Field label="Conduta hídrica"><SelectInput aria-label="Conduta hídrica" placeholder="Selecionar conduta" value={acao} options={acoes} onChange={selecionar}/></Field>
 {acao&&<><MotivoCondutaBundle s={s} id="bundle-hidratacao" dados={dados} acao={acao} onChange={p=>Object.entries(p).forEach(([k,v])=>dado(k,v))}/>
 {mudaVazao&&<Grid>{n('Nova vazão EV definida (mL/h)','fluidosNovaVazao')}{n('Outros aportes planejados no período (mL)','fluidosAportePlanejado')}</Grid>}
 {mudaVazao&&r.tetoEv!==null&&<p className="text-xs">Com os outros aportes informados, vazão EV máxima compatível com a restrição: {fmt(r.tetoEv)} mL/h.{numeroHidratacaoP6(dados.fluidosNovaVazao)!>r.tetoEv?' A vazão definida excede esse teto; rever limite e oferta total.':''}</p>}
 {acao==='Realizo teste de responsividade'&&<><Field label="Teste utilizado"><SelectInput aria-label="Teste de responsividade utilizado" value={dados.fluidosTeste||''} options={['Elevação passiva de pernas com medida de débito / volume sistólico','Teste dinâmico com monitorização hemodinâmica','Outro teste individualizado']} onChange={v=>dado('fluidosTeste',v)}/></Field>{escolha('Resposta observada','fluidosResponsividade',['Responsivo','Não responsivo','Não avaliada'])}</>}
 {acao==='Ajusto a oferta hídrica oral / enteral'&&n('Volume adicional oral / enteral no planejamento (mL)','fluidosReposicao')}
 {acao==='Administro diurético'&&<><Grid><Field label="Diurético definido"><TextInput aria-label="Diurético definido" placeholder="Ex.: furosemida" value={dados.fluidosDiureticoNome||''} onChange={v=>dado('fluidosDiureticoNome',v)}/></Field><Field label="Dose definida"><TextInput aria-label="Dose de diurético definida" placeholder="Dose e unidade" value={dados.fluidosDiureticoDose||''} onChange={v=>dado('fluidosDiureticoDose',v)}/></Field>{escolha('Via do diurético','fluidosDiureticoVia',['EV','VO','SNG/SNE'])}</Grid>{escolha('Resposta ao diurético','fluidosDiureticoResposta',['Adequada','Insuficiente','Não avaliada'])}</>}
 {/Aumento|Reduzo|Ajusto a hidratação|oferta hídrica|diurético|teste de|reposição|Suspendo/.test(acao)&&escolha('Situação da intervenção','fluidosEstadoConduta',['Planejada','Realizada','Não realizada'])}{dados.fluidosEstadoConduta==='Não realizada'&&<Field label="Por que não foi realizada?"><TextArea compact value={dados.fluidosImpedimento||''} onChange={v=>dado('fluidosImpedimento',v)}/></Field>}
 {faltam.length>0&&<p role="status" className="text-xs">Completar para concluir: {faltam.join('; ')}.</p>}{!motivos.length&&<p className="text-xs">A conduta aguarda justificativa.</p>}
 <Field label="Reavaliar em / resposta clínica"><TextInput value={dados.fluidosReavaliar||''} onChange={v=>dado('fluidosReavaliar',v)}/></Field></>}
 <details onToggle={e=>{if(e.target===e.currentTarget)setAvancado(e.currentTarget.open)}}><summary>Cálculos avançados / TRS / manutenção pelo peso</summary>{avancado&&<RevisaoFluidosAvancada s={s} dados={f} dado={dado} hoje={hoje} onPeso={onPeso}/>}</details>
 </section>
}

