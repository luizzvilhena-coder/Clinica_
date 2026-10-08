import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export async function POST(req: Request) {
  try {
    const { origem, destino, geracao, versaoOrigem, versaoDestino } = await req.json()
    if (![origem,destino].every((n) => Number.isInteger(n) && n >= 1 && n <= 10) || origem === destino || ![geracao,versaoOrigem,versaoDestino].every((n) => Number.isInteger(n) && n >= 0)) {
      return NextResponse.json({ error: 'Parâmetros inválidos' }, { status: 400 })
    }
    const { data, error } = await supabaseServer().rpc('p6_transferir_leito', {
      p_origem: origem, p_destino: destino, p_geracao: geracao,
      p_versao_origem: versaoOrigem, p_versao_destino: versaoDestino,
    })
    if (error) throw error
    if (data?.error) return NextResponse.json(data, { status: 409 })
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erro na transferência' }, { status: 500 })
  }
}
