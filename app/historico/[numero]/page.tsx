'use client'
import { rotaSetor, setorP6, rotuloLeitoP6 } from '@/lib/setores-p6'
import {useEffect,useState} from 'react'
import {useParams} from 'next/navigation'
import {agruparPacientesHistorico} from '@/lib/historico-pacientes'
import type { JustificativaSaps3, ImportacaoOriginalP6 } from '@/lib/uti'
import { HistoricoTextosOriginais } from '@/components/uti/historico-textos-originais'

type Item={saps3Justificativas?:JustificativaSaps3[];id:string;nomeCompleto:string;iniciais:string;dataNascimento:string;hospital:string;data_plantao:string;turno:string;ocultoHistorico:boolean;salvo_em?:string}
export default function HistoricoLeito(){
 const params=useParams()
 const numero=Number(params.numero)
 const [setor,setSetor]=useState<string|null>(null)
 useEffect(()=>setSetor(setorP6(new URLSearchParams(window.location.search).get('setor'))??'UTI'),[])
 const [items,setItems]=useState<Item[]>([])
 const pacientes=agruparPacientesHistorico(items)
 const [selected,setSelected]=useState<string[]>([])
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [fontes,setFontes]=useState<Record<string,ImportacaoOriginalP6[]>>({})
 const [fontesBusy,setFontesBusy]=useState<string|null>(null)
 const load=async()=>{if(!setor)return;const r=await fetch(rotaSetor('/api/historico?numero='+numero+'&admin=1',setor),{cache:'no-store'});if(!r.ok)throw Error('Não foi possível consultar histórico');setItems(await r.json())}
 useEffect(()=>{if(setor&&Number.isInteger(numero)&&numero>=1&&numero<=10)void load().catch(e=>setError(String(e)))},[numero,setor])
 const consultarFontes=async(id:string)=>{
  if(Object.prototype.hasOwnProperty.call(fontes,id))return
  setFontesBusy(id);setError('')
  try{
   const url=rotaSetor('/api/historico?numero='+numero+'&id='+encodeURIComponent(id)+'&versao=1',setor||'UTI')
   const r=await fetch(url,{cache:'no-store'})
   const payload=await r.json().catch(()=>({}))
   if(!r.ok)throw Error(payload.error||'Não foi possível abrir o texto original')
   setFontes(prev=>({...prev,[id]:Array.isArray(payload.dados?.importacoesOriginaisP6)?payload.dados.importacoesOriginaisP6:[]}))
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível consultar o arquivo')}
  finally{setFontesBusy(null)}
 }
 const act=async(action:'hide'|'delete'|'restore')=>{
  if(!setor)return
  if(!selected.length)return
  const password=window.prompt('Informe a senha de entrada do Clínica P6')
  if(password===null)return
  const label=action==='delete'?'APAGAR PERMANENTEMENTE':action==='hide'?'retirar das opções de recuperação':'restaurar nas opções de recuperação'
  if(!window.confirm('Deseja '+label+' '+selected.length+' registro(s) do leito '+rotuloLeitoP6(setor,numero)+'?'+(action==='delete'?' Esta ação não poderá ser desfeita.':'')))return
  setBusy(true);setError('')
  try{
   for(const id of selected){
    const r=await fetch(rotaSetor('/api/historico',setor),{method:action==='delete'?'DELETE':'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({numero,id,password,ocultar:action==='hide'})})
    if(!r.ok){const data=await r.json().catch(()=>({}));throw Error(data.error||'Operação não realizada')}
   }
   setSelected([]);await load()
  }catch(e){setError(e instanceof Error?e.message:'Erro');await load().catch(()=>{})}
  finally{setBusy(false)}
 }
 if(!Number.isInteger(numero)||numero<1||numero>10)return <main className="p-5">Leito inválido</main>
 return <main className="mx-auto max-w-3xl space-y-4 p-4 text-foreground">
  <a href={setor?rotaSetor("/",setor):"/"} className="inline-block rounded border px-3 py-2 text-sm">← Voltar ao painel</a>
  <h1 className="text-xl font-bold">Histórico do Leito {setor?rotuloLeitoP6(setor,numero):''}</h1>
  <p className="text-sm text-muted-foreground">Cada paciente aparece uma vez quando nome completo e nascimento conferem. Abra o paciente para ver suas versões. As ações abaixo afetam somente os registros selecionados.</p>
  <div className="space-y-2">{pacientes.map(grupo=><details key={grupo.chave} className="rounded-lg border p-3">
   <summary className="cursor-pointer text-sm font-semibold">{grupo.paciente.nomeCompleto||grupo.paciente.iniciais||'Paciente sem nome'}<span className="block text-xs font-normal text-muted-foreground">Nascimento: {grupo.paciente.dataNascimento||'Não informado'} · {grupo.versoes.length} versão(ões)</span></summary>
   <div className="mt-2 space-y-2">{grupo.versoes.map(h=><div key={h.id} className="rounded border p-2" data-p6-acoes="bloco"><label className="flex items-start gap-3 text-sm">
    <input type="checkbox" className="mt-1" checked={selected.includes(h.id)} onChange={e=>setSelected(v=>e.target.checked?[...v,h.id]:v.filter(id=>id!==h.id))}/>
    <span className="flex-1">Registro: {h.data_plantao||'Sem data'} · {h.turno||'Turno não informado'}<span className="block text-xs text-muted-foreground">{h.hospital||'Hospital não informado'}{h.salvo_em?' · salvo em '+new Date(h.salvo_em).toLocaleString('pt-BR',{timeZone:'America/Belem'}):''}</span>{h.saps3Justificativas?.map(j=><span key={j.id} className="mt-1 block text-xs"><b>SAPS 3 · {j.profissional}</b> · {new Date(j.dataHora).toLocaleString('pt-BR',{timeZone:'America/Belem'})}<span className="block whitespace-pre-wrap">{j.texto}</span></span>)}{h.ocultoHistorico&&<strong className="text-xs text-amber-600">Retirado das opções de recuperação</strong>}</span>
   </label>
   <button type="button" disabled={fontesBusy===h.id} onClick={()=>void consultarFontes(h.id)} className="mt-2 rounded border px-2 py-1 text-xs disabled:opacity-50" data-p6-acao="secundaria">{fontesBusy===h.id?'Consultando…':'Ver textos originais importados'}</button>
   {Object.prototype.hasOwnProperty.call(fontes,h.id)&&<HistoricoTextosOriginais registros={fontes[h.id]}/>}
   </div>)}</div>
  </details>)}</div>
  {!items.length&&<p>Nenhum paciente no histórico deste leito.</p>}
  <div className="flex flex-wrap gap-2" data-p6-acoes="linha">
   <button disabled={busy||!selected.length} onClick={()=>void act('hide')} className="rounded-md border px-3 py-2 text-sm font-semibold disabled:opacity-40" data-p6-acao="perigo">Retirar das opções</button>
   <button disabled={busy||!selected.length} onClick={()=>void act('restore')} className="rounded-md border px-3 py-2 text-sm font-semibold disabled:opacity-40" data-p6-acao="secundaria">Restaurar nas opções</button>
   <button disabled={busy||!selected.length} onClick={()=>void act('delete')} className="rounded-md border border-red-600 px-3 py-2 text-sm font-bold text-red-600 disabled:opacity-40" data-p6-acao="perigo">Apagar permanentemente</button>
  </div>
  {busy&&<p>Processando...</p>}{error&&<p role="alert" className="text-red-600">{error}</p>}
 </main>
}
