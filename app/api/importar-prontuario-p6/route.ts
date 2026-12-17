import {comAutorRota} from '@/lib/contexto-profissional-server'
import { NextResponse } from 'next/server'
import { DESTINOS_CLINICOS } from '@/lib/importacao-clinica'
import {trechosSemCobertura} from '@/lib/cobertura-importacao'

export const runtime = 'nodejs'
const CAMPOS = new Set<string>([
  ...DESTINOS_CLINICOS.map(([key])=>key),
  'nomeCompleto','prontuario','sexo','idade','peso','dataNascimento','admissaoHospital','admissaoSetor',
  'diag','diagSecundaria','cid','dataIctus','antecedentes','alergias','procedencia','hdaP6','admissaoRascunhoP6',
  'evolucaoRascunhoP6','exameFisicoP6','gasometriaP6','outrosLaboratorios','exameImagemP6','culturasP6','tevTxt','lamgTxt',
  'atbAtualP6','atbPrevioP6','dispositivoAtivoP6','dispositivoRetiradoP6','dietaVia','dietaTipo',
  'dietaVazao','hidroVia','hidroSol','fc','pa','fr','spo2','temp','glicemiaValor','balanco',
  'prescManualP6','pendOutrasTexto','condutasP6','metasP6','desfechoP6','avaliacaoEspecialistaP6','naoClassificado'
])

const ESPECIALIDADES = [
  [/\b(?:cipe|cip|cirurg(?:ia|ica)\s+pediatrica)\b/, 'Cirurgia Pediátrica'],
  [/\bcirurg(?:ia|ica|ico|iao|a)\s+torac(?:ica|o)?\b/, 'Cirurgia Torácica'],
  [/\b(?:cirurg(?:ia|ica|ico|iao|a)\s+)?vascular\b/, 'Vascular'],
  [/\bcirurg(?:ia|ica|ico|iao|a)\s+geral\b/, 'Cirurgia Geral'],
  [/\bnefro(?:logia|logista|logo)?\b/, 'Nefrologia'],
  [/\bcardio(?:logia|logista|logo)?\b/, 'Cardiologia'],
  [/\bneurocirurg(?:ia|iao|ica|ico)?\b/, 'Neurocirurgia'],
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
  return /\b(?:parecer|avaliacao|interconsultas?|consultoria|acompanhamento|seguimento)\b/.test(normalized) ||
    /\b(?:nefro|cardio|neuro|cipe|cip|cirurg(?:ia|ica)(?:\s+pediatrica)?|infecto|pneumo|uro|nutri|fisio|gastro|hemato|onco|paliativ|endocrino)\b.{0,70}\b(?:cd|conduta|sugiro|recomendo|orientacao)\b/.test(normalized)
}

const SOROLOGIAS_IMPORTACAO: Array<[RegExp,string]> = [
  [/\bhiv(?:\s*1\s*[/+&]?\s*2)?\b/i,'HIV'],
  [/\bhbs?ag\b|\bhepatite\s*b\b/i,'HBsAg'],
  [/\banti[- ]?hbs\b|\bhepatite\s*b\s+anti[- ]?hbs\b/i,'Anti-HBs'],
  [/\banti[- ]?hbc\b|\bhepatite\s*b\s+anti[- ]?hbc\b/i,'Anti-HBc'],
  [/\banti[- ]?hcv\b|\bhepatite\s*c\b/i,'Anti-HCV'],
  [/\bvdrl\b/i,'VDRL'],
  [/\bfta[- ]?abs\b/i,'FTA-ABS'],
  [/\btoxoplasmose\b/i,'Toxoplasmose'],
  [/\bcitomegalov[ií]rus|\bcmv\b/i,'CMV'],
  [/\bchagas\b|\bdoen[cç]a de chagas\b/i,'Chagas']
]
function extrairSorologias(texto:string, existentes:any[]) {
  const saida:any[]=[]
  for(const [padrao,nome] of SOROLOGIAS_IMPORTACAO){
    const ja=existentes.some(item=>item.campo==='outrosLaboratorios'&&new RegExp(padrao.source,'i').test(String(item.valor||'')+' '+String(item.evidencia||'')))
    if(ja)continue
    const re=new RegExp(padrao.source,'ig')
    const m=re.exec(texto)
    if(!m)continue
    const linha=texto.slice(Math.max(0,texto.lastIndexOf('\n',m.index)+1),Math.min(texto.length,texto.indexOf('\n',m.index)<0?texto.length:texto.indexOf('\n',m.index))).trim()
    const contexto=linha||texto.slice(m.index,Math.min(texto.length,m.index+180)).trim()
    const resultado=contexto.match(/(?:reagente|n[aã]o\s+reagente|positivo|negativo|indeterminado|detect[aá]vel|n[aã]o\s+detect[aá]vel|\+|\-)/i)?.[0]||''
    saida.push({id:'sorologia-'+nome.toLowerCase().replace(/[^a-z0-9]+/g,'-'),campo:'outrosLaboratorios',valor:contexto.slice(0,1000),evidencia:contexto.slice(0,700),confianca:resultado?'alta':'media',origem:'detector-sorologia'})
  }
  return saida
}

