'use client'
import {useState} from 'react'
import type {SectionProps} from './types'
const campos=['nomeCompleto','prontuario','dataNascimento','admissaoHospital','p6Pendencias','pendenciasAjustesP6','avaliacoesEspecialistasP6','avaliacaoPreviaEspecialistas','avaliacaoPreviaDetalhes','culturas','outrasCulturas','examesImagem'] as const
export function SalvarRegistro({s,confirmarSalvamento}:Pick<SectionProps,'s'|'confirmarSalvamento'>){
 const [aviso,setAviso]=useState(''),[ocupado,setOcupado]=useState(false)
 return <span className="inline-flex flex-wrap items-center gap-2"><button type="button" className="rounded border border-primary bg-primary px-2 py-1 text-primary-foreground" disabled={ocupado} onClick={async()=>{setOcupado(true);setAviso('Salvando…');const snapshot=JSON.stringify(campos.map(k=>s[k]));try{const ok=await confirmarSalvamento?.(dados=>JSON.stringify(campos.map(k=>dados[k]))===snapshot);setAviso(ok?'Salvo no banco':'Salvamento não confirmado. Tente novamente.')}catch{setAviso('Não foi possível confirmar. Tente novamente.')}finally{setOcupado(false)}}} data-p6-acao="principal">{ocupado?'Salvando…':'Salvar'}</button><span role="status">{aviso}</span></span>
}
