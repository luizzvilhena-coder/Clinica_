'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'

const GRUPOS={
 appearance:{titulo:'Aparência',itens:['Interação preservada','Interação reduzida','Hipoatividade','Irritabilidade','Hipotonia','Choro inconsolável','Olhar fixo ou ausente','Resposta à voz reduzida']},
 breathing:{titulo:'Trabalho respiratório',itens:['Sem esforço aparente','Taquipneia visual','Batimento de asa do nariz','Tiragem intercostal','Tiragem subcostal','Uso de musculatura acessória','Gemência','Estridor','Sibilância audível','Apneia']},
 circulation:{titulo:'Circulação à pele',itens:['Coloração habitual','Palidez','Cianose central','Cianose periférica','Moteamento','Pele acinzentada','Sudorese fria']},
} as const
type Grupo=keyof typeof GRUPOS

export function PediatriaVisual({s,update,readonly=false}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;readonly?:boolean}){
 const [aberto,setAberto]=useState<Grupo|null>(null)
 const sel=s.pediatricPATSelections||{appearance:[],breathing:[],circulation:[]}
 const pat=s.pediatricPAT||{appearance:'',breathing:'',circulation:'',notes:''}
 return <div className="space-y-2 p-3 text-sm"><p className="text-xs text-muted-foreground">Triângulo de avaliação pediátrica: observação visual inicial. Abra uma dimensão, marque os achados e confirme para recolher.</p>
 {(Object.keys(GRUPOS) as Grupo[]).map(key=><section key={key} className="rounded-lg border bg-background"><button type="button" aria-expanded={aberto===key} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left font-bold" onClick={()=>setAberto(aberto===key?null:key)}><span>{GRUPOS[key].titulo}</span><span className="text-xs font-normal">{sel[key]?.length?`${sel[key].length} marcado(s)`:'Selecionar'} {aberto===key?'▴':'▾'}</span></button>{aberto===key&&<div className="space-y-3 border-t p-3" data-p6-acoes="bloco"><div className="flex flex-wrap gap-2">{GRUPOS[key].itens.map(item=><label key={item} className="flex items-center gap-1.5 rounded-full border px-2 py-1.5 text-xs"><input type="checkbox" disabled={readonly} checked={sel[key]?.includes(item)||false} onChange={()=>update(old=>{const atual=old.pediatricPATSelections||{appearance:[],breathing:[],circulation:[]};const valores=atual[key]||[];return {...old,pediatricPATSelections:{...atual,[key]:valores.includes(item)?valores.filter(v=>v!==item):[...valores,item]}}})}/>{item}</label>)}</div><label className="block text-xs">Outro achado<textarea disabled={readonly} className="mt-1 w-full rounded border bg-background p-2" value={pat[key]} onChange={e=>update(old=>({...old,pediatricPAT:{...(old.pediatricPAT||pat),[key]:e.target.value}}))}/></label><button type="button" className="rounded bg-primary px-3 py-2 text-xs font-bold text-primary-foreground" onClick={()=>setAberto(null)} data-p6-acao="principal">Confirmar e recolher</button></div>}</section>)}
 <label className="block text-xs">Síntese da avaliação<textarea disabled={readonly} className="mt-1 w-full rounded border bg-background p-2" value={pat.notes} onChange={e=>update(old=>({...old,pediatricPAT:{...(old.pediatricPAT||pat),notes:e.target.value}}))}/></label></div>
}
