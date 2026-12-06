import type {LeitoState} from './uti'
import {CAMPOS_REFERENCIA_BELEM} from './referencia-belem-modelo-p6'

export const TITULO_REFERENCIA_P6='Ficha de referência e contrarreferência'
export type CamposReferenciaP6=Record<string,string>&{paciente:string;nascimento:string;prontuario:string;cns:string;data:string;origem:string;destino:string;motivo:string;resumoClinico:string;retorno:string;conduta:string;orientacoes:string}
export type RascunhoReferenciaP6={identidade:string;campos:CamposReferenciaP6}
export const identidadeReferenciaP6=(s:LeitoState)=>[s.prontuario,s.nomeCompleto,s.dataNascimento,s.admissaoHospital].join('|')
export function rascunhoReferenciaP6(s:LeitoState){
 return (s as LeitoState&{documentosP6?:{referenciaContrarreferencia?:RascunhoReferenciaP6}}).documentosP6?.referenciaContrarreferencia
}
export function camposReferenciaP6(s:LeitoState,hoje:string,hospital:string):CamposReferenciaP6{
 const padrao:CamposReferenciaP6={paciente:s.nomeCompleto||'',nascimento:s.dataNascimento||'',prontuario:s.prontuario||'',cns:s.cartaoSus||'',data:hoje,origem:hospital,destino:'',motivo:'',resumoClinico:'',retorno:'',conduta:'',orientacoes:''}
 for(const f of CAMPOS_REFERENCIA_BELEM)if(!(f.key in padrao))padrao[f.key]=''
 Object.assign(padrao,{pacienteContra:padrao.paciente,matriculaContra:padrao.prontuario,sexo:s.sexo||'',formaInicio:'',evolucao:'',contagioDomiciliar:'',contagioExterno:''})
 const salvo=rascunhoReferenciaP6(s)
 return salvo?.identidade===identidadeReferenciaP6(s)?{...padrao,...salvo.campos}:padrao
}
export function salvarReferenciaP6(s:LeitoState,identidade:string,campos:CamposReferenciaP6):LeitoState{
 if(identidadeReferenciaP6(s)!==identidade)return s
 const docs=(s as LeitoState&{documentosP6?:Record<string,unknown>}).documentosP6||{}
 return {...s,documentosP6:{...docs,referenciaContrarreferencia:{identidade,campos:{...campos}}}} as LeitoState
}
export {gerarPdfReferenciaBelemP6 as gerarPdfReferenciaP6} from './referencia-belem-pdf-p6'
