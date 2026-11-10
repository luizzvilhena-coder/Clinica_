import {useState} from 'react'\nimport type {SectionProps} from '../types'

export function ExamesImagem({s,update}:SectionProps){
  const [regiao,setRegiao]=useState('')
  const [tipo,setTipo]=useState('TC')
  const [data,setData]=useState('')
  const [laudo,setLaudo]=useState('')
  const [outro,setOutro]=useState('')
  const [edit,setEdit]=useState<{id:string;data:string;laudo:string}|null>(null)
  const dataBR=(valor:string)=>valor||'Sem data registrada'

  return <div className="space-y-2 rounded border p-2">
    <div className="grid grid-cols-2 gap-2">
      <select aria-label="Tipo do exame" value={tipo} onChange={e=>setTipo(e.target.value)} className="rounded border bg-background p-2">
        {['TC','RX','USG','RM','Ecocardiograma transtorácico','Ecocardiograma transesofágico','Doppler venoso','Outro'].map(x=><option key={x}>{x}</option>)}
      </select>
      <label className="flex flex-col gap-1 text-xs font-medium">Data do exame (opcional)
        <input aria-label="Data do exame" type="date" value={data} onChange={e=>setData(e.target.value)} className="rounded border bg-background p-2"/>
      </label>
    </div>
    {tipo==='TC'&&<input aria-label="Região da tomografia" value={regiao} onChange={e=>setRegiao(e.target.value)} placeholder="Região da TC: crânio, tórax, abdome..." className="w-full rounded border bg-background p-2"/>}
    {tipo==='RX'&&<div className="p6-rx-skeleton rounded-lg border border-cyan-300/60 bg-cyan-50/40 p-2" aria-label="Esqueleto ilustrativo de RX de tórax">
      <div className="mb-1 text-sm font-bold uppercase text-cyan-800">RX DE TÓRAX · GUIA</div>
      <svg viewBox="0 0 220 120" className="h-28 w-full" role="img"><path d="M110 18 C92 8 75 15 70 35 L62 90 C78 105 94 108 110 108 C126 108 142 105 158 90 L150 35 C145 15 128 8 110 18Z" fill="none" stroke="currentColor" strokeWidth="3"/><path d="M110 20V103 M75 30 Q110 52 145 30 M72 48 Q110 70 148 48 M68 66 Q110 86 152 66 M66 84 Q110 101 154 84" fill="none" stroke="currentColor" strokeWidth="2" opacity=".8"/><path d="M85 24 Q55 42 62 92 M135 24 Q165 42 158 92" fill="none" stroke="currentColor" strokeWidth="4" opacity=".65"/><circle cx="110" cy="20" r="5" fill="currentColor"/></svg>
    </div>}
    {tipo==='Outro'&&<input aria-label="Nome do exame" value={outro} onChange={e=>setOutro(e.target.value)} placeholder="Nome do exame" className="w-full rounded border p-2"/>}
    <textarea aria-label="Laudo" value={laudo} onChange={e=>setLaudo(e.target.value)} rows={4} className="w-full rounded border bg-background p-2" placeholder="Laudo do exame"/>
    <button type="button" disabled={!laudo.trim()||(tipo==='Outro'&&!outro.trim())||(tipo==='TC'&&!regiao.trim())} className="rounded bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50" onClick={()=>{update(st=>({...st,examesImagem:[...(st.examesImagem||[]),{id:String(Date.now()),tipo:tipo==='TC'?'TC DE '+regiao.trim():tipo==='Outro'?outro:tipo,data,laudo,solicitado:false}]}));setLaudo('');setData('')}}>+ Salvar exame</button>

    {(s.examesImagem||[]).filter(x=>!!x.laudo.trim()).map(x=><div key={x.id} className="rounded border p-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b>{x.tipo} · {dataBR(x.data)} · RESULTADO REGISTRADO</b>
        <div className="flex gap-2">
          <button type="button" className="rounded border px-2 py-1 text-xs font-semibold" onClick={()=>setEdit({id:x.id,data:x.data||'',laudo:x.laudo||''})}>Editar</button>
          <button type="button" className="rounded border px-2 py-1 text-xs" onClick={()=>{update(st=>({...st,examesImagem:(st.examesImagem||[]).filter(a=>a.id!==x.id),p6Pendencias:(st.p6Pendencias||[]).filter(p=>p.id!=='imagem:'+x.id)}));if(edit?.id===x.id)setEdit(null)}}>Excluir</button>
        </div>
      </div>
      {edit?.id===x.id
        ? <div className="mt-2 space-y-2 rounded border border-primary/40 p-2">
            <label className="flex flex-col gap-1 text-xs font-semibold">Data do exame (opcional)
              <input aria-label={'Data do exame '+x.tipo} type="date" value={edit.data} onChange={e=>setEdit(v=>v?{...v,data:e.target.value}:v)} className="w-full rounded border bg-background p-2 text-sm font-normal"/>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold">Laudo / resultado
              <textarea aria-label={'Editar laudo '+x.tipo} value={edit.laudo} rows={4} onChange={e=>setEdit(v=>v?{...v,laudo:e.target.value}:v)} className="w-full rounded border bg-background p-2 text-sm font-normal"/>
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="rounded bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground" disabled={!edit.laudo.trim()} onClick={()=>{const atual=edit;update(st=>({...st,examesImagem:(st.examesImagem||[]).map(a=>a.id===atual.id?{...a,data:atual.data,laudo:atual.laudo}:a),p6Pendencias:(st.p6Pendencias||[]).map(p=>p.id==='imagem:'+atual.id?{...p,status:atual.laudo.trim()?'Concluída':'Pendente'}:p)}));setEdit(null)}}>Salvar alterações</button>
              <button type="button" className="rounded border px-3 py-1.5 text-xs" onClick={()=>setEdit(null)}>Cancelar</button>
            </div>
          </div>
        : <p className="mt-2 whitespace-pre-wrap text-sm">{x.laudo}</p>}
    </div>)}
  </div>
}
