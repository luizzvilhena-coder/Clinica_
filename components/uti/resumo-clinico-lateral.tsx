'use client'

import type { LeitoState } from '@/lib/uti'

type RegistroEvolucao={data?:string;evolucao?:string}
const dataBr=(v?:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?(v as string).split('-').reverse().join('/'):v||''
const texto=(v?:string)=>v?.trim()||'Nenhum registro salvo.'
function evolucaoDesdeProfilaxias(v?:string){
 if(!v?.trim())return undefined
 const linhas=v.split(/\r?\n/)
 const inicio=linhas.findIndex(l=>/^\s*(?:[-•*]\s*)?(?:\d+[.)-]\s*)?PROFILAXIAS?\b/i.test(l))
 return inicio>=0?linhas.slice(inicio).join('\n').trim():'Não encontrei a seção “Profilaxias” nesta evolução salva.'
}
function CartaoResumo({titulo,conteudo,complemento}:{titulo:string;conteudo?:string;complemento?:string}){
 return <section className="rounded-md border bg-background p-2">
  <div className="mb-1 flex items-center justify-between gap-1"><h3 className="text-[11px] font-bold">{titulo}</h3>{complemento&&<span className="text-[9px] text-muted-foreground">{complemento}</span>}</div>
  <p className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-[11px] leading-relaxed">{texto(conteudo)}</p>
 </section>
}
export function ResumoClinicoLateral({numero,dados,topo,onAbrirEvolucao,onAbrirControles}:{numero:number;dados?:LeitoState|null;topo:number;onAbrirEvolucao:()=>void;onAbrirControles:()=>void}){
 const s=dados as (LeitoState&{evolucoesEstruturadasP6?:RegistroEvolucao[]})|undefined|null
 const evolucao=s?.evolucoesEstruturadasP6?.at(-1)
 const sinais:[string,string|undefined][]=[
  ['PA',s?.pa],['FC',s?.fc],
  ['Diurese',s?.svdDebito?s.svdDebito+' ml':s?.diureseSemSvd==='anurico'?'Anúrico':s?.diureseSemSvd==='fralda'?'Em fralda':undefined],
  ['Balanço hídrico',s?.balanco],['Temperatura',s?.temp],
  ['Glicemia',s?.glicemiaValor||s?.glicemia]
 ]
 const evolucaoResumo=evolucaoDesdeProfilaxias(evolucao?.evolucao)
 return <aside aria-label="Resumo clínico do leito" style={{top:topo,maxHeight:'calc(100dvh - '+(topo+8)+'px')}} className="sticky hidden min-w-0 self-start space-y-2 overflow-y-auto rounded-lg border bg-card p-2 xl:block">
  <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-extrabold">RESUMO CLÍNICO</p><p className="text-[10px] text-muted-foreground">LEITO {String(numero).padStart(2,'0')} · Somente leitura</p></div><button type="button" className="rounded border px-2 py-1 text-[10px] font-semibold" onClick={onAbrirEvolucao}>Abrir</button></div>
  {!s?<p className="rounded-md border p-2 text-xs text-muted-foreground">Aguardando dados do paciente.</p>:<>
   <CartaoResumo titulo="Resumo clínico" complemento={dataBr(evolucao?.data)} conteudo={evolucaoResumo}/>
   <section className="rounded-md border bg-background p-2"><div className="mb-2 flex items-center justify-between gap-1"><h3 className="text-[11px] font-bold">Sinais vitais</h3><button type="button" className="rounded border px-2 py-1 text-[10px]" onClick={onAbrirControles}>Abrir</button></div>
    <div className="grid grid-cols-2 gap-1">{sinais.map(([nome,valor])=><div key={nome} className="rounded border p-1.5"><p className="text-[9px] text-muted-foreground">{nome}</p><p className="break-words text-xs font-semibold">{valor?.trim()||'—'}</p></div>)}</div>
    <p className="mt-1 text-[9px] text-muted-foreground">Valores exibidos no leito; confira a data e o horário no tópico original.</p>
   </section>
  </>}
 </aside>
}