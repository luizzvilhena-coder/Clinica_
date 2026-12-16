'use client'
import {linhasHistoricoLabP6,resultadosEmLinhaLabP6} from '@/lib/laboratorio-gasometria-p6'
import {doseSedo,CALCULOS_SEDO} from '@/lib/preparos-infusao'
import { nomeSetorP6, rotaSetor, rotuloLeitoP6 } from '@/lib/setores-p6'
import { pendenciasVisiveisP6 } from './pendencias-alertas-p6'
import { FileDown } from 'lucide-react'
import { DVAS, SEDATIVOS, condutasAutomaticas, prescricaoVisualAtual, itemPontualOuCondicional, itemDeHorario, doseDva, type LeitoState } from '@/lib/uti'
import type { Plantao } from '@/lib/leito-storage'
import {itemPrescricaoCuidadoP6} from '@/lib/cuidados-prescricao-p6'
import {seccionarPrescricao} from '@/lib/seccionar-prescricao'
import { downloadPlantaoColumnsPdf } from '@/lib/pdf-download'
import {mapaPerfisP6,rotuloPassagemPerfilP6,type CategoriaPerfilP6} from '@/lib/perfil-paciente-p6'
const preserveCodes=(v:string)=>String(v||'').replace(/\b(svd|tot|tqt|cvc|sng|sne|tev|lamg|aas|atb|atbs|d1|df|hd|trs|rx|tc)\b/gi,m=>m.toUpperCase())
const sentence=(v:string)=>String(v||'').toLocaleLowerCase('pt-BR').replace(/(^|[.!?]\s+)(\p{L})/gu,(_,prefix,letter)=>prefix+letter.toLocaleUpperCase('pt-BR'))
const e=(v:string)=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]||c))
const dataExt=(iso:string)=>{if(!iso)return '—';const [y,m,d]=iso.split('-');return y&&m&&d?`${d.padStart(2,'0')}/${m.padStart(2,'0')}/${y}`:iso}
const ul=(a:string[],vazio='—')=>a.length?'<ul>'+a.map(x=>'<li>'+e(preserveCodes(sentence(x)))+'</li>').join('')+'</ul>':'<p>'+e(preserveCodes(sentence(vazio)))+'</p>'
const dataCurta=(iso:string)=>iso?dataExt(iso):''
const REFERENCIAS_PDF:Record<string,[number,number]>={
 leuco:[4000,11000],plaquetas:[150000,450000],creat:[0.6,1.3],ureia:[10,50],sodio:[135,145],potassio:[3.5,5.1],magnesio:[1.7,2.4]
}
function numeroPdf(raw:string):number {
 const t=raw.trim()
 return Number(/^\d{1,3}(?:\.\d{3})+$/.test(t)?t.replace(/\./g,''):t.includes(',')?t.replace(/\./g,'').replace(',','.'):t)
}
function labComSetas(texto:string,s:LeitoState){
 const sexo=String(s.sexo||'').toLowerCase()
 const campos:[string,RegExp][]=[
  ['hb',/\b(?:hemoglobina|hb)\b\s*[:=-]?\s*(\d+(?:[,.]\d+)?)/gi],
  ['ht',/\b(?:hemat[oó]crito|ht)\b\s*[:=-]?\s*(\d+(?:[,.]\d+)?)/gi],
  ['leuco',/\b(?:leuc[oó]citos?|leuco)\b\s*[:=-]?\s*(\d+(?:[.,]\d+)?)/gi],
  ['plaquetas',/\b(?:plaquetas?|plaq)\b\s*[:=-]?\s*(\d+(?:[.,]\d+)?)/gi],
  ['creat',/\b(?:creatinina|creat|cr)\b\s*[:=-]?\s*(\d+(?:[,.]\d+)?)/gi],
  ['ureia',/\b(?:ureia|ur[eé]ia|ur|u)\b\s*[:=-]?\s*(\d+(?:[,.]\d+)?)/gi],
  ['sodio',/\b(?:s[oó]dio|na)\b\s*[:=-]?\s*(\d+(?:[,.]\d+)?)/gi],
  ['potassio',/\b(?:pot[aá]ssio|k)\b\s*[:=-]?\s*(\d+(?:[,.]\d+)?)/gi],
  ['magnesio',/\b(?:magn[eé]sio|mg)\b\s*[:=-]?\s*(\d+(?:[,.]\d+)?)/gi]
 ]
 let resultado=texto
 for(const [campo,rg] of campos){
  const faixa=campo==='hb'?(sexo.startsWith('masculino')?[13.5,17.5]:sexo.startsWith('feminino')?[12,16]:null):
   campo==='ht'?(sexo.startsWith('masculino')?[41,53]:sexo.startsWith('feminino')?[36,46]:null):REFERENCIAS_PDF[campo]
  if(!faixa)continue
  resultado=resultado.replace(rg,(match,valor:string)=>{
   const n=numeroPdf(valor)
   return Number.isFinite(n)?match+(n>faixa[1]?' ↑':n<faixa[0]?' ↓':''):match
  })
 }
 return resultado
}

