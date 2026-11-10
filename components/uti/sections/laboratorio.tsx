'use client'
import { useState } from 'react'
import { currentLab, LAB_FIELDS, labTrend, previousLab, separarLaboratoriosPorData, type LabImportBlock } from '@/lib/lab-history'
import { mesmoConteudo } from '@/lib/confirmar-salvamento'
import { calcTfg, hbBaixa, CULTURAS, PATOGENOS, resize, type LeitoState, type ColetaCulturaP6, type Cultura } from '@/lib/uti'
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

export function Laboratorio({ s, set, update, confirmarSalvamento }: SectionProps) {
  const tfg = calcTfg(s)
  const [dataColeta,setDataColeta] = useState(()=>new Date().toISOString().slice(0,10))
  const [mostrarHistorico,setMostrarHistorico] = useState(false)
  const [salvando,setSalvando]=useState(false)
  const [aviso,setAviso]=useState('')
  const [blocosImportados,setBlocosImportados]=useState<LabImportBlock[]>([])
  const [detalhesResumo,setDetalhesResumo]=useState(false)
  const [culturaSelecionada,setCulturaSelecionada] = useState<string>('')
  const [culturaAberta,setCulturaAberta] = useState(false)
  const [coletaAtiva,setColetaAtiva] = useState<string>('principal')
  const [dataSolicitacaoCultura,setDataSolicitacaoCultura] = useState(()=>new Date().toISOString().slice(0,10))
  const [dataConfirmacaoColeta,setDataConfirmacaoColeta] = useState(()=>new Date().toISOString().slice(0,10))
  const [dataResultadoCultura,setDataResultadoCultura] = useState(()=>new Date().toISOString().slice(0,10))
  const valores=currentLab(s)
  const historico=s.labHistory||[]
  const confirmar=async(confere:(dados:LeitoState)=>boolean,mensagem:string)=>{
    setSalvando(true);setAviso('SALVANDO NO BANCO...')
    const salvo=await confirmarSalvamento?.(confere)
    setSalvando(false)
    setAviso(salvo?mensagem:'AINDA NÃO SALVO NO BANCO. CONFIRA A CONEXÃO E TENTE NOVAMENTE.')
    return salvo
  }
  const separarImportacao=()=>{
    const blocos=separarLaboratoriosPorData(s.outrosLaboratorios||'',new Date().getFullYear())
    if(!blocos.length){setAviso('Cole o laboratório corrido antes de separar.');return}
    setBlocosImportados(blocos)
    setAviso(blocos.length===1&&!blocos[0].date?'A data não foi identificada. Informe-a e confirme o bloco.':`${blocos.length} bloco(s) separado(s). Confira cada data e salve individualmente.`)
  }
  const editarBloco=(id:string,patch:Partial<LabImportBlock>)=>setBlocosImportados(v=>v.map(b=>b.id===id?{...b,...patch,values:patch.text!==undefined?currentLab({...s,outrosLaboratorios:patch.text} as LeitoState):b.values}:b))
  const salvarBloco=async(bloco:LabImportBlock)=>{
    if(!bloco.date){setAviso('Informe a data deste bloco antes de salvar.');return}
    const values=bloco.values||{}
    if(!Object.keys(values).length){setAviso('Nenhum valor laboratorial foi reconhecido neste bloco. Confira o texto.');return}
    update(p=>({...p,outrosLaboratorios:'',labHistory:[...(p.labHistory||[]).filter(x=>x.date!==bloco.date),{date:bloco.date,values,text:bloco.text}].sort((a,b)=>a.date.localeCompare(b.date))}))
    const ok=await confirmar(dados=>Boolean(dados.labHistory?.some(x=>x.date===bloco.date&&x.text===bloco.text&&mesmoConteudo(x.values,values))),`LABORATÓRIO DE ${bloco.date.split('-').reverse().join('/')} SALVO NO BANCO`)
    if(ok){setBlocosImportados(v=>v.filter(x=>x.id!==bloco.id));set({outrosLaboratorios:''})}
  }
  const resumirLaboratorio=()=>{
    const valores=currentLab(s)
    const essenciais=['hb','ht','leuco','plaquetas','creat','ureia','sodio','potassio','magnesio','pcr','tfg','inr','tp','ttpa','tgo','tgp'] as const
    const detalhes=['vcm','hcm','chcm','rdw','vpm','pdw'] as const
    const campos=[...essenciais,...(detalhesResumo?detalhes:[])];
    const labels:Record<string,string>=Object.fromEntries(LAB_FIELDS.map(([key,label])=>[key,label]))
    const resumo=campos.filter(key=>valores[key]).map(key=>`${labels[key]||key.toUpperCase()} ${valores[key]}`).join(' | ')
    if(resumo)set({outrosLaboratorios:resumo});setAviso(resumo?'Resumo laboratorial gerado localmente, sem uso de API.':'Nenhum exame reconhecido para resumir.')
  }

  return (
    <Section index={3} title="Laboratório e Culturas">
      <div className="order-2 space-y-2 rounded-md border border-border bg-card/50 p-2">
        <strong className="text-sm font-extrabold">Culturas · coletas independentes</strong>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Selecionar tipo de cultura" className="min-w-0 flex-1 rounded border bg-background p-2 text-xs" value={culturaSelecionada}
            onChange={e=>{setCulturaSelecionada(e.target.value);setColetaAtiva('principal');setCulturaAberta(false)}}>
            <option value="">Selecione um tipo de cultura</option>
            {CULTURAS.map(tipo=><option key={tipo} value={tipo}>{tipo}</option>)}
          </select>
          <button type="button" disabled={!culturaSelecionada||salvando} className="rounded bg-primary px-2 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50" onClick={()=>{
            const tipo=culturaSelecionada,id=crypto.randomUUID();
            update(st=>{const anterior=st.culturas[tipo]||{on:false,detalhe:'',data:''};
              const nova:ColetaCulturaP6={id,on:true,detalhe:'',data:'',solicitacao:'',coletaConfirmada:false,resultadoData:'',sensibilidade:''};
              return {...st,culturas:{...st.culturas,[tipo]:{...anterior,coletas:[...(anterior.coletas||[]),nova]}}};
            });
            setColetaAtiva(id);setCulturaAberta(true);setAviso('NOVA COLETA CADASTRADA. PREENCHA E SALVE ESTA COLETA.');
          }}>+ Nova coleta</button>
        </div>
        {CULTURAS.filter(tipo=>s.culturas?.[tipo]?.on||s.culturas?.[tipo]?.coletas?.length).map(tipo=>{
          const grupo=s.culturas[tipo] as Cultura;
          const principalAtiva=grupo.on||Boolean(grupo.data||grupo.detalhe||grupo.solicitacao);
          const coletas=[...(principalAtiva?[{...grupo,id:'principal'}]:[]),...(grupo.coletas||[])];
          return <div key={tipo} className="space-y-1 rounded border border-border/70 p-2 text-xs">
            <strong className="text-sm font-extrabold">{tipo} · {coletas.length} coleta(s)</strong>
            {coletas.map((c,i)=><div key={c.id} className="flex flex-wrap items-start justify-between gap-2 rounded border bg-background p-1.5">
              <div className="min-w-0 flex-1 break-words">
                <b>Coleta {String(i+1).padStart(2,'0')}</b> · {c.data?'coletada '+c.data:c.solicitacao?'solicitada '+c.solicitacao:'aguarda coleta'}
                {c.detalhe?.trim()?<p><b>Resultado {c.resultadoData||''}:</b> {c.detalhe}</p>:<p>Resultado pendente</p>}
                {c.sensibilidade&&<p>Sensibilidade: {c.sensibilidade}</p>}
              </div>
              <div className="flex shrink-0 gap-1">
                <button type="button" className="rounded border px-2 py-1" onClick={()=>{setCulturaSelecionada(tipo);setColetaAtiva(c.id);setCulturaAberta(true)}}>Editar</button>
                <button type="button" className="rounded border border-red-500/50 px-2 py-1" onClick={()=>{
                  if(!window.confirm('Excluir somente esta coleta de '+tipo+'? As outras coletas permanecerão intactas.'))return;
                  update(st=>{const atual=st.culturas[tipo];if(!atual)return st;
                    if(c.id==='principal')return {...st,culturas:{...st.culturas,[tipo]:{...atual,on:false,detalhe:'',data:'',sensibilidade:'',solicitacao:'',resultadoData:'',coletaConfirmada:false}}};
                    return {...st,culturas:{...st.culturas,[tipo]:{...atual,coletas:(atual.coletas||[]).filter(item=>item.id!==c.id)}}};
                  });
                  setCulturaAberta(false);
                }}>Excluir</button>
              </div>
            </div>)}
            {(grupo.resultados||[]).length>0&&<details><summary>Resultados antigos do cadastro anterior ({grupo.resultados?.length})</summary><div className="mt-1 space-y-1">{(grupo.resultados||[]).map(item=><p key={item.id}>{item.coletaData||item.resultadoData||'Data não informada'} — {item.detalhe}{item.sensibilidade?' · '+item.sensibilidade:''}</p>)}</div></details>}
          </div>
        })}
        {culturaSelecionada&&culturaAberta&&(()=>{
          const tipo=culturaSelecionada;
          const grupo=s.culturas[tipo]||{on:false,detalhe:'',data:''};
          const atual=coletaAtiva==='principal'?grupo:(grupo.coletas||[]).find(item=>item.id===coletaAtiva);
          if(!atual)return null;
          const coleta=atual;
          const patch=(alteracao:Partial<ColetaCulturaP6>)=>update(st=>{
            const anterior=st.culturas[tipo]||{on:false,detalhe:'',data:''};
            if(coletaAtiva==='principal')return {...st,culturas:{...st.culturas,[tipo]:{...anterior,...alteracao,on:true}}};
            return {...st,culturas:{...st.culturas,[tipo]:{...anterior,coletas:(anterior.coletas||[]).map(item=>item.id===coletaAtiva?{...item,...alteracao,on:true}:item)}}};
          });
          const confirmado=coleta.coletaConfirmada===true||(coleta.coletaConfirmada===undefined&&Boolean(coleta.data));
          return <div className="space-y-2 rounded border-2 border-primary/50 bg-background p-2">
            <strong className="text-xs">EDITAR COLETA — {tipo}</strong>
            <Field label="Data da solicitação"><TextInput type="date" value={coleta.solicitacao||''} onChange={solicitacao=>patch({solicitacao})}/></Field>
            <button type="button" className="rounded border border-amber-500 px-2 py-1.5 text-xs" onClick={()=>patch({coletaConfirmada:false,data:''})}>SOLICITADA — AGUARDA COLETA</button>
            <Field label="Data da coleta"><TextInput type="date" value={coleta.data||''} onChange={data=>patch({data,coletaConfirmada:Boolean(data)})}/></Field>
            <div className="text-xs font-semibold">{confirmado?'COLETA REALIZADA':'AGUARDANDO COLETA'}</div>
            <Field label="Data do resultado"><TextInput type="date" value={coleta.resultadoData||''} onChange={resultadoData=>patch({resultadoData})}/></Field>
            <Field label="Patógeno / resultado"><AutoCompleteInput value={coleta.detalhe||''} onChange={detalhe=>patch({detalhe})} options={PATOGENOS} placeholder="Resultado desta coleta (positivo, negativo ou pendente)"/></Field>
            <Field label="Sensibilidade / antibiograma"><TextInput value={coleta.sensibilidade||''} onChange={sensibilidade=>patch({sensibilidade})} placeholder="Antibiograma desta coleta"/></Field>
            <button type="button" disabled={salvando} className="rounded border-2 border-[#056579] bg-[#056579] px-4 py-2 text-sm font-extrabold text-white disabled:opacity-50" onClick={()=>{
              const id=coletaAtiva,snapshot={solicitacao:coleta.solicitacao||'',data:coleta.data||'',detalhe:coleta.detalhe||'',resultadoData:coleta.resultadoData||'',sensibilidade:coleta.sensibilidade||''};
              void confirmar(dados=>{
                const salvo=dados.culturas?.[tipo];const registro=id==='principal'?salvo:salvo?.coletas?.find(x=>x.id===id);
                return Boolean(registro&&registro.on&&registro.solicitacao===snapshot.solicitacao&&registro.data===snapshot.data&&registro.detalhe===snapshot.detalhe&&registro.resultadoData===snapshot.resultadoData&&(registro.sensibilidade||'')===snapshot.sensibilidade);
              },'COLETA SALVA E CONFIRMADA NO BANCO').then(ok=>{if(ok)setCulturaAberta(false)});
            }}>💾 SALVAR ESTA COLETA</button>
          </div>
        })()}
        <details className="rounded border border-border/60 p-1.5 text-sm"><summary className="cursor-pointer font-extrabold">Outras culturas cadastradas</summary>
          <div className="mt-2 flex items-center gap-2"><button type="button" className="rounded border px-2" onClick={()=>update(st=>({...st,outrasCulturas:resize(st.outrasCulturas||[{texto:'',data:''}],Math.max(1,(st.outrasCulturas?.length||1)-1),()=>({texto:'',data:''}))}))}>−</button><span>{s.outrasCulturas?.length||1}</span><button type="button" className="rounded border px-2" onClick={()=>update(st=>({...st,outrasCulturas:resize(st.outrasCulturas||[{texto:'',data:''}],Math.min(10,(st.outrasCulturas?.length||1)+1),()=>({texto:'',data:''}))}))}>+</button></div>
          {(s.outrasCulturas||[{texto:'',data:''}]).map((item,j)=><Grid key={j}><Field label={'Outra cultura '+(j+1)+' / patógeno'}><AutoCompleteInput value={item.texto} onChange={texto=>update(st=>({...st,outrasCulturas:(st.outrasCulturas||[{texto:'',data:''}]).map((x,i)=>i===j?{...x,texto}:x)}))} options={PATOGENOS} placeholder="Patógeno / resultado"/></Field><Field label="Data"><TextInput type="date" value={item.data} onChange={data=>update(st=>({...st,outrasCulturas:(st.outrasCulturas||[{texto:'',data:''}]).map((x,i)=>i===j?{...x,data}:x)}))}/></Field></Grid>)}
        </details>
      </div>


      <div className="order-1 rounded-lg border p-3 space-y-3">
        <Field label="Laboratório corrido — digite apenas uma vez">
          <TextArea value={s.outrosLaboratorios||''} onChange={outrosLaboratorios=>set({outrosLaboratorios})} placeholder="Na 131, K 3,1, Hb 7,4, Leuco 15000, Cr 1,8..." />
        </Field>
        <div className="flex flex-wrap items-center gap-2 rounded border border-primary/30 bg-primary/5 p-2 text-xs">
          <button type="button" disabled={!s.outrosLaboratorios?.trim()||salvando} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" onClick={separarImportacao}>SEPARAR LABORATÓRIOS POR DATA</button>
          <button type="button" disabled={!s.outrosLaboratorios?.trim()||salvando} className="rounded border border-emerald-600 bg-emerald-600 px-3 py-2 font-semibold text-white disabled:opacity-50" onClick={resumirLaboratorio}>RESUMIR LABORATÓRIO BRUTO</button>
          <label className="flex items-center gap-1 font-semibold"><input type="checkbox" checked={detalhesResumo} onChange={e=>setDetalhesResumo(e.target.checked)}/> Incluir detalhes do hemograma/leucograma</label>
          <span className="text-muted-foreground">Uma data vira um bloco; várias datas são separadas para confirmação individual.</span>
        </div>
        {blocosImportados.length>0&&<div className="space-y-2 rounded border-2 border-primary/40 bg-background p-2" aria-label="Revisão dos laboratórios importados">
          <strong className="text-xs">CONFIRME CADA LABORATÓRIO ANTES DE SALVAR</strong>
          {blocosImportados.map((bloco,i)=><article key={bloco.id} className="space-y-2 rounded border bg-muted/20 p-2">
            <div className="flex items-center justify-between gap-2"><b className="text-xs">Bloco {i+1}</b><span className="text-[11px] text-muted-foreground">{Object.keys(bloco.values).length} valores reconhecidos</span></div>
            <label className="block text-xs font-semibold">Data {bloco.date?'identificada':'(não identificada — informe manualmente)'}<TextInput type="date" value={bloco.date} onChange={date=>editarBloco(bloco.id,{date})}/></label>
            <label className="block text-xs font-semibold">Texto deste bloco<TextArea value={bloco.text} onChange={text=>editarBloco(bloco.id,{text})} /></label>
            <div className="flex flex-wrap gap-1 text-[11px]">{LAB_FIELDS.filter(([key])=>bloco.values[key]).map(([key,label])=><span key={key} className="rounded border px-1.5 py-0.5">{label} {bloco.values[key]}</span>)}</div>
            <button type="button" disabled={salvando} className="rounded bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50" onClick={()=>void salvarBloco(bloco)}>CONFIRMAR E SALVAR ESTA DATA</button>
          </article>)}
        </div>}
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-2 text-xs font-semibold text-foreground" role="status">ClCr Cockcroft-Gault: {tfg===null?"Aguardando idade, peso e creatinina no laboratório corrido":`${tfg.toFixed(1)} mL/min (estimativa)`}</div>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Data da coleta"><TextInput type="date" value={dataColeta} onChange={setDataColeta}/></Field>
          <button type="button" disabled={salvando} className="rounded-md border-2 border-[#056579] bg-[#056579] px-4 py-2 text-sm font-extrabold text-white shadow-md disabled:opacity-50" onClick={()=>{
            if(!dataColeta||!Object.keys(valores).length)return
            if(!window.confirm('Confirmar os exames reconhecidos para '+dataColeta+'?'))return
            update(p=>({...p,labHistory:[...(p.labHistory||[]).filter(x=>x.date!==dataColeta),{date:dataColeta,values:currentLab(p),text:p.outrosLaboratorios||''}].sort((a,b)=>a.date.localeCompare(b.date))}))
            const coleta=dataColeta, texto=s.outrosLaboratorios||'', valoresSalvos=currentLab(s)
            void confirmar(dados=>Boolean(dados.labHistory?.some(item=>item.date===coleta&&item.text===texto&&mesmoConteudo(item.values,valoresSalvos))),'LABORATÓRIO SALVO NO BANCO').then(ok=>{if(ok)set({outrosLaboratorios:''})})
          }}>{salvando?'SALVANDO...':'💾 SALVAR LABORATÓRIO DESTA DATA'}</button>
          <button type="button" className="rounded-md border px-3 py-2 text-xs font-semibold" onClick={()=>setMostrarHistorico(v=>!v)}>{mostrarHistorico?'Fechar histórico':'Últimos laboratórios'}</button>
        </div>
        {aviso&&<p role={aviso.includes('AINDA NÃO')?'alert':'status'} className={'rounded border p-2 text-sm font-bold '+(aviso.includes('AINDA NÃO')?'border-red-600 text-red-700':'border-emerald-600 text-emerald-800')}>{aviso}</p>}
        <div className="flex flex-wrap gap-2 text-xs">{LAB_FIELDS.filter(([key])=>valores[key]).map(([key,label])=>{
          const datas=historico.slice().sort((a,b)=>b.date.localeCompare(a.date));const referencia=datas.find(x=>x.date<dataColeta);const trend=labTrend(valores[key]!,referencia?.values[key])
          return <span key={key} className="rounded border px-2 py-1">{label} {valores[key]} <b className={trend==='up'?'ml-1 inline-flex rounded bg-emerald-100 px-1 font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300':trend==='down'?'ml-1 inline-flex rounded bg-red-100 px-1 font-extrabold text-red-800 dark:bg-red-950 dark:text-red-300':'ml-1 font-bold text-muted-foreground'} aria-label={trend==='up'?'Aumentou':trend==='down'?'Diminuiu':trend==='same'?'Estável':'Sem comparação'}>{trend==='up'?'▲':trend==='down'?'▼':trend==='same'?'→':''}</b></span>
        })}</div>
        {mostrarHistorico&&<div className="max-h-64 overflow-auto rounded border p-2 text-xs">{historico.length?<table className="w-max min-w-full border-collapse text-left text-[11px]"><thead><tr className="sticky top-0 bg-card"><th className="sticky left-0 z-10 border-b bg-card px-2 py-1">Data</th>{LAB_FIELDS.filter(([key])=>Boolean(valores[key])||historico.some(item=>Boolean(item.values[key]))).map(([key,label])=><th key={key} className="border-b px-2 py-1 whitespace-nowrap">{label}</th>)}</tr></thead><tbody>{historico.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(item=><tr key={item.date} className="border-b"><th className="sticky left-0 bg-card px-2 py-1 whitespace-nowrap">{item.date.split('-').reverse().join('/')}<button type="button" disabled={salvando} className="ml-2 rounded border border-red-500/50 px-1.5 py-0.5 text-[10px] text-red-600 disabled:opacity-50" onClick={()=>{if(!window.confirm('Excluir o laboratório de '+item.date.split('-').reverse().join('/')+' deste paciente? Os outros dias serão preservados.'))return;update(st=>({...st,labHistory:(st.labHistory||[]).filter(x=>x.date!==item.date)}));setAviso('Exclusão solicitada. Aguarde a confirmação SALVO NO BANCO.')}}>Excluir</button></th>{LAB_FIELDS.filter(([key])=>Boolean(valores[key])||historico.some(row=>Boolean(row.values[key]))).map(([key])=><td key={key} className="px-2 py-1 whitespace-nowrap">{item.values[key]||'—'}</td>)}</tr>)}</tbody></table>:'Nenhum laboratório salvo neste leito.'}</div>}
        <p className="text-[11px] text-muted-foreground">Confira os valores identificados antes de salvar. As setas indicam apenas aumento, redução ou estabilidade.</p>
      </div>




    </Section>
  )
}


