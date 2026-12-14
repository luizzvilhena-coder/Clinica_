import type {LeitoState} from './uti'
export type DocumentoAdicionadoIdP6='parenteral'|'parenteralPinotti'|'pep'
const grupos=[['viaCentral','viaPeriferica'],['padrao21','padrao31','nefro','diabete'],['Group1','Group2','Group3','Group4']]
export function alterarValorDocumentoP6(valores:Record<string,string>,nome:string,valor:string){
 const proximo={...valores}
 if(valor){const grupo=grupos.find(g=>g.includes(nome));if(grupo)for(const campo of grupo)proximo[campo]=''}
 proximo[nome]=valor
 return proximo
}
export function dadosDocumentoAdicionadoP6(id:DocumentoAdicionadoIdP6,s:LeitoState,numero:number,setor:string,profissional:string,auto:Record<string,string>):Record<string,string>{
 if(id==='parenteral'||id==='parenteralPinotti')return {nome:s.nomeCompleto,prontuario:s.prontuario,setor,leito:String(numero),idade:s.idade,peso:s.peso,data:auto.notificacao,dataDia:auto.notificacao.slice(0,2),dataMes:auto.notificacao.slice(3,5),dataAno:auto.notificacao.slice(6,10),prescritor:profissional}
 const crm=profissional.match(/CRM\s*[-:]?\s*(?:([A-Z]{2})\s*[-/]?\s*)?(\d+)(?:\s*[-/]\s*([A-Z]{2}))?/i)
 return {'03-CNES':auto.cnes,'04-nm_serviço':auto.unidade,'05-CPF':(s as LeitoState&{cpf?:string}).cpf||'','06-CNS':s.cartaoSus||'','07-Prontuário':s.prontuario,'09-nomeCivil':s.nomeCompleto,'11-Nome_mãe':s.nomeMae||'','12-dt_nasc':auto.nascimento,'14-sexo_atribuído':s.sexo||'',Text64:auto.notificacao,Text65:'CRM',Text66:crm?.[2]||'','UF-cons':crm?.[1]||crm?.[3]||'','p6-prescritor':profissional.replace(/\s*[—–-]?\s*CRM.*$/i,'').trim()}
}
