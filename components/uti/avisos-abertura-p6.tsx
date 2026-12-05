'use client'
import {useEffect,useId,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {normalizarBuscaDocumentoP6} from '@/lib/catalogo-sinan-p6'
export const DESTINOS_ENTRADA_P6:[string,string?][]=[['UTI','UTI'],['Sala Vermelha','Sala Vermelha'],['Sala Amarela','Sala Amarela'],['Enfermaria','Enfermaria'],['Administração'],['Farmácia'],['Gestão'],['Gestão de recursos'],['Avaliação de especialistas']]
export function AvisosAberturaP6({setor,profissional='',onSelecionar,disponiveis}:{setor:string;profissional?:string;onSelecionar?:(s:string)=>void;disponiveis?:string[]}){
 const [aberto,setAberto]=useState(false),[busca,setBusca]=useState(''),[lista,setLista]=useState(false),[escolha,setEscolha]=useState<[string,string?]|null>(null)
 const dialog=useRef<HTMLDialogElement>(null),titulo=useId()
 useEffect(()=>{try{setAberto(sessionStorage.getItem('p6:boas-vindas-concluidas')!=='1')}catch{setAberto(true)}},[])
 useEffect(()=>{if(aberto&&!dialog.current?.open)dialog.current?.showModal()},[aberto])
 const concluir=()=>{try{sessionStorage.setItem('p6:boas-vindas-concluidas','1')}catch{}setAberto(false)}
 const ir=()=>{if(!escolha?.[1])return;concluir();if(escolha[1]!==setor)onSelecionar?.(escolha[1])}
 const opcoes=DESTINOS_ENTRADA_P6.filter(([nome,rota])=>(!rota||!disponiveis||disponiveis.includes(rota))&&normalizarBuscaDocumentoP6(nome).includes(normalizarBuscaDocumentoP6(busca)))
 if(!aberto||typeof document==='undefined')return null
 return createPortal(<dialog ref={dialog} aria-modal="true" aria-labelledby={titulo} onCancel={concluir} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border bg-background p-6 text-foreground shadow-xl backdrop:bg-black/50">
 <h2 id={titulo} className="text-xl font-bold">Olá, bem-vindo{profissional.trim()?', '+profissional.trim():''}.</h2><p className="my-3 text-base">Onde iremos hoje?</p>
 <div className="flex items-end gap-2"><label className="min-w-0 flex-1 text-sm font-semibold">Selecione ou pesquise uma área<input role="combobox" aria-label="Pesquisar setor" aria-expanded={lista} aria-controls="p6-destinos-entrada" autoComplete="off" className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm" value={busca} onFocus={()=>setLista(true)} onChange={e=>{setBusca(e.target.value);setLista(true)}} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setLista(false)}if(e.key==='Enter'&&lista&&opcoes[0]){e.preventDefault();setEscolha(opcoes[0]);setBusca(opcoes[0][0]);setLista(false)}}}/></label><button type="button" disabled={!escolha?.[1]} onClick={ir} className="h-10 rounded-md bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-40">Ir →</button></div>
 {lista&&<div role="listbox" id="p6-destinos-entrada" aria-label="Áreas disponíveis" className="mt-2 max-h-60 overflow-y-auto rounded-lg border bg-background">{opcoes.map(d=><button key={d[0]} type="button" role="option" aria-selected={escolha?.[0]===d[0]} onClick={()=>{setEscolha(d);setBusca(d[0]);setLista(false)}} className="block w-full border-b px-3 py-3 text-left text-sm hover:bg-accent">{d[0]}</button>)}</div>}
 {escolha&&<div className="mt-3 rounded-lg border bg-muted/30 p-3 text-sm"><strong>{escolha[0]}</strong>{!escolha[1]&&<p className="mt-1 text-muted-foreground">Área em preparação.</p>}</div>}
 </dialog>,document.body)
}
