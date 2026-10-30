import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
const CAMPOS = new Set([
  'nomeCompleto','prontuario','sexo','idade','peso','dataNascimento','admissaoHospital','admissaoSetor',
  'diag','diagSecundaria','cid','dataIctus','antecedentes','alergias','hdaP6','admissaoRascunhoP6',
  'evolucaoRascunhoP6','exameFisicoP6','outrosLaboratorios','exameImagemP6','culturasP6','tevTxt','lamgTxt',
  'atbAtualP6','atbPrevioP6','dispositivoAtivoP6','dispositivoRetiradoP6','dietaVia','dietaTipo',
  'dietaVazao','hidroVia','hidroSol','fc','pa','fr','spo2','temp','glicemiaValor','balanco',
  'prescManualP6','pendOutrasTexto','condutasP6','metasP6','desfechoP6','avaliacaoEspecialistaP6','naoClassificado'
])

const ESPECIALIDADES = [
  [/\bcirurg(?:ia|ica|ico|iao|a)\s+torac(?:ica|o)?\b/, 'Cirurgia Torácica'],
  [/\bcirurg(?:ia|ica|ico|iao|a)\s+geral\b/, 'Cirurgia Geral'],
  [/\bnefro(?:logia|logista|logo)?\b/, 'Nefrologia'],
  [/\bcardio(?:logia|logista|logo)?\b/, 'Cardiologia'],
  [/\bneuro(?:logia|logista|logo)?\b/, 'Neurologia'],
  [/\bcirurg(?:ia|ica|ico|iao|a)\b/, 'Cirurgia Geral'],
  [/\binfecto(?:logia|logista|logo)?\b/, 'Infectologia'],
  [/\bpneumo(?:logia|logista|logo)?\b/, 'Pneumologia'],
  [/\buro(?:logia|logista|logo)?\b/, 'Urologia'],
  [/\bnutri(?:cao|cionista)?\b/, 'Nutrição'],
  [/\bfisio(?:terapia|terapeuta)?\b/, 'Fisioterapia'],
  [/\bgastro(?:enterologia|enterologista)?\b/, 'Gastroenterologia'],
  [/\bhemato(?:logia|logista)?\b/, 'Hematologia'],
  [/\bonco(?:logia|logista)?\b/, 'Oncologia'],
  [/\bpaliativ(?:ista|a|o|idade)?\b/, 'Medicina Paliativa'],
  [/\bendocrino(?:logia|logista)?\b/, 'Endocrinologia']
] as const
function resolveEspecialidade(...values: unknown[]) {
  const explicit = typeof values[0] === 'string' ? values[0].trim() : ''
  const detect = (text: string) => {
    const normalized = text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
    return ESPECIALIDADES.find(([pattern]) => pattern.test(normalized))?.[1] || ''
  }
  return detect(explicit) || detect(values.slice(1).filter((value): value is string => typeof value === 'string').join(' ')) || explicit
}
function pareceParecerEspecialista(value: string) {
  const normalized = value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
  return /\b(?:parecer|avaliacao|interconsulta|consultoria|acompanhamento|seguimento)\b/.test(normalized) ||
    /\b(?:nefro|cardio|neuro|cirurg(?:ia|ica)|infecto|pneumo|uro|nutri|fisio|gastro|hemato|onco|paliativ|endocrino)\b.{0,70}\b(?:cd|conduta|sugiro|recomendo|orientacao)\b/.test(normalized)
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const texto = typeof body.texto === 'string' ? body.texto.trim() : ''
    if (!texto) return NextResponse.json({ error: 'Cole o texto do prontuário antes de interpretar.' }, { status: 400 })
    if (texto.length > 100000) return NextResponse.json({ error: 'O texto excede 100.000 caracteres. Divida o prontuário em partes e revise cada uma.' }, { status: 413 })
    const key = process.env.OPENAI_API_KEY
    if (!key) return NextResponse.json({ error: 'Interpretação indisponível: falta configurar OPENAI_API_KEY no servidor. Nada foi alterado.' }, { status: 503 })
    const FIELD_ALIASES: Record<string,string> = {
  hda:'hdaP6', hpma:'hdaP6', historiadoencaatual:'hdaP6',
  admissao:'admissaoRascunhoP6', admissoes:'admissaoRascunhoP6', admissaocti:'admissaoRascunhoP6', admissaouti:'admissaoRascunhoP6',
  evolucao:'evolucaoRascunhoP6', evolucoes:'evolucaoRascunhoP6', evolucaoclinica:'evolucaoRascunhoP6',
  examefisico:'exameFisicoP6', ef:'exameFisicoP6', antecedentespessoais:'antecedentes', amp:'antecedentes', app:'antecedentes',
  parecer:'avaliacaoEspecialistaP6', parecerespecialista:'avaliacaoEspecialistaP6', avaliacao:'avaliacaoEspecialistaP6', avaliacaoespecialista:'avaliacaoEspecialistaP6', consultadeespecialista:'avaliacaoEspecialistaP6', interconsulta:'avaliacaoEspecialistaP6',
  nefro:'avaliacaoEspecialistaP6', nefrologia:'avaliacaoEspecialistaP6', nefrologista:'avaliacaoEspecialistaP6', cardio:'avaliacaoEspecialistaP6', cardiologia:'avaliacaoEspecialistaP6', neuro:'avaliacaoEspecialistaP6', neurologia:'avaliacaoEspecialistaP6',
  imagem:'exameImagemP6', examesdeimagem:'exameImagemP6', tomografia:'exameImagemP6',
  laboratorio:'outrosLaboratorios', exameslaboratoriais:'outrosLaboratorios', culturas:'culturasP6',
  antibioticoprevio:'atbPrevioP6', antibioticosprevios:'atbPrevioP6', antibioticoatual:'atbAtualP6', antibioticosatuais:'atbAtualP6',
  prescricao:'prescManualP6', metas:'metasP6', objetivo:'metasP6', objetivos:'metasP6',
  desfecho:'desfechoP6', alta:'desfechoP6'
}
function resolveCampo(value: unknown) {
  if (typeof value !== 'string') return 'naoClassificado'
  if (CAMPOS.has(value)) return value
  const key = value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]/g,'')
  return FIELD_ALIASES[key] || 'naoClassificado'
}
const campos = Array.from(CAMPOS).join(', ')
    const system = [
      'Você extrai informações de prontuários em português para uma tela de revisão humana. Retorne somente JSON válido com as chaves sugestoes e trechosNaoClassificados.',
      'Faça extração EXAUSTIVA do documento inteiro, do primeiro ao último caractere. Não selecione apenas os primeiros tópicos nem priorize dispositivos e antibióticos. Gere uma sugestão separada para cada seção, dado, procedimento, medicamento, dispositivo, exame e parecer explicitamente registrado. Não agrupe itens diferentes em uma só sugestão. Preserve a ordem em que aparecem no texto.',
      'Cada sugestão deve ter campo, valor, evidencia, confianca e, quando aplicável, data, hora, tipoDesfecho, dataRetirada, local e especialidade. campo deve ser um destes: ' + campos + '. evidencia deve ser um trecho literal que permita conferir a origem. Em caso de incerteza, use campo naoClassificado e inclua o trecho em trechosNaoClassificados; nunca omita um trecho só porque não sabe onde colocá-lo.',
      'Leia títulos mesmo quando as letras estiverem separadas por espaços, pontos, acentos ou sinais: H D A, H.D.A., A D M I S S Ã O, E X A M E F Í S I C O, EVOLUÇÃO, EF, AMP, APP, HD, ATB, CD, NEFRO. Normalize mentalmente o cabeçalho, mas preserve no valor o conteúdo clínico original. Um título e seu conteúdo podem estar na mesma linha.',
      'Mapeie HDA, HPMA e história da doença atual para hdaP6; ADMISSÃO, ADMISSÃO CTI/UTI e cada ADMISSÃO para admissaoRascunhoP6; cada EVOLUÇÃO para evolucaoRascunhoP6; EXAME FÍSICO/EF para exameFisicoP6; AMP/APP/antecedentes mórbidos pessoais para antecedentes; ALERGIAS para alergias. Se um mesmo título aparecer em mais de uma data, crie uma sugestão para cada bloco, sem apagar nem fundir blocos.',
      'Dentro do exame físico, mantenha juntos e sem resumir os subitens GERAL, NEURO, AC, AP, ABD, GU, EXT, pupilas, Glasgow e demais achados. Não classifique esses subitens como seções independentes.',
      'Extraia cada diagnóstico e CID explícitos; antecedentes e alergias; SAPS não deve ser inventado. Para laboratório, preserve todos os resultados no campo outrosLaboratorios. Para cada exame de imagem (TC, RX, USG, ultrassom, ressonância), gere uma sugestão separada em exameImagemP6, preservando modalidade, data, achados e conclusão. Para cada cultura, gere uma sugestão separada em culturasP6.',
      'Para cada parecer/avaliação de especialista, gere uma sugestão separada em avaliacaoEspecialistaP6. Coloque a especialidade em especialidade e nunca a deixe vazia quando ela estiver no cabeçalho ou no trecho (normalize NEFRO/NEFROLOGIA/NEFROLOGISTA para Nefrologia, CARDIO para Cardiologia, NEURO para Neurologia, CIRURGIA/CIRÚRGICA para Cirurgia Geral e INFECTO para Infectologia). A data explícita vai em data e o texto completo do parecer em valor. Preserve principalmente o conteúdo após CD/conduta/recomendação.',
      'Para cada dispositivo ou cateter, gere uma sugestão separada: CVC, SVD, SNG/SNE, IOT/TOT, traqueostomia, dreno, acesso, cateter e outros. Informe lateralidade/local em local e data de inserção/uso em data quando estiverem explícitos. Registre retiradas como dispositivoRetiradoP6 e use dataRetirada; não transforme um dispositivo em vários e não funda drenos distintos. Preserve D/E, direito/esquerdo e número se estiverem no texto.',
      'Separe antibióticos atuais de prévios somente quando o documento indicar o status. Cada antibiótico deve ser uma sugestão própria, com dose, intervalo e datas como escritos. Separe profilaxias TEV e LAMG; dieta, hidratação, vazão, sinais vitais, glicemia, balanço hídrico, prescrição, procedimentos, condutas, metas em metasP6, pendências em pendOutrasTexto e desfecho em desfechoP6 (tipoDesfecho, data, hora e observações) quando houver informação. Se não houver destino adequado, mantenha o trecho integral em naoClassificado.',
      'Preserve literalmente HDA, admissões, evoluções, exame físico, pareceres, laboratório, imagem, culturas, prescrição e condutas. Não resuma, corrija, complete nem invente. Não deduza diagnóstico a partir de medicação nem o status atual/prévio/retirado. Não calcule dose, via, data, escore, Glasgow, SAPS ou conduta.',
      'Normalize uma data para AAAA-MM-DD apenas quando dia, mês e ano forem inequívocos; ano de dois dígitos deve permanecer no texto de valor e só deve virar data se o contexto tornar o século inequívoco. Não confunda data de evolução com data do ictus.',
      'Antes de responder, confira o documento de novo: todos os blocos com cabeçalho e todos os itens nomeados precisam estar em sugestoes; todo trecho clínico restante precisa constar em trechosNaoClassificados. Não devolva só uma amostra. Use confiança alta apenas quando valor e destino estiverem explícitos; média se a interpretação do formato for necessária; baixa quando houver ambiguidade.'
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
          { role: 'user', content: 'Interprete o prontuário inteiro e retorne todas as sugestões, na ordem do texto. Não aplique nem resuma: a pessoa vai revisar cada sugestão antes de preencher. Inclua em trechosNaoClassificados qualquer trecho clínico que não tenha destino claro.\n\nINÍCIO DO PRONTUÁRIO\n' + texto + '\nFIM DO PRONTUÁRIO' }
        ],
        max_tokens: 16000
      })
    })
    if (!response.ok) {
      if (response.status === 429) return NextResponse.json({ error: 'O serviço de IA atingiu o limite de uso. Tente novamente mais tarde. Nada foi alterado.' }, { status: 429, headers: { 'Cache-Control': 'no-store' } })
      if (response.status === 401 || response.status === 403) return NextResponse.json({ error: 'A chave de IA foi recusada. Confira OPENAI_API_KEY no ambiente Preview do Vercel. Nada foi alterado.' }, { status: 502 })
      return NextResponse.json({ error: 'O serviço de interpretação respondeu com erro (' + response.status + '). Nada foi alterado.' }, { status: 502 })
    }
    const payload = await response.json()
    if (payload.choices?.[0]?.finish_reason === 'length') return NextResponse.json({ error: 'A resposta ficou longa demais para interpretar o prontuário inteiro de uma vez. Divida o texto em partes menores; o texto continua no campo e nada foi alterado.' }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
    const raw = JSON.parse(payload.choices?.[0]?.message?.content || '{}')
    const sugestoes = Array.isArray(raw.sugestoes) ? raw.sugestoes.slice(0, 200).flatMap((item: any, index: number) => {
      if (!item || typeof item !== 'object' || typeof item.valor !== 'string' || !item.valor.trim()) return []
      const campoOriginal = resolveCampo(item.campo)
      const especialidade = resolveEspecialidade(item.especialidade, item.evidencia, item.valor)
      const evidencia = typeof item.evidencia === 'string' ? item.evidencia : ''
      const parecerText = evidencia + ' ' + item.valor
      const campo = campoOriginal === 'naoClassificado' && especialidade && pareceParecerEspecialista(parecerText) ? 'avaliacaoEspecialistaP6' : campoOriginal
      const data = typeof item.data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.data) ? item.data : ''
      const dataRetirada = typeof item.dataRetirada === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dataRetirada) ? item.dataRetirada : ''
      return [{
        id: 'p6-' + index,
        campo,
        valor: item.valor.slice(0, 10000),
        evidencia: evidencia.slice(0, 700),
        confianca: ['alta','media','baixa'].includes(item.confianca) ? item.confianca : 'baixa',
        ...(data ? { data } : {}),
        ...(dataRetirada ? { dataRetirada } : {}),
        ...(typeof item.local === 'string' ? { local: item.local.slice(0, 180) } : {}),
        ...(especialidade ? { especialidade: especialidade.slice(0, 100) } : {}),
        ...(typeof item.hora === 'string' && /^\d{2}:\d{2}$/.test(item.hora) ? { hora: item.hora } : {}),
        ...(typeof item.tipoDesfecho === 'string' ? { tipoDesfecho: item.tipoDesfecho.slice(0, 60) } : {})
      }]
    }) : []
    const trechosNaoClassificados = Array.isArray(raw.trechosNaoClassificados)
      ? raw.trechosNaoClassificados.slice(0, 100).flatMap((item: unknown) => {
          const value = typeof item === 'string' ? item : item && typeof item === 'object' && typeof (item as any).texto === 'string' ? (item as any).texto : ''
          return value.trim() ? [{ texto: value.slice(0, 6000), evidencia: value.slice(0, 700) }] : []
        })
      : []
    return NextResponse.json({ sugestoes, trechosNaoClassificados }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Falha ao interpretar prontuário P6', error)
    return NextResponse.json({ error: 'Não foi possível interpretar o prontuário. O texto continua no campo e nada foi alterado.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
  }
}
