'use client'
import {useEffect,useState} from 'react'
import type {DocumentoEvolucoesEditaveis} from '@/lib/abrir-evolucoes-editaveis'
import {baixarEvolucoesPorLeitoPdf} from '@/lib/pdf-evolucoes-por-leito'

export default function EvolucoesEditaveisPage(){
 const [doc,setDoc]=useState<DocumentoEvolucoesEditaveis|null>(null)
 const [chave,setChave]=useState(''),[status,setStatus]=useState(''),[gerando,setGerando]=useState(false)
 useEffect(()=>{
  const key=new URLSearchParams(window.location.search).get('chave')||''
  if(!key.startsWith('p6-evolucoes-editaveis-')){setStatus('Abra as evoluções pelo botão da área premium.');return}
  setChave(key)
  try{
   const raw=localStorage.getItem(key),dados=raw?JSON.parse(raw):null
   if(!dados||typeof dados.titulo!=='string'||typeof dados.arquivo!=='string'||!Array.isArray(dados.secoes)||!dados.secoes.length||!dados.secoes.every((s:{titulo?:unknown;texto?:unknown})=>s&&typeof s.titulo==='string'&&typeof s.texto==='string'))throw Error()
   setDoc(dados)
  }catch{setStatus('Não foi possível abrir esta cópia. Gere novamente pelo painel.')}
 },[])
 const alterar=(proximo:DocumentoEvolucoesEditaveis)=>{setDoc(proximo);setStatus('Alterações não salvas')}
 const salvar=()=>{
  if(!doc)return false
  try{localStorage.setItem(chave,JSON.stringify(doc));setStatus('Alterações salvas neste navegador.');return true}
  catch{setStatus('Não foi possível salvar a cópia neste navegador.');return false}
 }
 const pdf=async()=>{
  if(!doc||gerando)return
  setGerando(true)
  const salvo=salvar()
  try{await baixarEvolucoesPorLeitoPdf(doc);setStatus(salvo?'Cópia salva e PDF editável gerado.':'PDF editável gerado. A cópia não pôde ser salva neste navegador.')}
  catch{setStatus('Não foi possível gerar o PDF. Suas edições continuam nesta tela.')}
  finally{setGerando(false)}
 }
 if(!doc)return <main className="p-6">{status||'Abrindo evoluções…'}</main>
 return <main className="min-h-dvh bg-slate-100 p-3 text-slate-900">
  <header className="sticky top-0 z-10 mx-auto mb-3 flex max-w-4xl flex-wrap items-center gap-2 rounded-lg bg-white p-3 shadow">
   <strong className="mr-auto">EVOLUÇÕES POR LEITO — EDITÁVEL</strong>
   <button type="button" onClick={salvar} className="rounded border px-3 py-2 text-sm font-semibold">Salvar alterações</button>
   <button type="button" onClick={()=>void pdf()} disabled={gerando} className="rounded bg-blue-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{gerando?'Gerando…':'Salvar e gerar PDF editável'}</button>
   <p role="status" className="w-full text-xs">{status}</p>
  </header>
  <div className="mx-auto max-w-4xl space-y-3">
   <label className="block rounded-lg bg-white p-3 text-sm font-semibold">Título<input aria-label="Título das evoluções" value={doc.titulo} onChange={event=>alterar({...doc,titulo:event.target.value})} className="mt-1 w-full rounded border p-2"/></label>
   {doc.secoes.map((secao,i)=><section key={i} className="rounded-lg border bg-white p-3 shadow-sm">
    <input aria-label={`Identificação da evolução ${i+1}`} value={secao.titulo} onChange={event=>alterar({...doc,secoes:doc.secoes.map((s,j)=>j===i?{...s,titulo:event.target.value}:s)})} className="mb-2 w-full rounded bg-blue-50 p-2 font-bold"/>
    <textarea aria-label={`Texto da evolução ${i+1}`} value={secao.texto} onChange={event=>alterar({...doc,secoes:doc.secoes.map((s,j)=>j===i?{...s,texto:event.target.value}:s)})} rows={12} className="w-full resize-y rounded border p-3 text-sm leading-relaxed"/>
   </section>)}
   <p className="pb-4 text-xs text-slate-600">Edição desta cópia. Os prontuários dos leitos permanecem preservados.</p>
  </div>
 </main>
}
