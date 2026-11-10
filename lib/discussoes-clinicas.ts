import { createHmac } from 'node:crypto'
import { supabaseServer } from '@/lib/supabase-server'

export type IdentificacaoIA = { nomeCompleto?:unknown; dataNascimento?:unknown; prontuario?:unknown }

const nomeSeguro = (v:unknown) => String(typeof v==='string'?v:'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ')
const nascimentoSeguro = (v:unknown) => String(typeof v==='string'?v:'').trim()
const prontuarioSeguro = (v:unknown) => String(typeof v==='string'?v:'').trim().toUpperCase()

export function chavePacienteIA(d:IdentificacaoIA):string|null {
  const nome=nomeSeguro(d.nomeCompleto)
  const nasc=nascimentoSeguro(d.dataNascimento)
  const pront=prontuarioSeguro(d.prontuario)
  // Não associa análises somente pelo número do leito ou pelo primeiro nome.
  if (!nome || (!nasc && !pront)) return null
  const secret=process.env.PREMIUM_PASSWORD
  if (!secret) throw new Error('Proteção Premium indisponível')
  return createHmac('sha256',secret).update(JSON.stringify([nome,nasc||null,pront||null])).digest('hex')
}

export async function listarDiscussoesIA(chave:string) {
  const {data,error}=await supabaseServer().from('discussoes_clinicas_ia')
    .select('id,leito,origem,modelo,analise,uso_tokens,criado_em,sessao_id,rodada,resposta_medico')
    .eq('paciente_chave',chave).order('criado_em',{ascending:false}).limit(40)
  if(error)throw error
  return data||[]
}

export async function salvarDiscussaoIA(params:{chave:string;leito:number;origem:'openai'|'gemini';modelo:string;analise:string;uso?:unknown;sessaoId?:string;rodada?:number;respostaMedico?:string}) {
  const {data,error}=await supabaseServer().from('discussoes_clinicas_ia')
    .insert({paciente_chave:params.chave,leito:params.leito,origem:params.origem,modelo:params.modelo,
      analise:params.analise,uso_tokens:params.uso??null,sessao_id:params.sessaoId??null,rodada:params.rodada??1,resposta_medico:params.respostaMedico??null})
    .select('id,criado_em').single()
  if(error)throw error
  if(!data?.id)throw new Error('Salvamento não confirmado no Supabase')
  return data
}
