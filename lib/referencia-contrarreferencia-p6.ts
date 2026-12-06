import type {LeitoState} from './uti'
import {gerarPdfLaudoMedico,type DadosLaudoMedicoP6} from './pdf-laudo-medico'

export const TITULO_REFERENCIA_P6='Ficha de referência e contrarreferência'
export type CamposReferenciaP6={paciente:string;nascimento:string;prontuario:string;cns:string;data:string;origem:string;destino:string;motivo:string;resumoClinico:string;retorno:string;conduta:string;orientacoes:string}
export type RascunhoReferenciaP6={identidade:string;campos:CamposReferenciaP6}
export const identidadeReferenciaP6=(s:LeitoState)=>[s.prontuario,s.nomeCompleto,s.dataNascimento,s.admissaoHospital].join('|')
export function rascunhoReferenciaP6(s:LeitoState){
 return (s as LeitoState&{documentosP6?:{referenciaContrarreferencia?:RascunhoReferenciaP6}}).documentosP6?.referenciaContrarreferencia
}
export function camposReferenciaP6(s:LeitoState,hoje:string,hospital:string):CamposReferenciaP6{
 const padrao:CamposReferenciaP6={paciente:s.nomeCompleto||'',nascimento:s.dataNascimento||'',prontuario:s.prontuario||'',cns:s.cartaoSus||'',data:hoje,origem:hospital,destino:'',motivo:'',resumoClinico:'',retorno:'',conduta:'',orientacoes:''}
 const salvo=rascunhoReferenciaP6(s)
 return salvo?.identidade===identidadeReferenciaP6(s)?{...padrao,...salvo.campos}:padrao
}
export function salvarReferenciaP6(s:LeitoState,identidade:string,campos:CamposReferenciaP6):LeitoState{
 if(identidadeReferenciaP6(s)!==identidade)return s
 const docs=(s as LeitoState&{documentosP6?:Record<string,unknown>}).documentosP6||{}
 return {...s,documentosP6:{...docs,referenciaContrarreferencia:{identidade,campos:{...campos}}}} as LeitoState
}
const dataBr=(data:string)=>data.replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1')
export function textoReferenciaP6(c:CamposReferenciaP6){
 return [
  'IDENTIFICAÇÃO',
  'Nascimento: '+(dataBr(c.nascimento)||'Não preenchido'),
  'Prontuário: '+(c.prontuario||'Não preenchido'),
  'CNS: '+(c.cns||'Não preenchido'),
  '', 'REFERÊNCIA',
  'Unidade/serviço de origem: '+(c.origem||'Não preenchido'),
  'Unidade/serviço de destino: '+(c.destino||'Não preenchido'),
  'Motivo do encaminhamento:',c.motivo||'Não preenchido',
  'Resumo clínico:',c.resumoClinico||'Não preenchido',
  '', 'CONTRARREFERÊNCIA',
  'Retorno à unidade/serviço:',c.retorno||'Não preenchido',
  'Conduta:',c.conduta||'Não preenchido',
  'Orientações e seguimento:',c.orientacoes||'Não preenchido',
  '', 'Modelo geral do Clinic; não é impresso oficial de uma instituição.',
 ].join('\n')
}
export async function gerarPdfReferenciaP6(c:CamposReferenciaP6,assinatura:Pick<DadosLaudoMedicoP6,'medico'|'crmNumero'|'crmUf'>){
 return gerarPdfLaudoMedico({paciente:c.paciente,data:c.data,texto:textoReferenciaP6(c),titulo:TITULO_REFERENCIA_P6,...assinatura})
}
