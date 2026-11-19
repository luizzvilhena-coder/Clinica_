import type { LeitoState } from '@/lib/uti'
import { identidadeCondutas } from './identidade-condutas'

export type EvolucaoDiaria = { data:string; texto:string; atualizadoEm:string }
export type EdicaoEvolucaoDiaria = { numero:number; setor:string; identidade:string; registro:EvolucaoDiaria; confirmar?:boolean; concluir?:(ok:boolean)=>void }

/** Uma edição atrasada nunca pode escrever no próximo paciente do leito. */
export function aplicarEvolucaoDiaria(atual:LeitoState,numero:number,setor:string,edicao:EdicaoEvolucaoDiaria):LeitoState {
 if(edicao.numero!==numero||edicao.setor!==setor||edicao.identidade!==identidadeCondutas(numero,setor,atual))return atual
 if(!edicao.registro||typeof edicao.registro.texto!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(edicao.registro.data))return atual
 return {...atual,evolucaoDiariaP6:{...edicao.registro}}
}

export function abrirEvolucaoDiaria(numero:number|null,setor:string){
 if(numero===null||!Number.isInteger(numero)||numero<1||numero>10){window.alert('Abra um leito antes de acessar a evolução diária.');return}
 window.dispatchEvent(new Event('uti:flush-evolucao-diaria'))
 window.dispatchEvent(new CustomEvent('uti:abrir-evolucao-diaria',{detail:{numero,setor}}))
}
