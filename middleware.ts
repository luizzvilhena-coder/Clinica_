import {NextRequest,NextResponse} from 'next/server'
import {assinarAcesso,mesmaOrigem} from '@/lib/acesso-assinado'
import {contextoSessao,gravarSessao} from '@/lib/autenticacao-profissional'
export async function middleware(req:NextRequest){
 const path=req.nextUrl.pathname
 if(path==='/login'||path.startsWith('/login/')||path.startsWith('/api/auth/')||path==='/api/auth'||path.startsWith('/_next/')||path==='/favicon.ico'||path==='/manifest.json'||/^\/(?:icon|apple-icon|placeholder)/.test(path)||path.startsWith('/formularios/')||path.startsWith('/documentos/'))return NextResponse.next()
 try{
  const sessao=await contextoSessao(req)
  if(sessao){
   const grava=!['GET','HEAD','OPTIONS'].includes(req.method)
   if(grava&&(sessao.contexto.modo==='visualizacao'||!mesmaOrigem(req)))return NextResponse.json({error:'Acesso somente para visualização.'},{status:403})
   const headers=new Headers(req.headers);headers.delete('x-clinica-contexto');headers.delete('x-clinica-autor')
   headers.set('x-clinica-contexto',await assinarAcesso({...sessao.contexto,metodo:req.method,caminho:path},'contexto-rota'))
   const res=NextResponse.next({request:{headers}})
   if(sessao.sessao)gravarSessao(res,sessao.sessao)
   res.headers.set('Cache-Control','private, no-store');return res
  }
 }catch{return NextResponse.json({error:'Não foi possível conferir sua sessão. Tente novamente.'},{status:503,headers:{'Cache-Control':'no-store'}})}
 if(path.startsWith('/api/'))return NextResponse.json({error:'Entre novamente para continuar.'},{status:401,headers:{'Cache-Control':'no-store'}})
 const url=req.nextUrl.clone();url.pathname='/login';url.search='';url.searchParams.set('next',path+req.nextUrl.search);return NextResponse.redirect(url)
}
export const config={matcher:['/((?!_next/static|_next/image).*)']}
