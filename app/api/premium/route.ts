import { NextRequest, NextResponse } from 'next/server'
import { createHash, timingSafeEqual } from 'node:crypto'
import { premiumSecret, signPremiumCookie, validPremiumCookie } from '@/lib/premium-auth'
const preview=()=>process.env.VERCEL_ENV==='preview'||process.env.NODE_ENV!=='production'
export async function GET(req:NextRequest){return NextResponse.json({premium:preview()||validPremiumCookie(req.cookies.get('p6_premium')?.value)})}
export async function POST(req:NextRequest){if(preview()){const res=NextResponse.json({ok:true,preview:true});res.cookies.set('p6_premium','preview',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:28800});return res}const {password}=await req.json().catch(()=>({password:''}));const s=premiumSecret();if(!s||typeof password!=='string')return NextResponse.json({ok:false,error:'Senha Premium não configurada no servidor'},{status:401});const a=createHash('sha256').update(password).digest(),b=createHash('sha256').update(s).digest();if(!timingSafeEqual(a,b))return NextResponse.json({ok:false,error:'Senha inválida'},{status:401});const res=NextResponse.json({ok:true});res.cookies.set('p6_premium',signPremiumCookie(),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:28800});return res}
export async function DELETE(){const res=NextResponse.json({ok:true});res.cookies.delete('p6_premium');return res}

