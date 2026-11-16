import { NextRequest, NextResponse } from 'next/server'
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (pathname.startsWith('/api/auth') || pathname.startsWith('/login') || pathname.startsWith('/_next') || pathname === '/favicon.ico') return NextResponse.next()
  const modo=req.cookies.get('clinica_mode')?.value
  if (modo==='visualizacao' && pathname.startsWith('/api/') && !['GET','HEAD','OPTIONS'].includes(req.method)) {
    return NextResponse.json({error:'Acesso somente para visualização.'},{status:403,headers:{'Cache-Control':'no-store'}})
  }
  const expected = process.env.APP_PASSWORD
  if (expected) {
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('clinica-auth-v3:'+expected))
    const token=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
    if (req.cookies.get('clinica_auth')?.value===token) return NextResponse.next()
  }
  const url = req.nextUrl.clone(); url.pathname = '/login'; url.search = ''; url.searchParams.set('next', pathname + req.nextUrl.search)
  return NextResponse.redirect(url)
}
export const config = { matcher: ['/((?!.*\\..*).*)'] }

