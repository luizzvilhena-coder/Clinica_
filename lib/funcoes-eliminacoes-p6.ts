import type {LeitoState} from './uti'
import {identidadeCondutas} from './identidade-condutas'
import {numeroClinicoP6} from './numero-clinico-p6'
export type EstadoEliminacaoP6='presente'|'ausente'|'nao_registrada'
export type AlteracaoEliminacoesP6={diurese?:EstadoEliminacaoP6;evacuacoes?:EstadoEliminacaoP6}
const valido=(v:unknown):v is EstadoEliminacaoP6=>['presente','ausente','nao_registrada'].includes(String(v))
export function estadosEliminacoesP6(s:LeitoState){
 const legado=s.diureseSemSvd==='anurico'||s.p6Integracoes?.padraoUrinario==='Anúria'?'ausente':s.diureseSemSvd==='fralda'||[s.svdDebito,s.p6Integracoes?.diureseMl].some(v=>numeroClinicoP6(v)>0)?'presente':'nao_registrada'
 return {diurese:valido(s.diureseEnfermariaP6)?s.diureseEnfermariaP6:legado,evacuacoes:s.evac==='sim'?'presente':s.evac==='nao'?'ausente':'nao_registrada'} as {diurese:EstadoEliminacaoP6;evacuacoes:EstadoEliminacaoP6}
}
export function alterarEliminacoesP6(s:LeitoState,alteracao:AlteracaoEliminacoesP6):LeitoState{
 const du=valido(alteracao.diurese),ev=valido(alteracao.evacuacoes)
 if(!du&&!ev)return s
 return {...s,...(du?{diureseEnfermariaP6:alteracao.diurese}:{}),...(ev?{evac:alteracao.evacuacoes==='presente'?'sim':alteracao.evacuacoes==='ausente'?'nao':'',confirmacoes:{...s.confirmacoes,evac:alteracao.evacuacoes!=='nao_registrada'}}:{})}
}
export function linhasEliminacoesP6(s:LeitoState,diureseDetalhada = ''){
 const {diurese,evacuacoes}=estadosEliminacoesP6(s)
 const aspecto=evacuacoes==='presente'&&s.evacAspecto?.trim()&&!/^(?:normal|normais)$/i.test(s.evacAspecto.trim())?' — '+s.evacAspecto.trim():''
 if(!diureseDetalhada&&diurese==='presente'&&evacuacoes==='presente')return ['Funções de eliminações presentes'+(aspecto?'. Evacuações'+aspecto:'')]
 return [diureseDetalhada||'Diurese '+({presente:'presente',ausente:'ausente',nao_registrada:'não registrada'}[diurese]),'Evacuações '+({presente:'presentes',ausente:'ausentes',nao_registrada:'não registradas'}[evacuacoes])+aspecto]
}
export type EventoEliminacoesP6={numero:number;setor:string;identidade:string;alteracao:AlteracaoEliminacoesP6}
export function aplicarEventoEliminacoesP6(s:LeitoState,evento:EventoEliminacoesP6,numero:number,setor:string){
 return evento.setor!==setor||evento.numero!==numero||evento.identidade!==identidadeCondutas(numero,setor,s)?s:alterarEliminacoesP6(s,evento.alteracao||{})
}
