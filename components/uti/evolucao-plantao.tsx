'use client'
import {laboratorioEvolucaoAParteP6} from '@/lib/laboratorio-evolucao-aparte-p6'
import {linhasHistoricoLabP6,coletasUltimoDiaP6,resultadosEmLinhaLabP6} from '@/lib/laboratorio-gasometria-p6'
import {sedoanalgesiaInativaP6,viaUrinariaEvolucaoP6,unidadeDiureseP6,medidaDiureseP6,diureseSvdEvolucaoP6,sondaDigestivaP6,infusoesDvaControleP6,linhasDispositivosEvolucaoP6,medidaControleP6,textoHemodialiseControlesP6} from '@/lib/controles-dispositivos-p6'
import {linhasEliminacoesP6} from '@/lib/funcoes-eliminacoes-p6'
import {escalaNeurologica} from '@/lib/escala-neurologica'
import { nomeSetorP6, rotuloLeitoP6 } from '@/lib/setores-p6'
import { LAB_FIELDS, separarLaboratoriosPorData } from '@/lib/lab-history'

import { FileDown } from 'lucide-react'
import { DVAS, SEDATIVOS, infusaoAtiva, doseDva, glasgowTotal, alertaRestricaoHidrica, type LeitoState } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'
import { downloadTextPdf } from '@/lib/pdf-download'
import { abrirEvolucoesEditaveis, abrirUltimaEvolucaoEditavel } from '@/lib/abrir-evolucoes-editaveis'

function esc(value: string) {
  return String(value || '').replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    }
    return map[char] || char
  })
}

function informed(value?: string, fallback = 'NÃO INFORMADO') {
  const text = String(value || '').trim()
  return text || fallback
}

function concordancia(value: string, sexo: LeitoState['sexo']) {
  const fem=sexo==='Feminino'
  const pares:[string,string][]=[['NORMOCÁRDICO','NORMOCÁRDICA'],['TAQUICÁRDICO','TAQUICÁRDICA'],['BRADICÁRDICO','BRADICÁRDICA'],['NORMOTENSO','NORMOTENSA'],['HIPOTENSO','HIPOTENSA'],['HIPERTENSO','HIPERTENSA'],['EUGLICÊMICO','EUGLICÊMICA'],['HIPERGLICÊMICO','HIPERGLICÊMICA'],['HIPOGLICÊMICO','HIPOGLICÊMICA'],['EUPNEICO','EUPNEICA'],['ACOPLADO','ACOPLADA'],['SINCRÔNICO','SINCRÔNICA'],['ANÚRICO','ANÚRICA'],['SEDADO','SEDADA'],['INTUBADO','INTUBADA'],['EXTUBADO','EXTUBADA'],['ORIENTADO','ORIENTADA'],['DESORIENTADO','DESORIENTADA'],['AGITADO','AGITADA'],['SONOLENTO','SONOLENTA'],['NORMOTÉRMICO','NORMOTÉRMICA'],['AFEBRIL','AFEBRIL'],['HIPOTÉRMICO','HIPOTÉRMICA']]
  let result=value.toUpperCase()
  for(const [masc,mulher] of pares) result=result.replaceAll(masc,fem?mulher:masc).replaceAll(mulher,fem?mulher:masc)
  return result.replaceAll('(A)','').replaceAll('[A]','')
}

function tendency(value?: string) {
  const map: Record<string, string> = {
    'Tendência a Taqui': 'TENDENDO A TAQUICARDIA',
    'Tendência a Bradi': 'TENDENDO A BRADICARDIA',
    'Tendência a Hipo': 'TENDENDO A HIPOTENSÃO',
    'Tendência a Hiper': 'TENDENDO A HIPERTENSÃO',
    'Tendendo a taquicardia': 'TENDENDO A TAQUICARDIA',
    'Tendendo a bradicardia': 'TENDENDO A BRADICARDIA',
    'Tendendo a hipotensão': 'TENDENDO A HIPOTENSÃO',
    'Tendendo a hipertensão': 'TENDENDO A HIPERTENSÃO',
  }
  const text = String(value || '').trim()
  return (map[text] || text || '').toUpperCase()
}

