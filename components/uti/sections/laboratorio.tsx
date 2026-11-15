'use client'
import { useState } from 'react'
import { currentLab, LAB_FIELDS, previousLab, separarLaboratoriosPorData, type LabImportBlock } from '@/lib/lab-history'
import { mesmoConteudo } from '@/lib/confirmar-salvamento'
import { formatarTextoImportado } from '@/lib/formatar-texto-importado'
import { hbBaixa, CULTURAS, PATOGENOS, type LeitoState, type ColetaCulturaP6, type Cultura } from '@/lib/uti'
import { AutoCompleteInput, Checkbox, Field, Grid, Result, Section, SelectInput, TextArea, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'

type LabKey = 'plaquetas' | 'magnesio' | 'tp' | 'ttpa' | 'inr' | 'tgo' | 'tgp' | 'ureia' | 'sodio' | 'potassio'

const LABS: { k: LabKey; label: string }[] = [
  { k: 'plaquetas', label: 'Plaquetas' },
  { k: 'magnesio', label: 'Magnésio' },
  { k: 'tp', label: 'TP' },
  { k: 'ttpa', label: 'TTPA' },
  { k: 'inr', label: 'INR' },
  { k: 'tgo', label: 'TGO' },
  { k: 'tgp', label: 'TGP' },
  { k: 'ureia', label: 'Ureia' },
  { k: 'sodio', label: 'Sódio' },
  { k: 'potassio', label: 'Potássio' },
]

const GASO: { k: keyof LeitoState['gaso']; label: string }[] = [
  { k: 'ph', label: 'pH' },
  { k: 'pco2', label: 'pCO2' },
  { k: 'po2', label: 'pO2' },
  { k: 'hco3', label: 'HCO3' },
  { k: 'be', label: 'BE' },
]

const TC: { k: keyof LeitoState['tc']; label: string }[] = [
  { k: 'cranio', label: 'Crânio' },
  { k: 'torax', label: 'Tórax' },
  { k: 'abdomen', label: 'Abdômen' },
]
const dataBR=(data?:string)=>data?/^\d{4}-\d{2}-\d{2}$/.test(data)?data.split('-').reverse().join('/'):data:'Sem data'

export function Laboratorio({ s, set, update, confirmarSalvamento }: SectionProps) {
  const [mostrarHistorico,setMostrarHistorico] = useState(true)
  const [salvando,setSalvando]=useState(false)
  const [aviso,setAviso]=useState('')
  const [blocosImportados,setBlocosImportados]=useState<LabImportBlock[]>([])
  const [detalhesResumo,setDetalhesResumo]=useState(false)
  const [culturaSelecionada,setCulturaSelecionada] = useState<string>('')
  const [culturaAberta,setCulturaAberta] = useState(false)
  const [coletaAtiva,setColetaAtiva] = useState<string>('principal')
  const [culturaPersonalizada,setCulturaPersonalizada] = useState('')
  const valores=currentLab(s)
  const historico=s.labHistory||[]
  // Registros antigos guardavam o mesmo texto salvo no campo de importação.
  // Mostrar apenas rascunhos novos sem alterar o histórico clínico persistido.
  const textoImportacao=historico.some(item=>item.text?.trim()&&item.text.trim()===s.outrosLaboratorios?.trim())?'':s.outrosLaboratorios||''
  const culturasEmUso=Object.keys(s.culturas||{}).filter(tipo=>{const grupo=s.culturas?.[tipo];return grupo?.on||Boolean(grupo?.data||grupo?.detalhe||grupo?.coletas?.length||grupo?.resultados?.length)})
  const outrasEmUso=(s.outrasCulturas||[]).filter(item=>item.texto.trim()).map(item=>item.texto.trim())
  const confirmar=async(confere:(dados:LeitoState)=>boolean,mensagem:string)=>{
    setSalvando(true);setAviso('SALVANDO NO BANCO...')
    const salvo=await confirmarSalvamento?.(confere)
    setSalvando(false)
    setAviso(salvo?mensagem:'AINDA NÃO SALVO NO BANCO. CONFIRA A CONEXÃO E TENTE NOVAMENTE.')
    return salvo
  }
  const separarImportacao=()=>{
    const blocos=separarLaboratoriosPorData(textoImportacao,new Date().getFullYear())
    if(!blocos.length){setAviso('Cole o laboratório corrido antes de separar.');return}
    setBlocosImportados(blocos)
    setAviso(blocos.length===1&&!blocos[0].date?'A data não foi identificada. Informe-a e confirme o bloco.':`${blocos.length} bloco(s) separado(s). Confira as datas e salve cada bloco ou todos de uma vez.`)
  }
  const editarBloco=(id:string,patch:Partial<LabImportBlock>)=>setBlocosImportados(v=>v.map(b=>b.id===id?{...b,...patch,values:patch.text!==undefined?currentLab({...s,outrosLaboratorios:patch.text} as LeitoState):b.values}:b))
  const salvarBloco=async(bloco:LabImportBlock)=>{
    if(!bloco.date){setAviso('Informe a data deste bloco antes de salvar.');return}
    const values=bloco.values||{}
    if(!Object.keys(values).length){setAviso('Nenhum valor laboratorial foi reconhecido neste bloco. Confira o texto.');return}
    update(p=>({...p,outrosLaboratorios:'',labHistory:[...(p.labHistory||[]).filter(x=>x.date!==bloco.date),{date:bloco.date,values,text:formatarTextoImportado(bloco.text)}].sort((a,b)=>a.date.localeCompare(b.date))}))
    const ok=await confirmar(dados=>Boolean(dados.labHistory?.some(x=>x.date===bloco.date&&x.text===formatarTextoImportado(bloco.text)&&mesmoConteudo(x.values,values))),`LABORATÓRIO DE ${bloco.date.split('-').reverse().join('/')} SALVO NO BANCO`)
    if(ok){setBlocosImportados(v=>v.filter(x=>x.id!==bloco.id));set({outrosLaboratorios:''})}
  }
  const salvarTodosBlocos=async()=>{
    if(salvando||!blocosImportados.length)return
    if(blocosImportados.some(b=>!b.date)){setAviso('Informe a data de todos os blocos antes de salvar tudo.');return}
    if(new Set(blocosImportados.map(b=>b.date)).size!==blocosImportados.length){setAviso('Há datas repetidas. Revise os blocos para não substituir um laboratório pelo outro.');return}
    if(blocosImportados.some(b=>!Object.keys(b.values||{}).length)){setAviso('Há blocos sem valores reconhecidos. Revise antes de salvar tudo.');return}
    const itens=blocosImportados.map(b=>({date:b.date,values:b.values,text:formatarTextoImportado(b.text)}))
    update(p=>({...p,outrosLaboratorios:'',labHistory:[...(p.labHistory||[]).filter(x=>!itens.some(b=>b.date===x.date)),...itens].sort((a,b)=>a.date.localeCompare(b.date))}))
    try{
      const ok=await confirmar(dados=>itens.every(b=>dados.labHistory?.some(x=>x.date===b.date&&x.text===b.text&&mesmoConteudo(x.values,b.values))),`${itens.length} LABORATÓRIO(S) SALVO(S) NO BANCO`)
      if(ok){setBlocosImportados([]);set({outrosLaboratorios:''})}
    }catch{setSalvando(false);setAviso('Falha ao confirmar no banco. A revisão foi preservada; tente novamente.')}
  }
  const resumirLaboratorio=()=>{
    const valores=currentLab({...s,outrosLaboratorios:textoImportacao})
    const essenciais=['hb','ht','leuco','plaquetas','creat','ureia','sodio','potassio','magnesio','pcr','tfg','inr','tp','ttpa','tgo','tgp','calcio','fosforo','cloro','bicarbonato','glicose','lactato','albumina','bilirrubinaTotal','bilirrubinaDireta','bilirrubinaIndireta','dhl','fosfataseAlcalina','gamaGt','amilase','lipase','eas','sorologias','troponina','dDimero','procalcitonina','ferritina','fibrinogenio','ckmb','ck','tsh','t4Livre','hba1c','acidoUrico','hemacias','neutrofilos','linfocitos','monocitos','eosinofilos','basofilos','bastonetes','reticulocitos','haptoglobina','c3','c4','fan','fatorReumatoide','ph','pco2','po2','baseExcess'] as const
    const detalhes=['vcm','hcm','chcm','rdw','vpm','pdw'] as const
    const campos=[...essenciais,...(detalhesResumo?detalhes:[])];
    const labels:Record<string,string>=Object.fromEntries(LAB_FIELDS.map(([key,label])=>[key,label]))
    const conhecidos=campos.filter(key=>valores[key]).map(key=>key==='sorologias'?valores[key]!:`${labels[key]||key.toUpperCase()} ${valores[key]}`);const extras=(valores.outrosExames||[]).map(item=>`${item.nome} ${item.valor}`);const resumo=[...conhecidos,...extras].join(' | ')
    if(resumo)set({outrosLaboratorios:resumo});setAviso(resumo?'Resumo laboratorial gerado localmente, sem uso de API.':'Nenhum exame reconhecido para resumir.')
  }

  return (
    <Section index={3} title="Laboratório e Culturas">
      <details className="order-2 rounded-lg border border-teal-500/40 bg-teal-500/10 p-3">
        <summary className="cursor-pointer text-base font-extrabold">Culturas <span className="ml-2 text-sm font-medium text-muted-foreground">{[...culturasEmUso,...outrasEmUso].join(' · ')||'Não informado'}</span></summary>
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-[1_1_180px] text-xs font-semibold">Qual cultura?
              <select aria-label="Selecionar tipo de cultura" value={culturaSelecionada} onChange={e=>{setCulturaSelecionada(e.target.value);setCulturaAberta(false)}} className="mt-1 h-10 w-full min-w-0 rounded border bg-background px-2 text-xs">
                <option value="">Selecione...</option>{CULTURAS.map(tipo=><option key={tipo} value={tipo}>{tipo}</option>)}<option value="outra">Outra cultura</option>{culturaSelecionada&&culturaSelecionada!=='outra'&&!CULTURAS.some(tipo=>tipo===culturaSelecionada)&&<option value={culturaSelecionada}>{culturaSelecionada}</option>}
              </select>
            </label>
            {culturaSelecionada==='outra'&&<Field label="Nome da cultura"><TextInput value={culturaPersonalizada} onChange={setCulturaPersonalizada} placeholder="Ex.: cultura de líquido pleural"/></Field>}
            <button type="button" disabled={!culturaSelecionada||(culturaSelecionada==='outra'&&!culturaPersonalizada.trim())||salvando} className="h-10 rounded bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50" onClick={()=>{
              const tipo=culturaSelecionada==='outra'?culturaPersonalizada.trim():culturaSelecionada;
              const id=crypto.randomUUID();
              update(st=>{const anterior=st.culturas[tipo]||{on:false,detalhe:'',data:''};const nova:ColetaCulturaP6={id,on:true,detalhe:'',data:'',sensibilidade:''};return {...st,culturas:{...st.culturas,[tipo]:{...anterior,coletas:[...(anterior.coletas||[]),nova]}}}});
              setCulturaSelecionada(tipo);setColetaAtiva(id);setCulturaAberta(true);setAviso('Cultura adicionada. Preencha e salve o registro.');
            }}>+ Adicionar cultura</button>
          </div>
          {culturasEmUso.map(tipo=>{
            const grupo=s.culturas[tipo] as Cultura;
            const principalAtiva=grupo.on||Boolean(grupo.data||grupo.detalhe||grupo.solicitacao);
            const coletas=[...(principalAtiva?[{...grupo,id:'principal'}]:[]),...(grupo.coletas||[])];
            return <div key={tipo} className="space-y-1.5 rounded-md border border-border bg-background p-2">
              <strong className="text-sm">{tipo}</strong>
              {coletas.map((c,i)=><div key={c.id} className="flex flex-wrap items-center gap-2 rounded border bg-card p-2 text-xs">
                <div className="min-w-0 flex-1 break-words"><b>{coletas.length>1?`Registro ${i+1} · `:''}{dataBR(c.data)}</b> · {c.detalhe?.trim()||'Patógeno não informado'}{c.sensibilidade?.trim()?' · '+c.sensibilidade:''}</div>
                <button type="button" className="rounded border px-2 py-1 font-semibold" onClick={()=>{setCulturaSelecionada(tipo);setColetaAtiva(c.id);setCulturaAberta(true)}}>Editar</button>
                <button type="button" className="rounded border border-red-500/40 px-2 py-1" onClick={()=>{
                  if(!window.confirm('Excluir somente este registro de '+tipo+'?'))return;
                  update(st=>{const atual=st.culturas[tipo];if(!atual)return st;if(c.id==='principal')return {...st,culturas:{...st.culturas,[tipo]:{...atual,on:false,detalhe:'',data:'',sensibilidade:''}}};return {...st,culturas:{...st.culturas,[tipo]:{...atual,coletas:(atual.coletas||[]).filter(item=>item.id!==c.id)}}}});
                  setCulturaAberta(false);
                }}>Excluir</button>
              </div>)}
              {(grupo.resultados||[]).map(item=><div key={item.id} className="rounded border bg-card p-2 text-xs"><b>Registro anterior</b> · {dataBR(item.coletaData||item.resultadoData)} · {item.detalhe||'Patógeno não informado'}{item.sensibilidade?' · '+item.sensibilidade:''}</div>)}
            </div>
          })}
          {culturaSelecionada&&culturaAberta&&(()=>{
            const tipo=culturaSelecionada;
            const grupo=s.culturas[tipo]||{on:false,detalhe:'',data:''};
            const coleta=coletaAtiva==='principal'?grupo:(grupo.coletas||[]).find(item=>item.id===coletaAtiva);
            if(!coleta)return null;
            const patch=(alteracao:Partial<ColetaCulturaP6>)=>update(st=>{
              const anterior=st.culturas[tipo]||{on:false,detalhe:'',data:''};
              if(coletaAtiva==='principal')return {...st,culturas:{...st.culturas,[tipo]:{...anterior,...alteracao,on:true}}};
              return {...st,culturas:{...st.culturas,[tipo]:{...anterior,coletas:(anterior.coletas||[]).map(item=>item.id===coletaAtiva?{...item,...alteracao,on:true}:item)}}};
            });
            return <div className="space-y-2 rounded-md border-2 border-primary/40 bg-background p-3">
              <strong className="text-sm">{tipo}</strong>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Field label="Data"><TextInput type="date" value={coleta.data||''} onChange={data=>patch({data,coletaConfirmada:Boolean(data)})}/></Field>
                <Field label="Patógeno / resultado"><AutoCompleteInput value={coleta.detalhe||''} onChange={detalhe=>patch({detalhe})} options={PATOGENOS} placeholder="Ex.: negativo ou patógeno identificado"/></Field>
                <Field label="Sensibilidade"><TextInput value={coleta.sensibilidade||''} onChange={sensibilidade=>patch({sensibilidade})} placeholder="Antibiograma"/></Field>
              </div>
              <button type="button" disabled={salvando} className="rounded bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50" onClick={()=>{
                const id=coletaAtiva,snapshot={data:coleta.data||'',detalhe:coleta.detalhe||'',sensibilidade:coleta.sensibilidade||''};
                void confirmar(dados=>{const salvo=dados.culturas?.[tipo];const registro=id==='principal'?salvo:salvo?.coletas?.find(x=>x.id===id);return Boolean(registro&&registro.on&&registro.data===snapshot.data&&registro.detalhe===snapshot.detalhe&&(registro.sensibilidade||'')===snapshot.sensibilidade)},'CULTURA SALVA E CONFIRMADA NO BANCO').then(ok=>{if(ok)setCulturaAberta(false)});
              }}>Salvar cultura</button>
            </div>
          })()}
          {(s.outrasCulturas||[]).filter(item=>item.texto.trim()).map((item,j)=><div key={j} className="rounded-md border bg-background p-2 text-xs"><b>Outra cultura registrada</b> · {dataBR(item.data)} · {item.texto}</div>)}
        </div>
      </details>


      <div className="order-0 rounded-lg border border-primary/30 p-2 space-y-2" aria-label="Laboratórios recentes">
        <strong className="block text-sm text-primary">Laboratórios recentes</strong>
        <div className="flex flex-wrap items-end gap-2">
          <button type="button" className={'rounded-md border px-3 py-2 text-sm font-bold '+(mostrarHistorico?'border-red-600 bg-red-600 text-white':'border-emerald-600 bg-emerald-600 text-white')} onClick={()=>setMostrarHistorico(v=>!v)}>{mostrarHistorico?'↩ Fechar histórico':'Abrir histórico'}</button>
        </div>
        {mostrarHistorico&&<div className="max-h-64 overflow-auto rounded border p-2 text-xs">{historico.length?<table className="w-max min-w-full border-collapse text-left text-[11px]"><thead><tr className="sticky top-0 bg-card"><th className="sticky left-0 z-10 border-b bg-card px-2 py-1">Data</th>{LAB_FIELDS.filter(([key])=>Boolean(valores[key])||historico.some(item=>Boolean(item.values[key]))).map(([key,label])=><th key={key} className="border-b px-2 py-1 whitespace-nowrap">{label}</th>) }{Boolean(valores.outrosExames?.length||historico.some(item=>item.values.outrosExames?.length))&&<th className="border-b px-2 py-1 whitespace-nowrap">Outros exames</th>}</tr></thead><tbody>{historico.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(item=><tr key={item.date} className="border-b"><th className="sticky left-0 bg-card px-2 py-1 whitespace-nowrap">{item.date.split('-').reverse().join('/')}<button type="button" disabled={salvando} className="ml-2 rounded border border-red-500/50 px-1.5 py-0.5 text-[10px] text-red-600 disabled:opacity-50" onClick={()=>{if(!window.confirm('Excluir o laboratório de '+item.date.split('-').reverse().join('/')+' deste paciente? Os outros dias serão preservados.'))return;update(st=>({...st,labHistory:(st.labHistory||[]).filter(x=>x.date!==item.date)}));setAviso('Exclusão solicitada. Aguarde a confirmação SALVO NO BANCO.')}}>Excluir</button></th>{LAB_FIELDS.filter(([key])=>Boolean(valores[key])||historico.some(row=>Boolean(row.values[key]))).map(([key])=><td key={key} className="px-2 py-1 whitespace-nowrap">{item.values[key]||'—'}</td>)}{Boolean(valores.outrosExames?.length||historico.some(row=>row.values.outrosExames?.length))&&<td className="max-w-[24rem] whitespace-normal px-2 py-1">{(item.values.outrosExames||[]).map(x=>x.nome+' '+x.valor).join(' · ')||'—'}</td>}</tr>)}</tbody></table>:'Nenhum laboratório salvo neste leito.'}</div>}
      </div>
      <div className="order-1 rounded-lg border p-3 space-y-3" aria-label="Importar laboratório">
        <Field label="Laboratório corrido — digite apenas uma vez">
          <TextArea value={textoImportacao} onChange={outrosLaboratorios=>set({outrosLaboratorios})} placeholder="Cole aqui um laboratório novo: Na 131, K 3,1, Hb 7,4, Leuco 15000, Cr 1,8..." />
        </Field>
        <div className="flex flex-wrap items-center gap-2 rounded border border-primary/30 bg-primary/5 p-2 text-xs">
          <button type="button" disabled={!textoImportacao.trim()||salvando} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" onClick={separarImportacao}>SEPARAR LABORATÓRIOS POR DATA</button>
          <button type="button" disabled={!textoImportacao.trim()||salvando} className="rounded border border-emerald-600 bg-emerald-600 px-3 py-2 font-semibold text-white disabled:opacity-50" onClick={resumirLaboratorio}>RESUMIR LABORATÓRIO BRUTO</button>
          <label className="flex items-center gap-1 font-semibold"><input type="checkbox" checked={detalhesResumo} onChange={e=>setDetalhesResumo(e.target.checked)}/> Incluir detalhes do hemograma/leucograma</label>
          <span className="text-muted-foreground">Uma data vira um bloco; várias datas podem ser salvas juntas após revisão.</span>
        </div>
        {blocosImportados.length>0&&<div className="space-y-2 rounded border-2 border-primary/40 bg-background p-2" aria-label="Revisão dos laboratórios importados">
          <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-xs">REVISE OS LABORATÓRIOS ANTES DE SALVAR</strong><button type="button" disabled={salvando} className="rounded bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50" onClick={()=>void salvarTodosBlocos()}>SALVAR TUDO ({blocosImportados.length})</button></div>
          {blocosImportados.map((bloco,i)=><article key={bloco.id} className="space-y-2 rounded border bg-muted/20 p-2">
            <div className="flex items-center justify-between gap-2"><b className="text-xs">Bloco {i+1}</b><span className="text-[11px] text-muted-foreground">{Object.keys(bloco.values).filter(key=>key!=='outrosExames').length+(bloco.values.outrosExames?.length||0)} valores reconhecidos</span></div>
            <label className="block text-xs font-semibold">Data {bloco.date?'identificada':'(não identificada — informe manualmente)'}<TextInput type="date" value={bloco.date} onChange={date=>editarBloco(bloco.id,{date})}/></label>
            <label className="block text-xs font-semibold">Texto deste bloco<TextArea value={bloco.text} onChange={text=>editarBloco(bloco.id,{text})} /></label>
            <div className="flex flex-wrap gap-1 text-[11px]">{LAB_FIELDS.filter(([key])=>bloco.values[key]).map(([key,label])=><span key={key} className="rounded border px-1.5 py-0.5">{key==='sorologias'?bloco.values[key]:`${label} ${bloco.values[key]}`}</span>)}{(bloco.values.outrosExames||[]).map((item,i)=><span key={'extra-'+i} className="rounded border border-amber-500/50 bg-amber-50 px-1.5 py-0.5 text-amber-950">{item.nome} {item.valor}</span>)}</div>
            <button type="button" disabled={salvando} className="rounded bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50" onClick={()=>void salvarBloco(bloco)}>CONFIRMAR E SALVAR ESTA DATA</button>
          </article>)}
        </div>}
        {aviso&&<p role={aviso.includes('AINDA NÃO')?'alert':'status'} className={'rounded border p-2 text-sm font-bold '+(aviso.includes('AINDA NÃO')?'border-red-600 text-red-700':'border-emerald-600 text-emerald-800')}>{aviso}</p>}
        <p className="text-[11px] text-muted-foreground">Confira os valores identificados antes de salvar. As setas indicam apenas aumento, redução ou estabilidade.</p>
      </div>




    </Section>
  )
}


