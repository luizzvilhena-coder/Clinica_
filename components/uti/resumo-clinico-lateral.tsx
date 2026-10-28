'use client'

import type { LeitoState } from '@/lib/uti'
import { currentLab, LAB_FIELDS } from '@/lib/lab-history'

type RegistroEvolucao={data?:string;evolucao?:string}
const dataBr=(v?:string)=>/^\d{4}-\d{2}-\d{2}/.test(v||'')?(v as string).slice(0,10).split('-').reverse().join('/'):v||''
const texto=(v?:string)=>v?.trim()||'Nenhum registro salvo.'
const normalizar=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
function cabecalhoSecao(linha:string){
 const m=linha.match(/^\s*(?:[-•*]\s*)?(?:\d+[.)-]\s*)?([^:]{2,60}):(?:\s*(.*))?$/)
 if(!m)return null
 const label=m[1].trim(), norm=normalizar(label)
 const conhecido=/^(PROFILAXIAS?|ATBS? PREVIOS?|ANTIBIOTICOS PREVIOS?|HDA|ADMISSAO|EVOLUCAO|CONDUTA|LABORATORIO|PERFIL INFLAMATORIO|EXAME FISICO|EXAMES? DE IMAGEM|PENDENCIAS?)\b/.test(norm)
 const maiusculo=label===label.toLocaleUpperCase('pt-BR')
 return conhecido||maiusculo?{norm,tail:m[2]||''}:null
}
function evolucaoDesdeProfilaxias(v?:string){
 if(!v?.trim())return undefined
 const linhas=v.split(/\r?\n/)
 const inicio=linhas.findIndex(l=>/^\s*(?:[-•*]\s*)?(?:\d+[.)-]\s*)?PROFILAXIAS?\b/i.test(l))
 if(inicio<0)return 'Não encontrei a seção “Profilaxias” nesta evolução salva.'
 let omitindo=false
 const saida:string[]=[]
 for(const linha of linhas.slice(inicio)){
  const secao=cabecalhoSecao(linha)
  if(secao){
   if(/^(LABORATORIO|PERFIL INFLAMATORIO|EXAME FISICO|EXAMES? DE IMAGEM|PENDENCIAS?)\b/.test(secao.norm)){omitindo=true;continue}
   omitindo=false
  }
  if(!omitindo)saida.push(linha)
 }
 return saida.join('\n').replace(/\n{3,}/g,'\n\n').trim()
}
function CartaoResumo({titulo,conteudo,complemento}:{titulo:string;conteudo?:string;complemento?:string}){
 return <section className="rounded-md border bg-background p-2">
  <div className="mb-1 flex items-center justify-between gap-1"><h3 className="text-[11px] font-bold">{titulo}</h3>{complemento&&<span className="text-[9px] text-muted-foreground">{complemento}</span>}</div>
  <p className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-[11px] leading-relaxed">{texto(conteudo)}</p>
 </section>
}
function CartaoLaboratorio({s}:{s:LeitoState}){
 const historico=(s.labHistory||[]).filter(x=>x?.date).slice().sort((a,b)=>b.date.localeCompare(a.date))
 const atual=historico[0]?.values||currentLab(s)
 const campos=LAB_FIELDS.filter(([key])=>atual[key])
 return <section className="rounded-md border bg-background p-2">
  <div className="mb-1 flex items-center justify-between gap-1"><h3 className="text-[11px] font-bold">Laboratório · último</h3><span className="text-[9px] text-muted-foreground">{dataBr(historico[0]?.date)||'Atual'}</span></div>
  {campos.length?<div className="flex flex-wrap gap-x-2 gap-y-1 text-[10px] leading-tight">{campos.map(([key,label])=><span key={key}><b>{label}</b> {atual[key]}</span>)}</div>:<p className="text-[10px] text-muted-foreground">Nenhum laboratório registrado.</p>}
 </section>
}
function culturasComResultado(s:LeitoState){
 const itens=Object.entries(s.culturas||{}).flatMap(([nome,c])=>{
  const registros:string[]=[]
  const adicionar=(detalhe?:string,sensibilidade?:string,data?:string)=>{
   const resultado=[detalhe?.trim(),sensibilidade?.trim()?`Sensibilidade: ${sensibilidade.trim()}`:''].filter(Boolean).join(' · ')
   if(resultado)registros.push(`${nome}${data?` · ${dataBr(data)}`:''}: ${resultado}`)
  }
  adicionar(c.detalhe,c.sensibilidade,c.resultadoData)
  for(const coleta of c.coletas||[])adicionar(coleta.detalhe,coleta.sensibilidade,coleta.resultadoData)
  for(const resultado of c.resultados||[])adicionar(resultado.detalhe,resultado.sensibilidade,resultado.resultadoData||resultado.coletaData)
  return registros
 })
 return [...new Set(itens)]
}
function CartaoCulturas({s}:{s:LeitoState}){
 const culturas=culturasComResultado(s)
 return <section className="rounded-md border bg-background p-2">
  <h3 className="mb-1 text-[11px] font-bold">Culturas com resultado</h3>
  {culturas.length?<div className="space-y-1 text-[10px] leading-tight">{culturas.map((item,i)=><p key={item+'-'+i} className="break-words">{item}</p>)}</div>:<p className="text-[10px] text-muted-foreground">Nenhuma cultura com resultado.</p>}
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
 return <aside aria-label="Resumo clínico do leito" style={{top:topo,maxHeight:`calc(100dvh - ${topo+8}px)`}} className="sticky hidden min-w-0 self-start space-y-2 overflow-y-auto rounded-lg border bg-card p-2 xl:block">
  <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-extrabold">RESUMO CLÍNICO</p><p className="text-[10px] text-muted-foreground">LEITO {String(numero).padStart(2,'0')} · Somente leitura</p></div><button type="button" className="rounded border px-2 py-1 text-[10px] font-semibold" onClick={onAbrirEvolucao}>Abrir</button></div>
  {!s?<p className="rounded-md border p-2 text-xs text-muted-foreground">Aguardando dados do paciente.</p>:<>
   <CartaoResumo titulo="Resumo clínico" complemento={dataBr(evolucao?.data)} conteudo={evolucaoResumo}/>
   <section className="rounded-md border bg-background p-2"><div className="mb-2 flex items-center justify-between gap-1"><h3 className="text-[11px] font-bold">Sinais vitais</h3><button type="button" className="rounded border px-2 py-1 text-[10px]" onClick={onAbrirControles}>Abrir</button></div>
    <div className="grid grid-cols-2 gap-1">{sinais.map(([nome,valor])=><div key={nome} className="rounded border p-1.5"><p className="text-[9px] text-muted-foreground">{nome}</p><p className="break-words text-xs font-semibold">{valor?.trim()||'—'}</p></div>)}</div>
    <p className="mt-1 text-[9px] text-muted-foreground">Valores exibidos no leito; confira a data e o horário no tópico original.</p>
   </section>
   <CartaoLaboratorio s={s}/>
   <CartaoCulturas s={s}/>
  </>}
 </aside>
}