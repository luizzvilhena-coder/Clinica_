import {preservarRegistrosMedicosP6} from './preservar-registros-medicos-p6'
import { normalizarNascimento, normalizarNomePaciente } from '@/lib/historico-pacientes'

type PatientData = Record<string, unknown>
type HistoricoDb = any

const texto = (dados: PatientData, chave: string) => String(dados[chave] ?? '').trim()

export function chavePaciente(dados: PatientData) {
  const nome = normalizarNomePaciente(texto(dados, 'nomeCompleto'))
  if (!nome) return ''
  const nascimento = normalizarNascimento(texto(dados, 'dataNascimento'))
  const prontuario = texto(dados, 'prontuario')
  if (!nascimento && !prontuario) return ''
  return nome + '|' + (nascimento || prontuario)
}

function mesmaFicha(a: PatientData, b: PatientData) {
  const chaveA = chavePaciente(a)
  const chaveB = chavePaciente(b)
  return Boolean(chaveA && chaveA === chaveB)
}

/**
 * Mantém uma única ficha histórica por paciente.
 * O leito pode continuar sendo salvo várias vezes; somente a ficha histórica
 * é atualizada, em vez de criar uma nova linha a cada edição.
 */
export async function guardarHistoricoUnico(
  db: HistoricoDb,
  numero: number,
  dados: PatientData,
  hospital: string,
  dataPlantao: string,
  turno: string,
) {
  const agora = new Date().toISOString()
  const expiraEm = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString()
  // A localização usa apenas a identidade, inclusive quando o leito mudou.
  // Trazer os prontuários completos só para preservar os registros coincidentes.
  const { data: identidades, error: leituraError } = await db
    .from('uti_historico')
    .select('id,nomeCompleto:dados->nomeCompleto,dataNascimento:dados->dataNascimento,prontuario:dados->prontuario')
    .gt('expira_em', agora)
    .order('salvo_em', { ascending: false })
    .limit(500)
  if (leituraError) throw leituraError

  const ids=(identidades||[]).filter((linha:any)=>mesmaFicha(linha,dados)).map((linha:any)=>linha.id)
  const {data:linhas,error:erroFichas}=ids.length?await db.from('uti_historico')
    .select('id,numero,dados,salvo_em').in('id',ids).gt('expira_em',agora)
    .order('salvo_em',{ascending:false}):{data:[],error:null}
  if(erroFichas)throw erroFichas
  const coincidentes = (linhas || []).filter((linha: any) => linha?.dados && mesmaFicha(linha.dados, dados))
  if(coincidentes.length!==ids.length)throw Error('O histórico mudou durante a leitura.')
  const atual = coincidentes[0]
  const preservados=coincidentes.reduce((novo:PatientData,linha:any)=>preservarRegistrosMedicosP6(linha.dados,novo),dados)
  const payload = {
    numero,
    iniciais: texto(dados, 'iniciais'),
    hospital,
    data_plantao: dataPlantao,
    turno,
    dados: { ...preservados, ocultoHistorico: Boolean(atual?.dados?.ocultoHistorico) },
    salvo_em: agora,
    expira_em: expiraEm,
  }

  if (atual?.id) {
    const { error: atualizarError } = await db.from('uti_historico').update(payload).eq('id', atual.id)
    if (atualizarError) throw atualizarError

    const duplicados = coincidentes.slice(1).map((linha: any) => linha.id).filter(Boolean)
    if (duplicados.length) {
      const { error: apagarError } = await db.from('uti_historico').delete().in('id', duplicados)
      if (apagarError) throw apagarError
    }
    return atual.id
  }

  const { data, error } = await db.rpc('p6_guardar_historico', {
    p_numero: numero,
    p_dados: payload.dados,
    p_hospital: hospital,
    p_data: dataPlantao,
    p_turno: turno,
  })
  if (error) throw error
  return data
}

