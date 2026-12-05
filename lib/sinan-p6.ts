import type {LeitoState} from './uti'
import {hospitalDocumento} from './hospitais-documentos-p6'
export type CampoSinanP6={id:string;key:string;label:string;page:number;x:number;y:number;w:number;h:number;comb?:number}
export type ModeloSinanP6={pdf:string;sha256:string;pages:{w:number;h:number;imagem:string}[];fields:CampoSinanP6[]}
export type RascunhoSinanP6={pacienteChave:string;valores:Record<string,string>;extras:CampoSinanP6[]}
export const chavePacienteSinanP6=(s:LeitoState)=>JSON.stringify([s.nomeCompleto.trim().toUpperCase(),s.dataNascimento,s.prontuario])
const data=(v:string)=>/^\d{4}-\d{2}-\d{2}/.test(v)?v.slice(0,10).split('-').reverse().join('/'):v
export function dadosSinanP6(s:LeitoState,hoje:string,hospital:string){
 const h=hospitalDocumento(hospital)
 // Residence is patient data; never copy the hospital's address into it.
 return {nome:s.nomeCompleto||'',mae:s.nomeMae||'',nascimento:data(s.dataNascimento||''),cns:s.cartaoSus||'',prontuario:s.prontuario||'',sexo:s.sexo==='Masculino'?'M':s.sexo==='Feminino'?'F':'',sexoNumerico:s.sexo==='Masculino'?'1':s.sexo==='Feminino'?'2':'',notificacao:data(hoje),unidade:h?.nome||hospital||'',cnes:h?.cnes||'',municipioNotificacao:h?'BELÉM':'',ufNotificacao:h?'PA':'',municipioResidencia:'',bairro:'',endereco:'',telefone:'',sintomas:''} as Record<string,string>
}
export function valorCampoSinanP6(f:CampoSinanP6,v:string){
 const valor=String(v||'').toLocaleUpperCase('pt-BR')
 return (f.comb||0)>1?valor.replace(/\D/g,''):valor
}
