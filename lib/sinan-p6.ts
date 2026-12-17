import type {LeitoState} from './uti'
import {hospitalDocumento} from './hospitais-documentos-p6'
export type CelulaSinanP6={x:number;y:number;w:number;h:number}
export type CampoSinanP6={id:string;key:string;label:string;page:number;x:number;y:number;w:number;h:number;comb?:number;cells?:CelulaSinanP6[];numeric?:boolean;square?:boolean;mark?:boolean;maxLength?:number}
export type ModeloSinanP6={titulo?:string;pdf:string;sha256:string;pages:{w:number;h:number;imagem:string}[];fields:CampoSinanP6[]}
export type RascunhoSinanP6={pacienteChave:string;valores:Record<string,string>;extras:CampoSinanP6[]}
export const chavePacienteSinanP6=(s:LeitoState)=>JSON.stringify([s.nomeCompleto.trim().toUpperCase(),s.dataNascimento,s.prontuario])
const data=(v:string)=>/^\d{4}-\d{2}-\d{2}/.test(v)?v.slice(0,10).split('-').reverse().join('/'):v
export function dadosSinanP6(s:LeitoState,hoje:string,hospital:string){
 const h=hospitalDocumento(hospital)
 // Residence is patient data; never copy the hospital's address into it.
 return {nome:s.nomeCompleto||'',mae:s.nomeMae||'',nascimento:data(s.dataNascimento||''),cns:s.cartaoSus||'',prontuario:s.prontuario||'',sexo:s.sexo==='Masculino'?'M':s.sexo==='Feminino'?'F':'',sexoNumerico:s.sexo==='Masculino'?'1':s.sexo==='Feminino'?'2':'',notificacao:data(hoje),unidade:h?.nome||hospital||'',cnes:h?.cnes||'',municipioNotificacao:h?'BELÉM':'',ufNotificacao:h?'PA':'',municipioResidencia:'',bairro:'',endereco:'',telefone:'',sintomas:''} as Record<string,string>
}
export function dataSinanP6(f:CampoSinanP6){
 if(f.mark||f.square)return false
 if(['notificacao','nascimento','sintomas'].includes(f.key)&&f.comb)return true
 if(f.comb!==8)return false
 // Fichas digitalizadas também têm CEP, telefone e códigos de oito casas.
 return /\bdata\b|óbito ou da alta|coleta da sorologia|último reforço/i.test(f.label)||
   (f.w>=108&&!!f.cells?.length&&!/cep\b|cnes|cnae|telefone|passaporte/i.test(f.label))
}
export function valorCampoSinanP6(f:CampoSinanP6,v:string){
 const valor=String(v||'').toLocaleUpperCase('pt-BR')
 if(dataSinanP6(f)&&/^\d{4}-\d{2}-\d{2}$/.test(valor))return valor.split('-').reverse().join('')
 if(f.mark)return /^(X|1)$/.test(valor)?'X':''
 if(f.square)return valor.replace(/_/g,'')
 return f.numeric===true||((f.comb||0)>1&&f.numeric!==false)?valor.replace(/[^\d_]/g,''):valor
}
export function celulasCampoSinanP6(f:CampoSinanP6):CelulaSinanP6[]{
 // Uma das fichas detectou a divisória vertical como um nono dígito.
 if(f.cells?.length===9&&dataSinanP6(f)){
  const digitos=f.cells.filter(c=>c.w>f.w/25)
  if(digitos.length===8)return digitos
 }
 if(f.cells?.length)return f.cells
 if((f.comb||0)>1)return Array.from({length:f.comb!},(_,i)=>({x:f.x+i*f.w/f.comb!,y:f.y,w:f.w/f.comb!,h:f.h}))
 return []
}
export function editarCelulaSinanP6(f:CampoSinanP6,atual:string,indice:number,entrada:string){
 const n=celulasCampoSinanP6(f).length,antes=valorCampoSinanP6(f,atual).padEnd(n,'_').split(''),novo=valorCampoSinanP6(f,entrada)
 if(!novo)antes[indice]='_'
 else for(let i=0;i<novo.length&&indice+i<n;i++)antes[indice+i]=novo[i]
 return antes.slice(0,n).join('').replace(/_+$/,'')
}
