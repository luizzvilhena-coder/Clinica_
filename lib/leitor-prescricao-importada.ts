import {lerCamposOrdemHospitalar} from './prescricao-hospitalar-colada'
import {lerAdmissaoRapida} from './admissao-rapida'
import {lerPrescricaoTexto,type LeituraPrescricaoTexto} from './importar-prescricao-texto'
import {lerCelulasPlanilha} from './celulas-planilha'

const normalizar=(valor:string)=>valor.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
const limparMarcador=(linha:string)=>linha.replace(/^\s*(?:(?:[#>*•–—-]+|\d+[.)])\s*)+/,'').trim()

/** An admission may contain HDA, examinations and a prescription in one pasted
 * document. Only explicit prescription sections can be imported as orders:
 * mentioning a medication in an HDA is NOT a new medical prescription. */
function extrairPrescricaoDaAdmissao(texto:string){
 const linhas=texto.replace(/\r\n?/g,'\n').split('\n')
 const ordens:string[]=[]
 let dentro=false,encontrouPrescricao=false,temSecoesClinicas=false
 const secaoClinica=(linha:string)=>{
  const n=normalizar(limparMarcador(linha))
  if(/^(?:ADMISS(?:AO|OES)|HDA|HISTORIA DA DOENCA ATUAL|EVOLUCAO(?: CLINICA| MEDICA| DO DIA| DIARIA)?|EXAME FISICO|EF|CONDUTA(?:S)?|CD|LAB(?:ORATORIO|ORATORIAIS)?|EXAMES(?: DE IMAGEM| LABORATORIAIS| COMPLEMENTARES)?|GASOMETRIA|CULTURAS?|PARECER(?:ES)?|AVALIACAO(?: DE ESPECIALISTAS)?|PENDENCIAS?|METAS?|ANTECEDENTES|ALERGIAS|DISPOSITIVOS|PROBLEMAS ATIVOS|PROFILAXIAS|MEDICACOES? (?:HABITUAIS|EM USO|(?:DE )?USO CONTINUO|DE USO HABITUAL|DOMICILIARES)|MEDICAMENTOS? (?:HABITUAIS|EM USO|(?:DE )?USO CONTINUO|DE USO HABITUAL|DOMICILIARES)|MEDICACAO (?:EM USO|DE USO CONTINUO)|MUC|USO CONTINUO|(?:RE)?CONCILIACAO MEDICAMENTOSA|ATB(?:S)?(?: ATUAIS| PREVIOS| EM USO)?|(?:ANTIBIOTICOS|ANTIMICROBIANOS)(?: ATUAIS| PREVIOS)?)(?=\s*[:：–—-]|\s*$)/.test(n))return true
  return /^(?:SV|SA|CTI|UTI)(?:\s+\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?)?\s*(?:[:：–—-]|$)/.test(n)
 }
 for(const linha of linhas){
  const limpa=limparMarcador(linha)
  const n=normalizar(limpa)
  // Do not confuse "PRESCRIÇÃO MÉDICA Nº: 1234" (hospital document ID)
  // with a free-text section containing actual orders.
  const titulo=/^(?:PRESCRICAO(?: (?:MEDICA|ATUAL|HOSPITALAR|DO DIA|DE HOJE|EM USO))?|MEDICAMENTOS PRESCRITOS|MEDICACOES PRESCRITAS|ITENS DA PRESCRICAO|ORDENS MEDICAS)(?:\s*[:：–—-]\s*(.*))?$/.exec(n)
  if(titulo){
   encontrouPrescricao=true;dentro=true
   const delimitador=/[:：–—-]/.exec(limpa)
   const primeiraOrdem=delimitador?limpa.slice(delimitador.index+delimitador[0].length).trim():''
   if(primeiraOrdem)ordens.push(primeiraOrdem)
   continue
  }
  if(secaoClinica(linha)){
   temSecoesClinicas=true
   if(dentro)dentro=false
  }
  if(dentro)ordens.push(linha)
 }
 return {encontrouPrescricao,temSecoesClinicas,texto:ordens.join('\n').trim()}
}

function preencherIdentidade(leitura:LeituraPrescricaoTexto,campos:ReturnType<typeof lerAdmissaoRapida>){
 for(const campo of ['nomeCompleto','prontuario','dataNascimento'] as const){
  const valor=campos.find(c=>c.destino===campo)?.valor
  if(valor)leitura.identificacao[campo]=valor
 }
 return leitura
}

/** Use the fast reader from "Admissão completa" to isolate prescription cells
 * from legacy worksheets and prescription sections from full clinical notes.
 * This does not apply changes automatically: the prescription screen still
 * requires individual review and confirmation before saving the selected orders. */
export function lerPrescricaoImportada(texto:string):LeituraPrescricaoTexto{
 const grade=lerCelulasPlanilha(texto)
 const campos=lerAdmissaoRapida(texto)
 if(campos.some(c=>c.origem==='prescricao-hospitalar')){
  const itens=campos.filter(c=>['prescManualP6','hidratacaoPrescritaP6','dietaVia','condutasP6'].includes(c.destino)).map((c,i)=>{const d=lerCamposOrdemHospitalar(c.valor),v=c.destino==='dietaVia'?'DIETA '+c.valor:c.valor;return {id:'hospitalar-'+i,texto:v,original:c.evidencia,nome:d?.nome||v,via:d?.via||'',frequencia:d?.aprazamento||'',quantidade:'',diluicao:d?.diluicao||'',observacoes:d?.modoAdministracao||'',duplicada:false,revisar:false}})
  return preencherIdentidade({itens,naoClassificados:campos.filter(c=>c.destino==='semDestino').map(c=>c.evidencia),identificacao:{}},campos)
 }
 if(grade){
  if(campos.some(c=>c.origem==='planilha'&&c.destino==='nomeCompleto')){
   const ordens=campos.filter(c=>c.destino==='prescManualP6'||c.destino==='dietaVia').map(c=>c.destino==='dietaVia'?'DIETA '+c.valor:c.valor)
   return preencherIdentidade(lerPrescricaoTexto(ordens.join('\n')),campos)
  }
  if(campos.some(c=>c.origem==='planilha'))return {itens:[],naoClassificados:[texto],identificacao:{}}
 }
 const secoes=extrairPrescricaoDaAdmissao(texto)
 // Without a "Prescrição" heading, a clinical note must not be mistaken for a
 // medication order merely because its HDA or assessment mentions a medicine.
 const fonte=secoes.encontrouPrescricao?secoes.texto:
  secoes.temSecoesClinicas?'':grade?grade.flat().map(c=>c.valor).filter(Boolean).join('\n'):texto
 const leitura=preencherIdentidade(lerPrescricaoTexto(fonte),campos)
 if(secoes.temSecoesClinicas&&!secoes.encontrouPrescricao)
  leitura.naoClassificados.push('Admissão/evolução reconhecida, mas não foi localizada uma seção de PRESCRIÇÃO. Nenhum medicamento foi importado automaticamente do texto clínico.')
 if(secoes.encontrouPrescricao&&!leitura.itens.length)
  leitura.naoClassificados.push('Seção de prescrição localizada, porém nenhum item foi reconhecido. Confira e separe os medicamentos antes de importar.')
 return leitura
}
