import {setorAtual} from '@/lib/setor-api'
import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export async function POST(req: Request) {
  try {
    const { origem, destino, geracao, versaoOrigem, versaoDestino, destinoSetor } = await req.json()
    const origemSetor=setorAtual(req), setorDestino=typeof destinoSetor==='string'?destinoSetor:origemSetor
    const setores=['UTI','Sala Vermelha','Sala Amarela','Enfermaria','Pediatria']
    if(!setores.includes(setorDestino))return NextResponse.json({error:'Setor inválido'},{status:400})
    if (![origem,destino].every((n) => Number.isInteger(n) && n >= 1 && n <= 10) || (origem === destino && origemSetor === setorDestino) || ![geracao,versaoOrigem,versaoDestino].every((n) => Number.isInteger(n) && n >= 0)) {
      return NextResponse.json({ error: 'Parâmetros inválidos' }, { status: 400 })
    }
    if(origemSetor!=='UTI'||setorDestino!=='UTI'){
      const {data,error}=await supabaseServer().rpc('p6_mover_setor',{p_setor_origem:origemSetor,p_numero_origem:origem,p_setor_destino:setorDestino,p_numero_destino:destino,p_versao_origem:versaoOrigem,p_versao_destino:versaoDestino,p_geracao:geracao})
      if(error)throw error
      return NextResponse.json(data,{status:data?.error?409:200})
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

