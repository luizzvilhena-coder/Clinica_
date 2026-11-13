import { createHmac, timingSafeEqual } from 'node:crypto'

const secret = () => process.env.PREMIUM_PASSWORD || ''

export const signPremiumCookie = () => createHmac('sha256', secret()).update('p6-premium-v2').digest('hex')

export const validPremiumCookie = (value?: string) => {
  if (!value || !secret()) return false
  const a = Buffer.from(value)
  const b = Buffer.from(signPremiumCookie())
  return a.length === b.length && timingSafeEqual(a, b)
}

export { secret as premiumSecret }

