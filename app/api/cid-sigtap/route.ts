import {comAutorRota} from '@/lib/contexto-profissional-server'
import { gunzipSync } from 'node:zlib'
import { NextResponse } from 'next/server'
import { SIGTAP_CID_DATA_GZIP_BASE64 } from '@/lib/sigtap-cid-data'
import { procedimentosDoCid, subcidsRelacionados, type CatalogoCidSigtap } from '@/lib/sigtap-cid-query'

export const runtime = 'nodejs'
let catalog: CatalogoCidSigtap | undefined
function getCatalog(): CatalogoCidSigtap {
  if (!catalog) catalog = JSON.parse(gunzipSync(Buffer.from(SIGTAP_CID_DATA_GZIP_BASE64, 'base64')).toString('utf8')) as CatalogoCidSigtap
  return catalog
}
function normalize(text: string) { return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleUpperCase('pt-BR').trim() }

async function GETAutenticado(request: Request) {
  const params = new URL(request.url).searchParams
  const db = getCatalog()
  const cid = (params.get('cid') || '').trim().toUpperCase()
  if (cid) {
    const row = db.c[cid.replace('.', '')]
    if (!row) return NextResponse.json({ descricao: '', procedimentos: [], mensagem: 'CID não encontrado no catálogo SIGTAP.' }, { status: 404 })
    const procedimentos = procedimentosDoCid(db,row[0])
    const subcids = subcidsRelacionados(db,row[0])
    return NextResponse.json({ codigo: row[0], descricao: row[1], procedimentos, subcids, competencia: db.competencia, fonte: 'SIGTAP/DATASUS' })
  }
  const q = normalize(params.get('q') || '')
  if (!q) return NextResponse.json({ cids: [], competencia: db.competencia })
  const codeQuery = q.replace('.', '')
  const aliasAvc=q==='AVC'?['I64','I63','I61','I60'].map(codigo=>db.c[codigo]).filter((row):row is [string,string]=>Boolean(row)):[]
  const cids=[...aliasAvc,...Object.values(db.c).filter(([codigo, nome]) => normalize(codigo).replace('.', '').includes(codeQuery) || normalize(nome).includes(q))]
    .filter((row,index,lista)=>lista.findIndex(x=>x[0]===row[0])===index)
    .slice(0,20).map(([codigo,nome])=>({codigo,nome}))
  return NextResponse.json({ cids, competencia: db.competencia })
}


export const GET=comAutorRota(GETAutenticado)
