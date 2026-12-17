import type {LeitoState} from './uti'
import {identidadeReferenciaP6} from './referencia-contrarreferencia-p6'
import {gerarPdfLaudoMedico,type DadosLaudoMedicoP6} from './pdf-laudo-medico'
export const TITULO_LF_LAM_P6='Solicitação de teste rápido LF-LAM (tuberculose)'
export const FONTE_LF_LAM_P6='https://rts.saude.gov.br/portal/documento/4824/arquivo'
export const AMOSTRA_LF_LAM_P6='Urina'
export type CamposLfLamP6={paciente:string;nascimento:string;prontuario:string;cns:string;data:string;unidade:string;justificativa:string}
type RascunhoLfLamP6={identidade:string;campos:CamposLfLamP6}
export function rascunhoLfLamP6(s:LeitoState){return (s as LeitoState&{documentosP6?:{solicitacaoLfLam?:RascunhoLfLamP6}}).documentosP6?.solicitacaoLfLam}
export function camposLfLamP6(s:LeitoState,hoje:string,hospital:string):CamposLfLamP6{
 const padrao:CamposLfLamP6={paciente:s.nomeCompleto||'',nascimento:s.dataNascimento||'',prontuario:s.prontuario||'',cns:s.cartaoSus||'',data:hoje,unidade:hospital,justificativa:''},salvo=rascunhoLfLamP6(s)
 return salvo?.identidade===identidadeReferenciaP6(s)?{...padrao,...salvo.campos}:padrao
}
export function salvarLfLamP6(s:LeitoState,identidade:string,campos:CamposLfLamP6):LeitoState{
 if(identidadeReferenciaP6(s)!==identidade)return s
 return {...s,documentosP6:{...((s as LeitoState&{documentosP6?:Record<string,unknown>}).documentosP6||{}),solicitacaoLfLam:{identidade,campos:{...campos}}}} as LeitoState
}
export function textoLfLamP6(c:CamposLfLamP6){return [
 'IDENTIFICAÇÃO',
 'Nascimento: '+(c.nascimento.replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1')||'Não preenchido'),
 'Prontuário: '+(c.prontuario||'Não preenchido'),
 'CNS: '+(c.cns||'Não preenchido'),'',
 'SOLICITAÇÃO DE EXAME',
 'Unidade solicitante: '+(c.unidade||'Não preenchido'),
 'Exame solicitado: teste rápido LF-LAM (tuberculose)',
 'Amostra: '+AMOSTRA_LF_LAM_P6,'',
 'JUSTIFICATIVA CLÍNICA',c.justificativa||'Não preenchida','',
 'Modelo editável do Clinic para solicitação de exame. Não é laudo de resultado nem impresso oficial de uma instituição.',
].join('\n')}
export async function gerarPdfLfLamP6(c:CamposLfLamP6,assinatura:Pick<DadosLaudoMedicoP6,'medico'|'crmNumero'|'crmUf'>,escalaFonte=1){
 if(!c.unidade.trim())throw Error('Informe a unidade solicitante.')
 if(!c.justificativa.trim())throw Error('Preencha a justificativa clínica e revise antes de emitir.')
 return gerarPdfLaudoMedico({paciente:c.paciente,data:c.data,texto:textoLfLamP6(c),titulo:TITULO_LF_LAM_P6,...assinatura},escalaFonte)
}
