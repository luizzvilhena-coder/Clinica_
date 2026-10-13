'use client'
import {useEffect,useState} from 'react'
import {useParams} from 'next/navigation'
type Item={id:string;nomeCompleto:string;iniciais:string;dataNascimento:string;hospital:string;data_plantao:string;turno:string;ocultoHistorico:boolean}
export default function HistoricoLeito(){
 const params=useParams()
 const numero=Number(params.numero)
 const [items,setItems]=useState<Item[]>([])
 const [selected,setSelected]=useState<string[]>([])
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const load=async()=>{const r=await fetch('/api/historico?numero='+numero+'&admin=1',{cache:'no-store'});if(!r.ok)throw Error('Não foi possível consultar histórico');setItems(await r.json())}
 useEffect(()=>{if(Number.isInteger(numero)&&numero>=1&&numero<=10)void load().catch(e=>setError(String(e)))},[numero])
 const act=async(action:'hide'|'delete'|'restore')=>{
  if(!selected.length)return
  const password=window.prompt('Informe a senha de entrada do Clínica P6')
  if(password===null)return
  const label=action==='delete'?'APAGAR PERMANENTEMENTE':action==='hide'?'retirar das opções de recuperação':'restaurar nas opções de recuperação'
  if(!window.confirm('Deseja '+label+' '+selected.length+' registro(s) do leito '+numero+'?'+(action==='delete'?' Esta ação não poderá ser desfeita.':'')))return
  setBusy(true);setError('')
  try{
   for(const id of selected){
    const r=await fetch('/api/historico',{method:action==='delete'?'DELETE':'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({numero,id,password,ocultar:action==='hide'})})
    if(!r.ok){const data=await r.json().catch(()=>({}));throw Error(data.error||'Operação não realizada')}
   }
   setSelected([]);await load()
  }catch(e){setError(e instanceof Error?e.message:'Erro');await load().catch(()=>{})}
  finally{setBusy(false)}
 }
 if(!Number.isInteger(numero)||numero<1||numero>10)return <main className="p-5">Leito inválido</main>
 return <main className="mx-auto max-w-3xl space-y-4 p-4 text-foreground">
  <a href="/" className="inline-block rounded border px-3 py-2 text-sm">← Voltar ao painel</a>
  <h1 className="text-xl font-bold">Histórico do Leito {String(numero).padStart(2,'0')}</h1>
  <p className="text-sm text-muted-foreground">Cada linha é um registro. Retirar das opções mantém o paciente arquivado; apagar permanentemente elimina o registro.</p>
  <div className="space-y-2">{items.map(h=><label key={h.id} className="flex items-start gap-3 rounded-lg border p-3 text-sm">
   <input type="checkbox" className="mt-1" checked={selected.includes(h.id)} onChange={e=>setSelected(v=>e.target.checked?[...v,h.id]:v.filter(id=>id!==h.id))}/>
   <span className="flex-1"><strong>{h.nomeCompleto||h.iniciais||'Paciente sem nome'}</strong><span className="block text-xs text-muted-foreground">Nascimento: {h.dataNascimento||'—'} | Registro: {h.data_plantao||'—'} {h.turno||''} | {h.hospital||'—'}</span>{h.ocultoHistorico&&<strong className="text-xs text-amber-600">Retirado das opções de recuperação</strong>}</span>
  </label>)}</div>
  {!items.length&&<p>Nenhum paciente no histórico deste leito.</p>}
  <div className="flex flex-wrap gap-2">
   <button disabled={busy||!selected.length} onClick={()=>void act('hide')} className="rounded-md border px-3 py-2 text-sm font-semibold disabled:opacity-40">Retirar das opções</button>
   <button disabled={busy||!selected.length} onClick={()=>void act('restore')} className="rounded-md border px-3 py-2 text-sm font-semibold disabled:opacity-40">Restaurar nas opções</button>
   <button disabled={busy||!selected.length} onClick={()=>void act('delete')} className="rounded-md border border-red-600 px-3 py-2 text-sm font-bold text-red-600 disabled:opacity-40">Apagar permanentemente</button>
  </div>
  {busy&&<p>Processando...</p>}{error&&<p role="alert" className="text-red-600">{error}</p>}
 </main>
}
