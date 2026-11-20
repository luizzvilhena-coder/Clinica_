'use client'
import {useState} from 'react'
import type {SectionProps} from './types'

// Every field writes through the bed's identity-checked update and normal sync queue.
export function RegistrosResumoEditor({s,update,tipo}:SectionProps&{tipo:'culturas'|'11'|'17'}){
 const [nome,setNome]=useState('')
 const input='w-full min-w-0 rounded border bg-background p-2 text-sm'
 const adicionar=()=>{
  if(!nome.trim())return
  const nomeNovo=nome.trim(),id=crypto.randomUUID()
  update(st=>tipo==='17'?{...st,examesImagem:[...(st.examesImagem||[]),{id,tipo:nomeNovo,data:'',laudo:''}]}:tipo==='11'?{...st,avaliacoesEspecialistasP6:[...(st.avaliacoesEspecialistasP6||[]),{id,especialidade:nomeNovo,data:'',conduta:''}]}:{...st,culturas:{...st.culturas,[nomeNovo]:st.culturas?.[nomeNovo]||{on:true,data:'',detalhe:''}}})
  setNome('')
 }
 return <div className="space-y-3">
  <div className="flex gap-2"><input aria-label={tipo==='11'?'Nome da especialidade':tipo==='17'?'Nome do exame de imagem':'Tipo de cultura'} value={nome} onChange={e=>setNome(e.target.value)} className={input}/><button type="button" disabled={!nome.trim()} className="shrink-0 rounded border px-2" onClick={adicionar}>Adicionar</button></div>
  {tipo==='17'&&(s.examesImagem||[]).map(ex=><fieldset key={ex.id} className="space-y-2 rounded border p-2"><legend>{ex.tipo}</legend>
   <label className="block">Exame<input className={input} value={ex.tipo} onChange={e=>{const tipo=e.target.value;update(st=>({...st,examesImagem:(st.examesImagem||[]).map(x=>x.id===ex.id?{...x,tipo}:x)}))}}/></label>
   <label className="block">Data<input type="date" className={input} value={ex.data} onChange={e=>{const data=e.target.value;update(st=>({...st,examesImagem:(st.examesImagem||[]).map(x=>x.id===ex.id?{...x,data}:x)}))}}/></label>
   <label className="block">Laudo<textarea rows={5} className={input} value={ex.laudo} onChange={e=>{const laudo=e.target.value;update(st=>({...st,examesImagem:(st.examesImagem||[]).map(x=>x.id===ex.id?{...x,laudo,solicitado:laudo.trim()?false:x.solicitado}:x),p6Pendencias:(st.p6Pendencias||[]).map(x=>x.id==='imagem:'+ex.id&&laudo.trim()?{...x,status:'Concluída'}:x)}))}}/></label>
   <button type="button" className="rounded border px-2 py-1 text-destructive" onClick={()=>update(st=>({...st,examesImagem:(st.examesImagem||[]).filter(x=>x.id!==ex.id),p6Pendencias:(st.p6Pendencias||[]).filter(x=>x.id!=='imagem:'+ex.id)}))}>Excluir exame</button>
  </fieldset>)}
  {tipo==='11'&&[...(s.avaliacoesEspecialistasP6||[]).map(x=>({...x,legado:false})),...Object.keys(s.avaliacaoPreviaEspecialistas||{}).filter(k=>s.avaliacaoPreviaEspecialistas[k]).map(k=>({id:k,especialidade:k,...s.avaliacaoPreviaDetalhes?.[k],legado:true}))].map(ex=>{
   const patch=(dados:{data?:string;conduta?:string})=>update(st=>ex.legado?{...st,avaliacaoPreviaDetalhes:{...st.avaliacaoPreviaDetalhes,[ex.id]:{...(st.avaliacaoPreviaDetalhes?.[ex.id]||{data:'',conduta:''}),...dados}}}:{...st,avaliacoesEspecialistasP6:(st.avaliacoesEspecialistasP6||[]).map(x=>x.id===ex.id?{...x,...dados}:x)})
   return <fieldset key={(ex.legado?'legado:':'')+ex.id} className="space-y-2 rounded border p-2"><legend>{ex.especialidade}</legend>
    <label className="block">Data<input className={input} type="date" value={ex.data||''} onChange={e=>patch({data:e.target.value})}/></label>
    <label className="block">Avaliação / recomendações<textarea className={input} rows={5} value={ex.conduta||''} onChange={e=>patch({conduta:e.target.value})}/></label>
    <button type="button" className="rounded border px-2 py-1 text-destructive" onClick={()=>update(st=>ex.legado?{...st,avaliacaoPreviaEspecialistas:{...st.avaliacaoPreviaEspecialistas,[ex.id]:false}}:{...st,avaliacoesEspecialistasP6:(st.avaliacoesEspecialistasP6||[]).filter(x=>x.id!==ex.id)})}>Excluir avaliação</button>
   </fieldset>
  })}
  {tipo==='culturas'&&Object.entries(s.culturas||{}).filter(([,g])=>g.on||g.data||g.detalhe||g.coletas?.length||g.resultados?.length).map(([nome,g])=><fieldset key={nome} className="space-y-2 rounded border p-2"><legend>{nome}</legend>
   {[{...g,id:'principal'},...(g.coletas||[])].map(c=>{
    const patch=(dados:{data?:string;detalhe?:string;sensibilidade?:string})=>update(st=>{const grupo=st.culturas[nome];return {...st,culturas:{...st.culturas,[nome]:c.id==='principal'?{...grupo,...dados,on:true}:{...grupo,coletas:(grupo.coletas||[]).map(x=>x.id===c.id?{...x,...dados,on:true}:x)}}}})
    return <div key={c.id} className="space-y-1 rounded border p-2"><label className="block">Data da coleta<input type="date" className={input} value={c.data||''} onChange={e=>patch({data:e.target.value})}/></label><label className="block">Resultado<textarea className={input} rows={3} value={c.detalhe||''} onChange={e=>patch({detalhe:e.target.value})}/></label><label className="block">Sensibilidade<input className={input} value={c.sensibilidade||''} onChange={e=>patch({sensibilidade:e.target.value})}/></label></div>
   })}
   {(g.resultados||[]).map(r=><label key={r.id} className="block">Resultado {r.resultadoData}<textarea rows={3} className={input} value={r.detalhe} onChange={e=>{const detalhe=e.target.value;update(st=>({...st,culturas:{...st.culturas,[nome]:{...st.culturas[nome],resultados:(st.culturas[nome].resultados||[]).map(x=>x.id===r.id?{...x,detalhe}:x)}}}))}}/></label>)}
  </fieldset>)}
  {tipo==='culturas'&&(s.outrasCulturas||[]).map((c,i)=><label key={i} className="block">Outra cultura<textarea className={input} value={c.texto} onChange={e=>{const texto=e.target.value;update(st=>({...st,outrasCulturas:(st.outrasCulturas||[]).map((x,j)=>j===i?{...x,texto}:x)}))}}/></label>)}
 </div>
}
