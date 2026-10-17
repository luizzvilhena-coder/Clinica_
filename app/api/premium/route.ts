import { NextRequest, NextResponse } from 'next/server'
import { createHmac, createHash, timingSafeEqual } from 'node:crypto'
const secret=()=>process.env.PREMIUM_PASSWORD||''
const sign=()=>createHmac('sha256',secret()).update('p6-premium-v1').digest('hex')
export const validPremiumCookie=(value?:string)=>{if(!value||!secret())return false;const a=Buffer.from(value),b=Buffer.from(sign());return a.length===b.length&&timingSafeEqual(a,b)}
export async function GET(req:NextRequest){return NextResponse.json({premium:validPremiumCookie(req.cookies.get('p6_premium')?.value)})}
export async function POST(req:NextRequest){const {password}=await req.json().catch(()=>({password:''}));const s=secret();if(!s||typeof password!=='string')return NextResponse.json({ok:false,error:'Senha Premium não configurada no servidor'},{status:401});const a=createHash('sha256').update(password).digest(),b=createHash('sha256').update(s).digest();if(!timingSafeEqual(a,b))return NextResponse.json({ok:false,error:'Senha inválida'},{status:401});const res=NextResponse.json({ok:true});res.cookies.set('p6_premium',sign(),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:28800});return res}
export async function DELETE(){const res=NextResponse.json({ok:true});res.cookies.delete('p6_premium');return res}
