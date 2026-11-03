/** Adaptador local NÃO conectado ao Supabase. Preserva registros antigos e demais campos do leito. */
import type {Inputs} from './engine'
export type Registro={id:string;tipo:string;autor:string;inicio:string;etapa:number;valores:Inputs;escores:Record<string,string>;eventos:{hora:string;texto:string}[]}
export type LegacyRegistro={resposta:string;nota:string;em:string;autor:string}
export type LegacyProtocolo={id:string;tipo:string;status:'ativo'|'concluido'|'descartado'|'interrompido';iniciadoEm:string;atualizadoEm:string;autor:string;etapaAtual:string;registros:Record<string,LegacyRegistro>;encerradoEm?:string;motivo?:string}
export type LegacyLeito={protocolosMacedo?:LegacyProtocolo[];[key:string]:unknown}
export const protocoloKey=(tipo:string)=>tipo==='choque'?'choque':tipo;
/** Cria instantâneo sob chave reservada sem alterar etapas/avaliações anteriores. */
export function adaptarAvaliacao(reg:Registro,anterior?:LegacyProtocolo):LegacyProtocolo {
 const em=new Date().toISOString();
 const chave='avaliacao_'+reg.id.replace(/[^a-zA-Z0-9_-]/g,'');
 const nota=JSON.stringify({versao:1,etapa:reg.etapa,valores:reg.valores,escores:reg.escores,eventos:reg.eventos});
 return {
  id:anterior?.id??reg.id, tipo:reg.tipo,status:'ativo',
  iniciadoEm:anterior?.iniciadoEm??reg.inicio, atualizadoEm:em,autor:reg.autor,
  etapaAtual:anterior?.etapaAtual??'avaliacao',
  registros:{...(anterior?.registros??{}),[chave]:{resposta:'Avaliação objetiva registrada',nota,em,autor:reg.autor}},
 };
}
/** Atualização imutável: todos os campos antigos do leito e os demais protocolos permanecem preservados. */
export function salvarAvaliacaoNoLeito<T extends LegacyLeito>(leito:T,reg:Registro):T {
 const existentes=leito.protocolosMacedo??[];
 const anterior=existentes.find(p=>p.id===reg.id&&p.status==='ativo')??existentes.find(p=>p.tipo===reg.tipo&&p.status==='ativo');
 // Nunca reabrir uma avaliação finalizada ou substituir o histórico de um protocolo encerrado.
 const atualizado=adaptarAvaliacao(reg,anterior);
 return {...leito,protocolosMacedo:anterior?existentes.map(p=>p.id===anterior.id?atualizado:p):[...existentes,atualizado]};
}
/** Recupera última avaliação sem tratar campos ausentes como falsos. */
export function ultimaAvaliacao(p:LegacyProtocolo):Pick<Registro,'valores'|'escores'|'eventos'|'etapa'>|null {
 const entradas=Object.entries(p.registros).filter(([k])=>k.startsWith('avaliacao_')).sort((a,b)=>b[1].em.localeCompare(a[1].em));
 for(const [,item] of entradas){try{const dado=JSON.parse(item.nota);if(dado.versao===1&&dado.valores&&dado.escores&&Array.isArray(dado.eventos))return {valores:dado.valores,escores:dado.escores,eventos:dado.eventos,etapa:dado.etapa};}catch{continue;}}
 return null;
}
