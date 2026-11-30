'use client'
import type {LeitoState} from '@/lib/uti'
import {revisoesAtivasEvolucaoP6} from '@/lib/edicao-evolucao-p6'
import {montarEvolucaoP6} from './documentos-evolucao-p6'
export function RevisoesTextoEvolucao({s,data,setor}:{s:LeitoState;data:string;setor:string}){
 if(!Object.keys(s.revisoesTextoEvolucaoP6||{}).length)return null
 const revisoes=revisoesAtivasEvolucaoP6(s,montarEvolucaoP6(s,data,setor))
 if(!revisoes.length)return null
 return <section className="rounded-md border border-border bg-card p-2 text-sm"><strong>Revisões manuais da evolução</strong><p className="text-xs text-muted-foreground">Texto clínico salvo. Os parâmetros e as prescrições estruturados continuam nos respectivos cards; uma nova edição neles prevalece.</p>{revisoes.map(([topico,revisao])=><details key={topico} className="mt-1 rounded border p-1"><summary className="cursor-pointer font-semibold">{topico}</summary><p className="whitespace-pre-wrap break-words">{revisao.texto||'Bloco de texto esvaziado'}</p></details>)}</section>
}
