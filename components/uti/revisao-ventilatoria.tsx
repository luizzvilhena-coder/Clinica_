'use client'
import {useRef,useState} from 'react'
import {MODOS_VM_P6} from '@/lib/uti'
import type {SectionProps} from './types'
import {ASSINCRONIAS_VM,CUIDADOS_AJUSTES_VM,FONTES_ASSINCRONIA_VM} from '@/lib/assincronias-ventilatorias'
import {CAMPOS_PARAMETROS_VM,concluirRevisaoVm,emVentilacaoMecanica,estadoAtualVm,iniciarRevisaoVm,revisaoVmDesatualizada,textoSincroniaVm,tiposAtuaisVm,type EstadoVmP6,type RascunhoRevisaoVmP6} from '@/lib/revisao-ventilatoria'
import {condutaVmVazia,alvoAjusteVm,camposRelevantesVm,propostaAjusteVm} from '@/lib/revisao-ventilatoria-guiada'
import type {CondutaRevisaoVmP6,SincroniaVmP6} from '@/lib/revisao-ventilatoria'
import {SeletorAssincronia} from './seletor-assincronia'
function ValoresVm({valor}:{valor:EstadoVmP6}){return <div className="space-y-2 text-xs"><p className="font-semibold">{textoSincroniaVm(valor.sincronia)}</p><p>Modo: <b>{valor.modo||'Não informado'}</b></p><dl className="grid grid-cols-2 gap-x-2 gap-y-1">{CAMPOS_PARAMETROS_VM.filter(f=>valor.parametros[f.key]?.trim()).map(f=><div key={f.key} className="min-w-0"><dt className="text-muted-foreground">{f.label}</dt><dd className="break-words font-semibold">{valor.parametros[f.key]} {f.unit}</dd></div>)}</dl>{!CAMPOS_PARAMETROS_VM.some(f=>valor.parametros[f.key]?.trim())&&<p>Parâmetros não informados.</p>}{valor.observacoes&&<p className="whitespace-pre-wrap break-words">{valor.observacoes}</p>}</div>}
export function ConsultarAjustesVm({atual}:{atual:EstadoVmP6}){
 const tipos=tiposAtuaisVm(atual.sincronia)
 return <details className="rounded border border-primary/30 bg-background p-2"><summary className="cursor-pointer text-sm font-semibold">Consultar ajustes</summary><div className="mt-2 space-y-3 text-xs"><p>Consulta para VM invasiva adulta · modo registrado: <b>{atual.modo||'não informado'}</b></p>{!tipos.length&&<p>{atual.sincronia.estado==='sincronico'?'Paciente registrado como sincrônico.':'Selecione o tipo de assincronia para exibir as opções correspondentes.'}</p>}{tipos.map(id=>{const t=ASSINCRONIAS_VM.find(x=>x.id===id)!;return <section key={id} className="space-y-2 rounded border p-2"><h4 className="font-bold">{t.nome}</h4><p>{t.identificar}</p>{t.geral.length>0&&<ul className="list-disc space-y-1 pl-4">{t.geral.map(x=><li key={x}>{x}</li>)}</ul>}{Object.entries(t.modos).filter(([modo])=>modo===atual.modo.trim().toUpperCase()).map(([modo,texto])=><p key={modo}><b>{modo}:</b> {texto}</p>)}<p className="flex flex-wrap gap-x-2 gap-y-1 text-[10px]">{t.fontes.map(id=>{const f=FONTES_ASSINCRONIA_VM[id];return <a key={id} href={f.url} target="_blank" rel="noopener noreferrer" className="underline">{f.nome}</a>})}</p></section>})}<div className="rounded border p-2"><b>Reavaliar em cada ajuste</b><ul className="mt-1 list-disc space-y-1 pl-4">{CUIDADOS_AJUSTES_VM.map(x=><li key={x}>{x}</li>)}</ul><a className="mt-2 inline-block underline" href={FONTES_ASSINCRONIA_VM.aarc.url} target="_blank" rel="noopener noreferrer">{FONTES_ASSINCRONIA_VM.aarc.nome}</a></div><p className="text-[10px] text-muted-foreground">Fontes revisadas em 28/11/2026. Aplicar conforme avaliação clínica e resposta; a consulta não altera parâmetros.</p></div></details>
}
export function RevisaoVentilatoria({s,update,hoje,turno,profissional='',confirmarSalvamento}:{s:SectionProps['s'];update:SectionProps['update'];hoje:string;turno:string;profissional?:string;confirmarSalvamento?:SectionProps['confirmarSalvamento']}){
 const chave=hoje+':'+turno,revisao=s.bundleUtiP6?.plantoes?.[chave]?.ventilacao||{},atual=estadoAtualVm(s),r=revisao.rascunho||iniciarRevisaoVm(s),g={...condutaVmVazia(),...r.guiada},inicial=r.avaliacaoInicial||atual.sincronia
 const [aviso,setAviso]=useState(''),[salvando,setSalvando]=useState(false),ocupado=useRef(false)
 const desatualizada=!!revisao.rascunho&&revisaoVmDesatualizada(s,r)
 const editar=(fn:(r:RascunhoRevisaoVmP6)=>RascunhoRevisaoVmP6)=>{setAviso('');update(prev=>{const b=prev.bundleUtiP6||{},p=b.plantoes?.[chave]||{},v=p.ventilacao||{};return {...prev,bundleUtiP6:{...b,plantoes:{...b.plantoes,[chave]:{...p,ventilacao:{...v,rascunho:fn(v.rascunho||iniciarRevisaoVm(prev))}}}}}})}
 const patch=(p:Partial<RascunhoRevisaoVmP6>)=>editar(base=>({...base,...p}))
 const conduta=(p:Partial<CondutaRevisaoVmP6>)=>editar(base=>({...base,guiada:{...condutaVmVazia(),...base.guiada,...p}}))
 const inicio=(p:Partial<SincroniaVmP6>)=>editar(base=>({...base,resultado:'',avaliacaoInicial:{...(base.avaliacaoInicial||base.antes.sincronia),...p},guiada:{...condutaVmVazia(),...base.guiada,passo:'',valorAtual:'',seguranca:false}}))
 const salvar=async()=>{if(ocupado.current)return;ocupado.current=true;setSalvando(true);try{
  const final={...r,guiada:g},agora=new Date(),previsto=concluirRevisaoVm(s,chave,final,profissional,agora),id=previsto.bundleUtiP6!.plantoes![chave].ventilacao!.historico!.at(-1)!.id
  let erro='';update(prev=>{try{return concluirRevisaoVm(prev,chave,final,profissional,agora,id)}catch(e){erro=e instanceof Error?e.message:'Falha ao registrar.';return prev}});if(erro)throw Error(erro)
  const ok=confirmarSalvamento?await confirmarSalvamento(d=>!!d.bundleUtiP6?.plantoes?.[chave]?.ventilacao?.historico?.some(x=>x.id===id)):false
  setAviso(ok?'Revisão salva no banco.':'Revisão registrada; aguardando confirmação do salvamento automático.')
 }catch(e){setAviso(e instanceof Error?e.message:'Não foi possível salvar.')}finally{ocupado.current=false;setSalvando(false)}}
 const tipos=tiposAtuaisVm(inicial),tipo=tipos.length===1?tipos[0]:'',alvo=alvoAjusteVm(tipo,atual.modo),fAlvo=CAMPOS_PARAMETROS_VM.find(f=>f.key===alvo?.campo)
 const valorAtual=g.valorAtual||(alvo?atual.parametros[alvo.campo]||'':''),proposta=propostaAjusteVm(tipo,atual.modo,valorAtual,{...g,frReferencia:g.frReferencia||atual.parametros.frequenciaProgramada||''})
 const campos=[...new Set(tipos.flatMap(t=>camposRelevantesVm(t,r.modo)))],inp='mt-1 block w-full min-w-0 rounded border bg-background p-2 text-xs'
 const escolha=(label:string,campo:keyof CondutaRevisaoVmP6,opcoes:string[])=><label className="block">{label}<select aria-label={label} className={inp} value={String(g[campo])} onChange={e=>conduta({[campo]:e.target.value,seguranca:false,...(campo==='status'&&e.target.value!=='realizado'?{registrarParametros:false,parametrosConferidos:false}:{})})}><option value="">Selecionar</option>{opcoes.map(o=>{const [v,l]=o.split('|');return <option key={v} value={v}>{l||v}</option>})}</select></label>
 return <section aria-label="Revisão de ventilação mecânica" data-p6-sem-rolagem-automatica className="min-w-0 space-y-3 rounded border bg-card p-2 text-xs">
 <h3 className="font-bold">REVISÃO DE VENTILAÇÃO MECÂNICA</h3>
 {!emVentilacaoMecanica(s)?<p>Sem ventilação invasiva ativa registrada em Suportes intensivos.</p>:<>
 <div className="rounded border bg-muted/20 p-2"><b>Modo atual: {atual.modo||'não informado'}</b><p>{textoSincroniaVm(atual.sincronia)}</p></div>
 <details className="p6-bundle-etapa"><summary className="font-bold">1 · Sincronia e impedimentos</summary><div className="space-y-2 p-2">
 <label>Sincronia em avaliação<select aria-label="Sincronia em avaliação" className={inp} value={inicial.estado} onChange={e=>inicio({estado:e.target.value as SincroniaVmP6['estado'],tipo:'',associadas:[]})}><option value="nao-informado">Não avaliada</option><option value="sincronico">Sincrônico</option><option value="assincronico">Assincrônico</option></select></label>
 {inicial.estado==='assincronico'&&<SeletorAssincronia tipo={inicial.tipo} associadas={inicial.associadas} onTipo={tipo=>inicio({tipo,associadas:[]})} onAssociadas={associadas=>inicio({associadas})} rotulo="Assincronia em avaliação"/>}
 <div className="grid gap-2 sm:grid-cols-2">{escolha('BNM em uso','bnm',['Não','Sim'])}{escolha('Paciente neurocrítico','neurocritico',['Não','Sim'])}</div>
 {g.bnm==='Sim'&&<p role="status">BNM pode mascarar esforço. Registrar avaliação impossibilitada; conferir analgesia e sedação. Ausência de movimento não confirma sincronia.</p>}
 {g.neurocritico==='Sim'&&<label>Restrição à redução da sedação / metas neurológicas<textarea className={inp} rows={2} value={g.restricaoSedacao} onChange={e=>conduta({restricaoSedacao:e.target.value})} placeholder="PIC/PPC, crises, meta PaCO₂/EtCO₂, motivo de manter sedação"/></label>}
 </div></details>
 <details className="p6-bundle-etapa"><summary className="font-bold">2 · Consultar e decidir ajustes</summary><div className="space-y-2 p-2">
 <ConsultarAjustesVm atual={{...atual,sincronia:inicial}}/>
 {tipo==='reverso'&&g.neurocritico==='Sim'&&<p>Se a sedação profunda tiver indicação, não forçar redução. Rever ciclo e frequência com a equipe, acompanhando metas cerebrais e troca gasosa. BNM é decisão individualizada de resgate.</p>}
 <details><summary className="cursor-pointer font-semibold">Valor atual → proposta de ajuste</summary><div className="space-y-2 pt-2">
 {!alvo?<p>{proposta.motivo}</p>:<><p><b>{fAlvo?.label}</b> · {alvo.direcao===1?'aumentar':'reduzir'} quando: {alvo.condicao}</p>
 <div className="grid gap-2 sm:grid-cols-2"><label>Valor atual ({fAlvo?.unit})<input aria-label="Valor atual para proposta" className={inp} inputMode="decimal" value={valorAtual} onChange={e=>conduta({valorAtual:e.target.value,seguranca:false})}/></label><label>Passo do protocolo local ({fAlvo?.unit})<input aria-label="Passo do protocolo local" className={inp} inputMode="decimal" value={g.passo} onChange={e=>conduta({passo:e.target.value,seguranca:false})}/></label></div>
 <label>Protocolo / orientação da equipe<input className={inp} value={g.protocolo} onChange={e=>conduta({protocolo:e.target.value,seguranca:false})}/></label>
 {alvo.campo==='tempoInspiratorio'&&<label>FR programada (irpm)<input className={inp} inputMode="decimal" value={g.frReferencia||atual.parametros.frequenciaProgramada||''} onChange={e=>conduta({frReferencia:e.target.value,seguranca:false})}/></label>}
 <label className="flex items-start gap-2"><input type="checkbox" checked={g.seguranca} onChange={e=>conduta({seguranca:e.target.checked})}/><span>Confirmei mecanismo, passo do protocolo, VC/peso predito, pressões, auto-PEEP, hemodinâmica e metas CO₂/PIC aplicáveis.</span></label>
 <output className="block rounded border p-2">{proposta.valor===null?proposta.motivo:<><b>{valorAtual} → {proposta.valor} {fAlvo?.unit}</b><p>{proposta.motivo}</p></>}</output>
 <p className="text-muted-foreground">A diretriz orienta o sentido do ajuste; não fornece passo numérico universal. A proposta usa o passo informado e não é gravada como parâmetro realizado.</p></>}
 </div></details>
 {escolha('Situação dos ajustes','status',['realizado|Realizados','nao-realizado|Não realizados','impossibilitado|Impossibilitado no momento'])}
 {g.status&&g.status!=='realizado'&&<label>Motivo / impedimento<textarea aria-label="Motivo de não realizar ajustes" className={inp} rows={2} value={g.motivo} onChange={e=>conduta({motivo:e.target.value})}/></label>}
 <label>{g.status==='realizado'?'Ajustes realizados':'Alternativa / plano possível'}<textarea className={inp} rows={2} value={g.plano} onChange={e=>conduta({plano:e.target.value})}/></label>
 </div></details>
 <details className="p6-bundle-etapa"><summary className="font-bold">3 · Resultado da reavaliação</summary><div className="space-y-2 p-2">
 <label>Resultado observado<select aria-label="Sincronia após reavaliação" className={inp} value={r.resultado} onChange={e=>patch({resultado:e.target.value as RascunhoRevisaoVmP6['resultado']})}><option value="">Selecionar</option><option value="mantem">Mantém sincronia/assincronia inicial</option><option value="sincronico">Ficou sincrônico</option><option value="outra">Outra assincronia</option><option value="nao-reavaliado">Não reavaliado / avaliação impossibilitada</option></select></label>
 {r.resultado==='outra'&&<SeletorAssincronia tipo={r.tipo} associadas={r.associadas} onTipo={tipo=>patch({tipo,associadas:[]})} onAssociadas={associadas=>patch({associadas})} rotulo="Assincronia após revisão"/>}
 <label>Quando / como reavaliar<input className={inp} value={g.reavaliar} onChange={e=>conduta({reavaliar:e.target.value})}/></label>
 </div></details>
 <details><summary className="cursor-pointer font-semibold">4 · Registrar parâmetros após ajuste (opcional)</summary><div className="space-y-2 pt-2">
 <label className="flex items-start gap-2"><input type="checkbox" disabled={g.status!=='realizado'} checked={g.registrarParametros} onChange={e=>conduta({registrarParametros:e.target.checked,parametrosConferidos:false})}/><span>Atualizar os valores efetivamente conferidos no ventilador.</span></label>
 {g.registrarParametros&&<><label>Modo após ajuste<select className={inp} aria-label="Modo após ajuste" value={r.modo} onChange={e=>patch({modo:e.target.value})}>{!(MODOS_VM_P6 as readonly string[]).includes(r.modo)&&<option value={r.modo}>{r.modo||'Selecionar'}</option>}{MODOS_VM_P6.map(m=><option key={m}>{m}</option>)}</select></label>
 <div className="grid grid-cols-2 gap-2">{CAMPOS_PARAMETROS_VM.filter(f=>campos.includes(f.key)).map(f=><label key={f.key}>{f.label} ({f.unit})<small className="block">Atual: {atual.parametros[f.key]||'—'}</small><input aria-label={f.label+' após ajuste'} className={inp} value={r.parametros[f.key]||''} onChange={e=>editar(base=>({...base,parametros:{...base.parametros,[f.key]:e.target.value}}))}/></label>)}</div>
 <details><summary>Outros parâmetros (opcional)</summary><div className="grid grid-cols-2 gap-2 pt-2">{CAMPOS_PARAMETROS_VM.filter(f=>!campos.includes(f.key)).map(f=><label key={f.key}>{f.label} ({f.unit})<input aria-label={f.label+' após ajuste'} className={inp} value={r.parametros[f.key]||''} onChange={e=>editar(base=>({...base,parametros:{...base.parametros,[f.key]:e.target.value}}))}/></label>)}</div></details>
 <label className="flex items-start gap-2"><input type="checkbox" checked={g.parametrosConferidos} onChange={e=>conduta({parametrosConferidos:e.target.checked})}/><span>Conferi os valores realizados no aparelho, sem confundir proposta com observação.</span></label>
 </>}
 </div></details>
 {desatualizada&&<p role="alert">O suporte mudou durante a revisão. Reinicie para usar os dados atuais.</p>}
 <div className="p6-vm-revisao-acoes flex flex-wrap justify-end gap-2" data-p6-acoes="linha">{revisao.rascunho&&<button type="button" className="rounded border px-3 py-2" onClick={()=>editar(()=>iniciarRevisaoVm(s))} data-p6-acao="secundaria">Reiniciar com dados atuais</button>}<button type="button" disabled={salvando||desatualizada} className="rounded border bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={()=>void salvar()} data-p6-acao="principal">{salvando?'Salvando…':'Salvar revisão'}</button></div>
 <details><summary>Referências</summary><a className="block underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7655906/" target="_blank" rel="noreferrer">ESICM · ventilação na lesão cerebral aguda</a><a className="block underline" href="https://www.neurocriticalcare.org/Portals/0/ENLS%205.0/ENLS%205.0%20Protocol%20-%20AVS.pdf" target="_blank" rel="noreferrer">Neurocritical Care Society · sedação e ventilação</a></details>
 </>}
 {aviso&&<p role="status">{aviso}</p>}
 {!!revisao.historico?.length&&<details><summary className="cursor-pointer font-semibold">Revisões salvas ({revisao.historico.length})</summary><div className="space-y-2 pt-2">{[...revisao.historico].reverse().map(h=><details key={h.id} className="rounded border p-2"><summary>{h.data.split('-').reverse().join('/')} {h.hora} · {h.guiada?.status||'Revisão'} · {h.resultado==='nao-reavaliado'?'Não reavaliado':textoSincroniaVm(h.depois.sincronia)}</summary>{h.guiada&&<div className="pt-2"><p>{h.guiada.plano}</p><p>{h.guiada.motivo}</p><p>{h.guiada.reavaliar}</p></div>}<div className="grid gap-2 pt-2 sm:grid-cols-2"><div><b>Antes</b><ValoresVm valor={h.antes}/></div><div><b>Após revisão</b><ValoresVm valor={h.depois}/></div></div></details>)}</div></details>}
 </section>
}

