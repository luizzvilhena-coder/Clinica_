import { NextRequest, NextResponse } from 'next/server'
import { createHash, timingSafeEqual } from 'crypto'
const tokenFor=(s:string)=>createHash('sha256').update(s).digest('hex')
export async function POST(req:NextRequest){
 const {password}=await req.json().catch(()=>({password:''})); const expected=(process.env.ENFERMARIA_PASSWORD || process.env.APP_PASSWORD || '')
 if(!expected||typeof password!=='string') return NextResponse.json({ok:false},{status:401})
 const a=Buffer.from(tokenFor(password)),b=Buffer.from(tokenFor(expected))
 if(a.length!==b.length||!timingSafeEqual(a,b)) return NextResponse.json({ok:false},{status:401})
 const res=NextResponse.json({ok:true});res.cookies.set('clinica_auth','ok',{httpOnly:true,secure:true,sameSite:'lax',maxAge:2592000,path:'/'});return res
}
