'use client'
import { Clock } from 'lucide-react'
import { useState } from 'react'
import { InterpretacaoGasometria } from './interpretacao-gasometria'
import { atualizarGasometrias, chaveGasometriaP6, excluirGasometriaP6, gasometriaAtualDoLeito, textoComplementaresGasometriaP6, CAMPOS_GASOMETRIA, interpretarGasometria, lerGasometria, type GasometriaImportada, type TipoGasometria } from '@/lib/gasometria'
import { separarLabGasoP6 } from '@/lib/laboratorio-gasometria-p6'
import type { SectionProps } from '../types'

const TIPOS: Array<[TipoGasometria,string]> = [['','Tipo não informado'],['arterial','Arterial'],['venosa','Venosa'],['capilar','Capilar']]

export function RevisaoGasometrias({ coletas, update, confirmarSalvamento, onSalvo }: Pick<SectionProps,'update'|'confirmarSalvamento'> & {
  coletas: GasometriaImportada[]; onSalvo: () => void
}) {
  const [itens,setItens]=useState(()=>coletas.map(c=>({...c,id:c.id||crypto.randomUUID()})))
  const [aviso,setAviso]=useState('')
  const [salvando,setSalvando]=useState(false)
  const patch=(i:number,alteracao:Partial<GasometriaImportada>)=>setItens(prev=>prev.map((item,j)=>j===i?{...item,...alteracao}:item))
  async function salvar(){
    if(salvando)return
    const regulares=itens.every(item=>CAMPOS_GASOMETRIA.every(([k])=>{
      const v=item.valores[k].trim()
      if(!v)return true
      if(!/^[+-]?\d+(?:[.,]\d+)?$/.test(v))return false
      const n=Number(v.replace(',','.'))
      return Number.isFinite(n)&&(k==='be'||n>=0)&&(k!=='ph'||n<=14)
    }))
    if(!regulares){setAviso('Confira os números e as unidades das coletas.');return}
    setSalvando(true)
    setAviso('')
    try{
      update(s=>atualizarGasometrias(s,itens))
      const confirmou=await confirmarSalvamento?.(s=>itens.every(item=>
        s.gasometriasP6?.some(registro=>registro.id===item.id&&registro.data===item.data&&registro.tipo===item.tipo
          &&CAMPOS_GASOMETRIA.every(([k])=>registro.valores[k]===item.valores[k]))
      ))
      if(confirmou)onSalvo()
      else setAviso('O banco ainda não confirmou a gravação. A revisão continua disponível.')
    }catch{
      setAviso('Falha ao confirmar no banco. A revisão continua disponível.')
    }finally{setSalvando(false)}
  }
  return <div className="space-y-2 rounded-lg border border-primary/40 p-3">
    <b>Revisar gasometrias</b>
    {itens.map((item,i)=><article key={i} className="space-y-2 rounded border p-2 text-sm">
      <div className="flex flex-wrap gap-2">
        <label>Tipo de amostra <select className="rounded border bg-background p-1" value={item.tipo}
          onChange={e=>patch(i,{tipo:e.target.value as TipoGasometria})}>
          {TIPOS.map(([valor,label])=><option key={valor} value={valor}>{label}</option>)}
        </select></label>
        <label>Data da coleta <input className="rounded border bg-background p-1" type="date" value={item.data}
          onChange={e=>patch(i,{data:e.target.value})}/></label>
        <label>Horário da coleta (opcional)<input aria-label={'Horário da gasometria '+(i+1)} type="time" className="rounded border bg-background p-1" value={item.horaColeta||''} onChange={e=>patch(i,{horaColeta:e.target.value})}/></label>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {CAMPOS_GASOMETRIA.map(([k,label])=><label key={k} className="min-w-0">
          {label}<input className="block w-full rounded border bg-background p-1" inputMode="decimal" value={item.valores[k]}
          onChange={e=>patch(i,{valores:{...item.valores,[k]:e.target.value}})}/>
        </label>)}
      </div>
      {textoComplementaresGasometriaP6(item)&&<p>{textoComplementaresGasometriaP6(item)}</p>}
      <p className="rounded bg-muted p-2">{interpretarGasometria(item)}</p>
      <details><summary className="cursor-pointer">Texto original da coleta</summary><p className="whitespace-pre-wrap">{item.texto}</p></details>
    </article>)}
    <div className="flex justify-end" data-p6-acoes="linha"><button type="button" disabled={salvando||itens.some(item=>!Object.values(item.valores).some(Boolean))} onClick={()=>void salvar()}
      className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="principal">
      {salvando?'Salvando...':'Confirmar gasometrias'}
    </button></div>
    {aviso&&<p role="status">{aviso}</p>}
  </div>
}

