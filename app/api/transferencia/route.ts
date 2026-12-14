import {comAutorRota} from '@/lib/contexto-profissional-server'
import { NextResponse } from 'next/server'
import { setorSolicitado } from '@/lib/setor-api'
import { setorP6 } from '@/lib/setores-p6'
import { supabaseServer } from '@/lib/supabase-server'

async function POSTAutenticado(req: Request) {
  try {
    const { origem, destino, geracao, versaoOrigem, versaoDestino, destinoSetor, troca = false } = await req.json()
    const origemSetor = setorSolicitado(req)
    const setorDestino = destinoSetor == null ? origemSetor : setorP6(destinoSetor)
    if (!origemSetor || !setorDestino) {
      return NextResponse.json({ error: 'Setor inválido' }, { status: 400 })
    }
    if (![origem, destino].every(n => Number.isInteger(n) && n >= 1 && n <= 10)
      || (origem === destino && origemSetor === setorDestino)
      || ![geracao, versaoOrigem, versaoDestino].every(n => Number.isSafeInteger(n) && n >= 0)
      || typeof troca !== 'boolean') {
      return NextResponse.json({ error: 'Parâmetros inválidos' }, { status: 400 })
    }

    const { data, error } = await supabaseServer().rpc('p6_transferir_ou_trocar_leitos', {
      p_setor_origem: origemSetor,
      p_numero_origem: origem,
      p_setor_destino: setorDestino,
      p_numero_destino: destino,
      p_versao_origem: versaoOrigem,
      p_versao_destino: versaoDestino,
      p_geracao: geracao,
      p_confirmar_troca: troca,
    })
    if (error || !data) {
      return NextResponse.json({ error: 'Não foi possível confirmar a operação. Consulte os leitos.' }, { status: 500 })
    }
    return NextResponse.json(data, {
      status: data.error ? 409 : 200,
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch {
    return NextResponse.json({ error: 'Não foi possível confirmar a operação. Consulte os leitos.' }, { status: 500 })
  }
}

export const POST=comAutorRota(POSTAutenticado)
