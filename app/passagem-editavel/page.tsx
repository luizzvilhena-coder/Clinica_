'use client'
import { useEffect,useState } from 'react'
import { downloadPlantaoColumnsPdf } from '@/lib/pdf-download'
import type { PassagemEditavel } from '@/components/uti/relatorio-plantao'
type Documento={title:string;beds:PassagemEditavel;filename:string}
export default function PassagemEditavelPage(){
 const [doc,setDoc]=useState<Documento|null>(null)
 const [key,setKey]=useState('')
 const [status,setStatus]=useState('')
 useEffect(()=>{
  const chave=new URLSearchParams(window.location.search).get('chave')||''
  setKey(chave)
  try{const raw=localStorage.getItem(chave);if(raw){const parsed=JSON.parse(raw) as Documento;if(Array.isArray(parsed.beds))setDoc(parsed)}}catch{setStatus('Não foi possível carregar a passagem.')}
 },[])
 const salvar=()=>{if(!doc)return;try{localStorage.setItem(key,JSON.stringify(doc));setStatus('Alterações salvas neste navegador.')}catch{setStatus('Erro ao salvar.')}}
 const alterar=(fn:(d:Documento)=>void)=>setDoc(prev=>{if(!prev)return prev;const copy:Documento=JSON.parse(JSON.stringify(prev));fn(copy);setStatus('Alterações ainda não salvas.');return copy})
 const pdf=()=>{if(!doc)return;try{localStorage.setItem(key,JSON.stringify(doc));downloadPlantaoColumnsPdf(doc.filename,doc.title,doc.beds);setStatus('PDF gerado com as alterações.')}catch{setStatus('Falha ao gerar o PDF.')}}
 if(!doc)return <main className="p-6 text-sm">{status||'Nenhuma passagem encontrada. Abra o editor pelo painel do PSM.'}</main>
 return <main className="min-h-screen bg-slate-100 p-3 text-slate-900 md:p-6">
  <div className="sticky top-0 z-10 mb-4 flex flex-wrap items-center gap-2 rounded-lg border bg-white p-3 shadow-sm"><strong className="mr-auto text-sm">PASSAGEM DE PLANTÃO — EDITÁVEL</strong><button type="button" onClick={salvar} className="rounded border border-slate-400 px-4 py-2 text-sm font-semibold">Salvar alterações</button><button type="button" onClick={pdf} className="rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Salvar e gerar PDF</button><span role="status" className="w-full text-xs text-slate-600">{status}</span></div>
  <div className="mx-auto max-w-[1191px] bg-white p-5 shadow-lg"><textarea aria-label="Título da passagem" value={doc.title} onChange={e=>alterar(d=>{d.title=e.target.value})} rows={2} className="mb-3 w-full resize-y border-0 text-[15px] font-bold text-[#10243b] outline-offset-2"/>
  {doc.beds.map((bed,bi)=><section key={bi} className="mb-4 break-inside-avoid"><input aria-label={'Título leito '+(bi+1)} value={bed.title} onChange={e=>alterar(d=>{d.beds[bi].title=e.target.value})} className="mb-1 w-full bg-[#e6f0fb] px-2 py-1.5 text-sm font-bold text-[#10243b]"/><div className="grid grid-cols-5 gap-2">{bed.columns.map((col,ci)=><div key={ci} className="min-w-0"><input aria-label={'Coluna '+(ci+1)} value={col.title} onChange={e=>alterar(d=>{d.beds[bi].columns[ci].title=e.target.value})} className="w-full bg-[#e6f0fb] px-1 py-1 text-[10px] font-bold uppercase text-[#12283e]"/>{col.entries.map((entry,ei)=><div key={ei} className="mt-1"><input aria-label="Subtítulo" value={entry.label} onChange={e=>alterar(d=>{d.beds[bi].columns[ci].entries[ei].label=e.target.value})} className="w-full text-[10px] font-bold uppercase"/><textarea aria-label="Texto editável da passagem" value={entry.text} onChange={e=>alterar(d=>{d.beds[bi].columns[ci].entries[ei].text=e.target.value})} rows={Math.max(2,Math.min(8,Math.ceil(entry.text.length/27)))} className="w-full resize-y rounded border border-transparent p-1 text-[11px] leading-snug hover:border-slate-300 focus:border-blue-500 focus:outline-none"/></div>)}</div>)}</div></section>)}
  </div><p className="mx-auto mt-3 max-w-[1191px] text-xs text-slate-600">A edição altera somente esta cópia da passagem. O PDF utiliza o mesmo gerador e layout da exportação original. Salvo apenas neste navegador.</p>
 </main>
}
