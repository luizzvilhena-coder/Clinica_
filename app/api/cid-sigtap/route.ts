import { gunzipSync } from 'node:zlib'
import { NextResponse } from 'next/server'
import { SIGTAP_CID_DATA_GZIP_BASE64 } from '@/lib/sigtap-cid-data'

export const runtime = 'nodejs'
type Catalog = { competencia: string; c: Record<string, [string, string]>; p: Record<string, string>; r: Record<string, [string, boolean][]> }
let catalog: Catalog | undefined
function getCatalog(): Catalog {
  if (!catalog) catalog = JSON.parse(gunzipSync(Buffer.from(SIGTAP_CID_DATA_GZIP_BASE64, 'base64')).toString('utf8')) as Catalog
  return catalog
}
function normalize(text: string) { return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleUpperCase('pt-BR').trim() }

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const db = getCatalog()
  const cid = (params.get('cid') || '').trim().toUpperCase()
  if (cid) {
    const row = db.c[cid.replace('.', '')]
    if (!row) return NextResponse.json({ descricao: '', procedimentos: [], mensagem: 'CID não encontrado no catálogo SIGTAP.' }, { status: 404 })
    // Para o CID principal da AIH, sugerir somente procedimentos em que este CID consta como principal no SIGTAP. Vínculos secundários são válidos em outros campos, mas não servem para esta seleção.
    const procedimentos = (db.r[cid.replace('.', '')] || []).map(([codigo, principal]) => ({ codigo, nome: db.p[codigo] || '', principal })).filter(item => item.nome && item.principal).sort((a, b) => a.codigo.localeCompare(b.codigo))
    return NextResponse.json({ codigo: row[0], descricao: row[1], procedimentos, competencia: db.competencia, fonte: 'SIGTAP/DATASUS' })
  }
  const q = normalize(params.get('q') || '')
  if (!q) return NextResponse.json({ cids: [], competencia: db.competencia })
  const codeQuery = q.replace('.', '')
  const cids = Object.values(db.c).filter(([codigo, nome]) => normalize(codigo).replace('.', '').includes(codeQuery) || normalize(nome).includes(q)).slice(0, 20).map(([codigo, nome]) => ({ codigo, nome }))
  return NextResponse.json({ cids, competencia: db.competencia })
}