export function estadoGeralTexto(s:LeitoState){
 const estados:Record<string,string>={bom:'BOM ESTADO GERAL',regular:'REGULAR ESTADO GERAL',mau:'MAU ESTADO GERAL',grave:'GRAVE ESTADO GERAL',gravissimo:'GRAVÍSSIMO ESTADO GERAL'}
 return estados[s.estadoGeralP6||'']||''
}

export function respiratoryText(s: LeitoState, setor='UTI') {
  const padrao=setor==='Enfermaria'&&s.padraoRespiratorioEnfermariaP6?({eupneico:'EUPNEICO',taquipneico:'TAQUIPNEICO',bradipneico:'BRADIPNEICO',dispneico:'DISPNEICO',apneico:'APNEICO'}[s.padraoRespiratorioEnfermariaP6]):''
  const prefixo=padrao?padrao+' ':''
  return prefixo+respiratoryTextBase(s,setor)
}
function respiratoryTextBase(s: LeitoState, setor:string) {
  if (!s.o2Sim) return s.o2Interface === 'tqt' ? 'EM TRAQUEOSTOMIA, EM AR AMBIENTE' : s.confirmacoes?.o2?'EM AR AMBIENTE':'SUPORTE RESPIRATÓRIO NÃO INFORMADO'

  const interfaceName = String(s.o2Interface || '').toLowerCase()
  if (interfaceName !== 'iot' && interfaceName !== 'tqt') {
    return (setor==='Enfermaria'?'EM ':'EM SUPORTE DE O2 POR ') + (setor==='Enfermaria'&&s.o2Interface==='MNR'?'MÁSCARA NÃO REINALANTE':informed(s.o2Interface).toUpperCase())+(s.o2Litros?.trim()?' A '+s.o2Litros.trim()+' L/MIN':'')
  }

  const parts: string[] = []
  if (interfaceName === 'tqt' && !s.vmAcoplado) return 'EM TRAQUEOSTOMIA COM O2 PELA CÂNULA'+(s.o2Litros?.trim()?' A '+s.o2Litros.trim()+' L/MIN':'')
  parts.push(interfaceName === 'iot' ? 'EM IOT + VM' : 'EM TQT + VM')
  if (s.vmAcoplado) parts.push('ACOPLADO(A)')
  if (s.vmSincronico) parts.push('SINCRÔNICO(A)')
  const vm=s.vmParametrosP6
  const parametro=(nome:string,valor?:string,unidade?:string)=>valor?.trim()?nome+' '+valor.trim()+(unidade?' '+unidade:''):''
  const lista=[
    parametro('FIO2',vm?.fio2,'%'),parametro('PS',vm?.pressaoSuporte,'CMH2O'),
    parametro('PEEP',vm?.peep,'CMH2O'),parametro('PINSP',vm?.pressaoInspiratoria,'CMH2O'),
    parametro('PIP',vm?.pressaoPico,'CMH2O'),parametro('PPLAT',vm?.pressaoPlato,'CMH2O'),
    parametro('VC',vm?.volumeCorrente,'ML'),parametro('FR',vm?.frequencia,'IRPM'),
    parametro('VM',vm?.volumeMinuto,'L/MIN'),parametro('I:E',vm?.relacaoIE)
  ].filter(Boolean)
  if (s.vmModo) parts.push('MODO '+s.vmModo.toUpperCase()+(lista.length?' ('+lista.join(', ')+')':''))
  else if(lista.length)parts.push('PARÂMETROS VM ('+lista.join(', ')+')')
  if (s.vmParams?.trim())parts.push(s.vmParams.trim().toUpperCase())
  return parts.join(', ').replace(/, (MODO |PARÂMETROS VM)/,' EM $1')
}

