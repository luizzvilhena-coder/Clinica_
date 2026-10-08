import { NextRequest, NextResponse } from 'next/server'
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (pathname.startsWith('/api/auth') || pathname.startsWith('/login') || pathname.startsWith('/_next') || pathname === '/favicon.ico') return NextResponse.next()
  const expected = (process.env.ENFERMARIA_PASSWORD || process.env.APP_PASSWORD)
  if (!expected) return NextResponse.next()
  if (req.cookies.get('clinica_auth')?.value === 'ok') return NextResponse.next()
  const url = req.nextUrl.clone(); url.pathname = '/login'; url.searchParams.set('next', pathname)
  return NextResponse.redirect(url)
}
export const config = { matcher: ['/((?!.*\\..*).*)'] }
