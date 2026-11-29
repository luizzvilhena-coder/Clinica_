import {NextRequest,NextResponse} from 'next/server'
import {sessaoProfissional} from '@/lib/autenticacao-profissional'
import {mesmaOrigem} from '@/lib/acesso-assinado'
import {conferirSenhaPremium} from '@/lib/premium-auth'
import {emitirAcessoAdmin} from '@/lib/admin-auth'
const reply=(v:unknown,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'private, no-store'}})
export async function POST(req:NextRequest){try{
 if(!mesmaOrigem(req))return reply({error:'Origem inválida.'},403)
 const s=await sessaoProfissional(req)
 if(!s?.acessos.administrador||!s.usuario.id)return reply({error:'Área exclusiva do administrador.'},403)
 const b=await req.json().catch(()=>null)
 if(!conferirSenhaPremium(b?.password))return reply({error:'Senha Premium inválida.'},401)
 return reply(await emitirAcessoAdmin(s.usuario.id))
}catch{return reply({error:'Não foi possível desbloquear a administração.'},503)}}