function sedationText(s: LeitoState) {
  const pupilas = s.pupilas ? ', PUPILAS ' + s.pupilas.toUpperCase() : ''
  const g=glasgowTotal(s)
  const avaliacao=escalaNeurologica(s)==='rass'
    ? (s.rass?'RASS '+s.rass.split(' ')[0]:'RASS NÃO INFORMADO')
    : (g!==null?'GLASGOW '+g+(s.glasgowVerbal==='T'?'T':'')+' (AO '+s.glasgowOcular+', RV '+s.glasgowVerbal+', RM '+s.glasgowMotora+')':'GLASGOW NÃO INFORMADO')
  const drugs=s.sedoSim&&!s.sedoStop?SEDATIVOS.filter(item=>s.sedo[item.k]?.on).map(item=>{
    const rate=s.sedo[item.k]?.vazao
    return item.n+(rate?' '+rate+' ML/H':'')
  }):[]
  const sedacao=s.sedoSim&&!s.sedoStop?'EM SEDOANALGESIA'+(drugs.length?' COM '+drugs.join(', ').toUpperCase():''):sedoanalgesiaInativaP6(s)
  return [sedacao,avaliacao,s.bps?'BPS '+s.bps:'',s.neuroDescricao?.toUpperCase()].filter(Boolean).join(', ')+pupilas
}

function glucoseText(s: LeitoState) {
  if (s.glicemia === 'Sem registro de glicemias') return 'SEM REGISTRO DE GLICEMIAS'
  if (!s.glicemia) return ''

  let text = s.glicemia.toUpperCase()
  if (s.glicemiaValor) text += ' (' + s.glicemiaValor + ' MG/DL)'
  return text
}

function gasometryText(s: LeitoState) {
  const values: string[] = []
  if (s.gaso?.ph) values.push('PH ' + s.gaso.ph)
  if (s.gaso?.pco2) values.push('PCO2 ' + s.gaso.pco2)
  if (s.gaso?.po2) values.push('PO2 ' + s.gaso.po2)
  if (s.gaso?.hco3) values.push('HCO3 ' + s.gaso.hco3)
  if (s.gaso?.be) values.push('BE ' + s.gaso.be)
  return values.length ? 'GASOMETRIA: ' + values.join(', ') : ''
}

export function narrativaAutomaticaP6(s:LeitoState,data:string,setor:string){
  return evolutionText(s,data,setor,'achados')
}

