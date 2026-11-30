import {lerPrescricaoHospitalarColada} from './prescricao-hospitalar-colada'
import { normalizarColagemClinica } from './normalizar-colagem-clinica'
import { lerGasometria, separarGasometrias } from './gasometria'
import { lerCadastroLocal } from './cadastro-local'
import { parseLabText, separarLaboratoriosPorData, type LabSnapshot } from './lab-history'
import { separarLaudosImagem } from './importar-hda-admissoes'
import { separarTiposCulturaImportada } from './culturas-importacao'
import {lerCelulasPlanilha,type CelulaPlanilha} from './celulas-planilha'
import {lerPrescricaoTexto} from './importar-prescricao-texto'
import {reconhecerOrdemBundle} from './importacao-bundle-prescricao'
import {somenteNomeAntibioticoP6,antibioticoNoInicioP6} from './antibioticos-alias-p6'
import {normalizarNomeDispositivoP6} from './nomes-dispositivos-p6'
import {lerInicioAntibioticoP6} from './data-antibiotico-p6'

export type TrechoRapido = {
  destino: string
  valor: string
  evidencia: string
  inicio: number
  fim: number
  data?: string
  local?: string
  especialidade?: string
  tipoImagem?: string
  origem?: string
}

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim()
const titulos: Record<string, string> = {
  'evolucao do dia':'evolucaoRascunhoP6', 'evolucao clinica medica':'evolucaoRascunhoP6',
  'diagnosticos atuais':'diagnosticos', 'antibioticoterapia atual':'atbAtualP6', 'antibiotico atual':'atbAtualP6',
  'antimicrobianos em uso':'atbAtualP6', 'antimicrobianos atuais':'atbAtualP6', 'atb previa':'atbPrevioP6',
  'antibioticoterapia previa':'atbPrevioP6', 'antimicrobianos previos':'atbPrevioP6',
  'medicacoes habituais':'reconciliacaoMedicamentosa', 'medicacoes de uso continuo':'reconciliacaoMedicamentosa',
  'medicacoes em uso':'reconciliacaoMedicamentosa', 'medicamentos em uso':'reconciliacaoMedicamentosa',
  'medicamentos habituais':'reconciliacaoMedicamentosa', 'medicamentos de uso continuo':'reconciliacaoMedicamentosa',
  'medicacoes uso continuo':'reconciliacaoMedicamentosa', 'medicamentos uso continuo':'reconciliacaoMedicamentosa',
  'medicacao em uso':'reconciliacaoMedicamentosa', 'medicacao de uso continuo':'reconciliacaoMedicamentosa',
  'medicacoes domiciliares':'reconciliacaoMedicamentosa', 'medicamentos domiciliares':'reconciliacaoMedicamentosa',
  'medicacoes de uso habitual':'reconciliacaoMedicamentosa', 'medicamentos de uso habitual':'reconciliacaoMedicamentosa',
  'uso continuo':'reconciliacaoMedicamentosa', 'm.u.c':'reconciliacaoMedicamentosa',
  'metas terapeuticas':'metasP6', 'avaliacoes de especialidades':'especialistas', 'avaliacao especialidades':'especialistas',
  'avaliacao de especialidades':'especialistas', 'exames e avaliacoes especializadas':'especialistas',
  complementares:'laboratorio', laboratoriais:'laboratorio', 'laboratorio admissional':'laboratorio',
  'exames imagem':'imagens', alergia:'alergias', 'peso estimado':'peso',
  'data da internacao':'admissaoHospital', 'adm psm':'admissaoHospital', 'adm sala vermelha':'admissaoSetor',
  'motivo da internacao (qp)':'hdaP6', 'motivo da internacao':'hdaP6', d:'diag',
  'plano de alta':'condutasP6', alta:'condutasP6',
  reg:'prontuario', id:'idade', 'ent hosp':'admissaoHospital', 'ent cti':'admissaoSetor', procd:'procedencia', muc:'reconciliacaoMedicamentosa', 'hda/admissao':'hdaAdmissao', 'antibioticos atuais':'atbAtualP6', 'antibioticos previos':'atbPrevioP6', 'avaliacao especializada':'especialistas', 'outros exames':'imagens', mae:'semDestino', sus:'semDestino', leito:'semDestino', 'condicao clinica':'condicaoClinica', hi:'outrosLaboratorios', hb:'outrosLaboratorios',
  'identificacao':'identificacao', 'dados do paciente':'identificacao', paciente:'nomeCompleto',
  nome:'nomeCompleto', 'nome completo':'nomeCompleto', 'nome do paciente':'nomeCompleto',
  dn:'dataNascimento', 'd.n':'dataNascimento', nasc:'dataNascimento', nascimento:'dataNascimento', 'data de nascimento':'dataNascimento',
  dhi:'admissaoHospital', dih:'admissaoHospital',
  diu:'admissaoSetor', 'di uti':'admissaoSetor', 'di/uti':'admissaoSetor', 'di em uti':'admissaoSetor',
  'di na uti':'admissaoSetor', 'di em cti':'admissaoSetor', 'di no cti':'admissaoSetor',
  'data de internacao na uti':'admissaoSetor', 'data de admissao na uti':'admissaoSetor',
  'data de internacao hospitalar':'admissaoHospital', 'data de admissao hospitalar':'admissaoHospital',
  prontuario:'prontuario', registro:'prontuario', idade:'idade', sexo:'sexo', peso:'peso',
  hd:'diag', 'h.d':'diag', diagnostico:'diag', diagnosticos:'diagnosticos', 'hipoteses diagnosticas':'diagnosticos', 'diagnostico principal':'diag', 'hipotese diagnostica':'diag', cid:'cid',
  hda:'hdaP6', 'h.d.a':'hdaP6', 'historia da doenca atual':'hdaP6', antecedentes:'antecedentes', 'antecedentes pessoais':'antecedentes', amp:'antecedentes', app:'antecedentes', alergias:'alergias',
  admissao:'admissao', admissoes:'grupo-admissao', 'admissao hospitalar':'admissao', 'admissao no setor':'admissao',
  sv:'admissao', sa:'admissao', uti:'admissao', 'uti adulto':'admissao', cti:'admissao', 'sala vermelha':'admissao', 'sala amarela':'admissao',
  enfermaria:'admissao', ps:'admissao', 'pronto-socorro':'admissao', 'pronto socorro':'admissao',
  f:'exameFisicoP6', ef:'exameFisicoP6', 'e.f':'exameFisicoP6', 'exame fisico':'exameFisicoP6',
  cd:'condutasP6', 'c.d':'condutasP6', conduta:'condutasP6', condutas:'condutasP6', 'plano terapeutico':'condutasP6',
  evolucao:'evolucaoRascunhoP6', 'evolucao clinica':'evolucaoRascunhoP6', 'evolucao medica':'evolucaoRascunhoP6', 'evolucao diaria':'evolucaoRascunhoP6',
  'evolucao sala vermelha':'evolucaoRascunhoP6', 'evolucao da sala vermelha':'evolucaoRascunhoP6',
  atb:'atbAtualP6', 'atb em uso':'atbAtualP6', 'atb atual':'atbAtualP6', 'atb previo':'atbPrevioP6', 'atb previos':'atbPrevioP6', 'atbs previos':'atbPrevioP6',
  dispositivos:'grupo-dispositivos', 'dispositivos em uso':'grupo-dispositivos',
  exames:'semDestino', 'exames complementares':'semDestino', procedencia:'procedencia',
  'reconciliacao medicamentosa':'reconciliacaoMedicamentosa',
  'conciliacao medicamentosa':'reconciliacaoMedicamentosa',
  'problema ativo':'problemasAtivosP6', 'problemas ativos':'problemasAtivosP6',
  lab:'laboratorio', labs:'laboratorio', laboratorio:'laboratorio', laboratorios:'laboratorio', 'exames laboratoriais':'laboratorio',
  gaso:'gasometriaP6', gasometria:'gasometriaP6', 'gasometria arterial':'gasometriaP6', 'gasometria venosa':'gasometriaP6', 'gasometria capilar':'gasometriaP6',
  imagem:'imagens', imagens:'imagens', 'exame de imagem':'imagens', 'exames de imagem':'imagens',
  avaliacao:'especialistas', avaliacoes:'especialistas', parecer:'especialistas', pareceres:'especialistas',
  especialidades:'especialistas', especialistas:'especialistas', 'avaliacoes de especialistas':'especialistas',
  interconsulta:'especialistas', interconsultas:'especialistas',
  'avaliacao de especialistas':'especialistas', 'avaliacao de especialistas / interconsultas':'especialistas',
  'avaliacao de especialista':'especialistas', 'pareceres de especialistas':'especialistas', 'parecer de especialista':'especialistas',
  meta:'metasP6', metas:'metasP6', objetivo:'metasP6', objetivos:'metasP6', 'plano de cuidado':'metasP6',
  pendencia:'pendenciasP6', pendencias:'pendenciasP6', 'pendencias do plantao':'pendenciasP6',
  dieta:'dietaVia', 'via da dieta':'dietaVia', 'tipo de dieta':'dietaTipo', 'vazao da dieta':'dietaVazao',
  profilaxias:'profilaxias', profilaxia:'profilaxias', tev:'tevTxt', 'profilaxia tev':'tevTxt', 'profilaxia de tev':'tevTxt',
  lamg:'lamgTxt', 'profilaxia lamg':'lamgTxt', 'profilaxia de lamg':'lamgTxt',
  culturas:'grupo-culturas', cultura:'grupo-culturas',
  sedacao:'grupo-sedacao', sedoanalgesia:'grupo-sedacao',
  'suporte respiratorio':'suporteRespiratorioP6', 'suporte ventilatorio':'suporteRespiratorioP6',
  dva:'drogasVasoativas', 'drogas vasoativas':'drogasVasoativas', 'droga vasoativa':'drogasVasoativas', 'vasoativos':'drogasVasoativas',
  prescricao:'semDestino', 'prescricao medica':'semDestino', 'prescricao atual':'semDestino', prescricoes:'semDestino', medicacoes:'semDestino',
}
const especialidades: Record<string, string> = {
  nefro:'Nefrologia', nefrologia:'Nefrologia', nefrologista:'Nefrologia',
  cardio:'Cardiologia', cardiologia:'Cardiologia', cardiologista:'Cardiologia',
  neuro:'Neurologia', neurologia:'Neurologia', neurologista:'Neurologia', neurocirurgia:'Neurocirurgia',
  infecto:'Infectologia', infectologia:'Infectologia', infectologista:'Infectologia',
  pneumo:'Pneumologia', pneumologia:'Pneumologia', cirurgia:'Cirurgia Geral', 'cirurgia geral':'Cirurgia Geral',
  cirurgica:'Cirurgia Geral', cirugica:'Cirurgia Geral',
  cipe:'Cirurgia Pediátrica', cip:'Cirurgia Pediátrica', 'cirurgia pediatrica':'Cirurgia Pediátrica', 'cirurgica pediatrica':'Cirurgia Pediátrica',
  vascular:'Vascular', 'cirurgia vascular':'Vascular', 'cirurgia toracica':'Cirurgia Torácica',
  uro:'Urologia', urologia:'Urologia', ortopedia:'Ortopedia', hematologia:'Hematologia', oncologia:'Oncologia',
  gastroenterologia:'Gastroenterologia', endocrinologia:'Endocrinologia', psiquiatria:'Psiquiatria',
  nutricao:'Nutrição', fisioterapia:'Fisioterapia', fonoaudiologia:'Fonoaudiologia', 'cuidados paliativos':'Cuidados Paliativos', 'cir geral':'Cirurgia Geral',
  dermatologia:'Dermatologia', oftalmologia:'Oftalmologia', otorrinolaringologia:'Otorrinolaringologia',
  reumatologia:'Reumatologia', geriatria:'Geriatria', hepatologia:'Hepatologia',
}
const modalidades = /^(?:angio[- ]?(?:tc|rm)|angiotomografia|tc|tomografia|rx|raio[- ]?x|radiografia|rm|ressonancia|usg|ultrassom|ultrassonografia|ecocardiograma|ecott|ecote|doppler|pet[- ]?ct|cintilografia)(?:\s|$)/
const dataCabecalho = /(?:[\[(]\s*)?(\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?)(?:\s*[\])])?(?=$|[\t :：–—>→-])/
const prefixo = /^(?:[ \t]*(?:[#>*•·‹«»→⇒↳➜▪–—<"'“”-]|\d+[.)](?=[ \t])))*[ \t]*/u
const separador = /^[ \t]*(?:[:：=→⇒>]|[-–—]+(?=[ \t]|$))[ \t]*/
const datasIdentidade = new Set(['dataNascimento','admissaoHospital','admissaoSetor'])
const identidade = new Set([...datasIdentidade,'nomeCompleto','prontuario','sexo','idade','peso','diag','cid'])
const inlineIdentidade = /(?:[ \t|;]+|[ \t]*\/\/[ \t]*)(?=(?:D\.?N\.?|(?:DIH|DHI)(?:[ \t]*\/[ \t]*[a-z0-9-]+)?|DIU|DI(?:\s+|\s*\/\s*)(?:(?:EM|NA|NO)\s+)?(?:UTI|CTI)|data de (?:interna[cç][aã]o|admiss[aã]o) na uti|nasc(?:imento)?\.?|data de nascimento|prontu[aá]rio|registro|sexo|idade|peso|nome(?: completo)?(?: do paciente)?|paciente|HD|diagn[oó]stico)[ \t]*[:：=])/i
const inlineProfilaxia = /[;|]+\s*(?=(?:TEV|LAMG)\s*[:：=–—-])/i
const recebemData = new Set(['admissao','laboratorio','gasometriaP6','imagens','imagem','parecer','exameFisicoP6','culturasP6','grupo-culturas','especialistas'])
const titulosEspacados = new Map(Object.keys(titulos).map(titulo=>[titulo.replace(/\s+/g,''),titulo]))
const setorComData = /^(CTI|UTI(?: ADULTO)?|SV|SA|SALA VERMELHA|SALA AMARELA|ENFERMARIA)\s*[:–—-]?\s*\(?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?)\s*\)?(?:\s+(\d{1,2}:\d{2})(?:\s*(?:h|horas?))?)?\s*(?::|[-–—]|$)\s*([\s\S]*)$/i

function dataISO(texto: string, ano: number) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto)
  const br = /^(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?$/.exec(texto)
  if (!iso && !br) return ''
  const breve = Number(br?.[3] || ano)
  const year = iso ? +iso[1] : breve < 100 ? (breve >= 50 ? 1900 : 2000) + breve : breve
  const month = iso ? +iso[2] : +br![2]
  const day = iso ? +iso[3] : +br![1]
  const d = new Date(Date.UTC(year,month-1,day))
  return d.getUTCFullYear()===year && d.getUTCMonth()===month-1 && d.getUTCDate()===day ? d.toISOString().slice(0,10) : ''
}

function reconhecerTitulo(titulo: string): { destino: string; detalhe?: string } | null {
  const normalizado = norm(titulo.replace(/[.#\s]+$/,''))
  const chave = /^(?:[a-z] )+[a-z]$/.test(normalizado)?titulosEspacados.get(normalizado.replaceAll(' ',''))||normalizado:normalizado
  if (Object.hasOwn(titulos,chave)) return { destino:titulos[chave] }
  if (/^(?:comorbidades?|(?:a\.?m\.?p|a\.?p\.?p|antecedentes(?: (?:pessoais|patologicos))?)(?:\s*(?:[\/|]+|e|\()\s*comorbidades?\)?)?)$/.test(chave)) {
    return {destino:'antecedentes'}
  }
  if (/^(?:dih|dhi)\s*\/\s*[a-z][a-z0-9-]*$/.test(chave)) return {destino:'admissaoHospital'}
  if (/^evolucao(?: medica)?\s+(?:diurn[oa]|noturn[oa])$/.test(chave)) return {destino:'evolucaoRascunhoP6'}
  const especialidade = chave.replace(/\./g,'').replace(/^(?:aval|avaliacao|parecer|especialidade|especialista|interconsultas?)(?:\s+(?:de|da|do|com|para|a))?\s+/,'')
  if (Object.hasOwn(especialidades,especialidade)) return { destino:'parecer', detalhe:especialidades[especialidade] }
  if (separarTiposCulturaImportada(titulo).length) return {destino:'culturasP6'}
  if (/^admissao\s+(?:(?:na|no|em)\s+)?(?:sv|sa|uti(?: adulto)?|cti|ps|pronto[ -]socorro|enfermaria|grande sala|sala (?:vermelha|amarela))$/.test(chave)) return {destino:'admissao'}
  if (modalidades.test(chave) && titulo.length<=90 && !/[.;?!]$/.test(titulo) && !/\b(?:evidenciou|mostrou|demonstrou|com achados|sem alteracoes|apresenta|sugere)\b/.test(chave)) return {destino:'imagem',detalhe:titulo.trim()}
  return null
}

function lerCabecalho(linha: string, ano: number) {
  const simples = linha.replace(prefixo,'').replace(/^nota\s*:\s*(?=atbs?\s+pr[eé]vios?\b)/i,'').trim()
  if(!simples)return null
  const bracket = /^\[([^\]]{1,110})\](.*)$/.exec(simples)
  const ponto = /^(H\.?D\.?A|H\.?D|E\.?F|C\.?D|LAB)\.[ \t]+(.*)$/i.exec(simples)
  const explicito = /^(.{1,100}?)(?:[ \t]*[:：=→⇒><][ \t]*|[ \t]+[-–—][ \t]*)(.*)$/.exec(simples)
  const datado = dataCabecalho.exec(simples)
  const opcoes: Array<[string,string]> = []
  if(bracket)opcoes.push([bracket[1],bracket[2]])
  if(explicito)opcoes.push([explicito[1],explicito[2]])
  if(ponto)opcoes.push([ponto[1],ponto[2]])
  if(datado&&datado.index>0)opcoes.push([simples.slice(0,datado.index),simples.slice(datado.index)])
  opcoes.push([simples,''])
  for(const [rotulo,resto] of opcoes){
    const dtRotulo=dataCabecalho.exec(rotulo)
    const titulo=(dtRotulo?(dtRotulo.index===0?rotulo.slice(dtRotulo[0].length):rotulo.slice(0,dtRotulo.index)):rotulo).replace(prefixo,'').replace(/[\s:–—-]+$/,'')
    const tipo=reconhecerTitulo(titulo)
    if(!tipo)continue
    let valor=/^[-–—]$/.test(resto.trim())?resto.trim():resto.replace(separador,'').trim()
    const dtInicio=dataCabecalho.exec(valor)
    const fonteData=dtRotulo?.[1]||(dtInicio?.index===0?dtInicio[1]:'')
    const data=recebemData.has(tipo.destino)&&fonteData?dataISO(fonteData,ano):''
    if(data&&dtInicio?.index===0)valor=valor.slice(dtInicio[0].length).replace(separador,'').trim()
    if(datasIdentidade.has(tipo.destino)&&dtRotulo)valor=(dtRotulo[1]+' '+valor).trim()
    return {...tipo,titulo,valor,data}
  }
  if(bracket||(/^[ \t]*[#<>→⇒]/.test(linha)&&explicito))return {destino:'semDestino',titulo:'Trecho sem destino',valor:simples,data:''}
  return null
}
function localAdmissao(titulo:string) {
  const nome=titulo.replace(/^admiss[aã]o(?:\s+(?:no|na|em))?\s*/i,'').trim()
  return ({sv:'Sala Vermelha',sa:'Sala Amarela',ps:'Pronto-socorro',uti:'UTI',cti:'CTI',hospitalar:'Hospitalar',setor:'Setor'} as Record<string,string>)[norm(nome)]||nome
}
export function lerAdmissaoRapida(original:string,ano=new Date().getFullYear()):TrechoRapido[]{
 const hospitalar=lerPrescricaoHospitalarColada(original)
 if(hospitalar)return hospitalar
 const planilha=lerPlanilhaClinica(original,ano)
 if(planilha)return planilha
 const limpo=normalizarColagemClinica(original)
 return lerTextoNormalizado(limpo.texto,ano,(inicio,fim)=>{const faixa=limpo.origem(inicio,fim);return original.slice(original.lastIndexOf('\n',faixa.inicio-1)+1,faixa.fim)}).map(item=>{const range=limpo.origem(item.inicio,item.fim);return {...item,...range,evidencia:original.slice(range.inicio,range.fim).trim()}})
}
/** Recognize the legacy ward worksheet only with its complete identity signature.
 * Each cell remains a source unit: nested headings in a specialist's note must
 * not become the patient's current orders. Unmapped columns remain reviewable. */
function lerPlanilhaClinica(original:string,ano:number):TrechoRapido[]|null{
 const linhas=lerCelulasPlanilha(original)
 if(!linhas?.length)return null
 const assinatura=(l:CelulaPlanilha[])=>l.length>=15&&/^[\p{L}][\p{L} .'-]+\s[\p{L} .'-]+$/u.test(l[0]?.valor||'')&&/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(l[1]?.valor||'')&&Boolean(dataISO(l[1].valor,ano))&&/^\d{1,3}$/.test(l[2]?.valor||'')&&Number(l[2].valor)<=130&&Boolean(dataISO(l[3]?.valor||'',ano))&&/^\d[\d./-]*$/.test(l[5]?.valor||'')&&Boolean(l[7]?.valor)
 if(!assinatura(linhas[0]))return null
 if(linhas.slice(1).some(assinatura))return [{destino:'semDestino',valor:original,evidencia:original.trim(),inicio:0,fim:original.length,origem:'planilha'}]
 const saida:TrechoRapido[]=[],usados=new Set<CelulaPlanilha>()
 const add=(destino:string,valor:string,cels:CelulaPlanilha[],extra:Partial<TrechoRapido>={})=>{
  if(!valor.trim())return
  cels.forEach(c=>usados.add(c))
  const inicio=cels[0].inicio,fim=cels.at(-1)!.fim
  saida.push({destino,valor:valor.trim(),inicio,fim,evidencia:original.slice(inicio,fim).trim(),...extra,origem:'planilha'})
 }
 const primeira=linhas[0]
 for(const [index,destino]of [[0,'nomeCompleto'],[1,'dataNascimento'],[2,'idade'],[3,'admissaoHospital'],[5,'prontuario'],[7,'diag']] as const){
  const cell=primeira[index]
  add(destino,datasIdentidade.has(destino)?dataISO(cell.valor,ano):cell.valor,[cell])
 }
 // These two unlabeled columns are specific to the clinical continuation row.
 const continuacao=linhas[1]
 if(continuacao?.length>=20&&/^(?:HDA|HIST[ÓO]RIA)\b/i.test(continuacao[17]?.valor||'')&&/^ADMISS[AÃ]O\b/i.test(continuacao[19]?.valor||'')){
  if(continuacao[0].valor)add('antecedentes',continuacao[0].valor,[continuacao[0]])
  if(continuacao[1].valor)add('alergias',continuacao[1].valor,[continuacao[1]])
 }
 const exame=(v:string)=>/^(?:[BRM]EG\b|COTE\b|GLASGOW\b|RASS\b|BCNF\b|B[CR]NF\b|MV\b|ABD[OÔ]M(?:E|EN)\b|DIURESE\b|MMII\b|EXTREMIDADES\b)/i.test(v)
 for(const linha of linhas)for(let i=0;i<linha.length;i++){
  const cell=linha[i],valor=cell.valor
  if(!valor||usados.has(cell))continue
  const cabecalho=lerCabecalho(valor.split('\n')[0],ano)
  const seguinte=linha[i+1],terceira=linha[i+2]
  // Specialty + date + quoted report (including operative notes).
  if(cabecalho?.destino==='parecer'&&!cabecalho.valor&&seguinte&&terceira&&dataISO(seguinte.valor,ano)&&terceira.valor){
   add('avaliacaoEspecialistaP6',terceira.valor,[cell,seguinte,terceira],{especialidade:cabecalho.detalhe,data:dataISO(seguinte.valor,ano)});continue
  }
  if(cabecalho?.destino==='parecer'){
   const corpo=[cabecalho.valor,...valor.split('\n').slice(1)].filter(Boolean).join('\n')
   if(corpo){add('avaliacaoEspecialistaP6',corpo,[cell],{especialidade:cabecalho.detalhe,data:cabecalho.data});continue}
  }
  // Standalone antibiotic names paired with dates are the explicit current-ATB
  // columns. Prescription cells with doses remain full prescription items.
  if(somenteNomeAntibioticoP6(valor)&&seguinte&&dataISO(seguinte.valor,ano)){
   add('atbAtualP6',valor,[cell,seguinte],{data:dataISO(seguinte.valor,ano)});continue
  }
  if(exame(valor)){
   const grupo=[cell]
   for(let j=i+1;j<linha.length&&linha[j].valor&&exame(linha[j].valor);j++)grupo.push(linha[j])
   add('exameFisicoP6',grupo.map(c=>c.valor).join('\n'),grupo);continue
  }
  const dispositivo=/^(?:AVP|CVC|CDL|INTRACATH?|PICC|SVD|SNG|SNE|PAI|TOT|TQT|CATETER VENOSO CENTRAL|SONDA VESICAL DE DEMORA)\b/i.test(valor)
  const negacaoAlergia=/^(?:NEGA|SEM|N[AÃ]O\s+(?:REFERE|POSSUI))\s+ALERGIAS?\b/i.test(valor)
  const ordemBundle=reconhecerOrdemBundle(valor)
  if(ordemBundle?.tipo==='dieta'){add('dietaVia',valor.replace(/^DIETA\s*/i,''),[cell]);continue}
  if(ordemBundle?.tipo==='hidratacao'){add('prescManualP6',valor,[cell]);continue}
  const entrada=dispositivo?'DISPOSITIVOS: '+valor:negacaoAlergia?'ALERGIAS: '+valor:valor
  const candidatos=lerTextoNormalizado(normalizarColagemClinica(entrada).texto,ano).filter(c=>!identidade.has(c.destino)||Boolean(cabecalho&&identidade.has(cabecalho.destino)))
  if(candidatos.some(c=>c.destino!=='semDestino')){
   for(const c of candidatos)add(c.destino,c.valor,[cell],{data:c.data||(dispositivo?dataISO(dataCabecalho.exec(valor)?.[1]||'',ano):''),local:c.local,especialidade:c.especialidade,tipoImagem:c.tipoImagem})
   continue
  }
  const prescricao=lerPrescricaoTexto(valor)
  if(prescricao.itens.length===1&&prescricao.naoClassificados.length===0){add('prescManualP6',valor,[cell]);continue}
  add('semDestino',valor,[cell])
 }
 return saida.sort((a,b)=>a.inicio-b.inicio)
}
/**
 * Extracts only explicit, current diet records from an admission/evolution
 * section. Narrative mention of a historical, withheld or planned diet is
 * NOT a prescription and must not populate the active diet card.
 */
export function dietasAtuaisEmNotaP6(texto:string):Array<{valor:string;evidencia:string}>{
 const saida:Array<{valor:string;evidencia:string}>=[]
 for(const linha of texto.split(/\r?\n/)){
  const original=linha.trim()
  const semMarcador=original.replace(/^(?:[-•*]\s*)+/,'').trim()
  const item=/^(?:DIETA(?:\s+(?:ATUAL|EM USO|PRESCRITA))?|EM DIETA)\s*(?:[:：=–—-]\s*)?(.+)$/i.exec(semMarcador)
  const contexto=norm(semMarcador)
  // Ex.: "Paciente está em dieta via oral assistida" dentro da evolução.
  const fraseAtual=/^(?:paciente|atualmente|no momento|segue|permanece)\b.{0,45}\b(?:em|com|recebendo)\s+dieta\b/.test(contexto)
  const posicao=fraseAtual?semMarcador.search(/\bdieta\b/i):-1
  if(!item&&posicao<0)continue
  const extraido=item?.[1]??semMarcador.slice(posicao+5)
  const valor=extraido.split(/\s+[|;]\s+/)[0].trim().replace(/[.]+$/,'').trim()
  const n=norm(valor)
  if(!valor||/^(?:nao informada|sem informacao|a definir|pendente|ignorada|nao prescrita)$/i.test(n))continue
  if(/\b(?:suspensa?|suspendid[ao]|interrompid[ao]|descontinuad[ao]|cancelad[ao]|retirad[ao]|previa|anterior(?:mente)?|historica?|passad[ao]|planejad[ao]|programad[ao]|sugerid[ao]|iniciar se|aguarda(?:ndo)?)\b/.test(n))continue
  if(!reconhecerOrdemBundle('DIETA '+valor))continue
  if(!saida.some(x=>norm(x.valor)===n))saida.push({valor,evidencia:original})
 }
 return saida
}

function lerTextoNormalizado(texto: string, ano: number, linhaOriginal?:(inicio:number,fim:number)=>string): TrechoRapido[] {
  const linhas=Array.from(texto.matchAll(/[^\r\n]+/g))
  const primeiraLinha=linhas.find(m=>m[0].trim())
  const tituloDaNota=primeiraLinha&&/^[ \t]*#+[ \t]*evolu[cç][aã]o\b/i.test(primeiraLinha[0])?primeiraLinha:null
  const dataDaNota=tituloDaNota&&/(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}[/.]\d{2,4})(?=[ \t#]*$)/.exec(tituloDaNota[0])
  if(dataDaNota)ano=Number(dataISO(dataDaNota[0],ano).slice(0,4))||ano
  const notaTemCabecalho=Boolean(tituloDaNota&&dataDaNota&&!tituloDaNota[0].includes(':'))
  let secaoAnterior=''
  let dentroPrescricao=false
  let parecerAtual=''
  const cabecalhos=linhas.map(m=>{
    if(m===tituloDaNota&&notaTemCabecalho)return null
    const l=lerCabecalho(m[0],ano)
    if(l?.destino==='parecer'&&secaoAnterior==='exameFisicoP6'&&/^(?:neuro|cardio)$/.test(norm(l.titulo))&&!l.data)return null
    if(parecerAtual&&l){
      const titulo=norm(l.titulo),linha=m[0]
      const original=linhaOriginal?.(m.index,m.index+m[0].length)||linha
      const marcaGlobal=/^[ \t]*#+[ \t]*/.test(linha)||/^[ \t]*(?:\*\*|__)/.test(original)
      const tituloEspacado=/^(?:[a-z] ){3,}[a-z]$/.test(titulo)
      const novaEspecialidade=l.destino==='parecer'&&(Boolean(l.data)||l.detalhe!==parecerAtual)
      const imagemIndependente=l.destino==='imagem'&&Boolean(l.data)&&/^[ \t]*[-•*#>]/.test(linha)
      const secaoGlobal=(marcaGlobal||tituloEspacado)&&l.destino!=='parecer'&&!/^(?:cd|c\.d|hd|h\.d)$/.test(titulo)
      // HD, CD/Conduta, evolução, exame físico e exames citados no parecer
      // pertencem ao especialista. Só um novo bloco explícito encerra a nota.
      if(!novaEspecialidade&&!imagemIndependente&&!secaoGlobal)return null
      parecerAtual=''
    }
    if(l?.destino==='parecer')parecerAtual=l.detalhe||''
    const tituloPrescricao=l?.destino==='semDestino'&&/^(?:prescricao(?: medica| atual)?|prescricoes|medicacoes)$/.test(norm(l.titulo))
    if(tituloPrescricao)dentroPrescricao=true
    else if(dentroPrescricao&&l&&['dietaVia','atbAtualP6','grupo-dispositivos'].includes(l.destino)){
      // Dentro de uma PRESCRIÇÃO, DIETA: e ATB ATUAL: são ordens, não cabeçalhos
      // clínicos independentes. Sua posição é livre e não interrompe o bloco.
      return null
    }else if(l)dentroPrescricao=false
    if(l)secaoAnterior=l.destino
    return l?{...l,inicio:m.index,aposLinha:m.index+m[0].length}:null
  }).filter(x=>x!==null)
  const saida: TrechoRapido[]=[]
  const adicionar=(destino:string,valor:string,inicio:number,fim:number,extra:Partial<TrechoRapido>={})=>{
    if(!valor.trim())return
    saida.push({destino,valor:valor.trim(),evidencia:texto.slice(inicio,fim).trim(),inicio,fim,...extra})
  }
  const cadastrar=(destino:string,valor:string,inicio:number,fim:number)=>{
    if(destino==='peso'){const peso=valor.match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:k[gh]g?|quilos?)?\s*$/i);adicionar(peso?destino:'semDestino',peso?.[1]||valor,inicio,fim);return}
    if(destino==='nomeCompleto'){
      const m=/^(.+?)\s*\(\s*(\d{1,2}[/.]\d{1,2}[/.]\d{2,4}|\d{4}-\d{2}-\d{2})\s*\)\s*(?:,?\s*(\d{1,3})\s+anos?)?\s*$/i.exec(valor)
      if(m){
        adicionar(destino,m[1],inicio,fim)
        cadastrar('dataNascimento',m[2],inicio,fim)
        if(m[3])adicionar('idade',m[3],inicio,fim)
        return
      }
    }
    if(destino==='idade'){const idade=valor.match(/^\s*(\d{1,3})(?:\s+anos?)?\s*$/i);adicionar(destino,idade?.[1]||valor,inicio,fim);return}
    if(datasIdentidade.has(destino)){
      const m=dataCabecalho.exec(valor)
      const data=m&&(destino!=='dataNascimento'||m[1].includes('-')||m[1].split(/[/.]/).length===3)?dataISO(m[1],ano):''
      adicionar(data?destino:'semDestino',data||valor,inicio,fim)
      return
    }
    adicionar(destino,valor,inicio,fim)
  }
  const preambuloInicio=notaTemCabecalho&&tituloDaNota?tituloDaNota.index+tituloDaNota[0].length:0
  const preambuloFim=cabecalhos[0]?.inicio??texto.length
  if(preambuloFim>preambuloInicio){
    const preambulo=texto.slice(preambuloInicio,preambuloFim)
    const cadastro=lerCadastroLocal(preambulo,ano)
    const linhas=preambulo.split(/\r?\n/).map(linha=>linha.replace(prefixo,'').trim()).filter(Boolean)
    const primeira=linhas[0]||''
    const restante=linhas.slice(1)
    const idade=restante.length===1&&/^\d{1,3}\s+anos?$/i.test(restante[0])?cadastro.idade:''
    if(cadastro.nome&&norm(primeira)===norm(cadastro.nome)&&(restante.length===0||idade)){
      adicionar('nomeCompleto',cadastro.nome,preambuloInicio,preambuloFim)
      if(idade)adicionar('idade',idade,preambuloInicio,preambuloFim)
    }else adicionar('semDestino',preambulo,preambuloInicio,preambuloFim)
  }
  let dataGrupoEspecialistas=''
  for(const [i,c] of cabecalhos.entries()){
    if(c.destino==='especialistas')dataGrupoEspecialistas=c.data
    else if(c.destino!=='parecer')dataGrupoEspecialistas=''
    const fim=cabecalhos[i+1]?.inicio??texto.length
    const corpo=[c.valor,texto.slice(c.aposLinha,fim).trim()].filter(Boolean).join('\n')
    const add=(destino:string,valor=corpo,extra:Partial<TrechoRapido>={})=>adicionar(destino,valor,c.inicio,fim,extra)
    // A dieta explicitamente registrada numa evolução ou admissão deve
    // aparecer como sugestão independente para o card Dieta/Bundle de UTI.
    // O texto completo do prontuário continua preservado na sua seção.
    if(c.destino==='evolucaoRascunhoP6'||c.destino==='admissao'){
      for(const dieta of dietasAtuaisEmNotaP6(corpo))add('dietaVia',dieta.valor)
    }
    if(identidade.has(c.destino)||c.destino==='identificacao'){
      const partes=corpo.split(inlineIdentidade)
      if(c.destino!=='identificacao')cadastrar(c.destino,partes.shift()||'',c.inicio,fim)
      for(const parte of partes){
        const campo=lerCabecalho(parte,ano)
        if(campo&&identidade.has(campo.destino))cadastrar(campo.destino,campo.valor,c.inicio,fim)
        else if(c.destino==='identificacao'&&partes.length===1){
          const dados=lerCadastroLocal(parte)
          if(dados.nome&&norm(parte)===norm(dados.nome))add('nomeCompleto',dados.nome)
          else add('semDestino',parte)
        }else add('semDestino',parte)
      }
      continue
    }
    if(c.destino==='condicaoClinica'){const marcado=corpo.match(/\(\s*x\s*\)\s*(GRAV[IÍ]SSIMO|GRAVE)\b/i);if(marcado)add('estadoGeralP6',norm(marcado[1]).replace('í','i'));else add('semDestino',c.titulo+': '+corpo);continue}
    if(c.destino==='hdaAdmissao'){
      const pos=corpo.search(/\b(?:RECEBO|ADMITO)\s+(?:O\s+|A\s+)?PACIENTE\b/i)
      add('hdaP6',pos>0?corpo.slice(0,pos):corpo)
      if(pos>0){const entrada=saida.find(t=>t.destino==='admissaoSetor');add('admissaoImportadaP6',corpo.slice(pos),{local:/cti/i.test(cabecalhos.find(h=>h.destino==='admissaoSetor')?.titulo||'')?'CTI':'Admissão',data:entrada?.valor||''})}
      continue
    }
    if(c.destino==='outrosLaboratorios'){add(c.destino,c.titulo+': '+corpo);continue}
    if(c.destino==='diagnosticos'){
      const itens=corpo.split(/[;|\n]+/).map(linha=>linha.replace(prefixo,'').trim()).filter(Boolean)
      const [principal,...outros]=itens
      if(principal)add('diag',principal)
      if(outros.length)add('diagSecundaria',outros.join(' | '))
      continue
    }
    if(c.destino==='admissao'){
      const setor=setorComData.exec(corpo)
      if(setor){
        add('admissaoImportadaP6',setor[3]?[setor[3],setor[4]].filter(Boolean).join(' — '):setor[4],{local:localAdmissao(setor[1]),data:dataISO(setor[2],ano)})
        continue
      }
      const local=localAdmissao(c.titulo)
      if(c.data&&norm(c.titulo)==='sv'&&(!corpo||/^\(?\d{1,2}:\d{2}(?:[ \t]*(?:h|horas?))?\)?$/i.test(corpo))){
        add('admissaoSetor',c.data)
        continue
      }
      if(c.data&&(local==='Hospitalar'||local==='Setor')){
        add(local==='Hospitalar'?'admissaoHospital':'admissaoSetor',c.data)
        if(!corpo)continue
      }
      add(local?'admissaoImportadaP6':'admissaoRascunhoP6',corpo,{local,data:c.data});continue
    }
    if(c.destino==='gasometriaP6'){
      const textoGas=c.titulo+': '+corpo
      const {gasometrias,restante}=separarGasometrias(textoGas,ano)
      for(const gas of gasometrias)add('gasometriaP6',gas.texto,{data:gas.data||c.data})
      if(!gasometrias.length && Object.values(lerGasometria(textoGas,ano).valores).some(Boolean))add('gasometriaP6',textoGas,{data:c.data})
      else if(!gasometrias.length)add('semDestino',textoGas)
      else if(restante.replace(/[\s/;|]+/g,'')){
        const labs=separarLaboratoriosPorData(restante,ano)
        for(const b of labs)add(Object.keys(b.values).length?(b.date||c.data?'laboratorioDatadoP6':'outrosLaboratorios'):'semDestino',b.text,{data:b.date||c.data})
      }
      continue
    }
    if(c.destino==='laboratorio'){
      const coletado=c.data?c.data.split('-').reverse().join('/')+': '+corpo:corpo
      const {gasometrias,restante}=separarGasometrias(coletado,ano)
      for(const gas of gasometrias)add('gasometriaP6',gas.texto,{data:gas.data||c.data})
      const blocos=separarLaboratoriosPorData(restante,ano)
      if(!blocos.length&&!gasometrias.length)add('semDestino')
      for(const b of blocos){
        const valores=Object.keys(b.values).length>0
        const textual=/\b(?:reagente|detect[aá]vel|positiv[oa]|negativ[oa]|indeterminado)\b/i.test(b.text)
        add(valores?(b.date?'laboratorioDatadoP6':'outrosLaboratorios'):textual?'outrosLaboratorios':'semDestino',b.text,{data:b.date})
      }
      continue
    }
    if(c.destino==='atbAtualP6'||c.destino==='atbPrevioP6'||c.destino==='grupo-dispositivos'){
      const destino=c.destino==='grupo-dispositivos'?'dispositivoAtivoP6':c.destino
      for(const bruto of corpo.split(/[;|\n]+/)){
        const valor=bruto.trim()
        if(!valor||valor==='/')continue
        const data=/\(\s*(?:(?:D\s*\.?\s*I\.?|D[01])\s*:?\s*)?(\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?)\s*\)/i.exec(valor)
          || /[ \t]+(?:[-–—][ \t]+)?(?:D[01]|DI\.?|IN[IÍ]CIO)\s*:?\s*(?:de\s+)?(\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?)\.?$/i.exec(valor)
          || /[ \t]+[-–—][ \t]+(?:DI\.?\s*:?\s*)?(\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?)\.?$/i.exec(valor)
        const atb=destino==='atbAtualP6'||destino==='atbPrevioP6'?lerInicioAntibioticoP6(valor,ano):null
        const iso=atb?.data||(data?dataISO(data[1],ano):'')
        const texto=(atb?.data?valor.replace(atb.trecho,'').replace(/\(\s*\)/g,''):iso&&data?valor.replace(data[0],''):valor).replace(prefixo,'').trim()
        add(destino,destino==='atbAtualP6'||destino==='atbPrevioP6'?texto.replace(/\bcefrtiaxona\b/i,'Ceftriaxona'):normalizarNomeDispositivoP6(texto),{data:iso})
      }
      continue
    }
    if(c.destino==='imagem'){add('exameImagemP6',corpo,{tipoImagem:c.detalhe,data:c.data});continue}
    if(c.destino==='culturasP6'){
      for(const tipo of separarTiposCulturaImportada(c.titulo)){
        add('culturasP6',[tipo,corpo].filter(Boolean).join(': '),{data:c.data})
      }
      continue
    }
    if(c.destino==='grupo-culturas'){add('culturasP6',corpo,{data:c.data});continue}
    if(c.destino==='drogasVasoativas'||c.destino==='grupo-sedacao'){
      const sedacao=c.destino==='grupo-sedacao'
      const drogas=corpo.split(/[\n;]+/).map(linha=>linha.replace(prefixo,'').trim()).filter(Boolean)
      const situacao=drogas.length===1&&/^(?:sem(?:\s+(?:dva|vasoativos?|drogas? vasoativas?|sedacao|sedoanalgesia))?|nao|ausente|stop|suspens[ao])[.!]?$/i.test(norm(drogas[0]))
      const destino=sedacao?(situacao?'sedacaoSituacaoP6':'sedativoP6'):(situacao?'dvaSituacaoP6':'vasoativoP6')
      for(const droga of drogas)add(destino,droga)
      continue
    }
    if(c.destino==='imagens'){
      const resultado=separarLaudosImagem(corpo,ano)
      for(const imagem of resultado.imagens)add('exameImagemP6',imagem.texto,{tipoImagem:imagem.nome,data:imagem.data||c.data})
      add('semDestino',resultado.restante);continue
    }
    if(c.destino==='parecer'){add('avaliacaoEspecialistaP6',corpo,{especialidade:c.detalhe,data:c.data||dataGrupoEspecialistas});continue}
    if(c.destino==='tevTxt'||c.destino==='lamgTxt'){
      const [primeiro,...outros]=corpo.split(inlineProfilaxia)
      add(c.destino,primeiro)
      for(const outro of outros){
        const campo=lerCabecalho(outro,ano)
        if(campo&&(campo.destino==='tevTxt'||campo.destino==='lamgTxt'))add(campo.destino,campo.valor)
        else add('semDestino',outro)
      }
      continue
    }
    if(c.destino==='profilaxias'){
      const pares=[...corpo.matchAll(/(?:^|[;\n|])\s*(?:[-•]\s*)?(TEV|LAMG)\s*[:=–—-]\s*([^;\n|]+)/gi)]
      for(const p of pares)add(p[1].toUpperCase()==='TEV'?'tevTxt':'lamgTxt',p[2])
      add('semDestino',corpo.replace(/(?:^|[;\n|])\s*(?:[-•]\s*)?(?:TEV|LAMG)\s*[:=–—-]\s*[^;\n|]+/gi,'').replace(/^[\s;|]+/,''));continue
    }
    if(c.destino==='dietaVia'){
      const vazao=/\b(\d+(?:[.,]\d+)?)\s*mL\s*\/\s*h(?:ora)?\b/i.exec(corpo)
      if(vazao&&!corpo.slice(vazao.index+vazao[0].length).trim()){
        const via=corpo.slice(0,vazao.index).trim().replace(/[\s,;–—-]+$/,'')
        if(via){add('dietaVia',via);add('dietaVazao',vazao[1]);continue}
      }
    }
    if(c.destino==='especialistas'){
      const [primeira,...resto]=corpo.split('\n')
      const parecer=lerCabecalho(primeira,ano)
      if(parecer?.destino==='parecer')add('avaliacaoEspecialistaP6',[parecer.valor,...resto].filter(Boolean).join('\n'),{especialidade:parecer.detalhe,data:parecer.data||c.data})
      else add(/^\s*[-•]?\s*(?:aguarda|aguardando|solicito|pendente)\b/i.test(corpo)?'pendenciasP6':'semDestino')
      continue
    }
    if(c.destino==='semDestino'&&/^(?:prescricao(?: medica| atual)?|prescricoes|medicacoes)$/.test(norm(c.titulo))){
      const leitura=lerPrescricaoTexto(corpo)
      for(const item of leitura.itens)add('prescManualP6',item.original)
      if(!leitura.itens.length)add('semDestino',c.titulo+': '+corpo)
      continue
    }
    if(c.destino==='evolucaoRascunhoP6'){
      add(c.destino,corpo,{data:c.data})
      for(const linha of corpo.split('\n')){
        const resultados=/^ao\s+lab(?:orat[oó]rio)?\s+(?:da|de)\s+rotina\b\s*:?\s*(.+)$/i.exec(linha.replace(prefixo,''))?.[1]
        if(resultados&&Object.keys(parseLabText(resultados)).some(campo=>campo!=='outrosExames'))add('outrosLaboratorios',resultados)
      }
      continue
    }
    if(c.destino==='grupo-admissao'){add('semDestino');continue}
    if(c.destino==='semDestino'&&corpo&&c.titulo!=='Trecho sem destino')add(c.destino,c.titulo+': '+corpo)
    else add(c.destino,corpo,{data:c.data})
  }
  return saida
}

export function mesclarLaboratorioDatado(historico: LabSnapshot[], data: string, texto: string) {
  const blocos=separarLaboratoriosPorData(texto,Number(data.slice(0,4)))
  const bloco=blocos.find(b=>b.date===data)||(blocos.length===1?blocos[0]:undefined)
  const values=bloco?.values||parseLabText(texto)
  if(!Object.keys(values).length)return historico
  const anterior=historico.find(x=>x.date===data)
  const textoFinal=anterior?.text?.includes(texto)?anterior.text:[anterior?.text,texto].filter(Boolean).join('\n')
  const extras=[...(anterior?.values.outrosExames||[]),...(values.outrosExames||[])]
  const outrosExames=[...new Map(extras.map(x=>[norm(x.nome),x])).values()]
  return [...historico.filter(x=>x.date!==data),{date:data,text:textoFinal,values:{...anterior?.values,...values,...(outrosExames.length?{outrosExames}:{})}}].sort((a,b)=>a.date.localeCompare(b.date))
}