const linhaLab=(s:LeitoState,_hoje:string)=>{
 const coleta=linhasHistoricoLabP6(s.labHistory||[]).find(({item})=>item.date)?.item
 if(coleta){
  const resultados=resultadosEmLinhaLabP6(coleta,s)
  return resultados?dataExt(coleta.date)+(coleta.horaColeta?' · '+coleta.horaColeta:'')+' — '+resultados:''
 }
 return (s.outrosLaboratorios||'').trim()
}
const linhasImagem=(s:LeitoState):string[]=>{
 const linhas:string[]=[]
 // Só resultados com texto; uma solicitação de exame não é laudo.
 for(const item of s.examesImagem||[]){
  if(!item.laudo?.trim())continue
  linhas.push([item.tipo?.trim()||'Exame de imagem',item.data?dataCurta(item.data):'',item.laudo.trim()].filter(Boolean).join(' — '))
 }
 // Registros das versões antigas, ainda utilizados por alguns pacientes.
 for(const item of s.examesImagem!==undefined?[]:s.tcOutros||[])if(item.texto?.trim())linhas.push([item.texto.trim(),item.data?dataCurta(item.data):''].filter(Boolean).join(' — '))
 if(s.examesImagem===undefined&&s.tcLaudo?.trim())linhas.push('TC — '+s.tcLaudo.trim())
 if(s.examesImagem===undefined&&s.rxAchados?.trim())linhas.push(['RX',s.rxData?dataCurta(s.rxData):'',s.rxAchados.trim()].filter(Boolean).join(' — '))
 return [...new Set(linhas)]
}
const normalHorario=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,'')
const ordemEncerrada=(v:string)=>/\b(?:SUSPENS[OA]|SUSPENDER|ENCERRAD[OA]|DESCONTINUAD[OA]|NAO ADMINISTRAR|NAO USAR|STOP)\b/i.test(v.normalize('NFD').replace(/[\u0300-\u036f]/g,''))
const resumoPrescricao=(s:LeitoState)=>{
 const itensPassagem=prescricaoVisualAtual(s).flatMap(item=>{
  const texto=item.texto.trim(),fonte=item.sourceText||texto
  if(!texto||itemPrescricaoCuidadoP6(item))return []
  // Dieta e procedimentos já aparecem nos seus próprios tópicos.
  if(/^\s*(?:\d+[.)]\s*)?(?:DIETA|HIDRATA[ÇC][ÃA]O|HEMODI[ÁA]LISE|RESTRI[ÇC][ÃA]O H[ÍI]DRICA)\b/i.test(fonte))return []
  const detalhes=item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:s.prescManualDetalhes?.[String(item.index)]
  const flags=item.sourceText?s.prescEditadosMarcadores?.[item.sourceText]:s.prescManualMarcadores?.[String(item.index)]
  const lida=seccionarPrescricao(texto)
  const horario=detalhes?.aprazamento?.trim()||lida.detalhes.aprazamento||''
  const condicional=[texto,fonte,horario,detalhes?.modoAdministracao].filter(Boolean).join(' ')
  if(flags?.sos||flags?.acm||lida.marcadores.sos||lida.marcadores.acm||ordemEncerrada(condicional)||itemPontualOuCondicional(condicional))return []
  const horarioInformado=!!horario&&!/^[-–—]+$|^n[ãa]o informad[oa]$|^sem hor[áa]rio$/i.test(horario)
  if(!horarioInformado&&!itemDeHorario(texto))return []
  return [horarioInformado&&!normalHorario(texto).includes(normalHorario(horario))?texto+' · '+horario:texto]
 })

 const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim()
 const limpar=(v:string)=>{
  let t=v.replace(/^(?:Profilaxia (?:TEV|LAMG)|Antibiótico|Hidratação (?:Venosa|Oral\/Gavagem)):\s*/i,'').replace(/\s*\(Início:\s*[^)]*\)/gi,'').replace(/\s*—\s*(?:Concentração|Vazão):/gi,' — ').trim()
  if(/^Dieta/i.test(v))return t
  // Conservar o volume total de hidratação, mas não diluentes de medicamentos.
  if(/^(?:Hidratação|SF\s*0[,\.]9|SG\s*\d|Ringer|Água livre)/i.test(v))return t
  if(/\b(?:INSULINA|REGULAR|NPH)\b/i.test(t)&&/\b(?:CONFORME\s+(?:DEXTRO|GLICEMIA)|ESCALA\s+(?:M[ÓO]VEL|DE\s+CORRE[CÇ][AÃ]O))\b/i.test(t))return ''
  t=t.replace(/\s*\bD1\s*[:\-]?\s*(?:\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})\b/gi,'').replace(/\s*\bDF\s*[:\-]?\s*(?:\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})\b/gi,'')
  t=t.replace(/\s*\+\s*\d+(?:[,.]\d+)?\s*(?:ML\s*)?(?:SF\s*0[,\.]9%|SG\s*\d+%|SORO FISIOL[ÓO]GICO)(?:\s*\[[^\]]*\])?/gi,'')
    .replace(/\s*\+\s*DILUENTE\s*(?:EV|IV)?/gi,'')
    .replace(/\s*\b(?:1\s*AMP\s*\+\s*)?DILUENTE\b/gi,'')
    .replace(/\b(ONDANSETRONA)\s+\d+(?:[,.]\d+)?\s*MG\s*\/\s*ML\b/gi,'$1 1 ampola')
    .replace(/\b(DIPIRONA)\s+1\s*AMP(?:OLA)?\b/gi,'$1 1 g')
    .replace(/\b(DIPIRONA)\s+\d+(?:[,.]\d+)?\s*MG\s*\/\s*ML\s*[-–—]?\s*1\s*AMP(?:OLA)?\b/gi,'$1 1 g')
    .replace(/\b(\d+(?:[,.]\d+)?\s*(?:MG|G|MCG|UI))\s*[-–—]?\s*1\s*AMP(?:OLA)?\b/gi,'$1')
    .replace(/\s*[-–—]\s*[-–—]\s*/g,' — ').replace(/\s{2,}/g,' ').replace(/\s*[-–—+]\s*$/,'').trim()
  return t
 }
 const prioridade=(v:string)=>{
  if(/^Dieta/i.test(v))return 0
  if(/^Hidrata[cç][aã]o/i.test(v)||/^(?:[ÁA]gua livre|SF\s*0[,\.]9|Ringer|SG\s*\d)/i.test(v))return 1
  if(/^Antibi[oó]tico/i.test(v)||s.atbs.some(a=>a.nome&&normal(v).startsWith(normal(a.nome))))return 2
  if(/^Profilaxia/i.test(v)||[s.tevTxt,s.lamgTxt].some(t=>t&&normal(v).startsWith(normal(t).split(' ')[0])))return 3
  if(SEDATIVOS.some(d=>normal(v).startsWith(normal(d.n))))return 4
  if(DVAS.some(d=>normal(v).startsWith(normal(d.n))))return 5
  return 6
 }
 const seen=new Set<string>()
 return itensPassagem.filter(v=>!itemPontualOuCondicional(v)).map((v,i)=>({v,i})).sort((a,b)=>prioridade(a.v)-prioridade(b.v)||a.i-b.i).map(x=>limpar(x.v)).filter(v=>{
  const key=normal(v)
  if(!key||seen.has(key))return false
  seen.add(key);return true
 })
}
function sinaisRegistrados(s:LeitoState){
 const limpo=(v:unknown)=>String(v??'').trim().replace(/^[-–—]+$/,'')
 const pressoes=(s.paAfericoes||[]).filter(x=>Number.isFinite(x.pas)&&Number.isFinite(x.pad)).map(x=>x.pas+'/'+x.pad)
 const frequencias=(s.fcAfericoes||[]).filter(Number.isFinite)
 const pares=(a:unknown,b:unknown)=>[limpo(a),limpo(b)].filter(Boolean).join(' a ')
 const temp=limpo(s.temp)
 const diurese=limpo(s.p6Integracoes?.diureseMl)||limpo(s.svdDebito)
 return [
  ['PA',limpo(s.pa)||pressoes.join(' / ')||pares(limpo(s.pasMin)&&limpo(s.padMin)?s.pasMin+'/'+s.padMin:'',limpo(s.pasMax)&&limpo(s.padMax)?s.pasMax+'/'+s.padMax:'')],
  ['FC',limpo(s.fc)||frequencias.join(' / ')],
  ['FR',limpo(s.fr)],
  ['SpO₂',limpo(s.spo2)||pares(s.spo2Min,s.spo2Max)],
  ['Temperatura',temp?temp+' °C':s.febreSim?'Febre':s.hipotermiaSim?'Hipotermia':''],
  ['Glicemia',[limpo(s.glicemiaValor),limpo(s.glicemia)].filter(Boolean).join(' · ')],
  ['Diurese',diurese||({anurico:'Anúria',fralda:'Em fralda'} as Record<string,string>)[s.diureseSemSvd]||''],
  ['Balanço hídrico',limpo(s.balanco)],
  ['Evacuação',s.evac==='sim'?limpo(s.evacAspecto)||'Sim':s.evac==='nao'?['Não',limpo(s.evacUltima)&&'Última: '+dataExt(s.evacUltima)].filter(Boolean).join(' · '):''],
 ].map(([rotulo,valor])=>valor?rotulo+': '+valor:rotulo)
}
function bloco(n:number,s:LeitoState,hoje:string,setor:string,premium=false){
 const atuais=((s as LeitoState & {avaliacoesEspecialistasP6?:Array<{especialidade:string;data?:string;conduta?:string}>}).avaliacoesEspecialistasP6||[]).filter(v=>v.especialidade?.trim()&&v.conduta?.trim())
 const legados=Object.entries(s.avaliacaoPreviaDetalhes||{}).filter(([nome,v])=>!!s.avaliacaoPreviaEspecialistas?.[nome]&&!!v.conduta?.trim()).map(([especialidade,v])=>({especialidade,data:v.data,conduta:v.conduta}))
 const porEspecialidade=new Map<string,{especialidade:string;data?:string;conduta?:string}>()
 for(const v of [...legados,...atuais]){
  const chave=v.especialidade.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g,' ')
  const anterior=porEspecialidade.get(chave)
  if(!anterior||(v.data||'')>=(anterior.data||''))porEspecialidade.set(chave,v)
 }
 const especialistas=[...porEspecialidade.values()].map(v=>[v.especialidade,v.data?dataExt(v.data):'',v.conduta?.trim()].filter(Boolean).join(' — '))
 const pend=pendenciasVisiveisP6(s).map(p=>[p.nome,p.detalhe?.trim(),p.prazo?'Prazo: '+dataExt(p.prazo):''].filter(Boolean).join(' — '))
 const metas=[...(s.metas||[]).filter(Boolean),...(s.metasHistoricoP6||[]).map(m=>[m.categoria,m.descricao,m.status?'Status: '+m.status:'',m.indicador?'Indicador: '+m.indicador:'',m.alvo?'Alvo: '+m.alvo+(m.unidade?' '+m.unidade:''):'',m.valorAtual?'Atual: '+m.valorAtual+(m.unidade?' '+m.unidade:''):'',m.prazo?'Reavaliar: '+dataExt(m.prazo):'',m.plano,m.observacoes].filter(Boolean).join(' — ')).filter(Boolean)]
  const atb=s.atbSim?s.atbs.filter(a=>a.nome).map(a=>[a.nome,a.data?'D1 '+dataExt(a.data):'',a.fim?'DF '+dataExt(a.fim):''].filter(Boolean).join(' — ')):[]
 const prev=s.atbPrevSim?s.atbsPrev.filter(a=>a.nome).map(a=>`${a.nome}${a.data?' — D1 '+dataExt(a.data):''}${a.fim?' — DF '+dataExt(a.fim):''}`):[]
  const culturas=[
  ...Object.entries(s.culturas||{}).flatMap(([nome,c])=>{
   if(!c)return []
   const itens=[{data:c.data,detalhe:c.detalhe,sensibilidade:c.sensibilidade},...(c.coletas||[]).map(x=>({data:x.data,detalhe:x.detalhe,sensibilidade:x.sensibilidade})),...(c.resultados||[]).map(x=>({data:x.resultadoData||x.coletaData||'',detalhe:x.detalhe,sensibilidade:x.sensibilidade}))]
   return itens.filter(x=>c.on||x.data?.trim()||x.detalhe?.trim()||x.sensibilidade?.trim()).map(x=>[nome,x.data?.trim()?'coleta '+dataExt(x.data):'',x.detalhe?.trim()||'PENDENTE',x.sensibilidade?.trim()?'Sensibilidade: '+x.sensibilidade.trim():''].filter(Boolean).join(' — '))
  }),
  ...(s.outrasCulturas||[]).filter(x=>x.texto?.trim()).map(x=>[x.texto.trim(),x.data?.trim()?dataExt(x.data):''].filter(Boolean).join(' — '))
 ]
 const dva=s.dvaSim?DVAS.flatMap(d=>{const x=s.dva?.[d.k];if(!x?.vazao)return [];const dose=doseDva(d.k,x.conc,x.vazao,s.peso);return [d.n+': '+(dose!==null?Number(dose.toFixed(3)).toLocaleString('pt-BR')+(d.k==='vasopressina'?' UI/min':d.k==='nitroglicerina'?' mcg/min':' mcg/kg/min'):x.vazao+' mL/h')]}):[]
 if(s.dvaStop)dva.push('STOP DVA'+(s.dvaStopData?' — '+dataExt(s.dvaStopData):''))
 const sed=s.sedoSim?SEDATIVOS.flatMap(f=>{const x=s.sedo?.[f.k];if(!x?.on)return [];const dose=doseSedo(f.k,x.conc||'',x.vazao,s.peso);return [f.n+': '+(dose!==null?Number(dose.toFixed(3)).toLocaleString('pt-BR')+' '+CALCULOS_SEDO[f.k].unit:x.vazao?x.vazao+' mL/h':'vazão pendente')]}):[]
 if(s.sedoStop)sed.push('STOP SEDAÇÃO'+(s.sedoStopData?' — '+dataExt(s.sedoStopData):'')+(s.sedoStopHora?' às '+s.sedoStopHora:''))
 const vitais=sinaisRegistrados(s)
 // A hidratação continua disponível como suporte, sem misturar com medicamentos.
 const hidratacao=premium?prescricaoVisualAtual(s).filter(item=>/^HIDRATA[ÇC][ÃA]O\s+(?:VENOSA|ORAL\/GAVAGEM):/i.test(item.sourceText||item.texto)&&item.texto.trim()&&!ordemEncerrada(item.texto)).map(item=>item.texto.replace(/^HIDRATA[ÇC][ÃA]O\s+/i,'')):[]
 const lab=labComSetas(linhaLab(s,hoje),s)
 const imagem=linhasImagem(s)
 const troca=(iso:string)=>iso?' · troca '+dataExt(iso):''
 const disp:string[]=[]
 const tipo=(n:string)=>{const v=n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
  if(/\b(SNG|SNE|SONDA NASO)/.test(v))return 'SNG/SNE'
  if(/\b(SVD|SONDA VESICAL)/.test(v))return 'SVD'
  if(/\b(CVC|CATETER VENOSO CENTRAL)/.test(v))return 'CVC'
  if(/\b(TOT|TUBO OROTRAQUEAL|IOT)/.test(v))return 'TOT'
  if(/\b(TQT|TRAQUEOSTOM)/.test(v))return 'TQT'
  return v.trim()
 }
 const integrados=(s.p6Integracoes?.dispositivos||[]).filter(x=>!x.retirado&&x.nome?.trim())
 const vistos=new Set<string>()
 for(const x of integrados){
  const id=tipo(x.nome)+'|'+(x.local||'').trim().toUpperCase()+'|'+(x.data||'')
  if(vistos.has(id))continue
  vistos.add(id)
  disp.push([x.nome,x.local,x.data?dataExt(x.data):'',x.debito?'Débito '+x.debito+' mL':'',x.aspecto].filter(Boolean).join(' — '))
 }
 const existentes=new Set(integrados.map(x=>tipo(x.nome)))
 const incluir=(id:string,texto:string)=>{if(!existentes.has(id)&&!vistos.has(id)){vistos.add(id);disp.push(texto)}}
 if(s.o2Interface==='tqt'||s.o2Sim&&s.o2Interface==='iot'){const t=s.o2Interface==='iot'?'TOT':'TQT';incluir(t,t+' — '+dataExt(s.viaAereaImplante)+troca(s.viaAereaTroca))}
 if(s.sngSim)incluir('SNG/SNE','SNG/SNE — '+dataExt(s.sngImplante)+troca(s.sngTroca))
 if(s.svdSim)incluir('SVD','SVD — '+dataExt(s.svdImplante)+troca(s.svdTroca))
 if(s.cvcSim)incluir('CVC','CVC'+(s.cvcTxt?' — '+s.cvcTxt:'')+' — '+dataExt(s.cvcImplante)+troca(s.cvcTroca))
 if(s.outrosDispositivosSim)(s.outrosDispositivos||[]).filter(Boolean).forEach(x=>incluir(tipo(x),x))
 const posPcr=!!s.probOverride?.pospcr
 const posPcrData=s.pcrData?dataExt(s.pcrData):''
 const posPcrLinha=posPcr?['Pós-PCR',posPcrData?'em '+posPcrData:'',s.pcrHora?'às '+s.pcrHora:'',s.pcrCiclos?'· '+s.pcrCiclos+' ciclos':''].filter(Boolean).join(' '):''
 return `<section class="leito"><h2>Leito ${rotuloLeitoP6(setor,n)}${s.nomeCompleto ? ' — '+e(sentence(s.nomeCompleto)) : ''}</h2><div class="cols">
 <div class="col"><h3>Identificação</h3><b>HIPÓTESE DIAGNÓSTICA</b><p>${e([s.diag,s.diagSecundaria,posPcr?'Pós-PCR'+(posPcrData?' · '+posPcrData:''):''].filter(Boolean).join(' / ').toLocaleUpperCase('pt-BR')||'—')}</p><b>Idade</b><p>${e(s.idade||'—')} anos</p><b>Admissão hospitalar</b><p>${e(dataCurta(s.admissaoHospital||'')||'—')}</p><b>Admissão no setor</b><p>${e(dataCurta(s.admissaoSetor||'')||'—')}</p><b>Antecedentes pessoais</b><p>${e(sentence(s.antecedentes||'—'))}</p><b>Alergias</b><p>${e(sentence(s.alergias||'—'))}</p></div>
 <div class="col"><h3>Dieta / Suporte / Dispositivos</h3><b>Dieta</b><p>${e(s.dietaVia?(s.dietaVia==='Zero'?'Dieta zero':s.dietaVia+(s.dietaTipo?' — '+s.dietaTipo:'')+(s.dietaVazao?' — '+s.dietaVazao+' ml/h':'')):'—')}${s.restricaoHidrica&&s.limiteHidrico24h?' — Restrição hídrica: '+e(s.limiteHidrico24h)+' mL/24h':''}</p>${hidratacao.length?`<b>Hidratação</b>${ul(hidratacao)}`:''}<b>Sedação</b>${ul(sed,'SEM')}${posPcrLinha?`<b>Pós-PCR</b><p>${e(posPcrLinha)}</p>`:''}<b>Drogas vasoativas</b>${ul(dva,'SEM')}<b>Dispositivos</b>${ul(disp)}<b>Profilaxias</b>${ul([s.tevSim?'TEV: '+(s.tevTxt||'SIM'):'TEV:SEM',s.lamgSim?'LAMG: '+(s.lamgTxt||'SIM'):'LAMG:SEM'].filter(Boolean),'SEM')}<b>Sinais vitais do leito</b>${ul(vitais)}</div>
 <div class="col"><h3>ATB / CULTURAS / LABORATÓRIO</h3><b>ATBS ATUAIS</b>${ul(atb,'SEM')}<b>ATBS PRÉVIOS</b>${ul(prev,'SEM')}<b>Culturas</b>${ul(culturas,'SEM')}<b>LABORATÓRIO</b><p class="linha">${e((lab||'—').toLocaleUpperCase('pt-BR'))}</p></div>
 <div class="col"><h3>Especialidades / Imagem</h3><b>Especialidades</b>${ul(especialistas)}<b>Exames de imagem</b>${ul(imagem)}</div>
 <div class="col"><h3>Pendências / Condutas</h3><b>Pendências</b>${ul(pend)}<b>Condutas</b>${ul([...condutasAutomaticas(s,setor).map(t=>s.condutasEditadas?.[t]??t).filter(Boolean),...s.condutas.filter(Boolean)])}${premium?`<b>Prescrição</b>${ul(resumoPrescricao(s),'Nenhuma medicação de horário registrada')}`:""}</div>
 </div></section>`
}
export type PassagemEditavel={title:string;leito?:number;perfil?:{categoria:CategoriaPerfilP6;numero?:number;rotulo:string};columns:{title:string;entries:{label:string;text:string}[]}[]}[]
export async function montarPassagem(hoje:string,setor:string,premium=false,_editavel=false):Promise<PassagemEditavel>{
 const resposta=await fetch(rotaSetor('/api/leito?todos=1',setor),{cache:'no-store'})
 if(!resposta.ok)throw new Error('Não foi possível consultar todos os leitos no banco.')
 const payload=await resposta.json()
 if(!Array.isArray(payload.leitos))throw new Error('Lista de leitos indisponível no banco.')
 const registros=new Map<number,LeitoState>(payload.leitos.filter((item:{numero:number;dados?:LeitoState})=>item.dados).map((item:{numero:number;dados:LeitoState})=>[item.numero,item.dados]))
 const prioridades=mapaPerfisP6(Object.fromEntries(registros))
  const beds=Array.from({length:10},(_,i)=>{
   const dados=registros.get(i+1)
   if(!dados||!Object.values(dados).some(v=>typeof v==='string'&&v.trim()))return null
   const doc=new DOMParser().parseFromString(bloco(i+1,dados,hoje,setor,premium),'text/html')
   const columns=Array.from(doc.querySelectorAll('.col')).map(col=>{
    const title=col.querySelector('h3')?.textContent?.trim()||'Dados'
    const entries:{label:string;text:string}[]=[]
    let label=''
    for(const el of Array.from(col.querySelectorAll('b,p,li'))){
     const text=el.textContent?.trim()||''
     if(el.tagName==='B'){label=text;continue}
     if(text){entries.push({label,text});label=''}
    }
    return {title:title.toLocaleUpperCase('pt-BR'),entries:entries.map(item=>({label:item.label.toLocaleUpperCase('pt-BR'),text:item.text.toLocaleUpperCase('pt-BR')}))}
   })
   const perfil=prioridades[i+1]
   return {leito:i+1,title:('Leito '+rotuloLeitoP6(setor,i+1)+(perfil?' — '+rotuloPassagemPerfilP6(perfil):'')+(dados.nomeCompleto?' — '+sentence(dados.nomeCompleto):'')).toLocaleUpperCase('pt-BR'),
    perfil:perfil?{categoria:perfil.categoria,numero:perfil.ordemGrupo,rotulo:perfil.rotulo}:undefined,columns}
  }).filter((x):x is NonNullable<typeof x>=>x!==null)
  // A passagem é organizada pelo número físico do leito, NUNCA
  // pela categoria/ordem de instabilidade (que é apenas um selo visual).
  return beds.sort((a,b)=>(a.leito||0)-(b.leito||0))
}
export function tituloPassagem(plantao:Plantao,hoje:string,hospital:string,setor:string){return ('PASSAGEM DE PLANTÃO - '+nomeSetorP6(setor).toUpperCase()+' - '+(plantao.turno||'PLANTÃO')+' | '+(hospital||'Hospital não informado')+' | '+dataCurta(plantao.data||hoje)).toLocaleUpperCase('pt-BR')}
export function RelatorioPlantaoButton({plantao,hoje,hospital,setor,premium=false}:{plantao:Plantao;hoje:string;hospital:string;setor:string;premium?:boolean}){
 const gerar=async()=>{
  try{
   const beds=await montarPassagem(hoje,setor,premium)
   if(!beds.length){alert('Nenhum leito preenchido.');return}
   downloadPlantaoColumnsPdf('passagem-plantao-'+(plantao.data||hoje)+'.pdf',tituloPassagem(plantao,hoje,hospital,setor),beds)
  }catch(error){alert(error instanceof Error?error.message:'Não foi possível montar a passagem.')}
 }
 return <button type="button" onClick={gerar} className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"><FileDown className="size-4"/>Passagem de Plantão — PDF</button>
}



