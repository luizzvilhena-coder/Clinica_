'use client'
import type { LeitoState } from '@/lib/uti'

type RegistroAdmissao={id?:string;local?:string;data?:string;texto?:string}
type RegistroEvolucao={data?:string;evolucao?:string}
type DadosResumo=LeitoState&{
 hdaP6?:string
 hdaDataP6?:string
 admissoesP6?:RegistroAdmissao[]
 evolucoesEstruturadasP6?:RegistroEvolucao[]
}
const dataBr=(v?:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v!.split('-').reverse().join('/'):v||''
const texto=(v?:string)=>v?.trim()||'Nenhum registro salvo.'
function CartaoResumo({titulo,conteudo,complemento}:{titulo:string;conteudo?:string;complemento?:string}){
 return <section className="rounded-md border bg-background p-2">
  <div className="mb-1 flex items-center justify-between gap-1"><h3 className="text-[11px] font-bold">{titulo}</h3>{complemento&&<span className="text-[9px] text-muted-foreground">{complemento}</span>}</div>
  <p className="max-h-36 overflow-y-auto whitespace-pre-wrap break-words text-[11px] leading-relaxed">{texto(conteudo)}</p>
 </section>
}
export function ResumoClinicoLateral({numero,dados,topo,onAbrirEvolucao,onAbrirControles}:{numero:number;dados?:LeitoState|null;topo:number;onAbrirEvolucao:()=>void;onAbrirControles:()=>void}){
 const s=dados as DadosResumo|undefined|null
 const admissoes=s?.admissoesP6||[]
 const evolucoes=s?.evolucoesEstruturadasP6||[]
 const admissao=admissoes.at(-1)
 const evolucao=evolucoes.at(-1)
 const sinais:[string,string|undefined][]=[
  ['PA',s?.pa],['FC',s?.fc],['FR',s?.fr],['SpO₂',s?.spo2],['Temperatura',s?.temp],
  ['Glicemia',s?.glicemiaValor||s?.glicemia]
 ]
 return <aside aria-label="Resumo clínico do leito" style={{top:topo,maxHeight:`calc(100dvh - ${topo+8}px)`}} className="sticky hidden min-w-0 self-start space-y-2 overflow-y-auto rounded-lg border bg-card p-2 xl:block">
  <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-extrabold">RESUMO CLÍNICO</p><p className="text-[10px] text-muted-foreground">LEITO {String(numero).padStart(2,'0')} · Somente leitura</p></div><button type="button" className="rounded border px-2 py-1 text-[10px] font-semibold" onClick={onAbrirEvolucao}>Abrir</button></div>
  {!s?<p className="rounded-md border p-2 text-xs text-muted-foreground">Aguardando dados do paciente.</p>:<>
   <CartaoResumo titulo="HDA" complemento={dataBr(s.hdaDataP6)} conteudo={s.hdaP6}/>
   <CartaoResumo titulo="Última admissão" complemento={dataBr(admissao?.data)} conteudo={admissao?.texto?[(admissao.local||''),admissao.texto].filter(Boolean).join('\n'):undefined}/>
   <CartaoResumo titulo="Última evolução salva" complemento={dataBr(evolucao?.data)} conteudo={evolucao?.evolucao}/>
   <section className="rounded-md border bg-background p-2"><div className="mb-2 flex items-center justify-between gap-1"><h3 className="text-[11px] font-bold">Sinais vitais</h3><button type="button" className="rounded border px-2 py-1 text-[10px]" onClick={onAbrirControles}>Abrir</button></div>
    <div className="grid grid-cols-2 gap-1">{sinais.map(([nome,valor])=><div key={nome} className="rounded border p-1.5"><p className="text-[9px] text-muted-foreground">{nome}</p><p className="break-words text-xs font-semibold">{valor?.trim()||'—'}</p></div>)}</div>
    <p className="mt-1 text-[9px] text-muted-foreground">Valores exibidos no leito; confirme a data e o horário do registro no tópico original.</p>
   </section>
  </>}
 </aside>
}
