import {createClient} from '@supabase/supabase-js'
import {createCipheriv,createDecipheriv,hkdfSync,randomBytes} from 'node:crypto'

export const CHAVE_PORTAIS='__p6PortaisServidor'
export function bancoPortaisP6(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY
 if(!url||!key)throw Error('configuracao_banco')
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{'x-clinica-autor':JSON.stringify({id:null,nome:'Importação automática de exames',modo:'sistema'}).replace(/[^\x00-\x7f]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))}}})
}
export function metadadosPublicosP6(dados:Record<string,unknown>|null){
 if(!dados)return null
 const {[CHAVE_PORTAIS]:servidor,__p6PortaisRevisao:revisao,...publicos}=dados
 return publicos
}
/** CAS sobre uma revisão dedicada preserva configurações e trabalhos concorrentes. */
export async function mudarMetadadosP6(mudar:(dados:Record<string,any>)=>Record<string,any>,db=bancoPortaisP6()){
 for(let i=0;i<8;i++){
  const r=await db.from('uti_painel_metadados').select('dados').eq('id',1).maybeSingle()
  if(r.error)throw Error('leitura_metadados:'+r.error.code)
  const anterior=r.data?.dados||{},versao=Number(anterior.__p6PortaisRevisao||0)
  const mudado=mudar(anterior)
  if(mudado===anterior)return anterior
  const novo={...mudado,__p6PortaisRevisao:versao+1}
  const u=r.data
   ? await (versao?db.from('uti_painel_metadados').update({dados:novo}).eq('id',1).eq('dados->>__p6PortaisRevisao',String(versao)):db.from('uti_painel_metadados').update({dados:novo}).eq('id',1).is('dados->>__p6PortaisRevisao',null)).select('id')
   : await db.from('uti_painel_metadados').insert({id:1,dados:novo}).select('id')
  if(!u.error&&u.data?.length)return novo
  if(u.error&&u.error.code!=='23505')throw Error('gravar_metadados:'+u.error.code)
 }
 throw Error('concorrencia_metadados')
}
function chave(){const s=process.env.SUPABASE_SECRET_KEY;if(!s)throw Error('configuracao_banco');return Buffer.from(hkdfSync('sha256',s,'p6-portais-v1','sessao-browser',32))}
export function guardarSessaoPortalP6(valor:unknown){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',chave(),iv)
 const dados=Buffer.concat([c.update(JSON.stringify(valor),'utf8'),c.final()])
 return Buffer.concat([iv,c.getAuthTag(),dados]).toString('base64')
}
export function abrirSessaoPortalP6(valor:string){
 try{
  const b=Buffer.from(valor,'base64');if(b.length<29||b.length>300000)return null
  const c=createDecipheriv('aes-256-gcm',chave(),b.subarray(0,12));c.setAuthTag(b.subarray(12,28))
  return JSON.parse(Buffer.concat([c.update(b.subarray(28)),c.final()]).toString('utf8'))
 }catch{return null}
}
