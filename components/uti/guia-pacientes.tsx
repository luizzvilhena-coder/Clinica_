'use client'
import { setorTemPrescricaoP6, rotaSetor, rotuloLeitoP6 } from '@/lib/setores-p6'

import { useEffect, useMemo, useState } from 'react'
import type { Atb, LeitoState } from '@/lib/uti'

type Campo = { grupo:string; titulo:string; chave:keyof LeitoState; tipo:'texto'|'linhas'|'atb' }
const CAMPOS:Campo[]=[
 {grupo:'Identificação',titulo:'Hipótese diagnóstica',chave:'diag',tipo:'texto'},
 {grupo:'Identificação',titulo:'Peso',chave:'peso',tipo:'texto'},
 {grupo:'Identificação',titulo:'Idade',chave:'idade',tipo:'texto'},
 {grupo:'Evolução clínica',titulo:'Alergias',chave:'alergias',tipo:'texto'},
 {grupo:'Terapias',titulo:'Avaliação neurológica',chave:'neuroDescricao',tipo:'texto'},
 {grupo:'Terapias',titulo:'RASS atual',chave:'rass',tipo:'texto'},
 {grupo:'Terapias',titulo:'BPS',chave:'bps',tipo:'texto'},
 {grupo:'Suporte ventilatório',titulo:'Interface de oxigênio',chave:'o2Interface',tipo:'texto'},
 {grupo:'Suporte ventilatório',titulo:'Fluxo de oxigênio',chave:'o2Litros',tipo:'texto'},
 {grupo:'Suporte ventilatório',titulo:'Modo ventilatório',chave:'vmModo',tipo:'texto'},
 {grupo:'Dispositivos',titulo:'Cateter venoso central',chave:'cvcTxt',tipo:'texto'},
 {grupo:'Antimicrobianos',titulo:'Antimicrobianos atuais',chave:'atbs',tipo:'atb'},
 {grupo:'Antimicrobianos',titulo:'Antimicrobianos prévios',chave:'atbsPrev',tipo:'atb'},
 {grupo:'Dieta e hidratação',titulo:'Dieta',chave:'dietaTipo',tipo:'texto'},
 {grupo:'Dieta e hidratação',titulo:'Hidratação venosa',chave:'hidroVenosaSol',tipo:'texto'},
 {grupo:'Controles',titulo:'Frequência cardíaca',chave:'fc',tipo:'texto'},
 {grupo:'Controles',titulo:'Pressão arterial',chave:'pa',tipo:'texto'},
 {grupo:'Controles',titulo:'Temperatura',chave:'temp',tipo:'texto'},
 {grupo:'Controles',titulo:'Frequência respiratória',chave:'fr',tipo:'texto'},
 {grupo:'Controles',titulo:'Saturação',chave:'spo2',tipo:'texto'},
 {grupo:'Controles',titulo:'Diurese',chave:'svdDebito',tipo:'texto'},
 {grupo:'Laboratório',titulo:'Laboratório corrido',chave:'outrosLaboratorios',tipo:'texto'},
 {grupo:'Laboratório',titulo:'Creatinina',chave:'creat',tipo:'texto'},
 {grupo:'Laboratório',titulo:'Sódio',chave:'sodio',tipo:'texto'},
 {grupo:'Laboratório',titulo:'Potássio',chave:'potassio',tipo:'texto'},
 {grupo:'Problemas ativos',titulo:'Diagnóstico secundário',chave:'diagSecundaria',tipo:'texto'},
 {grupo:'Prescrição',titulo:'Medicamentos manuais',chave:'prescManual',tipo:'linhas'},
 {grupo:'Condutas',titulo:'Condutas',chave:'condutas',tipo:'linhas'},
]
const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
const vaziaAtb=():Atb=>({nome:'',data:'',conc:'',vazao:'',fim:'',aprazamento:''})

