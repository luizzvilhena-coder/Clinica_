import {CATALOGO_SOLICITACOES_P6} from './catalogo-solicitacoes-p6'
import {MODELOS_DOCUMENTOS_P6} from './catalogo-documentos-p6'
export type OpcaoLeitoP6='prontuario'|'evolucao'|'prescricao'|'solicitacoes'|'documentos'|'ferramentas'
export const OPCOES_LEITO_P6=[{id:'prontuario',titulo:'Prontuário médico'},{id:'evolucao',titulo:'Evolução médica'},{id:'prescricao',titulo:'Prescrição médica'},{id:'solicitacoes',titulo:'Solicitações médicas'},{id:'documentos',titulo:'Documentos médicos'},{id:'ferramentas',titulo:'Ferramentas médicas'}] as const
export function opcaoDoTopicoP6(id:string):OpcaoLeitoP6|null{
 if(OPCOES_LEITO_P6.some(o=>o.id===id))return id as OpcaoLeitoP6
 if(id==='20'||id.startsWith('documento:')&&MODELOS_DOCUMENTOS_P6.some(([modelo])=>id==='documento:'+modelo))return 'documentos'
 if(id==='solicitacoes-medicas'||id.startsWith('exame:')&&CATALOGO_SOLICITACOES_P6.some(e=>id==='exame:'+e.id))return 'solicitacoes'
 if(id==='18')return 'evolucao'
 if(id==='10')return 'prescricao'
 if(id==='ferramentas'||['saps3','escores','escalas','pps','criterios'].includes(id)||id==='condutas-especificas'||id.startsWith('escore-'))return 'ferramentas'
 return null
}
export function abrirOpcaoLeitoP6(numero:number,setor:string,id:string){const opcao=opcaoDoTopicoP6(id);if(!opcao)return false;window.dispatchEvent(new CustomEvent('uti:abrir-opcao-medica',{detail:{numero,setor,opcao,documento:id.startsWith('documento:')?id.slice(10):undefined,buscaExame:id.startsWith('exame:')?CATALOGO_SOLICITACOES_P6.find(e=>'exame:'+e.id===id)?.nome:undefined}}));return true}
