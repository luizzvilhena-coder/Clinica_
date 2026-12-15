'use client'
import {alinharAcoesDireitaP6} from './form'
import {useMemo,useState} from 'react'
import {X} from 'lucide-react'
import {PERFIS_P6,categoriaValidaP6,listarPerfisP6,classificarPerfilP6,reordenarPerfisP6,type CategoriaPerfilP6} from '@/lib/perfil-paciente-p6'
import type {LeitoState} from '@/lib/uti'
import {rotuloLeitoP6} from '@/lib/setores-p6'

type Props={leito:number;setor:string;estados:Record<number,LeitoState>;onClose:()=>void;somenteLeitura?:boolean}
export function PerfilPacienteModal({leito,setor,estados,onClose,somenteLeitura=false}:Props){
 const atual=estados[leito]
 const [categoria,setCategoria]=useState<CategoriaPerfilP6|''>(categoriaValidaP6(atual?.perfilPacienteP6?.categoria)?atual.perfilPacienteP6.categoria:'')
 const [posicao,setPosicao]=useState<number>(atual?.perfilPacienteP6?.ordem||1)
 const [ordenarAgora,setOrdenarAgora]=useState(Boolean(atual?.perfilPacienteP6?.ordem))
 const [salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 const classificados=useMemo(()=>listarPerfisP6(estados),[estados])
 const pares=classificados.filter(p=>p.categoria===categoria&&p.leito!==leito)
 const maximo=pares.filter(p=>p.ordemGrupo!==undefined).length+1
 const candidatos=Array.from({length:Math.min(10,maximo)},(_,i)=>i+1)
 const concluir=async()=>{
  if(somenteLeitura||!atual?.nomeCompleto?.trim()||salvando)return
  setSalvando(true);setAviso('')
  try{
   const alteracoes=ordenarAgora&&categoria?reordenarPerfisP6(estados,leito,categoria,Math.min(Math.max(1,posicao),maximo)):classificarPerfilP6(estados,leito,categoria||null)
   if(!alteracoes.length){onClose();return}
   const resultados=await Promise.all(alteracoes.map(alteracao=>new Promise<boolean>(resolve=>{
    let concluido=false
    const terminar=(ok:boolean)=>{if(concluido)return;concluido=true;window.clearTimeout(tempo);resolve(ok)}
    const tempo=window.setTimeout(()=>terminar(false),21000)
    window.dispatchEvent(new CustomEvent('uti:perfil-paciente-atualizar',{detail:{
     numero:alteracao.leito,setor,perfil:alteracao.perfil,identificacao:estados[alteracao.leito]?.nomeCompleto||'',concluir:terminar
    }}))
   })))
   if(resultados.every(Boolean))onClose()
   else setAviso('Perfil atualizado no painel, mas uma ou mais gravações ainda não foram confirmadas no banco. Confira o indicador de salvamento dos leitos.')
  }catch(e){setAviso(e instanceof Error?e.message:'Não foi possível salvar o perfil.')}
  finally{setSalvando(false)}
 }
 if(!atual)return null
 return <div role="presentation" className="fixed inset-0 z-[10040] flex items-center justify-center bg-black/55 p-3" onClick={onClose}>
  <section role="dialog" aria-modal="true" aria-label="Perfil do paciente" className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-sky-300 bg-card p-4 text-foreground shadow-2xl" onClick={e=>e.stopPropagation()}>
   <div className="mb-3 flex items-start justify-between gap-3">
    <div className="min-w-0 flex-1"><h2 className="text-base font-extrabold">Perfil do paciente · Leito {rotuloLeitoP6(setor,leito)}</h2>
    <p className="text-sm">{atual.nomeCompleto||'Leito sem paciente'}</p>
    <p className="text-xs text-muted-foreground">Primeiro classifique os pacientes. Depois, quando quiser, escolha quem será 1º, 2º, 3º.</p></div>
    <button data-p6-x type="button" onClick={onClose} aria-label="Fechar perfil do paciente" title="Fechar" className="inline-flex size-10 shrink-0 items-center justify-center whitespace-nowrap rounded-md border border-red-500 text-red-600 hover:bg-red-50 dark:hover:bg-red-950" ref={el=>{if(!el)return;for(const [k,v] of Object.entries({width:'40px','min-width':'40px','max-width':'40px',height:'40px','min-height':'40px','max-height':'40px',flex:'0 0 40px',padding:'0',color:'#dc2626'}))el.style.setProperty(k,v,'important')}}><X size={20} stroke="#dc2626" aria-hidden="true"/></button>
   </div>
   <fieldset disabled={somenteLeitura||!atual.nomeCompleto?.trim()||salvando} className="space-y-3">
    <legend className="mb-2 text-xs font-bold">Classificação clínica</legend>
    <div className="grid gap-2">{PERFIS_P6.map(p=><label key={p.id} className="flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 text-sm" style={{borderColor:categoria===p.id?p.cor:undefined,background:categoria===p.id?p.fundo:undefined,color:categoria===p.id?'#172033':undefined}}>
     <input type="radio" name={'p6-perfil-'+leito} value={p.id} checked={categoria===p.id} onClick={()=>{setCategoria(categoria===p.id?'':p.id);setOrdenarAgora(false);setPosicao(1)}} onChange={()=>{}}/>
     <span className="size-4 shrink-0 rounded" style={{background:p.cor}}/><span><b>{p.rotulo}</b><span className="block text-xs">{p.descricao}</span></span>
    </label>)}</div>
    {categoria&&<div className="space-y-2 rounded-lg border p-2.5 text-xs">
      <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={ordenarAgora} onChange={e=>{setOrdenarAgora(e.target.checked);if(e.target.checked)setPosicao(atual?.perfilPacienteP6?.categoria===categoria&&atual?.perfilPacienteP6?.ordem||maximo)}}/>Definir a ordem agora (opcional)</label>
      {ordenarAgora?<label className="block font-bold">Ordem de prioridade dentro do grupo
        <select value={Math.min(Math.max(1,posicao),maximo)} onChange={e=>setPosicao(Number(e.target.value))} className="mt-1 h-10 w-full rounded-lg border bg-background px-2 text-sm">
         {candidatos.map(n=><option key={n} value={n}>{n}º {PERFIS_P6.find(x=>x.id===categoria)?.rotulo}{n===1?' — maior prioridade do grupo':''}</option>)}
        </select>
       </label>:<p className="text-muted-foreground">Classificação salva sem número. Volte depois para definir 1º, 2º, 3º, quando todos estiverem classificados.</p>}
     </div>}
    {categoria&&<div className="rounded-lg border bg-muted/40 p-2 text-xs"><b>Pacientes já classificados neste grupo:</b>
     <p>{pares.length?pares.map(p=>(p.ordemGrupo?p.ordemGrupo+'º':'Sem ordem')+' · '+(estados[p.leito]?.nomeCompleto||'Leito '+p.leito)).join(' · '):'Nenhum ainda.'}</p>
     <p className="mt-1 text-muted-foreground">{ordenarAgora?'Ao inserir nesta posição, as prioridades já definidas são renumeradas.':'Pacientes ainda sem prioridade ficam sem número.'} Os leitos físicos não mudam.</p></div>}
    {atual.perfilPacienteP6&&<button type="button" onClick={()=>{setCategoria('');setOrdenarAgora(false);setPosicao(1)}} className="text-xs font-semibold underline">Retirar classificação</button>}
    <div ref={alinharAcoesDireitaP6} className="flex justify-end gap-2"><button type="button" onClick={()=>void concluir()} className="rounded-lg bg-sky-600 px-4 py-3 text-sm font-extrabold text-white disabled:opacity-50">{salvando?'Confirmando no banco…':ordenarAgora&&categoria?'Salvar classificação e prioridade':'Salvar classificação'}</button></div>
    {aviso&&<p role="status" className="rounded border border-amber-500/50 p-2 text-xs">{aviso}</p>}
   </fieldset>
  </section>
 </div>
}
