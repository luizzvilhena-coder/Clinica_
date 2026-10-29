import { NextRequest, NextResponse } from 'next/server'
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (pathname.startsWith('/api/auth') || pathname.startsWith('/login') || pathname.startsWith('/_next') || pathname === '/favicon.ico') return NextResponse.next()
  const modo=req.cookies.get('clinica_mode')?.value
  if (modo==='visualizacao' && pathname.startsWith('/api/') && !['GET','HEAD','OPTIONS'].includes(req.method)) {
    return NextResponse.json({error:'Acesso somente para visualização.'},{status:403,headers:{'Cache-Control':'no-store'}})
  }
  const expected = process.env.APP_PASSWORD
  if (!expected) return NextResponse.next()
  if (req.cookies.get('clinica_auth')?.value === 'ok') return NextResponse.next()
  const url = req.nextUrl.clone(); url.pathname = '/login'; url.searchParams.set('next', pathname)
  return NextResponse.redirect(url)
}
export const config = { matcher: ['/((?!.*\\..*).*)'] }
