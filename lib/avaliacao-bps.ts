import type {LeitoState} from './uti'
import {emVentilacaoMecanica} from './revisao-ventilatoria'
export const ITENS_BPS=[
 {id:'face',nome:'Expressão facial',opcoes:['Relaxada','Tensão parcial da face, como franzir a testa','Contração de toda a face, como fechar as pálpebras','Careta / expressão de dor']},
 {id:'membros',nome:'Membros superiores',opcoes:['Sem movimento','Flexão parcial','Flexão completa com flexão dos dedos','Retração permanente']},
 {id:'ventilacao',nome:'Adaptação ao ventilador',opcoes:['Tolera ventilação e movimentação','Tosse, mas tolera a ventilação na maior parte do tempo','Luta contra o ventilador','Não se consegue manter a ventilação controlada']},
] as const
export type ItensBps={face:string;membros:string;ventilacao:string}
export type AvaliacaoBps={id:string;em:string;profissional:string;itens:ItensBps;total:number}
export function totalBps(itens:ItensBps){const valores=[itens.face,itens.membros,itens.ventilacao];return valores.every(v=>/^[1-4]$/.test(v))?valores.reduce((a,v)=>a+Number(v),0):null}
export function registrarBps(s:LeitoState,itens:ItensBps,elegivel:boolean,profissional:string,em=new Date().toISOString(),id=crypto.randomUUID()):LeitoState{
 const total=totalBps(itens),idade=Number(s.idade)
 if(total===null||!elegivel||!emVentilacaoMecanica(s)||String(s.idade||'').trim()&&(!Number.isFinite(idade)||idade<18))return s
 if(s.avaliacoesBpsP6?.some(a=>a.id===id))return s
 return {...s,bps:String(total),avaliacoesBpsP6:[...(s.avaliacoesBpsP6||[]),{id,em,profissional,itens:{...itens},total}].slice(-50)}
}
export function orientacaoBps(total:number){return total===3?'Pontuação mínima observada. Reavaliar após cuidados e intervenções; a pontuação isolada não exclui dor.':'Há comportamentos de dor ou desconforto. Avaliar causas e revisar analgesia conforme protocolo; reavaliar resposta antes de intensificar sedação.'}

export function orientacaoRass(rass:string,meta:string){
 if(!rass.trim()||!meta.trim())return ''
 const atual=Number(rass),alvo=Number(meta)
 if(!Number.isInteger(atual)||!Number.isInteger(alvo)||atual< -5||atual>4||alvo< -5||alvo>4)return ''
 return atual<alvo?'RASS abaixo da meta: rever a indicação de sedação profunda e considerar redução se clinicamente apropriado.':atual>alvo?'RASS acima da meta: avaliar dor, delirium e causas reversíveis antes de intensificar sedativos.':'RASS na meta registrada: reavaliar necessidade e intensidade da sedação no contexto clínico.'
}
