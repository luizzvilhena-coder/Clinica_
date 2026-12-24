'use client'
import {CondutaProfilaxiaBundle} from './conduta-profilaxia-bundle'
import type {LeitoState} from '@/lib/uti'
import {CAPRINI,PADUA,criteriosLamg,criteriosLamgMaiores,criteriosLamgMenores,avaliarRiscoLamg,revisarLamg,revisarTev,selecionarCriterioTev} from '@/lib/revisao-profilaxias'
import {Checkbox,Field,SelectInput,TextArea} from './form'
export function RevisaoProfilaxias({s,update,hoje}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;hoje:string}){
 const dados=s.revisoesProfilaxiasP6?.[hoje]||{}
 const modelo=dados.tevModelo||'padua',lista=modelo==='caprini'?CAPRINI:PADUA
 const campoCriterios=modelo==='caprini'?'tevCaprini':'tevPadua'
 const ids=(dados[campoCriterios]||'').split('|').filter(Boolean)
 const dado=(k:string,v:string)=>update(atual=>({...atual,revisoesProfilaxiasP6:{...atual.revisoesProfilaxiasP6,[hoje]:{...atual.revisoesProfilaxiasP6?.[hoje],[k]:v,...(k.startsWith('lamg')?{lamgModelo:k==='lamgModelo'?v:modeloLamg}:{}),...(k==='conclusao'?{conclusaoRevisar:''}:atual.revisoesProfilaxiasP6?.[hoje]?.conclusao&&!/^(tev|lamg)(Conduta|Motivo)$/.test(k)?{conclusaoRevisar:'sim'}:{}),...(k.startsWith('tev')&&!['tevRevisado','tevConduta','tevMotivo'].includes(k)?{tevRevisado:'',tevConduta:''}:{}),...(k.startsWith('lamg')&&!['lamgRevisada','lamgConduta','lamgMotivo'].includes(k)?{lamgRevisada:'',lamgConduta:''}:{})}}}))
 const modeloLamg=dados.lamgModelo||(dados.lamgRevisada==='sim'?'sccm2024':'spci2019')
 const dadosLamg={...dados,lamgModelo:modeloLamg},riscoLamg=avaliarRiscoLamg(dadosLamg)
 const lamg=revisarLamg(dadosLamg),tev=revisarTev(dados)
 const escolha=(label:string,k:string,options:string[])=><Field label={label}><SelectInput placeholder="Selecionar" value={dados[k]||''} onChange={v=>dado(k,v)} options={options}/></Field>
 const idade=parseFloat(s.idade)
 if(Number.isFinite(idade)&&idade<18)return <p>Revisão de profilaxias por estas diretrizes disponível para adultos. Na pediatria, utilizar protocolo específico.</p>
 return <section aria-label="Tópicos da revisão de profilaxias" className="p6-bundle-etapas-respiro">
 <p>Adultos · avaliação de {hoje.split('-').reverse().join('/')} · critérios e conclusões guardados nesta data.</p>
 <div className="p6-bundle-etapas-respiro">
 <details className="p6-bundle-etapa" aria-label="Revisão LAMG"><summary>Revisão LAMG — proteção da mucosa gástrica</summary><div className="space-y-2 p-2 p6-bundle-espaco-campos">
 <Field label="Modelo de critérios LAMG"><SelectInput value={modeloLamg} onChange={v=>dado('lamgModelo',v)} options={[{value:'spci2019',label:'SPCI 2019 — 1 maior ou 2 menores'},{value:'sccm2024',label:'SCCM/ASHP 2024 — fatores de risco'}]}/></Field>
 {modeloLamg==='spci2019'?<>
 <div className="space-y-1"><b>Critérios maiores (1 já indica)</b>{criteriosLamgMaiores.map(([k,label])=><div key={k}><Checkbox checked={dados[k]==='sim'} onChange={v=>dado(k,v?'sim':'nao')}>{label}</Checkbox></div>)}</div>
 <div className="space-y-1"><b>Critérios menores (2 indicam)</b>{criteriosLamgMenores.map(([k,label])=><div key={k}><Checkbox checked={dados[k]==='sim'} onChange={v=>dado(k,v?'sim':'nao')}>{label}</Checkbox></div>)}</div>
 <div><Checkbox checked={dados.lamgNeurocritico==='sim'} onChange={v=>dado('lamgNeurocritico',v?'sim':'nao')}>Neurocrítico (alerta SCCM/ASHP 2024)</Checkbox></div>
 <p className="rounded border p-2 font-semibold">{riscoLamg.maiores} maior(es) · {riscoLamg.menores} menor(es) — {riscoLamg.indicado?'Critérios preenchidos: considerar profilaxia':'Limiar não atingido — concluir revisão antes de retirar'}</p>
 </>:<div className="space-y-1">{criteriosLamg.map(([k,label])=><div key={k}><Checkbox checked={dados[k]==='sim'} onChange={v=>dado(k,v?'sim':'nao')}>{label}</Checkbox></div>)}</div>}
 <div className="p6-bundle-fila p6-bundle-fila-form p6-bundle-fila-lamg" role="region" aria-label="Sangramento digestivo, supressão ácida e nutrição enteral" tabIndex={0} data-p6-no-swipe data-p6-rolagem-horizontal>{escolha('Sangramento digestivo ativo','lamgSangramento',['Não','Sim','Não avaliado'])}
 {escolha('Outra indicação de supressão ácida (ex.: úlcera / esofagite)','lamgOutraIndicacao',['Não','Sim','Não avaliada'])}
 {escolha('Nutrição enteral em curso','lamgEnteral',['Não','Sim','Não avaliada'])}
</div> <p>Na SCCM/ASHP 2024, VM isolada não confirma indicação; choque, coagulopatia e hepatopatia crônica são fatores independentes. Nutrição enteral não exclui profilaxia se houver risco.</p>
 <div className="p6-bundle-acao-direita"><Checkbox checked={dados.lamgRevisada==='sim'} onChange={v=>dado('lamgRevisada',v?'sim':'')}>Revisei os critérios para paciente adulto nesta data</Checkbox></div>
 <div role="status" className="rounded border bg-blue-50 p-2 dark:bg-blue-950/20"><b>{lamg.titulo}</b><p>{lamg.texto}</p></div><CondutaProfilaxiaBundle tipo="lamg" dados={dados} dado={dado}/>
 </div></details>
 <details className="p6-bundle-etapa" aria-label="Revisão TEV"><summary>Revisão TEV — risco e indicação</summary><div className="space-y-2 p-2 p6-bundle-espaco-campos">
 <Field label="Modelo de risco"><SelectInput value={modelo} onChange={v=>dado('tevModelo',v)} options={[{value:'padua',label:'Pádua — clínicos'},{value:'caprini',label:'Caprini 2005 — cirúrgicos'}]}/></Field>
 <Field label="Contexto assistencial"><SelectInput placeholder="Selecionar" value={dados.tevContexto||''} onChange={v=>dado('tevContexto',v)} options={[{value:'clinico',label:'Paciente clínico fora da UTI'},{value:'uti',label:'Paciente clínico crítico / UTI / sepse'},{value:'cirurgico',label:'Cirurgia geral / abdominopélvica'},{value:'especial',label:'Ortopedia, neurocirurgia, trauma, AVC ou outra cirurgia'}]}/></Field>
 <details><summary>Marcar critérios — {modelo==='caprini'?'Caprini':'Pádua'}: {tev.pontos} pontos</summary><div className="mt-2 space-y-1">{lista.map(c=><Checkbox key={c.id} checked={ids.includes(c.id)} onChange={v=>dado(campoCriterios,selecionarCriterioTev(modelo,ids,c.id,v).join('|'))}>{c.label} (+{c.pontos})</Checkbox>)}</div></details>
 <output className="block rounded border p-2">{modelo==='caprini'?'Caprini':'Pádua'}: <b>{tev.pontos} pontos · {tev.risco}</b></output>
 <div className="p6-bundle-fila p6-bundle-fila-form p6-bundle-fila-tev" role="region" aria-label="Condições para revisão de TEV" tabIndex={0} data-p6-no-swipe data-p6-rolagem-horizontal>
 {escolha('Sangramento ativo ou risco hemorrágico inaceitável','tevSangramento',['Não','Sim','Não avaliado'])}
 {escolha('Anticoagulação terapêutica em curso','tevTerapeutica',['Não','Sim','Não avaliada'])}
 {escolha('Contraindicação a heparinas / história de HIT','tevContraHeparina',['Não','Sim','Não avaliada'])}
 {escolha('Disfunção renal relevante para agente/dose','tevDisfuncaoRenal',['Não','Sim','Não avaliada'])}
 </div>
 <div className="p6-bundle-acao-direita"><Checkbox checked={dados.tevRevisado==='sim'} onChange={v=>dado('tevRevisado',v?'sim':'')}>Revisei riscos e contraindicações para paciente adulto nesta data</Checkbox></div>
 <div role="status" className="rounded border bg-blue-50 p-2 dark:bg-blue-950/20"><b>{tev.titulo}</b><p>{tev.texto}</p></div><CondutaProfilaxiaBundle tipo="tev" dados={dados} dado={dado}/>
 <p>Idade, tipo de cirurgia e graus de imobilidade não são somados entre si dentro da mesma categoria. Conferir função renal, plaquetas, peso e procedimentos antes de definir fármaco, dose e horário.</p>
 </div></details>
 </div>
 <details className="p6-bundle-etapa"><summary>Conclusões / plano de profilaxias</summary><div className="space-y-2 p-2 p6-bundle-espaco-campos" data-p6-acoes="bloco"><button type="button" className="rounded border px-3 py-2" onClick={()=>dado('conclusao','LAMG: '+lamg.titulo+'. '+lamg.texto+'\nTEV: '+tev.titulo+'. '+tev.texto)} data-p6-acao="principal">Registrar conclusões da revisão</button>
 {dados.conclusaoRevisar==='sim'&&<p role="status">Critérios alterados após a conclusão registrada: revise e registre uma nova conclusão.</p>}
 <Field label="Conclusões / plano de profilaxias"><TextArea value={dados.conclusao||''} onChange={v=>dado('conclusao',v)}/></Field></div></details>
 <details><summary>Referências e escopo</summary><p>Conferidas em 26/11/2026. Pádua original; Caprini 2005 (tabela CHEST 2012), com cortes de conduta para cirurgia geral/abdominopélvica. Modelos não intercambiáveis.</p>
 <ul className="list-disc pl-5">
 <li><a className="underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6443317/" target="_blank" rel="noreferrer">SPCI 2019 — 1 maior ou 2 menores</a></li>
 <li><a className="underline" href="https://sccm.org/clinical-resources/guidelines/guidelines/sccm-ashp-guideline-prevention-of-ugib" target="_blank" rel="noreferrer">SCCM/ASHP 2024 — LAMG</a></li>
 <li><a className="underline" href="https://www.hematology.org/resources/clinical-practice-guidelines/venous-thromboembolism-guidelines/prophylaxis-for-medical-patients" target="_blank" rel="noreferrer">ASH 2018 — pacientes clínicos e críticos</a></li>
 <li><a className="underline" href="https://doi.org/10.1111/j.1538-7836.2010.04044.x" target="_blank" rel="noreferrer">Pádua — Barbar et al., 2010</a></li>
 <li><a className="underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3278061/" target="_blank" rel="noreferrer">CHEST/ACCP 2012 — Caprini e cirurgia não ortopédica</a></li>
 <li><a className="underline" href="https://sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026" target="_blank" rel="noreferrer">SSC 2026 — sepse e profilaxia de TEV</a></li>
 </ul></details>
 </section>
}



