'use client'
import {useEffect,useState} from 'react'
import type {MedicacaoConduta,ProtocoloConduta} from '@/lib/condutas-especificas/types'
import {chaveIndicacaoP6,mesmaMedicacaoIndicacaoP6} from '@/lib/medicamento-indicacoes-p6'
import {rotaSetor} from '@/lib/setores-p6'
import {unidadeApresentacao} from '@/lib/seccionar-prescricao'
export type ReferenciaDoseP6={dose:string;quantidade:string;unidade:string;apresentacao:string;via:string;aprazamento:string;diluicao:string;modoAdministracao:string}
const unidades=['Ampola','Frasco-ampola','Comprimido','Cápsula','mL','Gotas','Seringa','Frasco','Bolsa','Sachê','Unidade']
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
const rota=(setor:string)=>setor?rotaSetor('/api/condutas-especificas',setor):'/api/condutas-especificas'
const cache=new Map<string,{ate:number;promessa:Promise<string[]>}>()
export function useNomesIndicacoesP6(premium:boolean,setor:string){
 const [nomes,setNomes]=useState<string[]>([])
 useEffect(()=>{if(!premium||setor==='Pediatria'){setNomes([]);return}let ativo=true
  const carregar=()=>{const url=rota(setor)+(rota(setor).includes('?')?'&':'?')+'catalogo=medicamentos';let c=cache.get(url)
   if(!c||c.ate<Date.now()){const promessa=fetch(url,{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error('Catálogo indisponível');const j=await r.json();return Array.isArray(j.nomes)?j.nomes.filter((n:unknown)=>typeof n==='string'):[]}).catch(e=>{cache.delete(url);throw e});c={ate:Date.now()+60000,promessa};cache.set(url,c)}
   c.promessa.then(n=>{if(ativo)setNomes(n)}).catch(()=>{if(ativo)setNomes([])})
  };carregar();return()=>{ativo=false}
 },[premium,setor])
 return nomes
}
export function DoseEspecificaPrescricao({medicamento,setor,apresentacao='',nomes,onAplicar}:{medicamento:string;setor:string;apresentacao?:string;nomes:string[];onAplicar:(ref:ReferenciaDoseP6)=>void}){
 const [aberto,setAberto]=useState(false),[protocolos,setProtocolos]=useState<ProtocoloConduta[]>([]),[erro,setErro]=useState(''),[carregando,setCarregando]=useState(false)
 const [selecao,setSelecao]=useState<{p:ProtocoloConduta;m:MedicacaoConduta}|null>(null),[draft,setDraft]=useState<ReferenciaDoseP6|null>(null),[confirmado,setConfirmado]=useState(false)
 const chave=chaveIndicacaoP6(medicamento),existe=nomes.some(n=>mesmaMedicacaoIndicacaoP6(medicamento,n))
 useEffect(()=>{setAberto(false);setSelecao(null);setDraft(null);setConfirmado(false);setProtocolos([])},[chave,setor,apresentacao])
 useEffect(()=>{if(!aberto||!existe)return;const c=new AbortController();setErro('');setCarregando(true);const url=rota(setor);fetch(url+(url.includes('?')?'&':'?')+'medicamento='+encodeURIComponent(medicamento),{cache:'no-store',signal:c.signal}).then(async r=>{const d=await r.json();if(!r.ok||!Array.isArray(d.protocolos))throw Error(d.error||'Não foi possível consultar as condutas.');if(!c.signal.aborted)setProtocolos(d.protocolos)}).catch(e=>{if(!c.signal.aborted)setErro(e.message)}).finally(()=>{if(!c.signal.aborted)setCarregando(false)});return()=>c.abort()},[aberto,chave,setor,existe])
 if(setor==='Pediatria'||!existe)return null
 const opcoes=protocolos.flatMap(p=>p.medicacoes.filter(m=>mesmaMedicacaoIndicacaoP6(medicamento,m.nome)).map(m=>({p,m})))
 const escolher=(p:ProtocoloConduta,m:MedicacaoConduta)=>{
  setSelecao({p,m});setConfirmado(false)
  const via=norm(m.via),sigla=/^(?:EV|IV|INTRAVENOSA|ENDOVENOSA)$/.test(via)?'EV':/^(?:VO|ORAL|VIA ORAL)$/.test(via)?'VO':/^(?:IM|INTRAMUSCULAR)$/.test(via)?'IM':/^(?:SC|SUBCUTANEA)$/.test(via)?'SC':m.via
  setDraft({dose:'',quantidade:'',unidade:unidadeApresentacao(apresentacao),apresentacao,via:sigla,aprazamento:m.intervalo,diluicao:m.diluicao,modoAdministracao:''})
 }
 const quantidadeValida=(v:string)=>{const t=v.trim().replace(',','.');if(!/^(?:\d+(?:\.\d+)?|\d+\/[1-9]\d*)$/.test(t))return false;const [a,b]=t.split('/').map(Number);return (b===undefined?a:a/b)>0}
 const editar=(k:keyof ReferenciaDoseP6,v:string)=>{setDraft(d=>d?{...d,[k]:v}:d);setConfirmado(false)}
 return <div className="w-full space-y-1 text-[10px] normal-case">
  <div className="flex w-full justify-end" data-p6-acoes="linha">
   <button type="button" aria-expanded={aberto} className="rounded border border-sky-500 px-2 py-1 font-semibold text-primary" onClick={()=>setAberto(v=>!v)} data-p6-acao="secundaria">Conferir indicações {aberto?'▴':'▾'}</button>
  </div>
  {aberto&&<div className="space-y-2 rounded border border-primary/30 bg-card p-2">
   {carregando?<p role="status">Consultando condutas específicas…</p>:erro?<p role="alert">{erro}</p>:opcoes.length===0?<p>Nenhuma indicação cadastrada para esta medicação.</p>:<>
    <div className="max-h-52 space-y-1 overflow-y-auto">{opcoes.map(({p,m},i)=><button key={p.id+'-'+i} type="button" className={'block w-full rounded border p-2 text-left '+(selecao?.p.id===p.id&&selecao.m===m?'border-primary bg-primary/10':'')} onClick={()=>escolher(p,m)}><b>{p.titulo}</b><span className="block">{m.nome} · {m.dose}</span><span className="block">{m.via} · {m.intervalo}</span><span className="block">Diluição: {m.diluicao||'Não informada'}</span></button>)}</div>
    {selecao&&draft&&<div className="space-y-2 rounded border p-2" data-p6-acoes="bloco">
     <b>{selecao.p.titulo}</b><p>{selecao.m.nome}</p><p><b>Dose de referência:</b> {selecao.m.dose}</p><p>{selecao.m.observacoes}</p><p className="text-muted-foreground">Confira a equivalência na apresentação disponível, inclusive concentração, formulação e via. A quantidade não é calculada automaticamente a partir de uma faixa ou dose por peso.</p>
     <label className="block font-semibold">Apresentação disponível<input value={draft.apresentacao} onChange={e=>editar('apresentacao',e.target.value)} className="block w-full rounded border bg-background p-1 font-normal"/></label>
     <div className="grid grid-cols-2 gap-2"><label className="block font-semibold">Quantidade<input value={draft.quantidade} placeholder="Ex.: 1/2" onChange={e=>editar('quantidade',e.target.value)} className="block w-full rounded border bg-background p-1 font-normal"/></label><label className="block font-semibold">Unidade<select value={draft.unidade} onChange={e=>editar('unidade',e.target.value)} className="block w-full rounded border bg-background p-1 font-normal"><option value="">Selecionar</option>{unidades.map(v=><option key={v}>{v}</option>)}</select></label></div>
     {([['via','Via'],['aprazamento','Horário / intervalo'],['diluicao','Diluição'],['modoAdministracao','Modo de administração']] as const).map(([k,label])=><label key={k} className="block font-semibold">{label}<textarea rows={k==='diluicao'?2:1} value={draft[k]} onChange={e=>editar(k,e.target.value)} className="block w-full rounded border bg-background p-1 font-normal"/></label>)}
     <details><summary>Alertas e fontes</summary><p>{selecao.p.contexto}</p>{selecao.p.alertas.map((a,i)=><p key={i}>{a}</p>)}{selecao.p.fontes.map((f,i)=><a key={i} href={f.url} target="_blank" rel="noreferrer" className="block underline">{f.titulo} · {f.ano}</a>)}</details>
     <label className="flex items-start gap-2"><input type="checkbox" checked={confirmado} onChange={e=>setConfirmado(e.target.checked)}/>Conferi indicação, apresentação, quantidade equivalente à dose, via, intervalo, diluição e ajustes individuais.</label>
     <button type="button" className="rounded bg-primary px-3 py-2 font-bold text-primary-foreground disabled:opacity-40" disabled={!confirmado||!quantidadeValida(draft.quantidade)||!draft.unidade||!draft.apresentacao.trim()||!draft.via.trim()||!draft.aprazamento.trim()} onClick={()=>{onAplicar(draft);setAberto(false);setSelecao(null);setDraft(null);setConfirmado(false)}} data-p6-acao="principal">Copiar para a prescrição</button>
    </div>}
   </>}
  </div>}
 </div>
}
