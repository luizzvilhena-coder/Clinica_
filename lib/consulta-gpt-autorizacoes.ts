import type {TipoConsultaGpt,AutorizacaoConsultaGpt} from './consulta-gpt-contrato'
import {origemConsultaGpt} from './consulta-gpt-documentos'
import {normalizar} from './portal-imagem'

type Campo={id:string;label:string;type:string;required?:boolean}
export type AcaoNavegador={type:string;request_id:string;request?:{type:string;origin?:string;credential_origin?:string;fields?:Campo[];options?:{id:string;label:string;field_ids:string[]}[]}}
export function autorizacaoPortalGpt(a:AcaoNavegador,tipo:TipoConsultaGpt):AutorizacaoConsultaGpt|undefined{
 if(a.type!=='computer_use_approval_request'||!a.request_id||!a.request)return
 const r=a.request,origem=r.type==='browser_origin_access'?r.origin:r.type==='browser_authentication'?r.credential_origin:undefined
 // A chave/conta de um portal nunca pode ser encaminhada para outro domínio.
 if(origem!==origemConsultaGpt(tipo))return
 return {id:a.request_id,origem,tipo:r.type==='browser_origin_access'?'origem':'credenciais'}
}
export function respostaAutenticacaoGpt(a:AcaoNavegador,tipo:TipoConsultaGpt,conta:{usuario:string;senha:string}){
 if(!autorizacaoPortalGpt(a,tipo)||a.request?.type!=='browser_authentication')return
 const r=a.request,campos=r.fields||[]
 if(campos.length>6||campos.some(c=>!c.id||!c.label))return
 const natureza=(c:Campo)=>{
  const label=normalizar(c.label)
  // Nunca preencher OTP/código, senha nova ou outros dados com a senha do portal.
  if(/CODIGO|VERIFIC|TOKEN|OTP|NOVA|CONFIRM|REPET|CPF|NASCIMENTO|CAPTCHA/.test(label))return ''
  if(c.type==='password'||/^(SENHA|PASSWORD)(?:\s|$)/.test(label))return 'senha'
  if(c.type==='email'||/E-?MAIL|USUARIO|USERNAME|LOGIN|IDENTIFICADOR/.test(label))return 'usuario'
  return ''
 }
 let selecionada:NonNullable<typeof r.options>[number]|undefined
 if(r.options?.length){
  selecionada=r.options.find(o=>/SENHA|PASSWORD|E-?MAIL|USUARIO/.test(normalizar(o.label))&&!/CODIGO|GOOGLE|MICROSOFT|SSO|PASSKEY|QR/.test(normalizar(o.label))&&o.field_ids.every(id=>campos.some(c=>c.id===id&&natureza(c))))
  if(!selecionada)return
 }
 const ativos=selecionada?campos.filter(c=>selecionada!.field_ids.includes(c.id)):campos
 if(ativos.some(c=>!natureza(c)))return
 if(!ativos.length&&!selecionada)return
 return {type:'browser_authentication',action:'submit',fields:ativos.map(c=>({field_id:c.id,value:conta[natureza(c) as 'usuario'|'senha']})),...(selecionada?{selected_option:selecionada.id}:{})}
}
