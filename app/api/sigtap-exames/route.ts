import {comAutorRota} from '@/lib/contexto-profissional-server'
import { NextResponse } from 'next/server'

const SIGTAP_CODESYSTEM = 'https://fhir.saude.go.gov.br/r4/reds-go/CodeSystem-BRTabelaSUS.json'

type Concept = { code?: unknown; display?: unknown }

async function GETAutenticado(request: Request) {
  try {
    const todos = new URL(request.url).searchParams.get('todos') === '1'
    const response = await fetch(SIGTAP_CODESYSTEM, { next: { revalidate: 86400 } })
    if (!response.ok) return NextResponse.json({ procedimentos: [], mensagem: 'A fonte oficial do SIGTAP não respondeu.' }, { status: 502 })
    const body = await response.json() as { concept?: Concept[] }
    const procedimentos = (Array.isArray(body.concept) ? body.concept : [])
      .map((item) => ({ codigo: String(item.code || ''), nome: String(item.display || '') }))
      .filter((item) => (todos ? /^\d{10}$/ : /^02\d{8}$/).test(item.codigo) && item.nome)
    return NextResponse.json({ procedimentos, fonte: SIGTAP_CODESYSTEM, competencia: 'fonte oficial consultada em tempo de execução' })
  } catch {
    return NextResponse.json({ procedimentos: [], mensagem: 'Não foi possível atualizar o catálogo oficial agora.' }, { status: 502 })
  }
}


export const GET=comAutorRota(GETAutenticado)
