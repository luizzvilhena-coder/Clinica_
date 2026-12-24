'use client'
import {useRef,useState} from 'react'
export function ApagarLeitosButton({setor,hospital,profissional,data,turno}:{setor:string;hospital:string;profissional:string;data:string;turno:string}){
 const dialog=useRef<HTMLDialogElement>(null)
 const [senha,setSenha]=useState(''),[justificativa,setJustificativa]=useState(''),[confirmacao,setConfirmacao]=useState(''),[erro,setErro]=useState(''),[busy,setBusy]=useState(false)
 return <><div className="mt-3" data-p6-acoes="linha"><button type="button" className=" rounded-lg border-2 border-red-800 bg-red-600 px-4 py-3 font-extrabold text-white shadow-md hover:bg-red-700" onClick={()=>{setSenha('');setJustificativa('');setConfirmacao('');setErro('');dialog.current?.showModal()}} data-p6-acao="perigo">Apagar todos os leitos</button></div>
 <dialog ref={dialog} onCancel={e=>{if(busy)e.preventDefault()}} className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/60">
 <form className="space-y-3" onSubmit={async e=>{e.preventDefault();if(busy)return;setBusy(true);setErro('');try{
  window.dispatchEvent(new Event('uti:flush-condutas-resumo'));window.dispatchEvent(new Event('uti:flush-evolucao-diaria'))
  const res=await fetch('/api/apagar-leitos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({setor,hospital,profissional,data,turno,senha,justificativa,confirmacao})}),json=await res.json()
  if(!res.ok||!json.ok)throw Error((json.apagados?.length?'Leitos já apagados: '+json.apagados.join(', ')+'. ':'')+(json.error||'Falha ao apagar.'))
  setSenha('');window.location.reload()
 }catch(e){setErro(e instanceof Error?e.message:'Falha ao apagar.');setBusy(false)}}}>
 <h2 className="text-lg font-extrabold text-red-600">Apagar todos os leitos de {setor}</h2>
 <p className="text-sm">Libera todos os leitos deste setor, incluindo nos outros aparelhos. Os registros arquivados no histórico são preservados. Confira o setor antes de confirmar.</p>
 <label className="block text-sm font-semibold">Senha do aplicativo<input required type="password" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="current-password" value={senha} onChange={e=>setSenha(e.target.value)} className="block w-full rounded border bg-background p-2"/></label>
 <label className="block text-sm font-semibold">Justificativa obrigatória<textarea required minLength={10} value={justificativa} onChange={e=>setJustificativa(e.target.value)} className="block w-full rounded border bg-background p-2"/></label>
 <label className="block text-sm font-semibold">Digite APAGAR para confirmar<input required pattern="APAGAR" value={confirmacao} onChange={e=>setConfirmacao(e.target.value)} className="block w-full rounded border bg-background p-2"/></label>
 {erro&&<p role="alert" className="text-sm font-bold text-red-600">{erro}</p>}
 <div className="flex gap-2" data-p6-acoes="linha"><button type="button" disabled={busy} className="rounded border px-3 py-2" onClick={()=>{setSenha('');dialog.current?.close()}} data-p6-acao="cancelar">Cancelar</button><button type="submit" disabled={busy||!senha||justificativa.trim().length<10||confirmacao!=='APAGAR'} className="rounded bg-red-600 px-3 py-2 font-bold text-white disabled:opacity-50" data-p6-acao="perigo">{busy?'Apagando…':'Confirmar exclusão de todos os leitos'}</button></div>
 </form></dialog></>
}
