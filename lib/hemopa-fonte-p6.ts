import type {CampoHemopa} from './hemopa-rev3'
export type LayoutHemopaP6={size:number;linhas:string[];baseline:number;entrelinhas:number;excede:boolean}
function quebrar(texto:string,largura:number,medir:(s:string)=>number,size:number){
 const linhas:string[]=[]
 for(const paragrafo of texto.split('\n')){
  let linha=''
  for(const palavra of paragrafo.split(/\s+/)){
   if(!palavra)continue
   if(medir(palavra)*size>largura){if(linha){linhas.push(linha);linha=''};let parte='';for(const letra of palavra){if(parte&&medir(parte+letra)*size>largura){linhas.push(parte);parte=''}parte+=letra}linha=parte}
   else if(linha&&medir(linha+' '+palavra)*size>largura){linhas.push(linha);linha=palavra}else linha=linha?linha+' '+palavra:palavra
  }
  linhas.push(linha)
 }
 return linhas
}
export function layoutCampoHemopaP6(campo:Pick<CampoHemopa,'w'|'h'|'multi'>,texto:string,medir:(texto:string)=>number,escalaFonte=1):LayoutHemopaP6{
 const valor=texto.replace(/\r\n?/g,'\n'),largura=Math.max(1,campo.w-2)
 let ultimo:LayoutHemopaP6={size:7,linhas:[valor],baseline:campo.h/2+1.8,entrelinhas:7.7,excede:true}
 for(let decimos=Math.round(95*escalaFonte);decimos>=Math.min(70,Math.round(95*escalaFonte));decimos--){
  const size=decimos/10,linhas=campo.multi?quebrar(valor,largura,medir,size):[valor],altura=size*(.925+(linhas.length-1)*1.1)
  const excede=altura>campo.h-1||linhas.some(l=>medir(l)*size>largura)||(!campo.multi&&valor.includes('\n'))
  ultimo={size,linhas,baseline:(campo.h-altura)/2+.718*size,entrelinhas:size*1.1,excede}
  if(!excede)return ultimo
 }
 return ultimo
}
export function tamanhoCampoHemopaP6(campo:Pick<CampoHemopa,'w'|'h'|'multi'>,texto:string,medir:(texto:string)=>number){return layoutCampoHemopaP6(campo,texto,medir).size}
