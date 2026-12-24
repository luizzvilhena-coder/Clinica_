import {setorAtual} from '@/lib/setor-api'
import {painelDoAutor} from '@/lib/painel-privado'
import {setoresNegados} from '@/lib/permissoes-setores'
import {NextRequest,NextResponse} from 'next/server'
import {assinarAcesso,mesmaOrigem} from '@/lib/acesso-assinado'
import {contextoSessao,gravarSessao,manterSessaoProfissional} from '@/lib/autenticacao-profissional'
export async function middleware(req:NextRequest){
 const path=req.nextUrl.pathname
 // Esta rota de serviço verifica o segredo do agendador antes de ler ou gravar.
 if(path==='/api/cron/planilha-clinica'||path==='/api/cron/exames-automaticos')return NextResponse.next()
 if(path==='/login'||path.startsWith('/login/')||path.startsWith('/api/auth/')||path==='/api/auth'||path.startsWith('/_next/')||path==='/favicon.ico'||path==='/manifest.json'||/^\/(?:icon|apple-icon|placeholder)/.test(path)||path.startsWith('/formularios/')||path.startsWith('/documentos/'))return NextResponse.next()
 if(['/api/consulta-exames-gpt','/api/lab-diagnogest','/api/imagem-mobilemed'].includes(path))return NextResponse.json({erro:'recurso_removido',aviso:'A consulta automática de exames foi removida.'},{status:410,headers:{'Cache-Control':'no-store'}})
 try{
  const sessao=await contextoSessao(req)
  if(sessao){
   if((path==='/admin'||path.startsWith('/api/admin'))&&!sessao.contexto.administrador)return NextResponse.json({error:'Área exclusiva do administrador.'},{status:403,headers:{'Cache-Control':'no-store'}})
   if(await setoresNegados(req,sessao.contexto)){
    if(path==='/'&&(req.method==='GET'||req.method==='HEAD')){
     const destino=req.nextUrl.clone()
     destino.search=''
     destino.pathname='/escolher-setor'
     // Uma aba antiga pode ter ficado na URL com o nome decodificado duas vezes.
     // Reabrir a chave original pela rota normal, com nova validação do proprietário e do banco.
     const salvo=req.cookies.get('app_setor_p6')?.value
     const pedido=req.nextUrl.searchParams.get('setor')
     if(salvo&&pedido&&salvo!==pedido&&painelDoAutor(salvo,sessao.contexto.autor?.id)){
      try{
       if(decodeURIComponent(salvo)===pedido){
        destino.pathname='/'
        destino.searchParams.set('setor',salvo)
       }
      }catch{}
     }
     const res=NextResponse.redirect(destino)
     if(sessao.sessao)gravarSessao(res,sessao.sessao,manterSessaoProfissional(req))
     res.headers.set('Cache-Control','private, no-store')
     return res
    }
    if((req.method==='GET'||req.method==='HEAD')&&!path.startsWith('/api/')&&path!=='/admin'&&sessao.contexto.setoresPermitidos?.length){const u=req.nextUrl.clone();u.pathname='/';u.search='';u.searchParams.set('setor',sessao.contexto.setoresPermitidos[0])
     const res=NextResponse.redirect(u)
     if(sessao.sessao)gravarSessao(res,sessao.sessao,manterSessaoProfissional(req))
     res.headers.set('Cache-Control','private, no-store')
     return res
    }
    return NextResponse.json({error:'Sua conta não possui acesso a este setor.'},{status:403,headers:{'Cache-Control':'no-store'}})
   }

   const grava=!['GET','HEAD','OPTIONS'].includes(req.method)
   if(grava&&(sessao.contexto.modo==='visualizacao'||!mesmaOrigem(req)))return NextResponse.json({error:'Acesso somente para visualização.'},{status:403})
   const headers=new Headers(req.headers);headers.delete('x-clinica-contexto');headers.delete('x-clinica-autor')
   headers.set('x-clinica-contexto',await assinarAcesso({...sessao.contexto,metodo:req.method,caminho:path},'contexto-rota'))
   const escopo=req.nextUrl.clone();if(path.startsWith('/api/')&&Array.isArray(sessao.contexto.setoresPermitidos)&&!sessao.contexto.administrador)escopo.searchParams.set('setor',path.startsWith('/api/enfermaria')?'Enfermaria':setorAtual(req))
   const res=escopo.href!==req.nextUrl.href?NextResponse.rewrite(escopo,{request:{headers}}):NextResponse.next({request:{headers}})
   // Guardar só uma navegação de página aceita. Consultas, pré-carregamentos
   // e setores recusados não devem mudar o setor da próxima abertura.
   if(path==='/'&&req.method==='GET'&&req.headers.get('sec-fetch-mode')==='navigate'&&
      !req.headers.has('next-router-prefetch')&&req.headers.get('purpose')!=='prefetch'){
    const selecionado=req.nextUrl.searchParams.get('setor')
    if(selecionado&&selecionado===setorAtual(req)&&selecionado!==req.cookies.get('app_setor_p6')?.value){
     res.cookies.set('app_setor_p6',selecionado,{path:'/',sameSite:'lax',maxAge:31536000})
    }
   }
   if(sessao.sessao)gravarSessao(res,sessao.sessao,manterSessaoProfissional(req))
   res.headers.set('Cache-Control','private, no-store');return res
  }
 }catch{return NextResponse.json({error:'Não foi possível conferir sua sessão. Tente novamente.'},{status:503,headers:{'Cache-Control':'no-store'}})}
 if(path.startsWith('/api/'))return NextResponse.json({error:'Entre novamente para continuar.'},{status:401,headers:{'Cache-Control':'no-store'}})
 const url=req.nextUrl.clone();url.pathname='/login';url.search='';url.searchParams.set('next',path+req.nextUrl.search);return NextResponse.redirect(url)
}
export const config={matcher:['/((?!_next/static|_next/image).*)']}
