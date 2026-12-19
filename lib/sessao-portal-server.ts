import {NextResponse,type NextRequest} from 'next/server'
import {contextoSessao,gravarSessao,motivoSessao} from './autenticacao-profissional'
import {comAutorRota,contextoAutorAtual,executarComAutor} from './contexto-profissional-server'
import {setoresNegados} from './permissoes-setores'
import type {UnidadeImagem} from './portal-imagem'

// Somente no servidor de produção. Nenhuma unidade usa a conta de outra.
export function contaDoPortal(tipo:'IMAGEM'|'LAB',cnes:UnidadeImagem){
 if(process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')return null
 const hospital=cnes==='2694778'?'GUAMA':cnes==='2337339'?'PINOTTI':null
 if(!hospital)return null
 const chave='ECLINIC_'+tipo+'_'+hospital
 const usuario=process.env[chave+'_USUARIO']?.trim(),senha=process.env[chave+'_SENHA']
 return usuario&&senha?{usuario,senha}:null
}


// O POST valida a sessão diretamente, como /api/auth. Não aceita identidade
// em cabeçalhos de entrada. O autor validado acompanha a consulta ao banco.
export function comAutorConsulta(handler:(req:NextRequest)=>Promise<Response>){
 return async (req:NextRequest)=>{
  const falha=(status:number,erro:string,motivo?:string)=>NextResponse.json({erro,motivo},{status,headers:{'Cache-Control':'private, no-store'}})
  if(req.method!=='POST'||req.headers.get('origin')!==req.nextUrl.origin)return falha(403,'acesso')
  if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>5000)return falha(400,'dados')
  if(req.nextUrl.pathname==='/api/lab-diagnogest'&&
     (req.nextUrl.searchParams.get('culturas')==='1'||req.nextUrl.searchParams.get('comCulturas')==='1')){
   // Reutilizar o contexto assinado que autentica as demais ações do app.
   return comAutorRota(async(validada:NextRequest)=>{
    const c=contextoAutorAtual()
    if(c?.modo!=='profissional'||!c.autor?.id||!c.administrador)return falha(403,'acesso')
    return handler(validada)
   })(req)
  }
  let sessao
  try{
   sessao=await contextoSessao(req)
   if(!sessao){
    const motivo=motivoSessao(req)
    return motivo==='perfil'?falha(403,'acesso',motivo):falha(401,'sessao',motivo)
   }
   const c=sessao.contexto
   if(c.modo!=='profissional'||!c.autor?.id||!c.administrador||await setoresNegados(req,c))return falha(403,'acesso')
  }catch{return falha(503,'servico')}
  const contexto={...sessao.contexto,metodo:req.method,caminho:req.nextUrl.pathname}
  const res=await executarComAutor(contexto,()=>handler(req))
  if(!sessao.sessao)return res
  // Encaminhar os cookies novos também na resposta progressiva do DGS,
  // sem aguardar a leitura de todos os pedidos para entregar os cabeçalhos.
  const saida=new NextResponse(res.body,{status:res.status,headers:res.headers})
  gravarSessao(saida,sessao.sessao)
  return saida
 }
}