export function evolutionText(s: LeitoState, dataPlantao: string, setor='UTI', formatoLaboratorio:'padrao'|'achados'='achados') {
  const sections: string[] = []

  const estado=estadoGeralTexto(s)
  sections.push((estado?'PACIENTE EM '+estado+', ':'PACIENTE ')+respiratoryText(s,setor))
  sections.push(sedationText(s))
  if(s.estadoHemodinamicoP6==='estavel')sections.push('ESTÁVEL HEMODINAMICAMENTE')
  else if(s.estadoHemodinamicoP6==='instavel')sections.push('INSTÁVEL HEMODINAMICAMENTE')
  if (s.dvaSim) {
    const vazoes=new Map(infusoesDvaControleP6(s).map(d=>[d.id,d.vazao]))
    const drogas=DVAS.flatMap(d=>{
      const x=s.dva[d.k]
      // A concentração pode estar pré-preenchida, mas não comprova infusão ativa.
      if(!infusaoAtiva(x)||x.on!==true&&!medidaControleP6(x.vazao,Number.MIN_VALUE))return []
      const dose=doseDva(d.k,x.conc,x.vazao,s.peso),vazao=vazoes.get(d.k)
      const doseTexto=dose!==null?Number(dose.toFixed(4)).toLocaleString('pt-BR',{maximumFractionDigits:4})+(d.k==='vasopressina'?' UI/MIN':d.k==='nitroglicerina'?' MCG/MIN':' MCG/KG/MIN'):''
      return [[d.n.toUpperCase(),doseTexto,vazao?(doseTexto?'('+vazao+' ML/H)':vazao+' ML/H'):''].filter(Boolean).join(' ')]
    })
    sections.push(drogas.length?'EM USO DE '+drogas.slice(0,-1).join(', ')+(drogas.length>1?' E ':'')+drogas.at(-1):'DVA ASSINALADA, SEM FÁRMACO ATIVO REGISTRADO')
  } else if(setor!=='Enfermaria'){
    sections.push(s.confirmacoes?.dva?'SEM USO DE DROGAS VASOATIVAS':'USO DE DROGAS VASOATIVAS NÃO INFORMADO')
  }

  const controls: string[] = [tendency(s.fc), tendency(s.pa)].filter(v=>v&&!(setor==='Enfermaria'&&/^(?:HEMODINAMICAMENTE )?(?:ESTÁVEL|INSTÁVEL)$/.test(v)))
  const temperatura=String(s.temp||'').trim().replace('.',',')
  const statusTermico=(s as LeitoState & {tempStatus?:string}).tempStatus
  const numeroTemperatura=Number(temperatura.replace(',','.'))
  const perfilTermico=statusTermico==='Subfebril'?'SUBFEBRIL'
    :statusTermico==='Febre'||s.febreSim?'FEBRIL'
    :statusTermico==='Hipotermia'||s.hipotermiaSim?'HIPOTÉRMICO'
    :statusTermico==='Normotermia'||statusTermico==='Afebril'?'AFEBRIL'
    :temperatura&&Number.isFinite(numeroTemperatura)?(numeroTemperatura>37.8?'FEBRIL':numeroTemperatura<35?'HIPOTÉRMICO':'AFEBRIL'):''
  if(perfilTermico||temperatura)controls.push([perfilTermico,temperatura?temperatura+' °C':''].filter(Boolean).join(' '))
  if(s.fcAfericoes?.length)controls.push('FC '+Math.min(...s.fcAfericoes)+'–'+Math.max(...s.fcAfericoes)+' BPM')
  if(s.paAfericoes?.length)controls.push('PA '+Math.min(...s.paAfericoes.map(p=>p.pas))+'–'+Math.max(...s.paAfericoes.map(p=>p.pas))+' MMHG SISTÓLICA')
  const v=s as LeitoState & {pasMin?:string;padMin?:string;pasMax?:string;padMax?:string;spo2Min?:string;spo2Max?:string}
  const pam=(pas?:string,pad?:string)=>pas&&pad&&Number(pas)>0&&Number(pad)>0?Math.round((Number(pas)+2*Number(pad))/3):null
  const pamMenor=pam(v.pasMin,v.padMin),pamMaior=pam(v.pasMax,v.padMax)
  if(v.pasMin&&v.padMin)controls.push('PA MENOR '+v.pasMin+'/'+v.padMin+' MMHG'+(pamMenor!==null?' (PAM '+pamMenor+' MMHG)':''))
  if(v.pasMax&&v.padMax)controls.push('PA MAIOR '+v.pasMax+'/'+v.padMax+' MMHG'+(pamMaior!==null?' (PAM '+pamMaior+' MMHG)':''))
  if(v.spo2Min||v.spo2Max)controls.push('SPO2 '+[v.spo2Min,v.spo2Max].filter(Boolean).join('–')+'%')
  else if(s.spo2?.trim())controls.push('SPO2 '+s.spo2.trim().replace(/%$/,'')+'%')
  if(s.spo2Status?.trim())controls.push('SATURAÇÃO DE O2 '+s.spo2Status.toLocaleUpperCase('pt-BR'))
  if(s.fr?.trim())controls.push('FR '+s.fr.trim()+' IRPM')
  if(controls.length)sections.push('AOS CONTROLES: ' + controls.join(', '))
  const alertasHidricos=alertaRestricaoHidrica(s)
  if(alertasHidricos.length)sections.push(alertasHidricos.join('; ').toUpperCase())

  const diurese=medidaDiureseP6(s)
  const svd=diureseSvdEvolucaoP6(s,diurese)
  const via=viaUrinariaEvolucaoP6(s)||(s.diureseSemSvd==='fralda'?'Fralda':'')
  const padrao=(s.p6Integracoes?.padraoUrinario||'').trim()
  const aspecto=(s.p6Integracoes?.aspectoUrinario||s.svdAspecto||'').trim()
  const {medida,horas,presente}=diurese
  const anuria=s.diureseSemSvd==='anurico'||padrao==='Anúria'
  let urine='DIURESE NÃO INFORMADA'
  if(svd)urine=svd
  else if(medida){
    const forma=via==='Fralda'?' EM FRALDA':via&&via!=='Não quantificada'?' '+via.toUpperCase():''
    urine=(presente?'DIURESE PRESENTE':'DIURESE')+forma+' DE '+medida
    if(anuria)urine+=', ANÚRIA REGISTRADA'
  }else if(anuria)urine='DIURESE AUSENTE (ANÚRIA)'
  else if(via==='Fralda')urine='DIURESE EM FRALDA'
  else if(via)urine='DIURESE '+via.toUpperCase()
  if(padrao&&padrao!=='Anúria'&&padrao!==via&&!(medida&&padrao==='Não quantificada'))urine+=', '+padrao.toUpperCase()
  if(aspecto)urine+=', ASPECTO '+aspecto.toUpperCase()
  if(setor==='Enfermaria'){
    const detalhe=s.diureseEnfermariaP6==='ausente'?'':svd
    sections.push(...linhasEliminacoesP6(s,detalhe).map(l=>l.toLocaleUpperCase('pt-BR')))
    if(medida&&!svd&&s.diureseEnfermariaP6!=='ausente')sections.push(urine)
    if(s.balanco)sections.push('BH '+s.balanco+' ML')
  }else{
    if(s.balanco)urine+=', BH '+s.balanco+' ML'+(horas&&!medida&&!svd?' EM '+horas+'H':'')
    else urine+=via==='Fralda'&&!medida?', BALANÇO HÍDRICO PREJUDICADO':', BALANÇO HÍDRICO NÃO INFORMADO'
    sections.push(urine)
  }
  const posicaoDispositivos=sections.length
  const dispositivos=linhasDispositivosEvolucaoP6(s)
  const hemodialise=textoHemodialiseControlesP6(s,dataPlantao)

  const nutrition: string[] = []
  const dieta=sondaDigestivaP6(s.dietaVia||'')?'ENTERAL':s.dietaVia
  nutrition.push(dieta ? 'EM DIETA ' + dieta.toUpperCase() : 'DIETA NÃO INFORMADA')
  nutrition.push(glucoseText(s))
  if(setor!=='Enfermaria'){
  if (s.evac === 'sim') nutrition.push('EVACUAÇÕES PRESENTES' + (s.evacAspecto?.trim()&&!/^(NORMAIS?|NORMAL)$/i.test(s.evacAspecto.trim()) ? ' ' + s.evacAspecto.trim().toUpperCase() : ''))
  else if (s.evac === 'nao') nutrition.push('SEM EVACUAÇÕES NO PERÍODO')
  else nutrition.push('EVACUAÇÕES NÃO REGISTRADAS')
  }
  sections.push(nutrition.filter(Boolean).join(', '))
  if(formatoLaboratorio==='padrao')adicionarLaboratorioPadrao(s,dataPlantao,sections)
  const inicio=concordancia(sections.slice(0,posicaoDispositivos).join('. ').replace('VASOATIVAS. AOS CONTROLES:','VASOATIVAS, AOS CONTROLES:'),s.sexo)
  const fim=concordancia(sections.slice(posicaoDispositivos).join('. '),s.sexo)
  // As unidades têm caixa própria (g/dL, mEq/L) e não passam por concordancia().
  const achados=formatoLaboratorio==='achados'?laboratorioEvolucaoAParteP6(s,dataPlantao,setor):''
  return [unidadeDiureseP6(inicio),...dispositivos,hemodialise,fim,achados].filter(Boolean).join('. ')+'.'
}

