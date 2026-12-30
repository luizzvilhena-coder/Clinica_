'use client'
import {dispositivoEvolucaoP6,viaUrinariaEvolucaoP6,unidadeDiureseP6,medidaDiureseP6,diureseSvdEvolucaoP6,sedoanalgesiaInativaP6,sondaDigestivaP6,linhasDispositivosEvolucaoP6,textoHemodialiseControlesP6} from '@/lib/controles-dispositivos-p6'
import {linhasEliminacoesP6} from '@/lib/funcoes-eliminacoes-p6'
import {linhasBundleEvolucaoP6} from '@/lib/bundle-evolucao-p6'
import type {LeitoState} from '@/lib/uti'
import {calcTfg,DVAS,SEDATIVOS,infusaoAtiva,doseDva,nomeProfilaxiaAtual,prescricaoVisualAtual,PROBLEMAS,computeAutoProblems,isProblemaAtivo} from '@/lib/uti'
import {doseSedo,CALCULOS_SEDO,unidadeDoseDva} from '@/lib/preparos-infusao'
import {problemasAtivosP6} from '@/lib/problemas-ativos-p6'
import {normalizarNomeDispositivoP6} from '@/lib/nomes-dispositivos-p6'
import {nomeAntibioticoCardP6} from '@/lib/antibioticos-alias-p6'
import {itensLinhaUnicaP6} from '@/lib/itens-linha-unica-p6'
import {registrosCulturasCompactosP6} from '@/lib/culturas-importacao'
import {respiratoryText,estadoGeralTexto} from './evolucao-plantao'
import {nomesStopInfusao} from '@/lib/stop-infusao'
import {pendenciasVisiveisP6} from './pendencias-alertas-p6'
import {montarSecoesEvolucaoPediatrica} from '@/lib/evolucao-pediatrica'
import {expandirExclusoesEvolucaoP6,filtrarSecoesEvolucaoP6,preencherAusenciasEvolucaoP6} from '@/lib/configuracao-evolucao-p6'
import {linhasHistoricoLabP6,resultadosEmLinhaLabP6} from '@/lib/laboratorio-gasometria-p6'
type Extra=LeitoState&{hdaP6?:string;hdaDataP6?:string;admissoesP6?:{local:string;data:string;texto:string}[];evolucoesEstruturadasP6?:{data:string;hda:string;evolucao:string;exameFisico:string}[];evolucoesClinicasP6?:{data:string;texto:string}[];examesFisicosP6?:{id:string;data:string;geral:string;neurologico:string;cardiovascular:string;respiratorio:string;abdominal:string;geniturinario:string;extremidades:string}[]}
type Sec={heading:string;lines:string[]}
export type OpcoesEvolucaoTexto={incluirBundle?:boolean;chaveBundle?:string;todosLabs?:boolean;incluirAtbs?:boolean;controlesNoTextoCorrido?:boolean;topicosExcluidos?:string[]}
export function montarEvolucaoP6(s:LeitoState,hoje:string,_setor:string,evolucaoAtual?:string,opcoes:OpcoesEvolucaoTexto={}):Sec[]{
 const x=s as Extra
 const ultima=x.evolucoesEstruturadasP6?.at(-1)
 const exame=x.examesFisicosP6?.at(-1)
 const secoes:Sec[]=[]
 const upper=(value:unknown)=>String(value??'').replace(/\s*\|\s*/g,'; ').trim().toLocaleUpperCase('pt-BR')
 const linhas=(...values:unknown[])=>values.flatMap(value=>{
  if(value===null||value===undefined)return []
  const text=String(value)
  return text.split(/\r?\n/).map(line=>line.trim().replace(/^[-•*]\s*/, '')).filter(Boolean)
 }).map(upper).filter(Boolean)
 const add=(heading:string,...values:unknown[])=>{
  // Um hífen por TC ou especialista; texto de cada laudo/parecer corrido,
  // sem adicionar hífens por quebra de linha no próprio registro.
  const corrido=heading==='EXAMES DE IMAGEM:'||heading==='AVALIAÇÃO:'||heading==='AVALIAÇÃO DE ESPECIALISTAS:'
  const itens=corrido?values.map(v=>String(v??'').split(/\r?\n/)
    .map(l=>l.trim().replace(/^[-•*]\s*/, '')).join('\n').trim())
    .filter(Boolean).map(upper):linhas(...values)
  secoes.push({heading:upper(heading),lines:itens.map(t=>'- '+(t.startsWith('DIURESE')?unidadeDiureseP6(t):t))})
 }
 const fmtDate=(date:string)=>/^\d{4}-\d{2}-\d{2}$/.test(date)?date.split('-').reverse().join('/'):date
 const line=(label:string,value:unknown)=>String(value??'').trim()?label+': '+String(value).trim():''
 const norm=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]+/gi,' ').trim().toLocaleUpperCase('pt-BR')

 add('NOME COMPLETO:',s.nomeCompleto||s.iniciais||'')
 add('IDADE:',s.idade?String(s.idade)+' ANOS':'')
 if(_setor==='Pediatria')add('HIPÓTESE DIAGNÓSTICA:',...itensLinhaUnicaP6(s.diag||''))
 else secoes.push({heading:'HIPÓTESE DIAGNÓSTICA:',lines:s.diag?.trim()?[s.diag.trim().toLocaleUpperCase('pt-BR')]:[]})
 add('DIAGNÓSTICO SECUNDÁRIO:',...itensLinhaUnicaP6(s.diagSecundaria||''))
 add('ANTECEDENTES PESSOAIS:',...itensLinhaUnicaP6(s.antecedentes||''))
 add('ALERGIAS:',...itensLinhaUnicaP6(s.alergias||''))
 if(_setor==='Pediatria')add('ANTECEDENTES FAMILIARES:',...itensLinhaUnicaP6(s.pediatricHistory?.familiares||''))
 if(_setor!=='Pediatria'||s.procedencia?.trim())add('PROCEDÊNCIA:',...itensLinhaUnicaP6(s.procedencia||''))
 add('RECONCILIAÇÃO MEDICAMENTOSA:',...itensLinhaUnicaP6(s.reconciliacaoMedicamentosa||''))
 add('CULTURAS:',...registrosCulturasCompactosP6(s).map(c=>c.linha))

 const atbAtuais=(s.atbSim?s.atbs:[]).filter(a=>a.nome.trim())
 const linhasAtb=[...new Set(atbAtuais.map(atb=>[nomeAntibioticoCardP6(atb.nome),atb.data?'(D1: '+fmtDate(atb.data)+')':''].filter(Boolean).join(' ')))]
 const linhasPrev=[...new Set((s.atbPrevSim?s.atbsPrev:[]).filter(a=>a.nome.trim()).map(a=>[nomeAntibioticoCardP6(a.nome),a.fim?'(FINALIZAÇÃO: '+fmtDate(a.fim)+')':a.data?'(INÍCIO: '+fmtDate(a.data)+')':''].filter(Boolean).join(' ')))]
 add('ANTIMICROBIANOS ATUAIS:',...(opcoes.incluirAtbs===false?[]:linhasAtb.length?linhasAtb:s.atbSim===false?['SEM']:[]))
 add('ANTIMICROBIANOS PRÉVIOS:',...(opcoes.incluirAtbs===false?[]:linhasPrev.length?linhasPrev:s.atbPrevSim===false?['SEM']:[]))


 const evolucao=evolucaoAtual===undefined?(ultima?.evolucao||x.evolucoesClinicasP6?.at(-1)?.texto||''):evolucaoAtual.trim()
 const ocultos=expandirExclusoesEvolucaoP6(opcoes.topicosExcluidos||[])
 const narrativa=ocultos.has('EVOLUCAO')?'':upper(evolucao)
 const registrosDispositivos=s.p6Integracoes?.dispositivos||[]
 const normalizarDispositivo=(nome:string)=>norm(normalizarNomeDispositivoP6(nome)).replace(/\bSONDA NASOGASTRICA\b/g,'SNG').replace(/\bSONDA NASOENTERAL\b/g,'SNE').replace(/\bTUBO OROTRAQUEAL\b/g,'TOT').replace(/\bIOT\b/g,'TOT')
 const ladoDispositivo=(valor:string)=>{const v=norm(valor);return ['E','ESQ','ESQUERDO','ESQUERDA'].includes(v)?'ESQUERDO':['D','DIR','DIREITO','DIREITA'].includes(v)?'DIREITO':valor}
 const dispositivosPrevios=registrosDispositivos.filter(d=>Boolean(d.retirado)&&dispositivoEvolucaoP6(d.nome)).map(d=>{
  const nome=normalizarDispositivo(d.nome)
  const local=/DRENO TORACICO|PIGTAIL PLEURAL/.test(nome)?ladoDispositivo(d.local||''):d.local
  const status='RETIRADO EM '+fmtDate(d.retirado!)
  return [d.nome,local,status].filter(Boolean).join(' — ')
 })

 const sedativos=SEDATIVOS.filter(d=>s.sedoSim&&!s.sedoStop&&s.sedo?.[d.k]?.on).map(d=>{
  const v=s.sedo[d.k]
  const dose=v.vazao?.trim()?doseSedo(d.k,v.conc||'',v.vazao,s.peso):null
  return [d.n,dose!==null&&Number.isFinite(dose)&&CALCULOS_SEDO[d.k]?Number(dose.toPrecision(4)).toLocaleString('pt-BR',{maximumFractionDigits:8})+' '+CALCULOS_SEDO[d.k].unit:v.vazao?v.vazao+' ML/H':''].filter(Boolean).join(' — ')
 })
 const linhaStopDva=()=>{
  if(!s.dvaStop)return []
  const nomes=nomesStopInfusao(s,'dva')
  const data=s.dvaStopData,hora=s.dvaStopHora
  return (nomes.length?nomes:['DROGAS VASOATIVAS']).map(nome=>['STOP '+nome,data?fmtDate(data):'DATA NÃO INFORMADA',hora?'ÀS '+hora:'HORÁRIO NÃO INFORMADO'].join('; '))
 }
 const situacaoSedo=sedoanalgesiaInativaP6(s)
 if(s.sedoSim&&!s.sedoStop)add('SEDAÇÃO:',...sedativos)
 else if(situacaoSedo&&!narrativa.includes(situacaoSedo))add('SEDAÇÃO:',situacaoSedo)
 const dvas=DVAS.flatMap(d=>{
  const v=s.dva?.[d.k]
  if(!s.dvaSim||!infusaoAtiva(v))return []
  const dose=doseDva(d.k,v.conc,v.vazao,s.peso)
  return [[d.n,dose!==null&&Number.isFinite(dose)?Number(dose.toPrecision(4)).toLocaleString('pt-BR',{maximumFractionDigits:8})+' '+unidadeDoseDva(d.k):v.vazao?v.vazao+' ML/H':''].filter(Boolean).join(' — ')]
 })
 if(_setor!=='Enfermaria'||dvas.length)add('DROGAS VASOATIVAS:',...dvas,...(!s.dvaSim&&s.confirmacoes?.dva?['SEM DROGAS VASOATIVAS']:linhaStopDva()))
 add('PROFILAXIAS:',s.tevSim?'TEV: '+(nomeProfilaxiaAtual(s.tevTxt,'tev')||'SIM'):'TEV: NÃO',s.lamgSim?'LAMG: '+(nomeProfilaxiaAtual(s.lamgTxt,'lamg')||'SIM'):'LAMG: NÃO')
 add('PARÂMETROS VENTILATÓRIOS:',(_setor==='Enfermaria'&&estadoGeralTexto(s)?'PACIENTE EM '+estadoGeralTexto(s)+', ':'')+respiratoryText(s,_setor))
 add('AVALIAÇÃO NEUROLÓGICA:',line('RASS',s.rass),line('BPS',s.bps),line('GLASGOW',[s.glasgowOcular?'O'+s.glasgowOcular:'',s.glasgowVerbal?'V'+s.glasgowVerbal:'',s.glasgowMotora?'M'+s.glasgowMotora:''].filter(Boolean).join(' ')),line('PUPILAS',s.pupilas),line('DESCRIÇÃO',s.neuroDescricao))
 if(!opcoes.controlesNoTextoCorrido)add('HEMODIÁLISE:',textoHemodialiseControlesP6(s,hoje))
 const vitais=s as LeitoState&{fcMin?:string;fcMax?:string;glicemiaMin?:string;glicemiaMax?:string;tempStatus?:string;spo2Status?:string}
 const classeVital=(v:string)=>_setor==='Enfermaria'&&/^(?:HEMODINAMICAMENTE )?(?:ESTÁVEL|INSTÁVEL)$/.test(v.trim().toLocaleUpperCase('pt-BR'))?'':v
 const controle=[...(s.p6ControlesHistorico||[])].sort((a,b)=>(b.data+' '+b.hora).localeCompare(a.data+' '+a.hora))[0]
 const faixa=(a?:string,b?:string)=>[a,b].filter((x,i,arr)=>x&&arr.indexOf(x)===i).join(' — ')
 const leituras=(v?:{valor:number}[])=>v?.map(a=>a.valor).join(' — ')||''
 const ordens=prescricaoVisualAtual(s)
 const tipoOrdem=(item:typeof ordens[number])=>norm(item.sourceText||item.texto)
 const viasDieta=(valor:string)=>{
  const n=norm(valor)
  if(/\b(?:ZERO|JEJUM|NPO)\b/.test(n))return ['ZERO']
  const vias=[/\b(?:ORAL|VO|MISTA)\b/.test(n)&&'VIA ORAL',(/\b(?:ENTERAL|MISTA)\b/.test(n)||sondaDigestivaP6(valor))&&'ENTERAL',/\b(?:PARENTERAL|NPT)\b/.test(n)&&'PARENTERAL'].filter(Boolean)
  return vias.length?vias:valor.trim()?[valor.replace(/^DIETA\s*:?\s*/i,'').split(/\s+[—–-]\s+/)[0]]:[]
 }
 const dieta=ordens.filter(t=>/^DIETA\b/.test(tipoOrdem(t)))
 add('DIETA:',...new Set(viasDieta(s.dietaVia||dieta.map(t=>t.texto).join(' / '))))
 const hidratacao=ordens.filter(t=>/^HIDRATACAO\b/.test(tipoOrdem(t)))
 const hidroEv=hidratacao.filter(t=>/\bVENOSA\b/.test(tipoOrdem(t))).map(t=>t.texto)
 const hidroOral=s.hidroVia==='oral_gavagem'||s.hidroVia==='ambas'||hidratacao.some(t=>/\b(?:ORAL|GAVAGEM)\b/.test(tipoOrdem(t)))
 add('HIDRATAÇÃO:',...(hidroOral?['VIA ORAL/GAVAGEM']:[]),...hidroEv)
 add('PRESCRIÇÃO:',...ordens.filter(t=>t.origem==='adicionada'&&!/^(?:DIETA|HIDRATACAO|ANTIBIOTICO)\b/.test(tipoOrdem(t))).map(t=>t.texto))
 const afericao=medidaDiureseP6(s)
 const svd=_setor==='Enfermaria'&&s.diureseEnfermariaP6==='ausente'?'':diureseSvdEvolucaoP6(s,afericao)
 const eliminacoes=_setor==='Enfermaria'?linhasEliminacoesP6(s,svd).filter(l=>l!==svd):[]
 add('SINAIS VITAIS:',line('FC',faixa(vitais.fcMin,vitais.fcMax)||classeVital(s.fc)||(s.fcAfericoes||[]).join(' — ')||leituras(controle?.fcAfericoes)),line('PA',faixa(s.pasMin&&s.padMin?s.pasMin+'/'+s.padMin:'',s.pasMax&&s.padMax?s.pasMax+'/'+s.padMax:'')||classeVital(s.pa)||(s.paAfericoes||[]).map(a=>a.pas+'/'+a.pad).join(' — ')||controle?.paAfericoes?.map(a=>a.pas+'/'+a.pad).join(' — ')),line('FR',s.fr||leituras(controle?.frAfericoes)),line('SPO2',[faixa(s.spo2Min,s.spo2Max)||s.spo2||leituras(controle?.spo2Afericoes),vitais.spo2Status].filter(Boolean).join(' — ')),line('TEMPERATURA',[vitais.tempStatus,s.temp||leituras(controle?.tempAfericoes)].filter(Boolean).join(' — ')),line('GLICEMIA',[s.glicemia,faixa(vitais.glicemiaMin,vitais.glicemiaMax)||s.glicemiaValor||leituras(controle?.glicemiaAfericoes)].filter(Boolean).join(' — ')),...(_setor==='Enfermaria'?[...eliminacoes,line('BALANÇO HÍDRICO',s.balanco)]:[]))
 const linhaSvd=svd&&!narrativa.includes(upper(svd))?svd:''
 const ocultarDiurese=ocultos.has('DIURESE E BALANCO HIDRICO/DIURESE')
 // Na configuração padrão o bloco de controles fica fechado. A SVD já aparecia em Dispositivos.
 const emDispositivos=_setor==='Enfermaria'||(ocultarDiurese&&ocultos.has('DIURESE E BALANCO HIDRICO/BALANCO HIDRICO'))
 if(_setor!=='Enfermaria'){
  const {volume,horas,taxa,medida}=afericao
  const valores=taxa?[medida]:[volume?volume+' ML':leituras(controle?.diureseAfericoes),horas?horas+' H':'']
  const jaDescrita=taxa&&narrativa.includes(upper(medida))
  const diurese=svd?linhaSvd:jaDescrita?'':line('DIURESE',[...valores,viaUrinariaEvolucaoP6(s),s.diureseSemSvd].filter(Boolean).join(' — '))
  add('DIURESE E BALANÇO HÍDRICO:',ocultarDiurese?'':diurese,line('BALANÇO HÍDRICO',s.balanco))
 }
 if(!opcoes.controlesNoTextoCorrido||dispositivosPrevios.length||(emDispositivos&&linhaSvd))
  add('DISPOSITIVOS:',emDispositivos?linhaSvd:'',...(opcoes.controlesNoTextoCorrido?[]:linhasDispositivosEvolucaoP6(s)),...dispositivosPrevios)
 if(_setor!=='Enfermaria')add('EVACUAÇÃO:',[s.evac==='sim'?'EVACUAÇÕES PRESENTES':s.evac==='nao'?'SEM EVACUAÇÕES NO PERÍODO':'EVACUAÇÕES NÃO REGISTRADAS',s.evac&&s.evacUltima?fmtDate(s.evacUltima):'',s.evac==='sim'?s.evacAspecto:''].filter(Boolean).join(' — '))

 const hda=x.hdaP6??ultima?.hda??''
 add('HDA:',hda)
 const admissoes=(x.admissoesP6||[]).filter(item=>item.texto.trim())
 if(_setor!=='Enfermaria')add('ADMISSÕES:',...admissoes.map(item=>[item.local,fmtDate(item.data),item.texto].filter(Boolean).join(' — ')))
 add('EVOLUÇÃO:',evolucao)

 const linhasExame=exame?[
  line('GERAL',exame.geral),
  line('NEUROLÓGICO',exame.neurologico),
  line('AC',exame.cardiovascular),
  line('AP',exame.respiratorio),
  line('ABD',exame.abdominal),
  line('GU',exame.geniturinario),
  line('EXTREMIDADES',exame.extremidades),
 ].filter(Boolean):x.examesFisicosP6!==undefined?[]:ultima?.exameFisico?.split(/\r?\n/).filter(value=>value.trim()&&!/^\s*(?:DATA|EXAME FÍSICO)\s*[:—-]?/i.test(value))||[]
 add('EXAME FÍSICO:',...linhasExame)

 const labsSalvos=linhasHistoricoLabP6(s.labHistory||[])
 const labsRecentes=opcoes.todosLabs?labsSalvos:labsSalvos.filter(({item})=>item.date===labsSalvos[0]?.item.date)
 const labs=labsRecentes.flatMap(({item})=>{
  const texto=resultadosEmLinhaLabP6(item,s)
  const quando=fmtDate(item.date)+(item.horaColeta?' · '+item.horaColeta:'')
  return texto?['('+quando+'): '+texto]:[]
 })
 if(!labsRecentes.length){
  const atual=[
   s.labTexto,s.outrosLabs,s.outrosLaboratorios,
   [s.hb&&'HB '+s.hb,s.ht&&'HT '+s.ht,s.leuco&&'LEUCO '+s.leuco,s.plaquetas&&'PLAQUETAS '+s.plaquetas,s.creat&&'CR '+s.creat,s.ureia&&'UR '+s.ureia,s.sodio&&'NA '+s.sodio,s.potassio&&'K '+s.potassio,s.magnesio&&'MG '+s.magnesio,s.tp&&'TP '+s.tp,s.ttpa&&'TTPA '+s.ttpa,s.inr&&'INR '+s.inr,s.tgo&&'TGO '+s.tgo,s.tgp&&'TGP '+s.tgp].filter(Boolean).join('; ')
  ].filter((item):item is string=>Boolean(item))
  labs.push(...atual)
 }
 const labsComClearance=labs.map(texto=>{
  if(_setor==='Pediatria'||Number(s.idade)<18||/\bCLCR\b/i.test(texto))return texto
  return texto.replace(/\b(?:CR|CREAT|CREATININA|CREA|CRA|CRE)\s*[:=]?\s*([\d.,]+)(?:\s*(mg\s*\/\s*dl|[µμu]mol\s*\/\s*l))?/i,(trecho,valor:string,unidade:string|undefined)=>{
   const clearance=calcTfg({...s,creat:valor+(unidade||''),outrosLaboratorios:'',labHistory:[]})
   return clearance!==null&&Number.isFinite(clearance)&&clearance>0
    ? trecho+' / CLCR '+clearance.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})
    : trecho
  })
 })
 add('LABORATÓRIO:',...labsComClearance)
 const gasometrias=s.gasometriasP6?.length?s.gasometriasP6:Object.values(s.gaso||{}).some(Boolean)?[{data:s.gasometriaAtualP6?.data||'',tipo:s.gasometriaAtualP6?.tipo||'',valores:s.gaso}]:[]
 add('GASOMETRIA:',...gasometrias.map(g=>[(g.data?'('+fmtDate(g.data)+')':''),g.tipo,Object.entries(g.valores).filter(([,v])=>v).map(([k,v])=>k.toUpperCase()+' '+v).join('; ')].filter(Boolean).join(': ')))

 const imagens=[
  ...(s.examesImagem||[]).filter(item=>!!item.laudo?.trim()).map(item=>[item.tipo+(item.data?' ('+fmtDate(item.data)+')':''),item.laudo].filter(Boolean).join(': ')),
  s.rxSim?['RX'+(s.rxData?' ('+fmtDate(s.rxData)+')':''),s.rxAchados].filter(Boolean).join(': '):'',
  ...Object.entries(s.tc||{}).filter(([,value])=>value?.on).map(([nome,value])=>['TC '+nome.toUpperCase(),value.data?fmtDate(value.data):''].filter(Boolean).join('; ')),
  s.tcLaudo,
  ...(s.tcOutros||[]).filter(value=>value.texto.trim()).map(value=>[value.texto,value.data?fmtDate(value.data):''].filter(Boolean).join('; '))
 ]
 add('EXAMES DE IMAGEM:',...imagens)
 const textoAvaliacao=(nome:string,data:string|undefined,texto:string)=>{
  const corpo=texto.split(/\r?\n/).map(l=>l.trim().replace(/^[-•*]\s*/, '')).filter(Boolean).join(' ')
  return [[nome,data?'('+fmtDate(data)+')':''].filter(Boolean).join(' '),corpo].filter(Boolean).join(': ')
 }
 const pareceres=Object.entries(s.avaliacaoPreviaDetalhes||{}).filter(([nome,item])=>s.avaliacaoPreviaEspecialistas?.[nome]&&item.conduta?.trim()).map(([nome,item])=>textoAvaliacao(nome,item.data,item.conduta))
 const avaliacoesImportadas=(s.avaliacoesEspecialistasP6||[]).filter(item=>item.conduta?.trim()).map(item=>textoAvaliacao(item.especialidade||'ESPECIALIDADE NÃO INFORMADA',item.data,item.conduta))
 const outrosPareceres=(s.avaliacaoPreviaOutros||[]).filter(item=>item.texto?.trim()).map(item=>textoAvaliacao('',item.data,item.texto))
 add('AVALIAÇÃO:',...new Map([...pareceres,...avaliacoesImportadas,...outrosPareceres].map(t=>[norm(t),t])).values())
 add('PROBLEMAS ATIVOS:',...problemasAtivosP6(s,_setor).map(p=>p.nome))

 const pendencias=pendenciasVisiveisP6(s)
 const vistos=new Set<string>()
 const pendenciasUnicas=pendencias.filter(item=>{
  const chave=norm(item.nome)
  if(vistos.has(chave))return false
  vistos.add(chave)
  return true
 })
 add('PENDÊNCIAS:',...pendenciasUnicas.map(item=>item.nome),...(s.pendOutrasTexto||'').split(/\r?\n/).filter(Boolean))
 add('METAS:',...new Map([...(s.metas||[]),...(s.metasHistoricoP6||[]).map(m=>m.descricao)].filter(Boolean).map(t=>[norm(t),t])).values())
 add('CONDUTA:',...(s.condutas||[]))
 const bundle=opcoes.incluirBundle===false?[]:linhasBundleEvolucaoP6(s,hoje,_setor,opcoes.chaveBundle)
 if(bundle.length)add('BUNDLE DE UTI:',...bundle)

 return _setor==='Pediatria'?montarSecoesEvolucaoPediatrica(s,hoje,filtrarSecoesEvolucaoP6(secoes,opcoes.topicosExcluidos),prescricaoVisualAtual(s).map(item=>item.texto),opcoes.todosLabs,opcoes.topicosExcluidos):preencherAusenciasEvolucaoP6(secoes,_setor)
}






