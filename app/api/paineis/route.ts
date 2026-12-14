import {NextResponse} from 'next/server'
import {comAutorRota,contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {supabaseServer} from '@/lib/supabase-server'
const responder=(dados:unknown,status=200)=>NextResponse.json(dados,{status,headers:{'Cache-Control':'private, no-store'}})
async function GETAutenticado(){
 const autor=contextoAutorAtual()?.autor;if(!autor)return responder({paineis:[]})
 const {data,error}=await supabaseServer().from('p6_paineis_privados').select('setor,nome').eq('dono_id',autor.id).order('criado_em')
 return error?responder({error:'Não foi possível carregar seus painéis.'},503):responder({paineis:data||[]})
}
async function POSTAutenticado(req:Request){
 const autor=contextoAutorAtual()?.autor;if(!autor?.crmNumero||!autor.crmUf)return responder({error:'Entre com sua conta profissional e CRM cadastrado.'},403)
 const body=await req.json().catch(()=>null),nome=typeof body?.nome==='string'?body.nome.trim().replace(/\s+/g,' '):''
 if(!nome||nome.length>80||/[\x00-\x1f\x7f]/.test(nome))return responder({error:'Informe um nome com até 80 caracteres.'},400)
 const setor='UTI privada:'+autor.id+':'+crypto.randomUUID()+':'+encodeURIComponent(nome)
 const {error}=await supabaseServer().from('p6_paineis_privados').insert({setor,nome,dono_id:autor.id,crm_numero:autor.crmNumero,crm_uf:autor.crmUf})
 return error?responder({error:'Não foi possível criar o painel. Tente novamente.'},503):responder({setor,nome},201)
}
export const GET=comAutorRota(GETAutenticado)
export const POST=comAutorRota(POSTAutenticado)