function adicionarLaboratorioPadrao(s:LeitoState,dataPlantao:string,sections:string[]){
  const coletas=coletasUltimoDiaP6(s.labHistory||[])
  if(coletas.length){
    sections.push('AO LABORATÓRIO: '+coletas.map(c=>[c.date.split('-').reverse().join('/'),c.horaColeta,resultadosEmLinhaLabP6(c,s)].filter(Boolean).join(' ')).join(' • '))
  }else{
  const ultimo=linhasHistoricoLabP6(s.labHistory||[])[0]?.item
  const textoMaisRecente=(texto:string)=>{
    if(!texto.trim())return ''
    const blocos=separarLaboratoriosPorData(texto,Number(dataPlantao.slice(0,4))||new Date().getFullYear())
    const datados=blocos.filter(bloco=>bloco.date).sort((a,b)=>b.date.localeCompare(a.date))
    return datados.filter(b=>b.date===datados[0]?.date).map(b=>b.text).join(' • ')||texto
  }
  const valores=ultimo?.values
  const temValores=valores&&Object.entries(valores).some(([key,value])=>key==='outrosExames'?Array.isArray(value)&&value.length>0:typeof value==='string'&&value.trim())
  const source=temValores?[
    ...LAB_FIELDS.flatMap(([key,label])=>valores[key]?.trim()?[label+' '+valores[key]]:[]),
    ...(valores.outrosExames||[]).map(item=>item.nome+' '+item.valor)
  ].join('; '):textoMaisRecente(ultimo?ultimo.text||'':s.outrosLaboratorios||'')
  const labsPorExame=new Map<string,string>()
  const unrecognized:string[]=[]
  const numeric=(raw:string)=>{const n=Number(raw.replace(/\.(?=\d{3}(?:\D|$))/g,'').replace(',','.'));return Number.isFinite(n)?n:null}
  const aliases=[
    {re:/^(?:leuco(?:citos|citos)?|leuc[oó]citos|wbc)\b/i,low:4000,high:11000,below:'LEUCOPENIA',above:'LEUCOCITOSE',unit:'/mm³',count:true},
    {re:/^(?:k|pot[aá]ssio)\b/i,low:3.5,high:5.0,below:'HIPOCALEMIA',above:'HIPERCALEMIA',unit:'mEq/L'},
    {re:/^(?:na|s[oó]dio)\b/i,low:135,high:145,below:'HIPONATREMIA',above:'HIPERNATREMIA',unit:'mEq/L'},
    {re:/^(?:cr|creat|creatinina)\b/i,low:0.6,high:1.3,below:'CREATININA REDUZIDA',above:'CREATININA ELEVADA',unit:'mg/dL'},
    {re:/^(?:hb|hemoglobina)\b/i,low:s.sexo==='Feminino'?12:13,high:s.sexo==='Feminino'?16:17,below:'ANEMIA',above:'HEMOGLOBINA ELEVADA',unit:'g/dL'},
    {re:/^(?:ht|hemat[oó]crito)\b/i,low:s.sexo==='Feminino'?36:40,high:s.sexo==='Feminino'?46:52,below:'HEMATÓCRITO REDUZIDO',above:'HEMATÓCRITO ELEVADO',unit:'%'},
    {re:/^(?:plaq|plaquetas)\b/i,low:150000,high:450000,below:'TROMBOCITOPENIA',above:'TROMBOCITOSE',unit:'/mm³',count:true},
    {re:/^(?:mg|magn[eé]sio)\b/i,low:1.7,high:2.4,below:'HIPOMAGNESEMIA',above:'HIPERMAGNESEMIA',unit:'mg/dL'},
    {re:/^(?:u|ur|ureia|ur[eé]ia)\b/i,low:15,high:45,below:'UREIA REDUZIDA',above:'UREIA ELEVADA',unit:'mg/dL'},
    {re:/^(?:fa|fosfatase alcalina)\b/i,low:40,high:130,below:'FOSFATASE ALCALINA REDUZIDA',above:'FOSFATASE ALCALINA ELEVADA',unit:'U/L'},
    {re:/^(?:ggt|gama.?gt|gama.?glutamiltransferase)\b/i,low:8,high:61,below:'GGT REDUZIDA',above:'GGT ELEVADA',unit:'U/L'},
    {re:/^(?:tgo|ast)\b/i,low:0,high:40,below:'TGO REDUZIDA',above:'TGO ELEVADA',unit:'U/L'},
    {re:/^(?:tgp|alt)\b/i,low:0,high:41,below:'TGP REDUZIDA',above:'TGP ELEVADA',unit:'U/L'},
    {re:/^(?:bt|bilirrubina total)\b/i,low:0.2,high:1.2,below:'BILIRRUBINA TOTAL REDUZIDA',above:'HIPERBILIRRUBINEMIA',unit:'mg/dL'},
    {re:/^(?:bd|bilirrubina direta)\b/i,low:0,high:0.3,below:'BILIRRUBINA DIRETA REDUZIDA',above:'BILIRRUBINA DIRETA ELEVADA',unit:'mg/dL'},
    {re:/^(?:inr)\b/i,low:0.8,high:1.2,below:'INR REDUZIDO',above:'INR ELEVADO',unit:''},
    {re:/^(?:tp|tempo de protrombina)\b/i,low:10,high:14,below:'TP REDUZIDO',above:'TP PROLONGADO',unit:'s'},
    {re:/^(?:ttpa|aptt)\b/i,low:25,high:35,below:'TTPA REDUZIDO',above:'TTPA PROLONGADO',unit:'s'},
    {re:/^(?:ph)\b/i,low:7.35,high:7.45,below:'ACIDEMIA',above:'ALCALEMIA',unit:''},
    {re:/^(?:hco3|bicarbonato)\b/i,low:22,high:26,below:'BICARBONATO REDUZIDO',above:'BICARBONATO ELEVADO',unit:'mmol/L'},
    {re:/^(?:ca|c[aá]lcio total)\b/i,low:8.5,high:10.5,below:'HIPOCALCEMIA',above:'HIPERCALCEMIA',unit:'mg/dL'},
    {re:/^(?:p|f[oó]sforo)\b/i,low:2.5,high:4.5,below:'HIPOFOSFATEMIA',above:'HIPERFOSFATEMIA',unit:'mg/dL'}
  ]
  // Detecta cada nome de exame, inclusive quando exames consecutivos não têm separador.
  // Datas são metadados e não devem interromper o reconhecimento dos exames.
  const clean=source.replace(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g,' ').replace(/\b\d{4}-\d{2}-\d{2}\b/g,' ')
  const names=String.raw`(?:fosfatase\s+alcalina|bilirrubina\s+(?:total|direta)|tempo\s+de\s+protrombina|c[aá]lcio\s+total|leuc[oó]citos|leucocitos|hemoglobina|hemat[oó]crito|creatinina|plaquetas|pot[aá]ssio|magn[eé]sio|bicarbonato|f[oó]sforo|s[oó]dio|gama.?glutamiltransferase|gama.?gt|leuco|wbc|plaq|creat|ureia|ur[eé]ia|lactato|pcr|lipase|amilase|troponina|glicose|glicemia|tgo|tgp|ast|alt|ggt|ttpa|aptt|hco3|inr|ph|hb|ht|na|cr|mg|ur|u|fa|bt|bd|tp|ca|k|p)`
  const pattern=new RegExp('(^|[^\\p{L}\\p{N}])('+names+')\\s*[:=\\-]?\\s*(\\d+(?:[.,]\\d+)?)','giu')
  const matches=Array.from(clean.matchAll(pattern))
  let cursor=0
  for(const match of matches){
    const start=(match.index||0)+match[1].length
    const prefix=clean.slice(cursor,start).replace(/[\s,;|\/\-–—:.]+/g,' ').trim()
    if(prefix)unrecognized.push(prefix)
    const label=match[2],raw=match[3],def=aliases.find(x=>x.re.test(label))
    const n=numeric(raw)
    if(!def||n===null){unrecognized.push(label+' '+raw)}
    else{
      const v=def.count&&n<100?n*1000:n
      const chave=def.re.source
      if(v<def.low||v>def.high)labsPorExame.set(chave,(v<def.low?def.below:def.above)+' '+raw+(def.unit?' ('+def.unit+')':''))
      else labsPorExame.delete(chave)
    }
    cursor=start+match[0].length-match[1].length
  }
  const remainder=clean.slice(cursor).replace(/[\s,;|\/\-–—:.]+/g,' ').trim()
  if(remainder)unrecognized.push(remainder)
  const labs=[...labsPorExame.values()]
  if(labs.length)sections.push('AO LABORATÓRIO: '+labs.join(', '))
  else if(source&&unrecognized.length===0)sections.push('AO LABORATÓRIO, SEM ALTERAÇÕES SIGNIFICATIVAS')
  if(unrecognized.length)sections.push('EXAMES SEM INTERPRETAÇÃO AUTOMÁTICA: '+[...new Set(unrecognized)].join('; ').toUpperCase())
  }
}