export function GuiaPacientes({aberta,onFechar,estados,setor='UTI'}:{setor?:string;aberta:boolean;onFechar:()=>void;estados:Record<number,LeitoState>}){
 const [dados,setDados]=useState<Record<number,LeitoState>>(estados)
 const [busca,setBusca]=useState('')
 const [campo,setCampo]=useState<Campo|null>(null)
 const [carregando,setCarregando]=useState(false)
 const [erro,setErro]=useState('')
 useEffect(()=>{setDados(prev=>({...prev,...estados}))},[estados])
 useEffect(()=>{if(!aberta)return;let ativa=true;setCarregando(true);setErro('');Promise.all(Array.from({length:10},(_,i)=>i+1).map(async numero=>{const response=await fetch(rotaSetor('/api/leito?numero='+numero,setor),{cache:'no-store'});if(!response.ok)throw Error('Não foi possível carregar o leito '+numero);const json=await response.json();return [numero,json.dados as LeitoState|undefined] as const})).then(rows=>{if(!ativa)return;setDados(prev=>{const next={...prev};for(const [n,d] of rows)if(d)next[n]=d;return next})}).catch(e=>{if(ativa)setErro(e instanceof Error?e.message:'Falha ao carregar os leitos')}).finally(()=>{if(ativa)setCarregando(false)});return()=>{ativa=false}},[aberta])
 const encontrados=useMemo(()=>{const q=norm(busca.trim());return CAMPOS.filter(x=>(x.grupo!=='Prescrição'||setorTemPrescricaoP6(setor))&&(!q||norm(x.titulo+' '+x.grupo).includes(q)))},[busca,setor])
 const gravar=(numero:number,chave:keyof LeitoState,valor:unknown)=>{setDados(prev=>({...prev,[numero]:{...prev[numero],[chave]:valor} as LeitoState}));window.dispatchEvent(new CustomEvent('uti:guia-editar-leito',{detail:{numero,chave,valor}}))}
 if(!aberta)return null
 return <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-2" onClick={onFechar}><section role="dialog" aria-modal="true" aria-label="Buscar dados dos pacientes" className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border bg-card shadow-2xl" onClick={e=>e.stopPropagation()}>
  <header className="flex items-center justify-between gap-3 border-b p-3"><div><h2 className="text-lg font-bold">Buscar e editar nos leitos</h2><p className="text-xs text-muted-foreground">Pesquise um tópico ou subtópico para comparar e editar os pacientes.</p></div><button type="button" onClick={onFechar} className="rounded-md border px-3 py-2" data-p6-acao="secundaria">Fechar</button></header>
  <div className="overflow-y-auto p-3"><label className="mb-2 block text-sm font-semibold">O que deseja localizar?<input autoFocus value={busca} onChange={e=>{setBusca(e.target.value);setCampo(null)}} placeholder="Ex.: antimicrobianos atuais, creatinina, condutas..." className="mt-1 h-11 w-full rounded-md border bg-background px-3 font-normal" /></label>
   <div className="mb-3 flex flex-wrap gap-2">{encontrados.map(x=><button key={String(x.chave)} type="button" onClick={()=>setCampo(x)} className={'rounded-full border px-3 py-1.5 text-left text-xs '+(campo?.chave===x.chave?'border-primary bg-primary text-primary-foreground':'bg-background')}>{x.grupo} · {x.titulo}</button>)}</div>
   {carregando&&<p className="text-sm text-muted-foreground">Carregando dados de todos os leitos…</p>}{erro&&<p role="alert" className="mb-2 text-sm text-destructive">{erro}</p>}
   {campo&&<><h3 className="mb-2 font-bold">{campo.titulo} <span className="text-xs font-normal text-muted-foreground">— edição salva no leito</span></h3><div className="grid gap-2 md:grid-cols-2">{Array.from({length:10},(_,i)=>i+1).map(n=>{const s=dados[n];const raw=s?.[campo.chave];const nome=s?.nomeCompleto||s?.iniciais||'Paciente não identificado';return <article key={n} className="min-w-0 rounded-lg border p-3"><h4 className="mb-2 text-sm font-bold">Leito {rotuloLeitoP6(setor,n)} · {nome}</h4>{!s?<p className="text-xs text-muted-foreground">Leito vazio ou sem dados carregados.</p>:campo.tipo==='atb'?<div className="space-y-2" data-p6-acoes="bloco">{((raw as Atb[]|undefined)||[]).map((a,i)=><div key={i} className="grid grid-cols-2 gap-1 rounded border p-2"><input aria-label={`Leito ${rotuloLeitoP6(setor,n)}: antimicrobiano ${i+1}`} defaultValue={a.nome} placeholder="Antimicrobiano" className="col-span-2 rounded border bg-background p-2 text-sm" onBlur={e=>gravar(n,campo.chave,((raw as Atb[])||[]).map((x,j)=>i===j?{...x,nome:e.target.value}:x))}/><input aria-label="Diluição" defaultValue={a.conc} placeholder="Diluição" className="min-w-0 rounded border bg-background p-2 text-xs" onBlur={e=>gravar(n,campo.chave,((raw as Atb[])||[]).map((x,j)=>i===j?{...x,conc:e.target.value}:x))}/><input aria-label="Vazão" defaultValue={a.vazao} placeholder="Vazão" className="min-w-0 rounded border bg-background p-2 text-xs" onBlur={e=>gravar(n,campo.chave,((raw as Atb[])||[]).map((x,j)=>i===j?{...x,vazao:e.target.value}:x))}/><input aria-label="Aprazamento" defaultValue={a.aprazamento||''} placeholder="Aprazamento" className="min-w-0 rounded border bg-background p-2 text-xs" onBlur={e=>gravar(n,campo.chave,((raw as Atb[])||[]).map((x,j)=>i===j?{...x,aprazamento:e.target.value}:x))}/><button type="button" className="rounded border border-destructive/40 px-2 text-xs text-destructive" onClick={()=>gravar(n,campo.chave,((raw as Atb[])||[]).filter((_,j)=>j!==i))} data-p6-acao="perigo">Remover item</button></div>)}<button type="button" className="rounded border px-3 py-2 text-xs" onClick={()=>gravar(n,campo.chave,[...((raw as Atb[]|undefined)||[]).filter(x=>x.nome||x.conc||x.vazao),vaziaAtb()])} data-p6-acao="incluir">+ Adicionar antimicrobiano</button></div>:campo.tipo==='linhas'?<textarea aria-label={`Leito ${rotuloLeitoP6(setor,n)}: ${campo.titulo}`} rows={4} defaultValue={Array.isArray(raw)?(raw as string[]).join('\n'):''} key={`${n}-${String(campo.chave)}-${JSON.stringify(raw||[])}`} onBlur={e=>gravar(n,campo.chave,e.target.value===''?[]:e.target.value.split('\n'))} placeholder={`Editar ${campo.titulo.toLocaleLowerCase('pt-BR')}...`} className="min-h-24 w-full resize-y rounded-md border bg-background p-2 text-sm !normal-case !not-italic"/>:<input aria-label={`Leito ${rotuloLeitoP6(setor,n)}: ${campo.titulo}`} defaultValue={typeof raw==='string'?raw:''} onBlur={e=>gravar(n,campo.chave,e.target.value)} placeholder={`Editar ${campo.titulo.toLocaleLowerCase('pt-BR')}...`} className="w-full rounded-md border bg-background p-2 text-sm !normal-case !not-italic"/>}</article>})}</div></>}
  </div>
 </section></div>
}

