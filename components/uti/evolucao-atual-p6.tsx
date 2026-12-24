'use client'
import {useEffect,useRef,useState} from 'react'
import {CopiaLocalEvolucaoP6,removerRascunhoConfirmadoP6} from './copia-local-evolucao-p6'
import {plantaoAtual} from '@/lib/plantao-atual'
import type {LeitoState} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'

type Props={s:LeitoState;numero:number;setor:string;somenteLeitura?:boolean;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento?:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>}
export function EvolucaoAtualP6({s,numero,setor,update,confirmarSalvamento,somenteLeitura=false}:Props){
 const identidade=identidadeCondutas(numero,setor,s),chave='p6-evolucao-comparativa-rascunho:'+identidade
 const salvo=s.evolucaoAtualComparativaP6?.texto||''
 const [texto,setTexto]=useState(salvo)
 const [salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 const textoRef=useRef(texto),baseRef=useRef(salvo),identidadeRef=useRef(identidade)
 identidadeRef.current=identidade
 useEffect(()=>{if(textoRef.current===baseRef.current){setTexto(salvo);textoRef.current=salvo}baseRef.current=salvo},[salvo])
 const editar=(valor:string)=>{setTexto(valor);textoRef.current=valor;setAviso('');try{localStorage.setItem(chave,valor)}catch{}}
 async function salvar(){
  if(salvando||somenteLeitura||!texto.trim())return
  setSalvando(true);setAviso('Salvando evolução atual…')
  const registro={id:crypto.randomUUID(),texto,salvoEm:new Date().toISOString()},paciente=identidade
  try{
   let aplicado=false
   update(prev=>{if(identidadeCondutas(numero,setor,prev)!==paciente)throw Error('O paciente deste leito mudou. Reabra a evolução atual.');aplicado=true;const historico=[...(prev.evolucoesComparativasP6||[])];const anteriores=[...(prev.evolucaoAtualComparativaP6?[prev.evolucaoAtualComparativaP6]:[]),registro];for(const e of anteriores)if(!historico.some(x=>x.id===e.id))historico.push({...e,data:plantaoAtual(new Date(e.salvoEm)).data});return {...prev,evolucaoAtualComparativaP6:registro,evolucoesComparativasP6:historico}})
   if(!aplicado)throw Error('A edição deste leito não está disponível.')
   const ok=await confirmarSalvamento?.(dados=>identidadeCondutas(numero,setor,dados)===paciente&&dados.evolucaoAtualComparativaP6?.id===registro.id&&dados.evolucaoAtualComparativaP6?.texto===registro.texto)
   if(identidadeRef.current!==paciente)return
   if(ok){removerRascunhoConfirmadoP6(chave,texto);setAviso('Evolução atual salva no banco. Disponível em Usar evolução anterior.')}
   else setAviso('Evolução mantida no leito e no rascunho; o banco ainda não confirmou. Tente salvar novamente antes de sair.')
  }catch(e){setAviso(e instanceof Error?e.message:'Não foi possível salvar a evolução atual. O rascunho foi mantido.')}
  finally{setSalvando(false)}
 }
 return <section className="space-y-2" aria-label="Evolução atual para comparação"><h3 className="text-sm font-bold">Evolução atual</h3><p className="text-xs text-muted-foreground">Cole a evolução do plantão anterior. O texto será guardado integralmente para comparação, sem leitura automática nem preenchimento dos cards.</p>{!somenteLeitura&&<CopiaLocalEvolucaoP6 key={chave} chave={chave} atual={texto}/>}<textarea aria-label="Texto da evolução atual" rows={12} readOnly={somenteLeitura} disabled={salvando} className="min-h-56 w-full rounded border bg-background p-3 text-sm" value={texto} onChange={e=>editar(e.target.value)} placeholder="Cole aqui a evolução que deseja guardar para comparar…"/><div className="flex justify-end" data-p6-acoes="linha"><button type="button" disabled={somenteLeitura||salvando||!texto.trim()} className="rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50" onClick={()=>void salvar()} data-p6-acao="principal">{salvando?'Confirmando salvamento…':'Salvar evolução atual'}</button></div>{aviso&&<p role="status" className="text-xs">{aviso}</p>}</section>
}

