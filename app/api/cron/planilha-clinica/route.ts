import {timingSafeEqual} from 'node:crypto'
import {NextResponse} from 'next/server'
import {sincronizarPlanilhaClinica} from '@/lib/planilha-clinica-server'
export const runtime='nodejs'
export const maxDuration=120
function autorizado(req:Request){
 const secret=process.env.CRON_SECRET,header=req.headers.get('authorization')
 if(!secret||!header)return false
 const a=Buffer.from(header),b=Buffer.from('Bearer '+secret)
 return a.length===b.length&&timingSafeEqual(a,b)
}
async function executar(req:Request,aplicar:boolean){
 if(!autorizado(req))return NextResponse.json({erro:'acesso_negado'},{status:401,headers:{'Cache-Control':'no-store'}})
 if(process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')return NextResponse.json({erro:'somente_producao'},{status:403})
 try{
  const body=aplicar?await req.json().catch(()=>({})):{}
  return NextResponse.json(await sincronizarPlanilhaClinica(aplicar,body.fonteHash),{headers:{'Cache-Control':'private, no-store'}})
 }catch(e){
  return NextResponse.json({erro:e instanceof Error?e.message:'Não foi possível sincronizar a planilha.'},{status:503,headers:{'Cache-Control':'no-store'}})
 }
}
export const GET=(req:Request)=>executar(req,false)
export const POST=(req:Request)=>executar(req,true)