export function Gasometria({ s, hoje, update, confirmarSalvamento }: SectionProps) {
  const [texto,setTexto]=useState('')
  const [revisao,setRevisao]=useState<GasometriaImportada[]>([])
  const [aviso,setAviso]=useState('')
  const [excluindo,setExcluindo]=useState(false)
  const atual=gasometriaAtualDoLeito(s)
  const ano=Number(hoje.slice(0,4))||new Date().getFullYear()
  async function excluir(registro:ReturnType<typeof gasometriaAtualDoLeito>){
    if(excluindo||!window.confirm('Excluir esta gasometria?'))return
    const id=registro.id
    const chave=chaveGasometriaP6(registro)
    setExcluindo(true)
    setAviso('')
    try{
      update(dados=>id||chaveGasometriaP6(gasometriaAtualDoLeito(dados))===chave?excluirGasometriaP6(dados,id):dados)
      const confirmou=await confirmarSalvamento?.(dados=>!!dados.gasometriasExcluidasP6?.[chave]
        &&(id?!dados.gasometriasP6?.some(item=>item.id===id):chaveGasometriaP6(gasometriaAtualDoLeito(dados))!==chave))
      setAviso(confirmou?'Gasometria excluída.':'A exclusão ainda não foi confirmada no banco.')
    }catch{
      setAviso('A exclusão ainda não foi confirmada no banco.')
    }finally{setExcluindo(false)}
  }
  function ler(){
    const separadas=separarLabGasoP6(texto,ano).flatMap(bloco=>bloco.gasometrias||[])
    const avulsa=lerGasometria(texto,ano)
    const reconhecidas=separadas.length?separadas:Object.values(avulsa.valores).some(Boolean)?[avulsa]:[]
    setRevisao(reconhecidas)
    setAviso(reconhecidas.length?'':'Não encontrei valores identificados de gasometria no texto.')
  }
  return <div className="space-y-3 p-3">
    {Object.values(s.gaso).some(Boolean)&&<div className="space-y-1 rounded border bg-muted/30 p-2 text-sm">
      <div className="flex items-center justify-between gap-2"><b>Gasometria atual</b>
        <button type="button" disabled={excluindo} aria-label="Excluir gasometria atual" onClick={()=>void excluir(atual)} className="p6-acao-excluir rounded border border-red-500/40 px-2 py-1 disabled:opacity-50" data-p6-acao="perigo">Excluir</button>
      </div>
      <p>{[s.gasometriaAtualP6?.tipo,s.gasometriaAtualP6?.data.split('-').reverse().join('/'),s.gasometriaAtualP6?.horaColeta].filter(Boolean).join(' · ')}</p>
      <p>{CAMPOS_GASOMETRIA.filter(([k])=>s.gaso[k]).map(([k,label])=>label+' '+s.gaso[k]).join(' · ')}</p>
      <p>{interpretarGasometria({tipo:s.gasometriaAtualP6?.tipo||'',valores:s.gaso})}</p>
    </div>}
    <InterpretacaoGasometria key={JSON.stringify([s.prontuario,s.nomeCompleto,s.dataNascimento,s.admissaoHospital])} atual={s.gasometriaAtualP6?.tipo==='arterial'?s.gaso:undefined}/>
    <label className="block text-sm font-semibold">Laudo ou valores de gasometria
      <textarea className="mt-1 block w-full rounded border bg-background p-2" rows={4} value={texto} onChange={e=>{setTexto(e.target.value);setRevisao([]);setAviso('')}}
        placeholder="Gasometria arterial (16/11): pH 7,40 | PCO₂ 40 | HCO₃⁻ 24"/>
    </label>
    <div className="flex justify-end" data-p6-acoes="linha"><button data-p6-import type="button" disabled={!texto.trim()} onClick={ler}
      className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="secundaria">Ler gasometria</button></div>
    {revisao.length>0&&<RevisaoGasometrias coletas={revisao} update={update} confirmarSalvamento={confirmarSalvamento}
      onSalvo={()=>{setRevisao([]);setTexto('');setAviso('Gasometria salva e confirmada no banco.')}}/>}
    {aviso&&<p role="status">{aviso}</p>}
    {Boolean(s.gasometriasP6?.length)&&<details className="rounded border p-2 text-sm">
      <summary className="cursor-pointer font-semibold"><Clock aria-hidden="true" className="p6-historico-icone"/>Histórico de gasometrias ({s.gasometriasP6?.length})</summary>
      {s.gasometriasP6?.slice().reverse().map(item=><div key={item.id} className="border-t py-1">
        <div className="flex items-center justify-between gap-2">
          <b>{item.data?item.data.split('-').reverse().join('/'):'Sem data'}{item.horaColeta?' · '+item.horaColeta:''} · {item.tipo||'Tipo não informado'}</b>
          <button type="button" disabled={excluindo} onClick={()=>void excluir(item)} className="p6-acao-excluir rounded border border-red-500/40 px-2 py-1 disabled:opacity-50" data-p6-acao="perigo">Excluir</button>
        </div>
        <p>{[CAMPOS_GASOMETRIA.filter(([k])=>item.valores[k]).map(([k,label])=>label+' '+item.valores[k]).join(' · '),textoComplementaresGasometriaP6(item)].filter(Boolean).join(' · ')}</p>
      </div>)}
    </details>}
  </div>
}
