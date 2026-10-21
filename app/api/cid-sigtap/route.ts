import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const cid = new URL(request.url).searchParams.get('cid')?.trim().toUpperCase() || ''
  if (!/^[A-Z]\\d{2}(?:\\.\\d{1,2})?$/.test(cid)) return NextResponse.json({ procedimentos: [], mensagem: 'Informe um CID-10 válido.' }, { status: 400 })
  const apiKey = process.env.CID_API_KEY || process.env.NEXT_PUBLIC_CID_API_KEY
  if (!apiKey) return NextResponse.json({ procedimentos: [], mensagem: 'A consulta automática precisa da chave CID_API_KEY. Use a consulta oficial DATASUS/SIGTAP abaixo enquanto ela não estiver configurada.' }, { status: 503 })
  try {
    const response = await fetch('https://www.cid10brasil.com.br/api/v1/cid/' + encodeURIComponent(cid) + '/procedimentos', { headers: { 'X-Api-Key': apiKey }, next: { revalidate: 86400 } })
    const body = await response.json() as Record<string, unknown>
    if (!response.ok) return NextResponse.json({ procedimentos: [], mensagem: 'A fonte de compatibilidade não respondeu. Confira a competência vigente no SIGTAP.' }, { status: response.status })
    const raw = Array.isArray(body) ? body : (Array.isArray(body.procedimentos) ? body.procedimentos : Array.isArray(body.data) ? body.data : [])
    const procedimentos = raw.map((item: unknown) => { const row=item as Record<string,unknown>; return { codigo:String(row.codigo||row.code||row.co_procedimento||''), nome:String(row.nome||row.descricao||row.procedimento||'') } }).filter(item=>item.codigo||item.nome)
    return NextResponse.json({ descricao: typeof body.descricao==='string'?body.descricao:undefined, procedimentos })
  } catch { return NextResponse.json({ procedimentos: [], mensagem: 'Falha ao consultar a fonte de compatibilidade.' }, { status: 502 }) }
}
