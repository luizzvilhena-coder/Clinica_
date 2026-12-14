import type { LeitoState } from './uti'

export const camposIdentificacaoProntuario = ['nomeCompleto', 'dataNascimento', 'prontuario'] as const
export type IdentidadeProntuario = Partial<Pick<LeitoState, typeof camposIdentificacaoProntuario[number]>>

const normalizar = (valor?: string) =>
  (valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toUpperCase()

export function normalizarCampoIdentidade(campo:typeof camposIdentificacaoProntuario[number],v?:string){
 const n=normalizar(v)
 if(campo==='prontuario')return n.replace(/[.\s/\-]/g,'')
 if(campo==='dataNascimento'){const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(n);if(m)return m[3]+'-'+m[2]+'-'+m[1]}
 return n
}
export function camposIdentificacaoDivergentes(atual:IdentidadeProntuario,importada:IdentidadeProntuario){
 return camposIdentificacaoProntuario.filter(campo=>{
  const existente=normalizarCampoIdentidade(campo,atual[campo]),recebido=normalizarCampoIdentidade(campo,importada[campo])
  return !!existente&&!!recebido&&existente!==recebido
 })
}
export function identificacaoDivergente(atual:IdentidadeProntuario,importada:IdentidadeProntuario){
 return camposIdentificacaoDivergentes(atual,importada).length>0
}

// Used only by the explicit identification update, never to merge clinical records.
export function podeComplementarIdentificacao(atual:IdentidadeProntuario&{idade?:string},importada:IdentidadeProntuario&{idade?:string}){
 const nome=normalizar(atual.nomeCompleto)
 if(!nome||nome!==normalizar(importada.nomeCompleto))return false
 const a=normalizarCampoIdentidade('dataNascimento',atual.dataNascimento),b=normalizarCampoIdentidade('dataNascimento',importada.dataNascimento)
 if(a&&b)return a===b
 const idadeA=atual.idade?.trim()||'',idadeB=importada.idade?.trim()||''
 return /^\d{1,3}$/.test(idadeA)&&/^\d{1,3}$/.test(idadeB)&&Number(idadeA)===Number(idadeB)&&Number(idadeA)<=130
}
