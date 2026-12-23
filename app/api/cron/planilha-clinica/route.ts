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
  const r=await sincronizarPlanilhaClinica(aplicar,body.fonteHash)
  // O histórico técnico do agendador recebe apenas contagens, sem nomes ou
  // conteúdos dos prontuários. A comparação protegida mantém os detalhes.
  const resumo={ok:r.ok,modo:r.modo,pacientesNaPlanilha:r.pacientesNaPlanilha,gravados:r.gravados,substituidos:r.substituidos,transferidos:r.transferidos,semAlteracao:r.semAlteracao,pendentes:r.detalhes.filter(x=>x.situacao==='nao_vinculado'||x.situacao==='alteracao_concorrente').length}
  if(aplicar)console.info('planilha-clinica',JSON.stringify(resumo))
  return NextResponse.json(aplicar&&!body.fonteHash?resumo:r,{headers:{'Cache-Control':'private, no-store'}})
 }catch(e){
  return NextResponse.json({erro:e instanceof Error?e.message:'Não foi possível sincronizar a planilha.'},{status:503,headers:{'Cache-Control':'no-store'}})
 }
}
export const GET=(req:Request)=>executar(req,false)
export const POST=(req:Request)=>executar(req,true)
