import type {NextResponse} from 'next/server'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

const secret = () => process.env.PREMIUM_PASSWORD || ''

export const signPremiumCookie = () => createHmac('sha256', secret()).update('p6-premium-v2').digest('hex')

export const validPremiumCookie = (value?: string) => {
  if (!value || !secret()) return false
  const a = Buffer.from(value)
  const b = Buffer.from(signPremiumCookie())
  return a.length === b.length && timingSafeEqual(a, b)
}

export { secret as premiumSecret }


export function conferirSenhaPremium(value:unknown){
  if(typeof value!=='string'||value.length>1024||!secret())return false
  return timingSafeEqual(createHash('sha256').update(value).digest(),createHash('sha256').update(secret()).digest())
}
export function gravarAcessoPremium(res:NextResponse){
  res.cookies.set('p6_premium',signPremiumCookie(),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:28800})
}
