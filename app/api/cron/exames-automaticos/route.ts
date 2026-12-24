import {NextResponse} from 'next/server'
import {timingSafeEqual} from 'node:crypto'
import {processarFilaExamesP6} from '@/lib/exames-automaticos-server-p6'
export const runtime='nodejs'
export const maxDuration=300
export const preferredRegion='gru1'
export async function GET(req:Request){
 const esperado=process.env.CRON_SECRET,recebido=req.headers.get('authorization')
 if(!esperado||!recebido)return NextResponse.json({erro:'acesso_negado'},{status:401})
 const a=Buffer.from(recebido),b=Buffer.from('Bearer '+esperado)
 if(a.length!==b.length||!timingSafeEqual(a,b))return NextResponse.json({erro:'acesso_negado'},{status:401})
 if(process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')return NextResponse.json({erro:'somente_producao'},{status:403})
 try{await processarFilaExamesP6();return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}})}
 catch{console.warn(JSON.stringify({evento:'p6-fila-exames',estado:'erro_servico'}));return NextResponse.json({erro:'servico_indisponivel'},{status:503})}
}
