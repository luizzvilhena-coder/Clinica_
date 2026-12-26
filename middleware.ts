import {setorAtual} from '@/lib/setor-api'
import {painelDoAutor} from '@/lib/painel-privado'
import {setoresNegados} from '@/lib/permissoes-setores'
import {NextRequest,NextResponse} from 'next/server'
import {assinarAcesso,mesmaOrigem} from '@/lib/acesso-assinado'
import {contextoSessao,gravarSessao,manterSessaoProfissional} from '@/lib/autenticacao-profissional'

// Compartilhar só a leitura em andamento para o mesmo par de cookies.
// A permissão do setor, a origem e a assinatura são conferidas por requisição.
const consultas=new Map<string,ReturnType<typeof contextoSessao>>()
// Abas antigas continuam consultando cada leito durante indisponibilidades.
// Reter apenas o horário da próxima tentativa, nunca uma autorização.
const pausaExames=new Map<string,number>()
async function conferir(req:NextRequest,sinal:AbortSignal){
 const acesso=req.cookies?.get('clinica_access')?.value
 const renovacao=req.cookies?.get('clinica_refresh')?.value
 const exame=req.nextUrl.pathname==='/api/exames-automaticos'
 if((req.method!=='GET'&&!exame)||(!acesso&&!renovacao))return contextoSessao(req,sinal)
 const chave=JSON.stringify([acesso,renovacao,req.cookies.get('clinica_auth')?.value])
 if(exame&&(pausaExames.get(chave)||0)>Date.now())throw Error('Aguardando reconexão')
 const emCurso=consultas.get(chave)
 if(emCurso)return emCurso
 if(consultas.size>=512)throw Error('Serviço ocupado')
 const tarefa=contextoSessao(req,sinal)
 consultas.set(chave,tarefa)
 const remover=()=>{if(consultas.get(chave)===tarefa)consultas.delete(chave)}
 const falha=()=>{
  if(consultas.get(chave)!==tarefa)return
  remover()
  if(!exame)return
  const agora=Date.now()
  for(const [id,ate] of pausaExames)if(ate<=agora)pausaExames.delete(id)
  if(pausaExames.size<512)pausaExames.set(chave,agora+20000)
 }
 sinal.addEventListener('abort',falha,{once:true})
 try{
  const resultado=await tarefa
  if(resultado&&!sinal.aborted)pausaExames.delete(chave)
  return resultado
 }catch(erro){falha();throw erro}
 finally{remover();sinal.removeEventListener('abort',falha)}
}
function indisponivel(req:NextRequest){
 const headers={'Cache-Control':'private, no-store','Retry-After':'10'}
 if(req.method!=='GET'||req.nextUrl.pathname.startsWith('/api/')||!req.headers.get('accept')?.includes('text/html')||req.headers.has('rsc'))
  return NextResponse.json({error:'Não foi possível conferir sua sessão. Tente novamente em instantes.'},{status:503,headers})
 return new NextResponse(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1"><title>Reconectando · eClinic</title>
 <style>body{font:16px/1.5 system-ui;color:#17365d;max-width:26rem;margin:15vh auto;padding:24px}h1{font-size:22px}a{display:inline-block;padding:11px 18px;border-radius:8px;background:#18375d;color:#fff;text-decoration:none}</style></head>
 <body><main><h1>O acesso está demorando</h1><p id="aviso">O serviço está temporariamente indisponível.</p>
 <a href="">Tentar novamente</a></main>
 <script>try{
 const chave='p6:reconectar',agora=Date.now(),vezes=JSON.parse(sessionStorage.getItem(chave)||'[]').filter(t=>agora-t<120000)
 if(vezes.length<3){
  const espera=[10,20,40][vezes.length]
  sessionStorage.setItem(chave,JSON.stringify([...vezes,agora]))
  document.getElementById('aviso').textContent='Vamos tentar abrir novamente em '+espera+' segundos.'
  setTimeout(()=>location.reload(),espera*1000)
 }
 }catch{}</script></body></html>`,{status:503,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
}
export async function middleware(req:NextRequest){
 const path=req.nextUrl.pathname
 // Esta rota de serviço verifica o segredo do agendador antes de ler ou gravar.
 if(path==='/api/cron/planilha-clinica'||path==='/api/cron/exames-automaticos')return NextResponse.next()
 if(path==='/login'||path.startsWith('/login/')||path.startsWith('/api/auth/')||path==='/api/auth'||path.startsWith('/_next/')||path==='/favicon.ico'||path==='/manifest.json'||/^\/(?:icon|apple-icon|placeholder)/.test(path)||path.startsWith('/formularios/')||path.startsWith('/documentos/'))return NextResponse.next()
 if(['/api/consulta-exames-gpt','/api/lab-diagnogest','/api/imagem-mobilemed'].includes(path))return NextResponse.json({erro:'recurso_removido',aviso:'A consulta automática de exames foi removida.'},{status:410,headers:{'Cache-Control':'no-store'}})
 const controle=new AbortController()
 let timer:ReturnType<typeof setTimeout>|undefined
 try{
  const limite=new Promise<never>((_,recusar)=>{
   timer=setTimeout(()=>{controle.abort();recusar(Error('Tempo de validação esgotado'))},10000)
  })
  return await Promise.race([proteger(req,path,controle.signal),limite])
 }catch{return indisponivel(req)}
 finally{clearTimeout(timer)}
}
async function proteger(req:NextRequest,path:string,sinal:AbortSignal){
  const sessao=await conferir(req,sinal)
  if(sessao){
   if((path==='/admin'||path.startsWith('/api/admin'))&&!sessao.contexto.administrador)return NextResponse.json({error:'Área exclusiva do administrador.'},{status:403,headers:{'Cache-Control':'no-store'}})
   if(await setoresNegados(req,sessao.contexto,sinal)){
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
 if(path.startsWith('/api/'))return NextResponse.json({error:'Entre novamente para continuar.'},{status:401,headers:{'Cache-Control':'no-store'}})
 const url=req.nextUrl.clone();url.pathname='/login';url.search='';url.searchParams.set('next',path+req.nextUrl.search);return NextResponse.redirect(url)
}
export const config={matcher:['/((?!_next/static|_next/image).*)']}

