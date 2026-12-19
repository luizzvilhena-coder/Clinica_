import {setorAtual} from '@/lib/setor-api'
import {setoresNegados} from '@/lib/permissoes-setores'
import {NextRequest,NextResponse} from 'next/server'
import {assinarAcesso,mesmaOrigem} from '@/lib/acesso-assinado'
import {COOKIES_PROFISSIONAL,contextoSessao,gravarSessao} from '@/lib/autenticacao-profissional'
export async function middleware(req:NextRequest){
 const path=req.nextUrl.pathname
 if(path==='/login'||path.startsWith('/login/')||path.startsWith('/api/auth/')||path==='/api/auth'||path.startsWith('/_next/')||path==='/favicon.ico'||path==='/manifest.json'||/^\/(?:icon|apple-icon|placeholder)/.test(path)||path.startsWith('/formularios/')||path.startsWith('/documentos/'))return NextResponse.next()
 // Nestes dois POSTs, comAutorConsulta valida a sessão e as permissões
 // na função que entrega os exames, inclusive após a renovação do acesso.
 const culturas=path==='/api/lab-diagnogest'&&
  (req.nextUrl.searchParams.get('culturas')==='1'||req.nextUrl.searchParams.get('comCulturas')==='1')
 if(req.method==='POST'&&!culturas&&(path==='/api/lab-diagnogest'||path==='/api/imagem-mobilemed')){
  const headers=new Headers(req.headers)
  if(!headers.get('origin')||!mesmaOrigem(req))return NextResponse.json({erro:'acesso'},{status:403})
  if(!req.cookies.get(COOKIES_PROFISSIONAL.acesso)?.value&&!req.cookies.get(COOKIES_PROFISSIONAL.renovacao)?.value)
   return NextResponse.json({erro:'sessao',motivo:'semCookie'},{status:401,headers:{'Cache-Control':'no-store'}})
  headers.delete('x-clinica-contexto')
  headers.delete('x-clinica-autor')
  return NextResponse.next({request:{headers}})
 }
 try{
  const sessao=await contextoSessao(req)
  if(sessao){
   if((path==='/admin'||path.startsWith('/api/admin'))&&!sessao.contexto.administrador)return NextResponse.json({error:'Área exclusiva do administrador.'},{status:403,headers:{'Cache-Control':'no-store'}})
   if(await setoresNegados(req,sessao.contexto)){
    if(!path.startsWith('/api/')&&path!=='/admin'&&sessao.contexto.setoresPermitidos?.length){const u=req.nextUrl.clone();u.pathname='/';u.search='';u.searchParams.set('setor',sessao.contexto.setoresPermitidos[0]);return NextResponse.redirect(u)}
    return NextResponse.json({error:'Sua conta não possui acesso a este setor.'},{status:403,headers:{'Cache-Control':'no-store'}})
   }

   const grava=!['GET','HEAD','OPTIONS'].includes(req.method)
   if(grava&&(sessao.contexto.modo==='visualizacao'||!mesmaOrigem(req)))return NextResponse.json({error:'Acesso somente para visualização.'},{status:403})
   const headers=new Headers(req.headers);headers.delete('x-clinica-contexto');headers.delete('x-clinica-autor')
   headers.set('x-clinica-contexto',await assinarAcesso({...sessao.contexto,metodo:req.method,caminho:path},'contexto-rota'))
   const escopo=req.nextUrl.clone();if(path.startsWith('/api/')&&Array.isArray(sessao.contexto.setoresPermitidos)&&!sessao.contexto.administrador)escopo.searchParams.set('setor',path.startsWith('/api/enfermaria')?'Enfermaria':setorAtual(req))
   const res=escopo.href!==req.nextUrl.href?NextResponse.rewrite(escopo,{request:{headers}}):NextResponse.next({request:{headers}})
   if(sessao.sessao)gravarSessao(res,sessao.sessao)
   res.headers.set('Cache-Control','private, no-store');return res
  }
 }catch{return NextResponse.json({error:'Não foi possível conferir sua sessão. Tente novamente.'},{status:503,headers:{'Cache-Control':'no-store'}})}
 if(path.startsWith('/api/'))return NextResponse.json({error:'Entre novamente para continuar.'},{status:401,headers:{'Cache-Control':'no-store'}})
 const url=req.nextUrl.clone();url.pathname='/login';url.search='';url.searchParams.set('next',path+req.nextUrl.search);return NextResponse.redirect(url)
}
export const config={matcher:['/((?!_next/static|_next/image).*)']}
