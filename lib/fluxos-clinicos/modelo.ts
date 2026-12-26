import type { FonteConduta, ProtocoloConduta } from '../condutas-especificas/types'

export type Opcao = [resposta: string, destino: number]
export type Passo = {
  titulo: string
  acoes: string[]
  pergunta?: string
  opcoes: Opcao[]
  prioridade?: boolean
}
export type Fluxo = ProtocoloConduta & { passos: Passo[]; fontesFluxo: FonteConduta[] }
export type Roteiro = Pick<Fluxo, 'id' | 'passos'> & { fontesFluxo?: FonteConduta[] }
export type Resumo = Pick<Fluxo,'id'|'titulo'|'categoria'|'aliases'> & { termos: string[]; etapas: number }
export const edicao = '25/12/2026'

export function fonte(titulo:string,url:string,ano:string):FonteConduta {
  return {titulo,url,ano}
}
// Os destinos começam em 1, como a numeração exibida no modo de estudo.
export function passo(titulo:string, acoes:string|string[], pergunta?:string, ...opcoes:Opcao[]):Passo {
  return {titulo,acoes:typeof acoes==='string'?[acoes]:acoes,pergunta,opcoes}
}
export function alerta(...args:Parameters<typeof passo>):Passo {
  return {...passo(...args),prioridade:true}
}

export function decisao(id:string, inicio:string, pergunta:string, seSim:string, seNao:string,
  piora:string, resgate:string, seguimento:string, fontesFluxo:FonteConduta[]=[]):Roteiro {
  const respostas:Opcao[]=[['Sim',4],['Não',5]]
  return {id,fontesFluxo,passos:[
    passo('Primeiras medidas',inicio,pergunta,['Sim',2],['Não',3]),
    passo('Se sim',seSim,piora,...respostas),
    passo('Se não',seNao,piora,...respostas),
    alerta('Se houver complicação ou persistência',resgate),
    passo('Seguimento',seguimento),
  ]}
}

export function adicional(roteiro:Roteiro,titulo:string,categoria:string,aliases:string[],contexto:string,
  avaliacao:string[],alertas:string[],fontes:FonteConduta[],medicacoes:Fluxo['medicacoes']=[]):Fluxo {
  return { ...roteiro,titulo,categoria,aliases,contexto,avaliacao,conduta:[],medicacoes,alertas,fontes,
    fontesFluxo:roteiro.fontesFluxo??[],revisadoEm:'2026-12-25' }
}
