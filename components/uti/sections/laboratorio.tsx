'use client'
import { useState } from 'react'
import { currentLab, LAB_FIELDS, labTrend, previousLab } from '@/lib/lab-history'
import { mesmoConteudo } from '@/lib/confirmar-salvamento'
import { calcTfg, hbBaixa, CULTURAS, PATOGENOS, resize, type LeitoState } from '@/lib/uti'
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
  const [culturaSelecionada,setCulturaSelecionada] = useState<string>('')
  const [culturaAberta,setCulturaAberta] = useState(false)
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

  return (
    <Section index={3} title="Laboratório e Culturas">
      <div className="space-y-2 rounded-md border border-border bg-card/50 p-2">
        <strong className="text-xs">Culturas · cadastro compacto</strong>
        <div className="flex items-center gap-2">
          <select aria-label="Selecionar cultura" className="min-w-0 flex-1 rounded border border-border bg-background p-2 text-xs" value={culturaSelecionada} onChange={e=>{setCulturaSelecionada(e.target.value);setCulturaAberta(true)}}><option value="">Selecione uma cultura</option>{CULTURAS.map(tipo=><option key={tipo} value={tipo}>{tipo}</option>)}</select>
          <button type="button" className="rounded bg-primary px-2 py-1.5 text-xs text-primary-foreground" onClick={()=>{if(culturaSelecionada)setCulturaAberta(true)}} disabled={!culturaSelecionada}>+ Adicionar</button>
        </div>
        {culturaAberta&&Boolean(culturaSelecionada)&&(()=>{
          const cultura=s.culturas[culturaSelecionada]??{on:false,detalhe:'',data:'',sensibilidade:''}
          const patch=(alteracao:Partial<typeof cultura>)=>update(st=>({...st,culturas:{...st.culturas,[culturaSelecionada]:{...st.culturas[culturaSelecionada],...alteracao,on:true}}}))
          const confirmado=cultura.coletaConfirmada===true||(cultura.coletaConfirmada===undefined&&Boolean(cultura.data))
          const resultado=Boolean(cultura.detalhe?.trim())
          return <div className="space-y-2 rounded border border-border bg-background p-2">
            <div className="text-xs font-semibold">ETAPAS DA CULTURA — {resultado?'RESULTADO DISPONÍVEL':confirmado?'COLETA REALIZADA · AGUARDA RESULTADO':'SOLICITADA · AGUARDA COLETA'}</div>
            <Field label="Data da solicitação"><TextInput type="date" value={cultura.solicitacao||dataSolicitacaoCultura} onChange={data=>{setDataSolicitacaoCultura(data);patch({solicitacao:data})}}/></Field>
            <button type="button" className="rounded border border-amber-500 px-3 py-1.5 text-xs font-semibold" onClick={()=>{patch({solicitacao:cultura.solicitacao||dataSolicitacaoCultura,coletaConfirmada:false,data:'',detalhe:'',resultadoData:''});}}>SOLICITADA — AGUARDA COLETA</button>
            <div className="grid grid-cols-2 items-end gap-2">
              <Field label="Data da coleta realizada"><TextInput type="date" value={confirmado?cultura.data:dataConfirmacaoColeta} onChange={data=>{setDataConfirmacaoColeta(data);patch({data,coletaConfirmada:true})}}/></Field>
              <button type="button" disabled={!((confirmado?cultura.data:dataConfirmacaoColeta))} className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50" onClick={()=>patch({solicitacao:cultura.solicitacao||dataSolicitacaoCultura,coletaConfirmada:true,data:cultura.data||dataConfirmacaoColeta})}>CONFIRMAR COLETA REALIZADA</button>
            </div>
            <Field label="Data do resultado"><TextInput type="date" value={cultura.resultadoData||dataResultadoCultura} onChange={data=>{setDataResultadoCultura(data);if(resultado)patch({resultadoData:data})}}/></Field>
            <Field label="Patógeno / resultado"><AutoCompleteInput value={cultura.detalhe} onChange={detalhe=>patch({detalhe,resultadoData:detalhe.trim()?(cultura.resultadoData||dataResultadoCultura):''})} options={PATOGENOS} placeholder="Registrar somente quando o resultado estiver disponível"/></Field>
            <Field label="Sensibilidade"><TextInput value={cultura.sensibilidade||''} onChange={sensibilidade=>patch({sensibilidade})} placeholder="Antibiograma / sensibilidade"/></Field>
            {Boolean(cultura.detalhe?.trim())&&<button type="button" disabled={salvando} className="rounded-md border border-emerald-600 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-800 disabled:opacity-50 dark:text-emerald-200" onClick={()=>{
              const tipo=culturaSelecionada;
              const anterior=s.culturas[tipo];
              if(!anterior?.detalhe?.trim())return;
              if(!window.confirm('Adicionar outro resultado de '+tipo+'?\\n\\nO resultado atual será preservado no histórico desta cultura. Uma nova caixa ficará disponível para registrar outro resultado, inclusive na mesma data.'))return;
              const id=crypto.randomUUID();
              update(st=>{
                const c=st.culturas[tipo];
                if(!c?.detalhe?.trim())return st;
                return {...st,culturas:{...st.culturas,[tipo]:{...c,
                  resultados:[...(c.resultados||[]),{id,detalhe:c.detalhe,resultadoData:c.resultadoData||'',sensibilidade:c.sensibilidade||'',coletaData:c.data||''}],
                  detalhe:'',resultadoData:'',sensibilidade:''
                }}};
              });
              setDataResultadoCultura(new Date().toISOString().slice(0,10));
              setAviso('RESULTADO ANTERIOR PRESERVADO. PREENCHA E SALVE O NOVO RESULTADO.');
            }}>+ NOVO RESULTADO DA MESMA CULTURA</button>}
            {(cultura.resultados||[]).length>0&&<div className="space-y-1 rounded border border-emerald-500/30 p-2 text-xs">
              <strong>Resultados anteriores desta cultura ({cultura.resultados?.length||0})</strong>
              {(cultura.resultados||[]).map(item=><div key={item.id} className="rounded border bg-card p-1.5">
                <span className="font-bold">{item.resultadoData||'Sem data registrada'}</span> · {item.detalhe}
                {item.sensibilidade&&<p>Sensibilidade: {item.sensibilidade}</p>}
              </div>)}
            </div>}
            <button type="button" disabled={salvando} className="rounded border-2 border-[#056579] bg-[#056579] px-4 py-2 text-sm font-extrabold text-white shadow-md disabled:opacity-50" onClick={()=>{const tipo=culturaSelecionada,solicitacao=cultura.solicitacao||dataSolicitacaoCultura,detalhe=cultura.detalhe,data=cultura.data,sensibilidade=cultura.sensibilidade;patch({solicitacao});void confirmar(dados=>{const salvo=dados.culturas?.[tipo];return Boolean(salvo?.on&&salvo.solicitacao===solicitacao&&salvo.detalhe===detalhe&&salvo.data===data&&salvo.sensibilidade===sensibilidade)},'CULTURA SALVA NO BANCO').then(ok=>{if(ok)setCulturaAberta(false)})}}>{salvando?'SALVANDO...':'💾 SALVAR CULTURA'}</button>
          </div>
        })()}
        <div className="space-y-1">
          {CULTURAS.filter(tipo=>s.culturas[tipo]?.on).map(tipo=>{const c=s.culturas[tipo];const coletada=c.coletaConfirmada===true||(c.coletaConfirmada===undefined&&Boolean(c.data));return <div key={tipo} className="flex items-start justify-between gap-2 rounded border border-border/60 bg-background p-1.5 text-xs">
            <div className="min-w-0 break-words"><b>{tipo}</b> · {c.detalhe?.trim()?'RESULTADO DISPONÍVEL: '+c.detalhe:coletada?'COLETA REALIZADA '+c.data+' · AGUARDA RESULTADO':'AGUARDA COLETA'}{c.sensibilidade?' · Sensibilidade: '+c.sensibilidade:''}{(c.resultados||[]).length>0&&<div className="mt-1 space-y-1"><b>{c.resultados?.length} resultado(s) anterior(es):</b>{(c.resultados||[]).map(item=><p key={item.id} className="break-words">• {item.resultadoData||'Sem data'} — {item.detalhe}{item.sensibilidade?' · Sensibilidade: '+item.sensibilidade:''}</p>)}</div>}</div>
            <div className="flex shrink-0 gap-1"><button type="button" className="rounded border px-1.5" onClick={()=>{setCulturaSelecionada(tipo);setCulturaAberta(true)}}>Editar</button><button type="button" className="rounded border px-1.5" onClick={()=>update(st=>({...st,culturas:{...st.culturas,[tipo]:{...st.culturas[tipo],on:false}},p6Pendencias:(st.p6Pendencias||[]).filter(p=>p.id!=='cultura:'+tipo)}))}>Excluir</button></div>
          </div>})}
        </div>
        <details className="rounded border border-border/60 p-1.5 text-xs"><summary className="cursor-pointer">Outras culturas cadastradas</summary>
          <div className="mt-2 flex items-center gap-2"><button type="button" className="rounded border px-2" onClick={()=>update(st=>({...st,outrasCulturas:resize(st.outrasCulturas||[{texto:'',data:''}],Math.max(1,(st.outrasCulturas?.length||1)-1),()=>({texto:'',data:''}))}))}>−</button><span>{s.outrasCulturas?.length||1}</span><button type="button" className="rounded border px-2" onClick={()=>update(st=>({...st,outrasCulturas:resize(st.outrasCulturas||[{texto:'',data:''}],Math.min(10,(st.outrasCulturas?.length||1)+1),()=>({texto:'',data:''}))}))}>+</button></div>
          {(s.outrasCulturas||[{texto:'',data:''}]).map((item,j)=><Grid key={j}><Field label={'Outra cultura '+(j+1)+' / patógeno'}><AutoCompleteInput value={item.texto} onChange={texto=>update(st=>({...st,outrasCulturas:(st.outrasCulturas||[{texto:'',data:''}]).map((x,i)=>i===j?{...x,texto}:x)}))} options={PATOGENOS} placeholder="Patógeno / resultado"/></Field><Field label="Data"><TextInput type="date" value={item.data} onChange={data=>update(st=>({...st,outrasCulturas:(st.outrasCulturas||[{texto:'',data:''}]).map((x,i)=>i===j?{...x,data}:x)}))}/></Field></Grid>)}
        </details>
      </div>


      <div className="rounded-lg border p-3 space-y-3">
        <Field label="Laboratório corrido — digite apenas uma vez">
          <TextArea value={s.outrosLaboratorios||''} onChange={outrosLaboratorios=>set({outrosLaboratorios})} placeholder="Na 131, K 3,1, Hb 7,4, Leuco 15000, Cr 1,8..." />
        </Field>
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-2 text-xs font-semibold text-foreground" role="status">ClCr Cockcroft-Gault: {tfg===null?"Aguardando idade, peso e creatinina no laboratório corrido":`${tfg.toFixed(1)} mL/min (estimativa)`}</div>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Data da coleta"><TextInput type="date" value={dataColeta} onChange={setDataColeta}/></Field>
          <button type="button" disabled={salvando} className="rounded-md border-2 border-[#056579] bg-[#056579] px-4 py-2 text-sm font-extrabold text-white shadow-md disabled:opacity-50" onClick={()=>{
            if(!dataColeta||!Object.keys(valores).length)return
            if(!window.confirm('Confirmar os exames reconhecidos para '+dataColeta+'?'))return
            update(p=>({...p,labHistory:[...(p.labHistory||[]).filter(x=>x.date!==dataColeta),{date:dataColeta,values:currentLab(p),text:p.outrosLaboratorios||''}].sort((a,b)=>a.date.localeCompare(b.date))}))
            const coleta=dataColeta, texto=s.outrosLaboratorios||'', valoresSalvos=currentLab(s)
            void confirmar(dados=>Boolean(dados.labHistory?.some(item=>item.date===coleta&&item.text===texto&&mesmoConteudo(item.values,valoresSalvos))),'LABORATÓRIO SALVO NO BANCO')
          }}>{salvando?'SALVANDO...':'💾 SALVAR LABORATÓRIO DESTA DATA'}</button>
          <button type="button" className="rounded-md border px-3 py-2 text-xs font-semibold" onClick={()=>setMostrarHistorico(v=>!v)}>{mostrarHistorico?'Fechar histórico':'Últimos laboratórios'}</button>
        </div>
        {aviso&&<p role={aviso.includes('AINDA NÃO')?'alert':'status'} className={'rounded border p-2 text-sm font-bold '+(aviso.includes('AINDA NÃO')?'border-red-600 text-red-700':'border-emerald-600 text-emerald-800')}>{aviso}</p>}
        <div className="flex flex-wrap gap-2 text-xs">{LAB_FIELDS.filter(([key])=>valores[key]).map(([key,label])=>{
          const datas=historico.slice().sort((a,b)=>b.date.localeCompare(a.date));const referencia=datas.find(x=>x.date<dataColeta);const trend=labTrend(valores[key]!,referencia?.values[key])
          return <span key={key} className="rounded border px-2 py-1">{label} {valores[key]} <b className={trend==='up'?'ml-1 inline-flex rounded bg-emerald-100 px-1 font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300':trend==='down'?'ml-1 inline-flex rounded bg-red-100 px-1 font-extrabold text-red-800 dark:bg-red-950 dark:text-red-300':'ml-1 font-bold text-muted-foreground'} aria-label={trend==='up'?'Aumentou':trend==='down'?'Diminuiu':trend==='same'?'Estável':'Sem comparação'}>{trend==='up'?'▲':trend==='down'?'▼':trend==='same'?'→':''}</b></span>
        })}</div>
        {mostrarHistorico&&<div className="max-h-64 overflow-auto rounded border p-2 text-xs">{historico.length?<table className="w-max min-w-full border-collapse text-left text-[11px]"><thead><tr className="sticky top-0 bg-card"><th className="sticky left-0 z-10 border-b bg-card px-2 py-1">Data</th>{LAB_FIELDS.filter(([key])=>Boolean(valores[key])||historico.some(item=>Boolean(item.values[key]))).map(([key,label])=><th key={key} className="border-b px-2 py-1 whitespace-nowrap">{label}</th>)}</tr></thead><tbody>{historico.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(item=><tr key={item.date} className="border-b"><th className="sticky left-0 bg-card px-2 py-1 whitespace-nowrap">{item.date.split('-').reverse().join('/')}</th>{LAB_FIELDS.filter(([key])=>Boolean(valores[key])||historico.some(row=>Boolean(row.values[key]))).map(([key])=><td key={key} className="px-2 py-1 whitespace-nowrap">{item.values[key]||'—'}</td>)}</tr>)}</tbody></table>:'Nenhum laboratório salvo neste leito.'}</div>}
        <p className="text-[11px] text-muted-foreground">Confira os valores identificados antes de salvar. As setas indicam apenas aumento, redução ou estabilidade.</p>
      </div>




    </Section>
  )
}

