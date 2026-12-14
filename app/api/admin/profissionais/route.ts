import {NextRequest,NextResponse} from 'next/server'
import {sessaoProfissional,clienteAutenticacao} from '@/lib/autenticacao-profissional'
import {mesmaOrigem} from '@/lib/acesso-assinado'
import {validarAcessoAdmin} from '@/lib/admin-auth'
import {setores} from '@/lib/setores-p6'
const reply=(v:unknown,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'no-store'}})
async function administrador(req:NextRequest){
 const s=await sessaoProfissional(req)
 if(!s?.acessos.administrador||!s.usuario.id)return reply({error:'Área exclusiva do administrador.'},403)
 if(!await validarAcessoAdmin(req.headers.get('x-p6-admin-acesso')||undefined,s.usuario.id))return reply({error:'Confirme a senha Premium para acessar a administração.',codigo:'ADMIN_BLOQUEADO'},401)
 return null
}
export async function GET(req:NextRequest){try{
 const negado=await administrador(req);if(negado)return negado
 const {data,error}=await clienteAutenticacao().from('clinica_profissionais').select('id,nome_completo,nome_profissional,crm_numero,crm_uf,ativo,administrador,setores_permitidos,premium_automatico').order('nome_completo')
 if(error)throw error;return reply({profissionais:data||[],setores})
}catch{return reply({error:'Não foi possível consultar os profissionais.'},503)}}
export async function PATCH(req:NextRequest){try{
 if(!mesmaOrigem(req))return reply({error:'Origem inválida.'},403)
 const negado=await administrador(req);if(negado)return negado
 const b=await req.json();if(typeof b.id!=='string'||!Array.isArray(b.setores)||b.setores.some((s:unknown)=>typeof s!=='string'||!(setores as readonly string[]).includes(s))||typeof b.ativo!=='boolean'||(b.premiumAutomatico!==undefined&&typeof b.premiumAutomatico!=='boolean'))return reply({error:'Confira o profissional e os setores.'},400)
 const db=clienteAutenticacao(),alvo=await db.from('clinica_profissionais').select('id,administrador').eq('id',b.id).maybeSingle()
 if(alvo.error)throw alvo.error;if(!alvo.data)return reply({error:'Profissional não encontrado.'},404)
 if(alvo.data.administrador)return reply({error:'A conta administradora não pode ser alterada nesta tela.'},403)
 const {error}=await db.from('clinica_profissionais').update({setores_permitidos:[...new Set(b.setores)],ativo:b.ativo,...(typeof b.premiumAutomatico==='boolean'?{premium_automatico:b.premiumAutomatico}:{})}).eq('id',b.id)
 if(error)throw error;return reply({ok:true})
}catch{return reply({error:'Não foi possível salvar as permissões.'},503)}}
