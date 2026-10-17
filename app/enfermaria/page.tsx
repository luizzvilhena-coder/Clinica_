'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import {createLeito,todayISO,type LeitoState} from '@/lib/uti'
import {Identificacao} from '@/components/uti/sections/identificacao'
import {EvolucaoClinicaP6} from '@/components/uti/sections/evolucao-clinica-p6'
import {Terapias,ProfilaxiasAtb} from '@/components/uti/sections/terapias'
import {Prescricao} from '@/components/uti/sections/prescricao'
import {Controles} from '@/components/uti/sections/controles'
import {Laboratorio} from '@/components/uti/sections/laboratorio'
import {ExamesImagem} from '@/components/uti/sections/exames-imagem'
import {AvaliacaoPreviaEspecialistas,Condutas,Pendencias,Problemas} from '@/components/uti/sections/problemas'
import {Desfecho} from '@/components/uti/sections/desfecho'
import type {SectionProps} from '@/components/uti/types'
type Archive={id:string;numero:number;nome:string;salvo_em:string}
const sections:{title:string;render:(p:SectionProps)=>React.ReactNode}[]=[
 {title:'IDENTIFICAÇÃO',render:p=><Identificacao {...p}/>},
 {title:'EVOLUÇÃO CLÍNICA',render:p=><EvolucaoClinicaP6 s={p.s} update={p.update} hoje={p.hoje}/>},
 {title:'OXIGÊNIO',render:p=><div className="grid gap-2 sm:grid-cols-2"><label>Suporte de O2<select className="block w-full rounded border bg-background p-2" value={(p.s as any).enfermariaO2||'Ar ambiente'} onChange={e=>p.set({enfermariaO2:e.target.value} as any)}>{['Ar ambiente','Cateter nasal','Máscara não reinalante'].map(x=><option key={x}>{x}</option>)}</select></label><label>Fluxo (L/min)<input className="block w-full rounded border bg-background p-2" value={(p.s as any).enfermariaFluxo||''} onChange={e=>p.set({enfermariaFluxo:e.target.value} as any)}/></label></div>},
 {title:'AVALIAÇÃO NEUROLÓGICA',render:p=><div className="grid gap-2 sm:grid-cols-2">
  <label>Glasgow ocular<select className="block w-full rounded border bg-background p-2" value={p.s.glasgowOcular||''} onChange={e=>p.set({glasgowOcular:e.target.value})}><option value="">Selecione</option>{[['4','4 — Espontânea'],['3','3 — À voz'],['2','2 — À pressão'],['1','1 — Ausente']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
  <label>Glasgow verbal<select className="block w-full rounded border bg-background p-2" value={p.s.glasgowVerbal||''} onChange={e=>p.set({glasgowVerbal:e.target.value})}><option value="">Selecione</option>{[['5','5 — Orientado'],['4','4 — Confuso'],['3','3 — Palavras'],['2','2 — Sons'],['1','1 — Ausente'],['T','T — Intubado']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
  <label>Glasgow motor<select className="block w-full rounded border bg-background p-2" value={p.s.glasgowMotora||''} onChange={e=>p.set({glasgowMotora:e.target.value})}><option value="">Selecione</option>{[['6','6 — Obedece comandos'],['5','5 — Localiza'],['4','4 — Flexão normal'],['3','3 — Flexão anormal'],['2','2 — Extensão'],['1','1 — Ausente']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
  <label>Pupilas<select className="block w-full rounded border bg-background p-2" value={p.s.pupilas||''} onChange={e=>p.set({pupilas:e.target.value})}><option value="">Selecione</option>{['Isocóricas e fotorreagentes','Isocóricas e não fotorreagentes','Anisocóricas e fotorreagentes','Anisocóricas e não fotorreagentes','Mióticas','Midriáticas'].map(v=><option key={v}>{v}</option>)}</select></label>
  <div className="rounded-md border bg-muted/30 p-3 font-semibold sm:col-span-2">Glasgow total: {p.s.glasgowOcular&&p.s.glasgowVerbal&&p.s.glasgowMotora?(p.s.glasgowVerbal==='T'?String(Number(p.s.glasgowOcular)+Number(p.s.glasgowMotora))+'T (O'+p.s.glasgowOcular+'+M'+p.s.glasgowMotora+')':String(Number(p.s.glasgowOcular)+Number(p.s.glasgowVerbal)+Number(p.s.glasgowMotora))):'—'}</div>
  <label className="sm:col-span-2">Descrição neurológica<input className="block w-full rounded border bg-background p-2" value={p.s.neuroDescricao||''} onChange={e=>p.set({neuroDescricao:e.target.value})}/></label>
 </div>},
 {title:'PRESCRIÇÃO',render:p=><Prescricao {...p}/>},
 {title:'PROFILAXIAS E ANTIBIÓTICOS',render:p=><ProfilaxiasAtb {...p}/>},
 {title:'DIETA E HIDRATAÇÃO',render:p=><Terapias {...p} part="dieta"/>},
 {title:'CONTROLES E SINAIS VITAIS',render:p=><Controles {...p}/>},
 {title:'LABORATÓRIO',render:p=><Laboratorio {...p}/>},
 {title:'EXAMES DE IMAGEM',render:p=><ExamesImagem {...p}/>},
 {title:'PARECER DE ESPECIALISTA',render:p=><AvaliacaoPreviaEspecialistas {...p}/>},
 {title:'PENDÊNCIAS',render:p=><Pendencias {...p}/>},
 {title:'PROBLEMAS ATIVOS',render:p=><Problemas {...p}/>},
 {title:'CONDUTAS',render:p=><Condutas {...p} setor="Enfermaria"/>},
 {title:'DESFECHO',render:p=><Desfecho {...p}/>}
]
function LeitoEnfermaria({numero,hoje,aberto,alternar,atualizarLista}:{numero:number;hoje:string;aberto:boolean;alternar:()=>void;atualizarLista:()=>void}){
 const [s,setS]=useState<LeitoState>(createLeito),[versao,setVersao]=useState(0),[status,setStatus]=useState('Carregando'),[arquivo,setArquivo]=useState<Archive[]>([]),[verArquivo,setVerArquivo]=useState(false)
 const data=useRef(s),versaoRef=useRef(0),dirty=useRef(false),busy=useRef(false),ready=useRef(false),seq=useRef(0)
 const update=useCallback((fn:(v:LeitoState)=>LeitoState)=>{const next=fn(data.current);data.current=next;dirty.current=true;seq.current++;setS(next);setStatus('Pendente')},[])
 const set=useCallback((patch:Partial<LeitoState>)=>update(v=>({...v,...patch})),[update])
 const pull=useCallback(async()=>{if(dirty.current||busy.current)return;try{const r=await fetch('/api/enfermaria?numero='+numero,{cache:'no-store'});if(!r.ok)throw Error();const j=await r.json();const v=Number(j.versao)||0;if(dirty.current||busy.current)return;if(!ready.current||v!==versaoRef.current){const next={...createLeito(),...(j.dados||{})};data.current=next;setS(next);versaoRef.current=v;setVersao(v)}ready.current=true;setStatus('Sincronizado')}catch{setStatus('Sem conexão')}},[numero])
 useEffect(()=>{void pull();const t=setInterval(()=>void pull(),3000);return()=>clearInterval(t)},[pull])
 useEffect(()=>{if(!ready.current||!dirty.current||busy.current)return;const t=setTimeout(async()=>{if(busy.current)return;busy.current=true;const sent=seq.current;const snapshot=data.current;try{const r=await fetch('/api/enfermaria',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({numero,dados:snapshot,versao:versaoRef.current})});if(!r.ok)throw Error(r.status===409?'Conflito: outro dispositivo alterou o leito':'Falha ao salvar');const j=await r.json();versaoRef.current=Number(j.versao);setVersao(versaoRef.current);if(seq.current===sent){dirty.current=false;setStatus('Salvo no Supabase')}else setStatus('Pendente');atualizarLista()}catch(e){setStatus(e instanceof Error?e.message:'Erro ao salvar')}finally{busy.current=false}},500);return()=>clearTimeout(t)},[s,numero,atualizarLista])
 useEffect(()=>{if(!dirty.current)return;const t=setInterval(()=>setS({...data.current}),5000);return()=>clearInterval(t)},[s])
 const limpar=async()=>{if(!s.nomeCompleto?.trim()){alert('Informe o nome do paciente antes de arquivar.');return}if(dirty.current||busy.current){alert('Aguarde salvar as alterações antes de arquivar.');return}if(!confirm('Arquivar paciente no histórico e liberar este leito?'))return;try{const r=await fetch('/api/enfermaria?numero='+numero+'&versao='+versaoRef.current,{method:'DELETE'});if(!r.ok)throw Error('Conflito no arquivamento');const empty=createLeito();data.current=empty;setS(empty);versaoRef.current=0;setVersao(0);setStatus('Leito liberado');atualizarLista()}catch(e){setStatus(String(e))}}
 const historico=async()=>{const r=await fetch('/api/enfermaria/historico?numero='+numero,{cache:'no-store'});if(r.ok)setArquivo(await r.json());setVerArquivo(true)}
 const p={s,set,update,hoje}
 return <article className="min-w-0 rounded-lg border bg-card shadow-sm"><button type="button" onClick={alternar} className="flex w-full items-center justify-between gap-2 rounded-lg bg-muted/40 p-3 text-left text-sm font-semibold"><span>LEITO {String(numero).padStart(2,'0')} — {s.nomeCompleto||'Vazio'}</span><span className="text-xs">{status} {aberto?'▲':'▼'}</span></button>{aberto&&<div className="space-y-2 p-2">{sections.map((x,i)=><details key={x.title} className={`min-w-0 rounded-lg border-l-[3px] p-2 ${i%2?'border-l-slate-600 bg-slate-500/10':'border-l-slate-400 bg-slate-500/[0.04]'}`}><summary className="cursor-pointer p-2 text-xs font-bold">{i+1}. {x.title}</summary><div className="min-w-0 px-1 py-2">{x.render(p)}</div></details>)}<div className="flex flex-wrap gap-2"><button className="rounded border p-2 text-xs" onClick={()=>void historico()}>Histórico</button><button className="rounded border p-2 text-xs" onClick={()=>window.print()}>Imprimir passagem</button><button className="rounded border p-2 text-xs" onClick={()=>void limpar()}>Arquivar e limpar leito</button></div>{verArquivo&&<div className="space-y-1 rounded border p-2"><button onClick={()=>setVerArquivo(false)}>Fechar histórico</button>{arquivo.map(x=><p key={x.id} className="text-xs">{new Date(x.salvo_em).toLocaleDateString('pt-BR')} — {x.nome}</p>)}</div>}</div>}</article>
}
export default function Enfermaria(){
 const [zoom,setZoom]=useState(100),[aberto,setAberto]=useState<number|null>(null),[modo,setModo]=useState<'horizontal'|'vertical'|'grade'>('horizontal'),[versaoLista,setVersaoLista]=useState(0)
 const atualizarLista=useCallback(()=>setVersaoLista(v=>v+1),[])
 const hoje=todayISO()
 return <main style={{zoom:zoom/100}} className="mx-auto w-full max-w-7xl space-y-3 p-3"><header className="flex flex-wrap items-center justify-between gap-2"><div><h1 className="text-xl font-bold">ENFERMARIA — P6</h1><p className="text-xs text-muted-foreground">10 leitos independentes • sincronização Supabase • tópicos do P6</p></div><a href="/" className="rounded border p-2 text-xs">Voltar aos setores</a></header><div className="flex flex-wrap gap-2"><label className="text-xs">Zoom <select aria-label="Zoom da enfermaria" className="rounded border bg-background p-2" value={zoom} onChange={e=>setZoom(Number(e.target.value))}>{[50,60,70,80,90,100,110,120,130,140,150].map(n=><option key={n} value={n}>{n}%</option>)}</select></label>{(['horizontal','vertical','grade'] as const).map(x=><button key={x} className={`rounded border px-3 py-2 text-xs ${modo===x?'bg-muted font-bold':''}`} onClick={()=>setModo(x)}>{x==='grade'?'Em grade':x==='vertical'?'Vertical':'Horizontal'}</button>)}</div><div className={modo==='grade'?'grid grid-cols-2 items-start gap-2':modo==='horizontal'?'flex snap-x gap-2 overflow-x-auto':'flex flex-col gap-2'}>{Array.from({length:10},(_,i)=>i+1).map(n=><div key={n} className={modo==='grade'?(aberto===n?'col-span-2 min-w-0':'col-span-1 min-w-0'):modo==='horizontal'?(aberto===n?'w-full min-w-0 shrink-0':'w-48 min-w-0 shrink-0'):'min-w-0'}><LeitoEnfermaria numero={n} hoje={hoje} aberto={aberto===n} alternar={()=>setAberto(v=>v===n?null:n)} atualizarLista={atualizarLista}/></div>)}</div></main>
}
