import {OPCOES_LEITO_P6} from './opcoes-leito-p6'
import {MODELOS_DOCUMENTOS_P6} from './catalogo-documentos-p6'
import {FICHAS_SINAN_P6} from './catalogo-sinan-p6'
import {CATALOGO_SOLICITACOES_P6} from './catalogo-solicitacoes-p6'
export type ItemPesquisaMedicaP6={id:string;label:string;aliases:string}
export const normalizarPesquisaMedicaP6=(texto:string)=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g,' ').trim()
const aliasesOpcoes:Record<string,string>={prontuario:'histórico registros paciente',evolucao:'gerar evolução',prescricao:'medicações medicamentos receita',documentos:'impressos formulários pdf',solicitacoes:'pedir solicitar exames laboratório imagem solicitações médicas',ferramentas:'calculadoras escores escalas critérios diagnósticos'}
export const PESQUISA_MEDICA_P6:ItemPesquisaMedicaP6[]=[
 ...OPCOES_LEITO_P6.map(o=>({id:o.id,label:o.titulo,aliases:aliasesOpcoes[o.id]})),
 ...MODELOS_DOCUMENTOS_P6.map(([id,nome])=>({id:'documento:'+id,label:nome,aliases:'documento formulário impresso '+id+' '+(FICHAS_SINAN_P6.find(f=>f.id===id)?.aliases||'')+(id==='lfLam'?' LF LAN LF LAM LFLAM':'')})),
 ...CATALOGO_SOLICITACOES_P6.map(e=>({id:'exame:'+e.id,label:'Solicitar exame — '+e.nome,aliases:[e.nome,e.grupo,e.subgrupo,e.codigo,'exames solicitações médicas'].join(' ')}))
]
export function correspondePesquisaMedicaP6(item:{label:string;aliases?:string},busca:string){
 const termos=normalizarPesquisaMedicaP6(busca).split(' ').filter(Boolean),texto=normalizarPesquisaMedicaP6(item.label+' '+(item.aliases||''))
 return termos.every(t=>texto.includes(t))
}
