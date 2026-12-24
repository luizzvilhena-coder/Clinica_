'use client'
import {useEffect,useRef,useState} from 'react'
import {abrirUltimaEvolucaoEditavel,buscarCopiasLocaisEvolucoes,consultarUltimasEvolucoes,salvarUltimasEvolucoes} from '@/lib/abrir-evolucoes-editaveis'
import {documentoEvolucoesValido,setorDocumentoEvolucoes,type DocumentoEvolucoesEditaveis} from '@/lib/documento-evolucoes'
import {baixarEvolucoesPorLeitoPdf} from '@/lib/pdf-evolucoes-por-leito'
import {AjusteFonteEvolucao} from '@/components/uti/ajuste-fonte-evolucao'

export default function EvolucoesEditaveisPage(){
 const [doc,setDoc]=useState<DocumentoEvolucoesEditaveis|null>(null)
 const [chave,setChave]=useState(''),[setor,setSetor]=useState('UTI'),[status,setStatus]=useState(''),[ocupado,setOcupado]=useState(false)
 const [copias,setCopias]=useState<ReturnType<typeof buscarCopiasLocaisEvolucoes>>([])
 const revisaoRef=useRef<number|null>(null),edicaoRef=useRef(0),ocupadoRef=useRef(false)
 useEffect(()=>{
  let ativo=true
  const iniciar=async()=>{
   const params=new URLSearchParams(window.location.search),key=params.get('chave')||''
   let contexto=params.get('setor')||'UTI',semente:DocumentoEvolucoesEditaveis|null=null
   if(key.startsWith('p6-evolucoes-editaveis-')){
    try{const dado=JSON.parse(localStorage.getItem(key)||'null');if(documentoEvolucoesValido(dado)){semente=dado;contexto=params.get('setor')||setorDocumentoEvolucoes(dado);setDoc(dado);setChave(key)}}catch{}
   }
   setSetor(contexto)
   try{
    const ultima=await consultarUltimasEvolucoes(contexto)
    if(!ativo)return
    revisaoRef.current=ultima.revisao
    if(semente)return
    if(ultima.documento){
     setDoc(ultima.documento);setStatus('Última edição salva'+(ultima.atualizado_em?' em '+new Date(ultima.atualizado_em).toLocaleString('pt-BR'):'')+' carregada. Você pode continuar editando.')
     const novaChave='p6-evolucoes-editaveis-recuperada-'+encodeURIComponent(contexto);setChave(novaChave)
     try{localStorage.setItem(novaChave,JSON.stringify(ultima.documento))}catch{}
    }else{
     const locais=buscarCopiasLocaisEvolucoes(contexto);setCopias(locais)
     setStatus(locais.length?'Não há edição salva no banco ainda. Você pode recuperar uma cópia deste navegador abaixo.':'Nenhuma edição salva ainda. Gere as evoluções na área premium e clique em Salvar alterações.')
    }
   }catch(e){if(ativo){setStatus((e instanceof Error?e.message:'Não foi possível carregar a última edição.')+(semente?' Sua cópia continua aberta.':''));if(!semente)setCopias(buscarCopiasLocaisEvolucoes(contexto))}}
  }
  void iniciar()
  return()=>{ativo=false}
 },[])
 const alterar=(proximo:DocumentoEvolucoesEditaveis)=>{edicaoRef.current++;setDoc(proximo);setStatus('Alterações não salvas')}
 const salvar=async()=>{
  if(!doc)return false
  const snapshot={...doc,setor},edicao=edicaoRef.current
  try{localStorage.setItem(chave,JSON.stringify(snapshot))}catch{}
  try{
   if(revisaoRef.current===null)revisaoRef.current=(await consultarUltimasEvolucoes(setor)).revisao
   const resultado=await salvarUltimasEvolucoes(setor,snapshot,revisaoRef.current)
   revisaoRef.current=resultado.revisao
   setStatus(edicao===edicaoRef.current?'Última edição salva. Disponível para reabrir e editar também em outro dispositivo.':'Edição anterior salva. Há novas alterações nesta tela para salvar.')
   return true
  }catch(e){setStatus((e instanceof Error?e.message:'Não foi possível salvar no banco.')+' A edição continua nesta tela; não foi confirmada como última salva.');return false}
 }
 const executar=async(gerarPdf=false)=>{
  if(!doc||ocupadoRef.current)return
  ocupadoRef.current=true;setOcupado(true)
  const edicaoAoGerar=edicaoRef.current
  try{
   const confirmado=await salvar()
   if(gerarPdf){await baixarEvolucoesPorLeitoPdf(doc);if(confirmado)setStatus(edicaoAoGerar===edicaoRef.current?'Última edição salva e PDF editável gerado.':'PDF gerado com a edição salva. Há novas alterações nesta tela para salvar.')}
  }catch{setStatus('Não foi possível gerar o PDF. Suas edições continuam nesta tela.')}
  finally{ocupadoRef.current=false;setOcupado(false)}
 }
 if(!doc)return <main className="p-6"><p role="status">{status||'Abrindo evoluções…'}</p>{copias.length>0&&<div className="mt-4 space-y-2"><p className="text-sm">Cópias locais anteriores — escolha a que deseja recuperar e depois salve.</p>{copias.map((c,i)=><button key={c.chave} type="button" onClick={()=>{setDoc(c.documento);setChave(c.chave);setStatus('Cópia local recuperada. Clique em Salvar alterações para deixá-la disponível como última salva.')}} className="block rounded border p-3 text-left text-sm">Recuperar cópia {i+1}: {c.documento.titulo}</button>)}</div>}</main>
 return <main className="min-h-dvh bg-slate-100 p-3 text-slate-900">
  <header className="sticky top-0 z-10 mx-auto mb-3 flex max-w-4xl flex-wrap items-center gap-2 rounded-lg bg-white p-3 shadow" data-p6-acoes="campo">
   <strong className="mr-auto">EVOLUÇÕES POR LEITO — EDITÁVEL</strong>
   <button type="button" onClick={()=>abrirUltimaEvolucaoEditavel(setor)} className="rounded border px-3 py-2 text-sm font-semibold" data-p6-acao="secundaria">Abrir última edição salva</button>
   <button type="button" onClick={()=>void executar()} disabled={ocupado} className="rounded border px-3 py-2 text-sm font-semibold disabled:opacity-50" data-p6-acao="principal">{ocupado?'Salvando…':'Salvar alterações'}</button>
   <button type="button" onClick={()=>void executar(true)} disabled={ocupado} className="rounded bg-blue-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" data-p6-acao="documento">Salvar e gerar PDF editável</button>
   <AjusteFonteEvolucao chave="por-leito" seletor="[data-fonte-evolucao-por-leito]" global />
   <p role="status" className="w-full text-xs">{status}</p>
  </header>
  <div className="mx-auto max-w-4xl space-y-3">
   <label className="block rounded-lg bg-white p-3 text-sm font-semibold">Título<input aria-label="Título das evoluções" value={doc.titulo} onChange={event=>alterar({...doc,titulo:event.target.value})} className="mt-1 w-full rounded border p-2"/></label>
   {doc.secoes.map((secao,i)=><section key={i} className="rounded-lg border bg-white p-3 shadow-sm">
    <input aria-label={`Identificação da evolução ${i+1}`} value={secao.titulo} onChange={event=>alterar({...doc,secoes:doc.secoes.map((s,j)=>j===i?{...s,titulo:event.target.value}:s)})} className="mb-2 w-full rounded bg-blue-50 p-2 font-bold"/>
    <textarea data-fonte-evolucao-por-leito aria-label={`Texto da evolução ${i+1}`} value={secao.texto} onChange={event=>alterar({...doc,secoes:doc.secoes.map((s,j)=>j===i?{...s,texto:event.target.value}:s)})} rows={12} className="w-full resize-y rounded border p-3 text-sm leading-relaxed"/>
   </section>)}
   <p className="pb-4 text-xs text-slate-600">Use Salvar alterações para recuperar esta edição depois. A cópia editável é salva separadamente dos prontuários dos leitos.</p>
  </div>
 </main>
}
