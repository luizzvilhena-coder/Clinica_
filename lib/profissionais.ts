export const UFS_BRASIL = [
 ['AC','Acre'],['AL','Alagoas'],['AP','Amapá'],['AM','Amazonas'],['BA','Bahia'],['CE','Ceará'],['DF','Distrito Federal'],['ES','Espírito Santo'],['GO','Goiás'],['MA','Maranhão'],['MT','Mato Grosso'],['MS','Mato Grosso do Sul'],['MG','Minas Gerais'],['PA','Pará'],['PB','Paraíba'],['PR','Paraná'],['PE','Pernambuco'],['PI','Piauí'],['RJ','Rio de Janeiro'],['RN','Rio Grande do Norte'],['RS','Rio Grande do Sul'],['RO','Rondônia'],['RR','Roraima'],['SC','Santa Catarina'],['SP','São Paulo'],['SE','Sergipe'],['TO','Tocantins'],
] as const
export type PerfilProfissional = {id:string;nomeCompleto:string;nomeProfissional:string;crmNumero:string;crmUf:string;dataNascimento?:string;cpf?:string;cns?:string}
export type AutorProfissional = Pick<PerfilProfissional,'id'|'nomeCompleto'|'nomeProfissional'|'crmNumero'|'crmUf'>
export type ModoAcesso = 'profissional'|'visualizacao'|'legado'
export function idadeProfissional(data:string,hoje=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'})){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(data)||!Number.isFinite(Date.parse(data+'T12:00:00Z'))||new Date(data+'T12:00:00Z').toISOString().slice(0,10)!==data||data>hoje)return null
 const [y,m,d]=data.split('-').map(Number),[ay,am,ad]=hoje.split('-').map(Number)
 const idade=ay-y-(am<m||am===m&&ad<d?1:0)
 return idade>=0&&idade<=130?idade:null
}
const normalizarNome=(s:unknown)=>typeof s==='string'?s.trim().replace(/\s+/g,' '):''
export function validarPerfilProfissional(raw:Record<string,unknown>,hoje?:string){
 const nomeCompleto=normalizarNome(raw.nomeCompleto),nomeProfissional=normalizarNome(raw.nomeProfissional)
 const crmNumero=normalizarNome(raw.crmNumero),crmUf=normalizarNome(raw.crmUf).toUpperCase(),dataNascimento=normalizarNome(raw.dataNascimento)
 const cpf=normalizarNome(raw.cpf).replace(/\D/g,''),cns=normalizarNome(raw.cns).replace(/\D/g,'')
 if(nomeCompleto.length<5||nomeCompleto.length>160||nomeCompleto.split(' ').length<2)throw Error('Informe seu nome completo.')
 if(nomeProfissional.length<3||nomeProfissional.length>100||nomeProfissional.split(' ').length<2)throw Error('Informe nome e sobrenome para exibição no plantão.')
 if(!/^\d{1,12}$/.test(crmNumero)||!UFS_BRASIL.some(([uf])=>uf===crmUf))throw Error('Confira o número do CRM e selecione a UF do conselho.')
 if(idadeProfissional(dataNascimento,hoje)===null)throw Error('Informe uma data de nascimento válida.')
 if(cpf&&cpf.length!==11)throw Error('O CPF é opcional; quando informado, precisa ter 11 dígitos.')
 if(cns&&cns.length!==15)throw Error('O Cartão SUS é opcional; quando informado, precisa ter 15 dígitos.')
 return {nomeCompleto,nomeProfissional,crmNumero,crmUf,dataNascimento,cpf,cns}
}
export function validarSenhaProfissional(s:unknown){if(typeof s!=='string'||s.length<10||s.length>128||!/[A-Za-z]/.test(s)||!/[0-9]/.test(s))throw Error('Use uma senha de 10 a 128 caracteres, com letras e números.');return s}
export function destinoAposLogin(s:unknown){return typeof s==='string'&&s.startsWith('/')&&!s.startsWith('//')&&!/[\\\r\n]/.test(s)?s:'/'}
export function assinaturaProfissional(p:AutorProfissional|null|undefined,fallback=''){
 return p?`${p.nomeCompleto} · CRM ${p.crmUf} ${p.crmNumero}`:fallback.trim()
}