export function gerarEvolucaoCompactaLeito(s: LeitoState, plantao: Plantao, numero: number, setor='UTI') {
  downloadTextPdf('evolucao-modelo-corrido-leito-'+rotuloLeitoP6(setor,numero)+'-'+(plantao.data||'plantao')+'.pdf','EVOLUÇÃO MÉDICA — LEITO '+rotuloLeitoP6(setor,numero),[
    {heading:'LEITO '+rotuloLeitoP6(setor,numero)+(s.iniciais?' - '+s.iniciais:''),lines:[evolutionText(s,plantao.data,setor)]},
  ])
}

export function EvolucaoPlantaoButton({ plantao, states, premium, setor='UTI' }: { plantao: Plantao; states: Record<number,LeitoState>; premium: boolean; setor?:string }) {
  const gerar = () => {
    const sections=Array.from({length:10},(_,index)=>{
      const numero=index+1
      const data=states[numero]||loadLeito(numero,setor)?.data
      if(!data||!String(data.nomeCompleto||data.iniciais||data.diag||'').trim())return null
      return {heading:'LEITO '+rotuloLeitoP6(setor,numero)+(data.iniciais?' - '+data.iniciais:''),lines:[evolutionText(data,plantao.data,setor)]}
    }).filter(Boolean) as {heading:string;lines:string[]}[]
    if(!sections.length)return alert('Nenhum leito preenchido.')
    abrirEvolucoesEditaveis('evolucoes-'+(plantao.data||'plantao')+'.pdf','EVOLUÇÕES '+nomeSetorP6(setor).toUpperCase()+' - '+(plantao.turno||'PLANTÃO'),sections,setor)
  }

  if (!premium) return null

  return (
    <div className="flex flex-wrap gap-2" data-p6-acoes="linha">
    <button type="button" onClick={()=>abrirUltimaEvolucaoEditavel(setor)} className="min-h-11 rounded-md border border-primary/40 px-3 py-2 text-sm font-semibold text-primary" data-p6-acao="secundaria">Abrir última edição salva</button>
    <button
      type="button"
      onClick={gerar}
      className="flex h-11 items-center justify-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary" data-p6-acao="documento"
    >
      <FileDown className="size-4" />
      PDF de evoluções por leito
    </button>
    </div>
  )
}