function completarParecerDoOriginal(texto:string,evidencia:string,valor:string) {
  const linha=evidencia.split(/\r?\n/).map(x=>x.trim()).find(x=>/\b(?:parecer|avaliacao|neuro|vascular|cirurg|cipe|cip|nefro|cardio|infecto|pneumo)\b/i.test(x))
  if(!linha)return valor
  const inicio=texto.indexOf(linha)
  if(inicio<0)return valor
  const restante=texto.slice(inicio)
  const proximo=/\n\s*(?:[-•#]\s*)?(?:HDA|ADMISS[AÃ]O|EVOLU[CÇ][AÃ]O|EXAME\s+F[IÍ]SICO|LABORAT[OÓ]RIO|EXAMES?\s+DE\s+IMAGEM|CONDUTAS?|METAS?|PEND[EÊ]NCIAS?|PARECER|AVALIA[CÇ][AÃ]O|SUPORTE\s+CL[IÍ]NICO|NEFRO|CARDIO|NEURO|CIPE|CIP|CIRURGIA|VASCULAR|INFECTO)\b/i
  const match=proximo.exec(restante.slice(linha.length))
  const bloco=restante.slice(0,match?linha.length+match.index:restante.length).trim()
  const base=textoNormalizado(valor)
  return bloco.length>valor.length&&base.length>15&&textoNormalizado(bloco).includes(base.slice(0,Math.min(60,base.length)))?bloco:valor
}

function textoNormalizado(value:string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ').trim()
}
function textoCompacto(value:string) {
  return textoNormalizado(value).replace(/[^a-z0-9]/g,'')
}
function semMarcadores(line:string) {
  return line.replace(/^[\s>#*•-]+/,'').trim()
}
function extrairAdmissoesExplicitas(texto:string) {
  const admission=/([\r\n>]|^)\s*ADMISS[AÃ]O(?:\s+(?:(?:NA|DA)\s+)?GRANDE\s+SALA|\s+(?:(?:NA|DA)\s+)?SALA\s+VERMELHA|\s+(?:(?:NA|NO|EM)\s+)?(?:UTI|CTI)|\s+HOSPITALAR|\s+NO\s+SETOR|\s+M[EÉ]DICA)?(?:[ \t]*(?:[-–—][ \t]*)?\(?[ \t]*\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?[ \t]*\)?)?[ \t]*:[ \t]*/gim
  const boundary=/(?:^|[\r\n>])\s*(?:H\.?\s*D\.?\s*A\.?|EVOLU[CÇ][AÃ]O(?:\s+[^:\r\n>]{1,45})?|EXAME\s+F[IÍ]SICO|EXAMES?(?:\s+COMPLEMENTARES)?|PROBLEMA\s+ATIVO|METAS?|CONDUTAS?|HD|(?:AMP|APP|ANTECEDENTES)(?:\s*\/\s*COMORBIDADES)?|COMORBIDADES|ALERGIAS|ATB(?:\s+(?:EM\s+USO|ATUAL|PR[EÉ]VIO))?|PROFILAXIAS?|(?:RE)?CONCILIA[CÇ][AÃ]O\s+MEDICAMENTOSA|MEDICA[CÇ][OÕ]ES\s+(?:EM USO|HABITUAIS|DE USO CONT[IÍ]NUO|DOMICILIARES)|MEDICAMENTOS\s+(?:EM USO|HABITUAIS|DE USO CONT[IÍ]NUO|DOMICILIARES)|MUC|INTERCONSULTAS?(?:\s+[^:\r\n>]{1,45})?|PARECER(?:\s+DE\s+ESPECIALISTA)?|AVALIA[CÇ][AÃ]O\s+DE\s+ESPECIALISTAS?)\s*:/gim
  const saida:Array<{valor:string;evidencia:string;inicio:number;fim:number}>=[]
  let match:RegExpExecArray|null
  while((match=admission.exec(texto))){
    let inicio=admission.lastIndex
    while(inicio<texto.length&&/\s/.test(texto[inicio]))inicio++
    boundary.lastIndex=inicio
    const proximo=boundary.exec(texto)
    let fim=proximo?proximo.index:texto.length
    const especialista=/(?:^|[\r\n>])\s*(?:NEFRO(?:LOGIA)?|CARDIO(?:LOGIA)?|NEURO(?:LOGIA)?|CIPE|CIP|CIRURGIA(?:\s+GERAL|\s+TOR[AÁ]CICA|\s+PEDI[AÁ]TRICA)?|INFECTO(?:LOGIA)?|PNEUMO(?:LOGIA)?)\b\s*(?:\(\s*\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}\s*\)|\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4})?\s*:/gim
    especialista.lastIndex=inicio
    const parecer=especialista.exec(texto)
    if(parecer)fim=Math.min(fim,parecer.index)
    while(fim>inicio&&/\s/.test(texto[fim-1]))fim--
    const valor=texto.slice(inicio,fim)
    if(valor.trim().length>=8)saida.push({valor:valor.trim(),evidencia:texto.slice(match.index,Math.min(fim,match.index+700)),inicio,fim})
    if(fim>admission.lastIndex)admission.lastIndex=fim
  }
  return saida
}
const DISPOSITIVOS_IMPORTACAO=[
  {nome:'SVD',padrao:/\bSVD\b|\bsonda\s+vesical(?:\s+de\s+demora)?\b/i},
  {nome:'SNG',padrao:/\bSNG\b|\bsonda\s+nasog[aá]strica\b/i},
  {nome:'SNE',padrao:/\bSNE\b|\bsonda\s+nasoenteral\b/i},
  {nome:'CVC',padrao:/\bCVC\b|\bcateter\s+venoso\s+central\b/i},
  {nome:'PICC',padrao:/\bPICC\b/i},
  {nome:'TOT',padrao:/\bTOT\b|\btubo\s+(?:oro)?traqueal\b/i},
  {nome:'IOT',padrao:/\bIOT\b|\bintuba[cç][aã]o\s+orotraqueal\b/i},
  {nome:'TQT',padrao:/\bTQT\b|\btraqueostomia\b/i},
  {nome:'Dreno',padrao:/\bdreno\b/i},
  {nome:'Acesso venoso',padrao:/\bAVP\b|\bacesso\s+venoso(?:\s+perif[eé]rico)?\b/i},
  {nome:'Cateter arterial',padrao:/\bcateter\s+arterial\b/i},
  {nome:'Port-a-Cath',padrao:/\bport[ -]?a[ -]?cath\b/i},
  {nome:'Shilley',padrao:/\bshilley\b/i},
  {nome:'Permcath',padrao:/\bpermcath\b/i},
  {nome:'DVE',padrao:/\bDVE\b|\bdrenagem\s+ventricular\s+externa\b/i},
  {nome:'Colostomia',padrao:/\bcolostomia\b/i},
  {nome:'Ileostomia',padrao:/\bileostomia\b/i},
  {nome:'Gastrostomia',padrao:/\bgastrostomia\b/i},
  {nome:'Jejunostomia',padrao:/\bjejunostomia\b/i},
  {nome:'Urostomia',padrao:/\burostomia\b/i},
  {nome:'Nefrostomia',padrao:/\bnefrostomia\b/i},
  {nome:'Curativo por pressão negativa',padrao:/\bcurativo\s+(?:a|por)\s+press[aã]o\s+negativa\b/i}
] as const
function contextoDaOcorrencia(texto:string,inicio:number,fim:number) {
  const delimitadores=['\n','\r','.',';','|']
  let esquerda=0,direita=texto.length
  for(const delimitador of delimitadores){
    const pos=texto.lastIndexOf(delimitador,inicio-1)
    if(pos>=0)esquerda=Math.max(esquerda,pos+1)
    const prox=texto.indexOf(delimitador,fim)
    if(prox>=0)direita=Math.min(direita,prox)
  }
  if(direita-esquerda>500){esquerda=Math.max(esquerda,inicio-180);direita=Math.min(direita,fim+220)}
  return texto.slice(esquerda,direita).trim().replace(/\s+/g,' ')
}
function extrairDispositivosAusentes(texto:string,sugestoes:any[]) {
  return DISPOSITIVOS_IMPORTACAO.flatMap((dispositivo,index)=>{
    const expressaoExistente=new RegExp(dispositivo.padrao.source,'i')
    const jaExtraido=sugestoes.some(item=>['dispositivoAtivoP6','dispositivoRetiradoP6'].includes(item.campo)&&expressaoExistente.test(String(item.valor||'')+' '+String(item.evidencia||'')))
    if(jaExtraido)return []
    const expressao=new RegExp(dispositivo.padrao.source,'ig')
    const match=expressao.exec(texto)
    if(!match)return []
    const evidencia=contextoDaOcorrencia(texto,match.index,match.index+match[0].length)
    const contexto=textoNormalizado(evidencia)
    const retirado=/\b(?:retirad[oa]s?|removid[oa]s?|suspendid[oa]s?)\b/.test(contexto)
    const planejado=/\b(?:solicitad[oa]s?|solicitar|passar|programad[oa]s?|indicad[oa]s?|planejad[oa]s?|avaliar|considerar)\b/.test(contexto)
    const ativo=/\b(?:em\s+uso|mantid[oa]s?|instalad[oa]s?|inserid[oa]s?|implantad[oa]s?|posicionad[oa]s?|portando|permanece|presente)\b/.test(contexto)
    const campo=retirado?'dispositivoRetiradoP6':ativo&&!planejado?'dispositivoAtivoP6':'naoClassificado'
    return [{id:'detector-dispositivo-'+index,campo,valor:dispositivo.nome,evidencia:evidencia.slice(0,700),confianca:'baixa',origem:'detector-dispositivo'}]
  })
}

async function POSTAutenticado(request: Request) {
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
  examefisico:'exameFisicoP6', ef:'exameFisicoP6', antecedentespessoais:'antecedentes', antecedentespatologicos:'antecedentes',
  amp:'antecedentes', app:'antecedentes', comorbidade:'antecedentes', comorbidades:'antecedentes',
  ampcomorbidades:'antecedentes', appcomorbidades:'antecedentes', antecedentescomorbidades:'antecedentes',
  parecer:'avaliacaoEspecialistaP6', parecerespecialista:'avaliacaoEspecialistaP6', avaliacao:'avaliacaoEspecialistaP6', avaliacaoespecialista:'avaliacaoEspecialistaP6', consultadeespecialista:'avaliacaoEspecialistaP6', interconsulta:'avaliacaoEspecialistaP6', interconsultas:'avaliacaoEspecialistaP6',
  nefro:'avaliacaoEspecialistaP6', nefrologia:'avaliacaoEspecialistaP6', nefrologista:'avaliacaoEspecialistaP6', cardio:'avaliacaoEspecialistaP6', cardiologia:'avaliacaoEspecialistaP6', neuro:'avaliacaoEspecialistaP6', neurologia:'avaliacaoEspecialistaP6', cipe:'avaliacaoEspecialistaP6', cip:'avaliacaoEspecialistaP6', cirurgiapediatrica:'avaliacaoEspecialistaP6',
  imagem:'exameImagemP6', examesdeimagem:'exameImagemP6', tomografia:'exameImagemP6',
  gasometria:'gasometriaP6', gaso:'gasometriaP6', gasometriaarterial:'gasometriaP6', gasometriavenosa:'gasometriaP6', laboratorio:'outrosLaboratorios', exameslaboratoriais:'outrosLaboratorios', culturas:'culturasP6',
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
      'Faça extração EXAUSTIVA do documento inteiro, do primeiro ao último caractere. Não selecione apenas os primeiros tópicos nem priorize dispositivos e antimicrobianos. Gere uma sugestão separada para cada seção, dado, procedimento, medicamento, dispositivo, exame e parecer explicitamente registrado. Não agrupe itens diferentes em uma só sugestão. Preserve a ordem em que aparecem no texto.',
      'Cada sugestão deve ter campo, valor, evidencia, confianca e, quando aplicável, data, hora, tipoDesfecho, dataRetirada, local e especialidade. campo deve ser um destes: ' + campos + '. evidencia deve ser um trecho literal que permita conferir a origem. Em caso de incerteza, use campo naoClassificado e inclua o trecho em trechosNaoClassificados; nunca omita um trecho só porque não sabe onde colocá-lo.',
      'Leia títulos mesmo quando as letras estiverem separadas por espaços, pontos, acentos ou sinais: H D A, H.D.A., A D M I S S Ã O, E X A M E F Í S I C O, EVOLUÇÃO, EF, AMP, APP, HD, ATB, CD, NEFRO. Normalize mentalmente o cabeçalho, mas preserve no valor o conteúdo clínico original. Um título e seu conteúdo podem estar na mesma linha.',
      'Reconheça também os modelos da enfermaria, PA, UTI 1 e UTI 2: EVOLUÇÃO DO DIA ou EVOLUÇÃO CLÍNICA MÉDICA; DIAGNÓSTICOS ATUAIS; ANTIBIOTICOTERAPIA ATUAL; ANTIMICROBIANOS EM USO; ATB PRÉVIA; MEDICAÇÕES/MEDICAMENTOS EM USO, HABITUAIS, DOMICILIARES, DE USO CONTÍNUO, MUC ou CONCILIAÇÃO/RECONCILIAÇÃO MEDICAMENTOSA (reconciliação quando em seção de histórico habitual; não confundir com prescrição atual); COMPLEMENTARES ou LABORATORIAIS; METAS TERAPÊUTICAS; AVAL NEUROLOGIA e CIR. GERAL. Um plano de considerar alta não significa alta já realizada. Campo não informado não equivale a achado normal. Peso estimado continua estimado e não deve ser inventado.',
      'Mapeie HDA, HPMA e história da doença atual para hdaP6; qualquer cabeçalho ADMISSÃO, incluindo ADMISSÃO GRANDE SALA, ADMISSÃO NA GRANDE SALA, ADMISSÃO SALA VERMELHA, ADMISSÃO CTI/UTI, ADMISSÃO EM UTI (13/11) e ADMISSÃO MÉDICA, para admissaoRascunhoP6. Preserve o bloco inteiro desde o texto após o cabeçalho até o próximo cabeçalho explícito, mesmo quando estiver em parágrafo único ou junto de siglas de dispositivos. Cada EVOLUÇÃO vai para evolucaoRascunhoP6; EXAME FÍSICO/EF para exameFisicoP6; AMP/APP/antecedentes mórbidos pessoais para antecedentes; ALERGIAS para alergias. Se um título aparecer mais de uma vez, gere uma sugestão por bloco, sem fundir nem perder conteúdo.',
      'Preencha procedencia com o serviço ou local de origem quando houver cabeçalho explícito de procedência.',
      'Dentro do exame físico, mantenha juntos e sem resumir os subitens GERAL, NEURO, AC, AP, ABD, GU, EXT, pupilas, Glasgow e demais achados. Não classifique esses subitens como seções independentes.',
      'Extraia cada diagnóstico e CID explícitos e as alergias. Para AMP, APP, COMORBIDADES e AMP/COMORBIDADES, leia todos os itens e preserve a lista no campo antecedentes; SAPS não deve ser inventado. Para laboratório, preserve todos os resultados no campo outrosLaboratorios. Para cada exame de imagem (TC, RX, USG, ultrassom, ressonância), gere uma sugestão separada em exameImagemP6, preservando modalidade, data, achados e conclusão. Para cada cultura, gere uma sugestão separada em culturasP6. Preserve o nome literal do tipo no início do valor: HEMOCULTURA, UROCULTURA, SECREÇÃO TRAQUEAL, LCR ou BACILOSCOPIA, a data e o resultado como escritos. Não agrupe culturas diferentes; resultado pendente não equivale a resultado liberado.',
      'Separe cada gasometria em gasometriaP6 com tipo de amostra, data e valores literais de pH, PCO2, HCO3, PO2 e BE, quando informados. Preserve a unidade e não combine coletas.',
      'Para laboratório e gasometria, extraia somente os resultados atuais do paciente, nunca valores de referência, faixas demográficas ou resultados anteriores. A data deve ser exclusivamente a coleta explícita do exame; liberação, cadastro e emissão não a substituem. Sem coleta, deixe data vazia. Preserve coletas repetidas no mesmo dia, com horário opcional da coleta em hora, quando explícito. Não confunda TFG com ClCr.',
      'No laboratório, reconheça Na+, K+, Ca++, Ca2+, Mg2+, Cl−, PO4−, BIC, HCO3−; glicose, glicemia, GLIC e GC em contexto laboratorial. Preserve EAS/urina 1/urina tipo 1 e seus achados, além de sorologias e resultados textuais sem inventar números. Inclua lactato, albumina, bilirrubinas, DHL/LDH, FA, GGT, amilase e lipase quando presentes.',
      'Para cada parecer, avaliação de especialista ou interconsulta realizada, gere uma sugestão separada em avaliacaoEspecialistaP6. Coloque a especialidade em especialidade e nunca a deixe vazia quando ela estiver no cabeçalho ou no trecho (normalize NEFRO/NEFROLOGIA/NEFROLOGISTA para Nefrologia, CARDIO para Cardiologia, NEURO para Neurologia, CIPE/CIP/CIRURGIA PEDIÁTRICA para Cirurgia Pediátrica, CIRURGIA/CIRÚRGICA para Cirurgia Geral e INFECTO para Infectologia). A data explícita vai em data e o texto completo do parecer em valor. Preserve principalmente o conteúdo após CD/conduta/recomendação.',
      'Procure cateteres, dispositivos e cuidados especiais em todo o texto, inclusive dentro de admissões, evoluções e parágrafos corridos: SVD/sonda vesical de demora, SNG/sonda nasogástrica, SNE/sonda nasoenteral, CVC/cateter venoso central, IOT/TOT/tubo orotraqueal, TQT/cânula de traqueostomia, drenos, PICC, acessos, DVE, cateteres de hemodiálise, ostomias como colostomia e ileostomia, curativo por pressão negativa e feridas/curativos descritos. Gere uma sugestão própria por item, mesmo se vários aparecerem na mesma frase. Estomia é cuidado anatômico, não cateter; preserve seu nome específico. Preserve o nome e o contexto literal em evidencia; separe status ativo de retirado apenas quando o texto disser isso, sem inferir. Informe lateralidade/local e datas explícitos. Para trechos de status ambíguo, use naoClassificado para revisão humana.',
      'Extraia sedoanalgesia e drogas vasoativas: cada medicamento em infusão contínua atual deve gerar sugestão própria em sedativoP6 ou vasoativoP6. Inclua nome, situação, concentração final com unidade, vazão em mL/h e preparo/dose exatamente como escritos no valor. Reconheça fentanil/fentanila, midazolam/dormonid, propofol, dexmedetomidina/precedex, cetamina/ketamina, morfina, noradrenalina/nora/norepinefrina, adrenalina, dobutamina, dopamina, vasopressina, nitroprussiato/nipride e nitroglicerina/tridil. Nunca junte medicamentos diferentes; não atribua a vazão de um medicamento a outro. Texto que só cita uma medicação administrada na admissão, para intubação ou em bolus NÃO confirma infusão atual: preserve em prescManualP6 ou naoClassificado.',
      'Extraia declarações explícitas SEM DVA/SEM SEDAÇÃO e STOP em dvaSituacaoP6/sedacaoSituacaoP6. Preserve datas e horas explícitas. Diferencie indicação futura, uso prévio, medicamento suspenso e uso atual. Não transforme referência histórica em uso atual. Cada sugestão permanece sujeita à revisão humana.',
      'Extraia suporte de oxigênio, interface, fluxo e parâmetros ventilatórios no campo suporteRespiratorioP6; RASS, BPS, Glasgow O/V/M e pupilas em neurologiaP6, preservando o texto inteiro. Não invente componentes de Glasgow a partir do total. Extraia diurese com volume, período e via em diureseP6; evacuação com presença, aspecto e última data em evacuacaoP6; estado geral em estadoGeralP6; hemodiálise explicitamente registrada em hemodialiseP6; TEC e lactato nos campos correspondentes.',
      'Use os campos numéricos específicos fcMin/fcMax, pasMin/padMin/pasMax/padMax, spo2Min/spo2Max e glicemiaMin/glicemiaMax quando houver mínimos e máximos explícitos. Preserve números de FC e PA mesmo sem classificação. Para hidratação, extraia solução e via, hidroVol (volume em 24h), hidroMlH, hidroDoseMl e hidroIntervaloH. Se houver via oral e venosa, use os campos hidroVenosaSol/hidroVenosaVol/hidroVenosaMlH e hidroOralSol/hidroOralDoseMl/hidroOralIntervaloH, sem misturar as vias. Não calcule volumes, concentrações, vazões, doses ou conversões de unidades.',
      'Separe antimicrobianos atuais de prévios somente quando o documento indicar o status. Cada antimicrobiano deve ser uma sugestão própria, com dose, intervalo e datas como escritos. Separe profilaxias TEV e LAMG; dieta, hidratação, vazão, sinais vitais, glicemia, balanço hídrico, prescrição, procedimentos, condutas, metas em metasP6, pendências em pendOutrasTexto e desfecho em desfechoP6 (tipoDesfecho, data, hora e observações) quando houver informação. Se não houver destino adequado, mantenha o trecho integral em naoClassificado.',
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
    const raw = JSON.parse(payload.choices?.[0]?.message?.content || '{}') as {sugestoes?:unknown[];trechosNaoClassificados?:unknown[]}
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
        valor: campo === 'avaliacaoEspecialistaP6' ? completarParecerDoOriginal(texto, evidencia, item.valor) : item.valor,
        evidencia: evidencia.slice(0, 700),
        confianca: ['alta','media','baixa'].includes(item.confianca) ? item.confianca : 'baixa',
        ...(data ? { data } : {}),
        ...(dataRetirada ? { dataRetirada } : {}),
        ...(typeof item.local === 'string' ? { local: item.local.slice(0, 180) } : {}),
        ...(especialidade ? { especialidade: especialidade.slice(0, 100) } : {}),
        ...(typeof item.hora === 'string' && /^\d{2}:\d{2}$/.test(item.hora) ? { hora: item.hora } : {}),
        ...(typeof item.tipoDesfecho === 'string' ? { tipoDesfecho: item.tipoDesfecho.slice(0, 60) } : {}),
        ...(typeof item.origem === 'string' ? { origem: item.origem.slice(0, 60) } : {})
      }]
    }) : []
    const admissoesExplicitas=extrairAdmissoesExplicitas(texto)
    for(let index=0;index<admissoesExplicitas.length;index++){
      const secao=admissoesExplicitas[index]
      const marker=textoCompacto(texto.slice(secao.inicio,Math.min(secao.fim,secao.inicio+140)))
      const titulo=textoCompacto(semMarcadores(secao.evidencia.split(':')[0]))
      const existing=sugestoes.findIndex(item=>{
        const fonte=textoCompacto(String(item.evidencia||'')+' '+String(item.valor||''))
        return fonte.includes(titulo)||(marker.length>32&&fonte.includes(marker))
      })
      const sugestao={id:'admissao-explicita-'+index,campo:'admissaoRascunhoP6',valor:secao.valor,evidencia:secao.evidencia.slice(0,700),confianca:'alta',origem:'detector-cabecalho-explicito'}
      if(existing>=0)sugestoes[existing]={...sugestoes[existing],...sugestao}
      else if(sugestoes.length<200)sugestoes.push(sugestao)
    }
    for(const item of extrairDispositivosAusentes(texto,sugestoes)){
      if(sugestoes.length<200)sugestoes.push(item)
    }
    const trechosNaoClassificados = Array.isArray(raw.trechosNaoClassificados)
      ? raw.trechosNaoClassificados.slice(0, 100).flatMap((item: unknown) => {
          const value = typeof item === 'string' ? item : item && typeof item === 'object' && typeof (item as any).texto === 'string' ? (item as any).texto : ''
          return value.trim() ? [{ texto: value.slice(0, 6000), evidencia: value.slice(0, 700) }] : []
        }).filter(item=>!admissoesExplicitas.some(secao=>{
          const secaoCompacta=textoCompacto(secao.valor.slice(0,120))
          const itemCompacto=textoCompacto(item.texto)
          return secaoCompacta.length>40&&(itemCompacto.includes(secaoCompacta)||(itemCompacto.length>50&&secaoCompacta.includes(itemCompacto.slice(0,80))))
        }))
      : []
    for(const trecho of trechosSemCobertura(texto,[...sugestoes,...trechosNaoClassificados.map(item=>({valor:item.texto,evidencia:item.evidencia}))]))trechosNaoClassificados.push({texto:trecho,evidencia:trecho})
    return NextResponse.json({ sugestoes, trechosNaoClassificados }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Falha ao interpretar prontuário P6', error)
    return NextResponse.json({ error: 'Não foi possível interpretar o prontuário. O texto continua no campo e nada foi alterado.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
  }
}



export const POST=comAutorRota(POSTAutenticado)
