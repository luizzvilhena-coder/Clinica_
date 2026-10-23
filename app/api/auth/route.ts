import { NextRequest, NextResponse } from 'next/server'
import { createHash, timingSafeEqual } from 'crypto'
const tokenFor=(s:string)=>createHash('sha256').update(s).digest('hex')
export async function POST(req:NextRequest){
 const body=await req.json().catch(()=>({password:'',hospital:''}));
 if(process.env.NODE_ENV!=='production'&&typeof body.hospital==='string'&&body.hospital.trim()){
  const res=NextResponse.json({ok:true,preview:true});res.cookies.set('clinica_auth','ok',{httpOnly:true,secure:false,sameSite:'lax',maxAge:2592000,path:'/'});return res
 }
 const {password}=body; const expected=process.env.APP_PASSWORD||''
 if(!expected||typeof password!=='string') return NextResponse.json({ok:false},{status:401})
 const a=Buffer.from(tokenFor(password)),b=Buffer.from(tokenFor(expected))
 if(a.length!==b.length||!timingSafeEqual(a,b)) return NextResponse.json({ok:false},{status:401})
 const res=NextResponse.json({ok:true});res.cookies.set('clinica_auth','ok',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',maxAge:2592000,path:'/'});return res
}


// Encerrar a sessão no mesmo domínio da preview, sem apagar dados clínicos.
export async function DELETE(){
 const res=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}})
 res.cookies.set('clinica_auth','',{
  httpOnly:true,secure:process.env.NODE_ENV==='production',
  sameSite:'lax',maxAge:0,path:'/'
 })
 return res
}
