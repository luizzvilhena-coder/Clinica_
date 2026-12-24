'use client'
import {useState} from 'react'
import {examesParaConferirP6,incluirResultadoRevisadoP6} from '@/lib/importacao-laboratorio-local-p6'
import type {BlocoLabGasoP6} from '@/lib/laboratorio-gasometria-p6'

type Props={bloco:BlocoLabGasoP6;desabilitado?:boolean;onIncluir:(novo:BlocoLabGasoP6)=>void}

function ResultadoPendente({bloco,exame,desabilitado,onIncluir}:Props&{exame:ReturnType<typeof examesParaConferirP6>[number]}){
 const [entrada,setEntrada]=useState('')
 const novo=entrada.trim()?incluirResultadoRevisadoP6(bloco,exame.rotulo,entrada):undefined
 return <div className="min-w-0 space-y-1">
  <strong>{exame.nome}</strong>
  {exame.trecho&&<p className="break-words text-xs">{exame.trecho}</p>}
  {exame.entrada?<div className="flex min-w-0 items-center gap-2" data-p6-acoes="campo">
   <input type="text" aria-label={'Resultado de '+exame.nome} value={entrada} disabled={desabilitado}
    autoComplete="off" placeholder="Valor no laudo" className="min-w-0 flex-1 rounded border bg-background p-2"
    onChange={e=>setEntrada(e.target.value)}/>
   <button type="button" className="shrink-0 rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50"
    disabled={!novo||desabilitado} onClick={()=>{if(novo)onIncluir(novo)}} data-p6-acao="principal">Incluir na coleta</button>
  </div>:<p>Confira o texto desta coleta com o laudo original antes de salvar.</p>}
  {entrada.trim()&&!novo&&<p role="alert">Informe um único valor numérico{exame.entrada==='creat'?' e mantenha µmol/L se essa unidade constar no laudo':''}.</p>}
 </div>
}

export function ConferenciaLaboratorioP6(props:Props){
 if(!props.bloco.pendencias?.length)return null
 const exames=examesParaConferirP6(props.bloco)
 return <section aria-label="Resultados a conferir nesta coleta" className="space-y-2 rounded border border-amber-500 bg-card p-2 text-sm">
  <p className="font-semibold">Conferir no laudo</p>
  {exames.some(e=>e.entrada)&&<p className="text-xs">O leitor não encontrou um valor único. Confira o original e use “Incluir na coleta” antes de salvar. Campos vazios ficam de fora.</p>}
  {exames.map(exame=><ResultadoPendente key={exame.rotulo} {...props} exame={exame}/>)}
 </section>
}
