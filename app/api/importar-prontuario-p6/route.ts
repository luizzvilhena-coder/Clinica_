import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
const CAMPOS = new Set([
  'nomeCompleto','prontuario','sexo','idade','peso','dataNascimento','admissaoHospital','admissaoSetor',
  'diag','diagSecundaria','cid','dataIctus','antecedentes','alergias','hdaP6','admissaoRascunhoP6',
  'evolucaoRascunhoP6','exameFisicoP6','outrosLaboratorios','exameImagemP6','culturasP6','tevTxt','lamgTxt',
  'atbAtualP6','atbPrevioP6','dispositivoAtivoP6','dispositivoRetiradoP6','dietaVia','dietaTipo',
  'dietaVazao','hidroVia','hidroSol','fc','pa','fr','spo2','temp','glicemiaValor','balanco',
  'prescManualP6','pendOutrasTexto','condutasP6','naoClassificado'
])
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const texto = typeof body.texto === 'string' ? body.texto.trim() : ''
    if (!texto) return NextResponse.json({ error: 'Cole o texto do prontuário antes de interpretar.' }, { status: 400 })
    if (texto.length > 100000) return NextResponse.json({ error: 'O texto excede 100.000 caracteres. Divida o prontuário em partes e revise cada uma.' }, { status: 413 })
    const key = process.env.OPENAI_API_KEY
    if (!key) return NextResponse.json({ error: 'Interpretação indisponível: falta configurar OPENAI_API_KEY no servidor. Nada foi alterado.' }, { status: 503 })
    const campos = Array.from(CAMPOS).join(', ')
    const system = [
      'Você extrai dados de prontuários clínicos em português para uma tela de revisão humana. Retorne somente JSON com as chaves sugestoes e trechosNaoClassificados.',
      'Cada sugestão tem campo, valor, evidencia, confianca, e opcionalmente data, dataRetirada e local. campo deve ser um dos seguintes: ' + campos + '.',
      'Reconheça cabeçalhos mesmo com letras separadas por espaços ou pontos, como H D A, H.D.A., A D M I S S Ã O e E X A M E F Í S I C O. Normalize mentalmente esses rótulos antes de classificar. Mapeie HDA/HPMA/história da doença atual para hdaP6; ADMISSÃO/ADMISSÃO CTI/UTI e ADMISSÕES para admissaoRascunhoP6; EXAME FÍSICO/EF para exameFisicoP6; AMP/APP/antecedentes mórbidos pessoais para antecedentes; ALERGIAS para alergias. As abreviações dentro do exame físico (GERAL, NEURO, AC, AP, ABD, GU, EXT) pertencem ao bloco exameFisicoP6; mantenha o bloco completo, sem espalhar ou resumir as partes.',
      'Quando um cabeçalho explícito identificar HDA, admissão ou exame físico, gere uma sugestão para esse campo mesmo se o conteúdo estiver em texto corrido, em maiúsculas, abreviado ou junto da data. Inclua o conteúdo daquela seção até o próximo cabeçalho clínico explícito. Não deixe esses blocos como naoClassificado só por conterem siglas. Uma data escrita após HDA não é data do ictus; só use dataIctus se o texto nomear explicitamente ictus.',
      'Crie uma sugestão separada para cada dado que tenha destino identificável. Preserve literalmente o texto clínico original em HDA, admissões, evolução, exame físico, laboratório, imagem, culturas, prescrição e condutas; não resuma, não corrija e não descarte trechos. Extraia identificação, diagnósticos, datas, alergias, antecedentes, profilaxias, antibióticos, dispositivos, dieta, hidratação, sinais vitais e laboratório corrido no campo outrosLaboratorios quando explicitamente presentes.',
      'Não deduza diagnóstico a partir de medicação, nem status atual/prévio/retirado se o documento não disser isso. Não calcule dose, via, data, escore, Glasgow, SAPS ou conduta. Datas só devem ser normalizadas para AAAA-MM-DD quando o dia, mês e ano forem inequívocos.',
      'Para evidência, copie um trecho curto literal do documento que sustente o valor. Se não conseguir determinar o destino, use campo naoClassificado, valor com o trecho literal e confiança baixa. Preserve contradições como sugestões distintas e sinalize em evidencia. Não invente nem complete informações.',
      'Use confiança alta somente quando valor e destino estiverem explícitos; média quando o destino estiver claro mas o formato exigir interpretação; baixa em qualquer ambiguidade.'
    ].join(' ')
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(90000),
      body: JSON.stringify({
        model: process.env.OPENAI_TEXT_MODEL || process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: 'Interprete este prontuário inteiro. Atribua somente trechos sustentados pelo texto a campos específicos; tudo que ficar ambíguo deve ficar em trechosNaoClassificados.\\n\\n' + texto }
        ],
        max_tokens: 10000
      })
    })
    if (!response.ok) {
      if (response.status === 429) return NextResponse.json({ error: 'O serviço de IA atingiu o limite de uso. Tente novamente mais tarde. Nada foi alterado.' }, { status: 429, headers: { 'Cache-Control': 'no-store' } })
      if (response.status === 401 || response.status === 403) return NextResponse.json({ error: 'A chave de IA foi recusada. Confira OPENAI_API_KEY no ambiente Preview do Vercel. Nada foi alterado.' }, { status: 502 })
      return NextResponse.json({ error: 'O serviço de interpretação respondeu com erro (' + response.status + '). Nada foi alterado.' }, { status: 502 })
    }
    const payload = await response.json()
    const raw = JSON.parse(payload.choices?.[0]?.message?.content || '{}')
    const sugestoes = Array.isArray(raw.sugestoes) ? raw.sugestoes.slice(0, 100).flatMap((item: any, index: number) => {
      if (!item || typeof item !== 'object' || typeof item.valor !== 'string' || !item.valor.trim()) return []
      const campo = CAMPOS.has(item.campo) ? item.campo : 'naoClassificado'
      const data = typeof item.data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.data) ? item.data : ''
      const dataRetirada = typeof item.dataRetirada === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dataRetirada) ? item.dataRetirada : ''
      return [{
        id: 'p6-' + index,
        campo,
        valor: item.valor.slice(0, 10000),
        evidencia: typeof item.evidencia === 'string' ? item.evidencia.slice(0, 700) : '',
        confianca: ['alta','media','baixa'].includes(item.confianca) ? item.confianca : 'baixa',
        ...(data ? { data } : {}),
        ...(dataRetirada ? { dataRetirada } : {}),
        ...(typeof item.local === 'string' ? { local: item.local.slice(0, 180) } : {})
      }]
    }) : []
    const trechosNaoClassificados = Array.isArray(raw.trechosNaoClassificados)
      ? raw.trechosNaoClassificados.slice(0, 20).flatMap((item: unknown) => {
          const value = typeof item === 'string' ? item : item && typeof item === 'object' && typeof (item as any).texto === 'string' ? (item as any).texto : ''
          return value.trim() ? [{ texto: value.slice(0, 4000), evidencia: value.slice(0, 700) }] : []
        })
      : []
    return NextResponse.json({ sugestoes, trechosNaoClassificados }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Falha ao interpretar prontuário P6', error)
    return NextResponse.json({ error: 'Não foi possível interpretar o prontuário. O texto continua no campo e nada foi alterado.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
  }
}
