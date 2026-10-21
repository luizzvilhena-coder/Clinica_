import { NextResponse } from 'next/server'

const CID_PATTERN = /^[A-Z]\d{2}(?:\.\d{1,2})?$/

export async function GET(request: Request) {
  const cid = new URL(request.url).searchParams.get('cid')?.trim().toUpperCase() || ''
  if (!CID_PATTERN.test(cid)) return NextResponse.json({ procedimentos: [], mensagem: 'Informe um CID-10 válido.' }, { status: 400 })
  const apiKey = process.env.CID_API_KEY || process.env.NEXT_PUBLIC_CID_API_KEY
  if (!apiKey) return NextResponse.json({ procedimentos: [], compatibilidadeIndisponivel: true, mensagem: 'CID validado. Para listar os procedimentos aceitos por CID, configure CID_API_KEY; o catálogo APAC/SIGTAP continua disponível abaixo.' })
  try {
    const response = await fetch('https://www.cid10brasil.com.br/api/v1/cid/' + encodeURIComponent(cid) + '/procedimentos', { headers: { 'X-Api-Key': apiKey }, next: { revalidate: 86400 } })
    const body = await response.json() as unknown
    if (!response.ok) return NextResponse.json({ procedimentos: [], mensagem: 'A fonte de compatibilidade não respondeu. Confira a competência vigente no SIGTAP.' }, { status: response.status })
    const objectBody = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
    const raw = Array.isArray(body) ? body : (Array.isArray(objectBody.procedimentos) ? objectBody.procedimentos : Array.isArray(objectBody.data) ? objectBody.data : [])
    const procedimentos = raw.map((item: unknown) => { const row=item as Record<string,unknown>; return { codigo:String(row.codigo||row.code||row.co_procedimento||''), nome:String(row.nome||row.descricao||row.procedimento||'') } }).filter(item=>item.codigo||item.nome)
    return NextResponse.json({ descricao: typeof objectBody.descricao==='string'?objectBody.descricao:undefined, procedimentos, fonte: 'SIGTAP/CID — compatibilidade consultada' })
  } catch { return NextResponse.json({ procedimentos: [], mensagem: 'Falha ao consultar a fonte de compatibilidade.' }, { status: 502 }) }
}

