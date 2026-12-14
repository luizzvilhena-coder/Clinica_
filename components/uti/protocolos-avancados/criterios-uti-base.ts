import type { Regra } from './itens-escala'
export type CriterioUti = Regra & { proposta: number }
export const regraUti=(proposta:number,name:string,description:string,source:string,items:Regra['items'],interpretar:Regra['interpretar']):CriterioUti=>({proposta,name,description,source,items,interpretar})
export const todos=(v:number[])=>v.every(x=>x===1)
export const compat=(sim:boolean,nome:string)=>sim?`Dados selecionados compatíveis com ${nome}. Confirmar no contexto clínico.`:`A combinação selecionada não estabelece ${nome}; ausência destes achados não exclui todas as apresentações.`
