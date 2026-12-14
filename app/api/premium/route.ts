import {comAutorRota} from '@/lib/contexto-profissional-server'
import { NextRequest, NextResponse } from 'next/server'
import { createHash, timingSafeEqual } from 'node:crypto'
import { premiumSecret, signPremiumCookie, acessoPremiumAtual, premiumAutomaticoAtual } from '@/lib/premium-auth'
async function GETAutenticado(req:NextRequest){return NextResponse.json({premium:acessoPremiumAtual(req.cookies.get('p6_premium')?.value),automatico:premiumAutomaticoAtual()})}
async function POSTAutenticado(req:NextRequest){const {password}=await req.json().catch(()=>({password:''}));const s=premiumSecret();if(!s||typeof password!=='string')return NextResponse.json({ok:false,error:'Senha Premium não configurada no servidor'},{status:401});const a=createHash('sha256').update(password).digest(),b=createHash('sha256').update(s).digest();if(!timingSafeEqual(a,b))return NextResponse.json({ok:false,error:'Senha inválida'},{status:401});const res=NextResponse.json({ok:true});res.cookies.set('p6_premium',signPremiumCookie(),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:28800});return res}
async function DELETEAutenticado(){const res=NextResponse.json({ok:true});res.cookies.delete('p6_premium');return res}


export const GET=comAutorRota(GETAutenticado)
export const POST=comAutorRota(POSTAutenticado)
export const DELETE=comAutorRota(DELETEAutenticado)
