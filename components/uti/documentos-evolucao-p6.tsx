'use client'
import {linhasEliminacoesP6} from '@/lib/funcoes-eliminacoes-p6'
import {linhasBundleEvolucaoP6} from '@/lib/bundle-evolucao-p6'
import type {LeitoState} from '@/lib/uti'
import {DVAS,SEDATIVOS,infusaoAtiva,doseDva,nomeProfilaxiaAtual,prescricaoVisualAtual,PROBLEMAS,computeAutoProblems,isProblemaAtivo} from '@/lib/uti'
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
import {filtrarSecoesEvolucaoP6,preencherAusenciasEvolucaoP6} from '@/lib/configuracao-evolucao-p6'
import {textoSemGasometriasExcluidasP6} from '@/lib/gasometria'
type Extra=LeitoState&{hdaP6?:string;hdaDataP6?:string;admissoesP6?:{local:string;data:string;texto:string}[];evolucoesEstruturadasP6?:{data:string;hda:string;evolucao:string;exameFisico:string}[];evolucoesClinicasP6?:{data:string;texto:string}[];examesFisicosP6?:{id:string;data:string;geral:string;neurologico:string;cardiovascular:string;respiratorio:string;abdominal:string;geniturinario:string;extremidades:string}[]}
type Sec={heading:string;lines:string[]}
export type OpcoesEvolucaoTexto={incluirBundle?:boolean;chaveBundle?:string;todosLabs?:boolean;incluirAtbs?:boolean;topicosExcluidos?:string[]}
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
  secoes.push({heading:upper(heading),lines:itens.map(t=>'- '+t)})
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
 add('ANTIBIÓTICOS ATUAIS:',...(opcoes.incluirAtbs===false?[]:linhasAtb.length?linhasAtb:s.atbSim===false?['SEM']:[]))
 add('ANTIBIÓTICOS PRÉVIOS:',...(opcoes.incluirAtbs===false?[]:linhasPrev.length?linhasPrev:s.atbPrevSim===false?['SEM']:[]))


 const registrosDispositivos=s.p6Integracoes?.dispositivos||[]
 const normalizarDispositivo=(nome:string)=>norm(normalizarNomeDispositivoP6(nome)).replace(/\bSONDA NASOGASTRICA\b/g,'SNG').replace(/\bSONDA NASOENTERAL\b/g,'SNE').replace(/\bTUBO OROTRAQUEAL\b/g,'TOT').replace(/\bIOT\b/g,'TOT')
 const ladoDispositivo=(valor:string)=>{const v=norm(valor);return ['E','ESQ','ESQUERDO','ESQUERDA'].includes(v)?'ESQUERDO':['D','DIR','DIREITO','DIREITA'].includes(v)?'DIREITO':valor}
 const ativosTopicos=registrosDispositivos.filter(d=>!d.retirado)
 const ativosDispositivos=ativosTopicos.map(d=>{
  const nome=normalizarDispositivo(d.nome)
  const eDreno=/DRENO TORACICO|PIGTAIL PLEURAL/.test(nome)
  return {chave:nome+' '+(eDreno?ladoDispositivo(d.local||'SEM LADO'):'').toLocaleUpperCase('pt-BR'),texto:[d.nome,eDreno?ladoDispositivo(d.local||''):d.local,d.data?fmtDate(d.data):''].filter(Boolean).join(' — '),dreno:eDreno}
 })
 // Campos legados só são fallback quando o tópico ainda não tem registro.
 // Registro retirado impede que o dispositivo reapareça como ativo.
 const tipoJaRegistrado=(alvo:string)=>registrosDispositivos.some(d=>normalizarDispositivo(d.nome)===normalizarDispositivo(alvo))
 const legadoAtivo:string[]=[]
 if(s.cvcSim&&!tipoJaRegistrado('CVC'))legadoAtivo.push(['CVC',s.cvcTxt,s.cvcImplante?fmtDate(s.cvcImplante):''].filter(Boolean).join(' — '))
 if(s.svdSim&&!tipoJaRegistrado('SVD'))legadoAtivo.push(['SVD',s.svdImplante?fmtDate(s.svdImplante):''].filter(Boolean).join(' — '))
 if(s.sngSim&&!tipoJaRegistrado('SNG'))legadoAtivo.push(['SNG',s.sngImplante?fmtDate(s.sngImplante):''].filter(Boolean).join(' — '))
 if((s.o2Interface==='iot'||s.o2Interface==='tqt')&&!tipoJaRegistrado(s.o2Interface==='iot'?'TOT':'TQT'))legadoAtivo.push([s.o2Interface==='iot'?'TOT':'TQT',s.viaAereaImplante?fmtDate(s.viaAereaImplante):''].filter(Boolean).join(' — '))
 const contagemDrenos=new Map<string,number>()
 for(const item of ativosDispositivos)if(item.dreno)contagemDrenos.set(item.chave,(contagemDrenos.get(item.chave)||0)+1)
 const vistosDrenos=new Map<string,number>()
 const linhasDispositivosAtivos=ativosDispositivos.map(item=>{
  if(!item.dreno||contagemDrenos.get(item.chave)===1)return item.texto
  const n=(vistosDrenos.get(item.chave)||0)+1;vistosDrenos.set(item.chave,n)
  return item.texto+' ('+n+'/'+contagemDrenos.get(item.chave)+')'
 })
 const linhasDispositivosAtivosFinal=[...linhasDispositivosAtivos,...legadoAtivo]
 const dispositivosPrevios=registrosDispositivos.filter(d=>Boolean(d.retirado)).map(d=>{
  const nome=normalizarDispositivo(d.nome)
  const local=/DRENO TORACICO|PIGTAIL PLEURAL/.test(nome)?ladoDispositivo(d.local||''):d.local
  const status='RETIRADO EM '+fmtDate(d.retirado!)
  return [d.nome,local,status].filter(Boolean).join(' — ')
 })
 add('DISPOSITIVOS:',...linhasDispositivosAtivosFinal,...dispositivosPrevios)

 const sedativos=SEDATIVOS.filter(d=>s.sedoSim&&s.sedo?.[d.k]?.on).map(d=>{
  const v=s.sedo[d.k]
  const dose=v.vazao?.trim()?doseSedo(d.k,v.conc||'',v.vazao,s.peso):null
  return [d.n,dose!==null&&Number.isFinite(dose)&&CALCULOS_SEDO[d.k]?Number(dose.toPrecision(4)).toLocaleString('pt-BR',{maximumFractionDigits:8})+' '+CALCULOS_SEDO[d.k].unit:v.vazao?v.vazao+' ML/H':''].filter(Boolean).join(' — ')
 })
 const linhaStop=(tipo:'dva'|'sedo')=>{
  const stop=tipo==='dva'?s.dvaStop:s.sedoStop
  if(!stop)return []
  const nomes=nomesStopInfusao(s,tipo)
  const data=tipo==='dva'?s.dvaStopData:s.sedoStopData
  const hora=tipo==='dva'?s.dvaStopHora:s.sedoStopHora
  return (nomes.length?nomes:[tipo==='dva'?'DROGAS VASOATIVAS':'SEDAÇÃO']).map(nome=>['STOP '+nome,data?fmtDate(data):'DATA NÃO INFORMADA',hora?'ÀS '+hora:'HORÁRIO NÃO INFORMADO'].join('; '))
 }
 add('SEDAÇÃO:',...sedativos,...(!s.sedoSim&&s.confirmacoes?.sedo?['SEM SEDAÇÃO E ANALGESIA']:linhaStop('sedo')))
 const dvas=DVAS.flatMap(d=>{
  const v=s.dva?.[d.k]
  if(!s.dvaSim||!infusaoAtiva(v))return []
  const dose=doseDva(d.k,v.conc,v.vazao,s.peso)
  return [[d.n,dose!==null&&Number.isFinite(dose)?Number(dose.toPrecision(4)).toLocaleString('pt-BR',{maximumFractionDigits:8})+' '+unidadeDoseDva(d.k):v.vazao?v.vazao+' ML/H':''].filter(Boolean).join(' — ')]
 })
 if(_setor!=='Enfermaria'||dvas.length)add('DROGAS VASOATIVAS:',...dvas,...(!s.dvaSim&&s.confirmacoes?.dva?['SEM DROGAS VASOATIVAS']:linhaStop('dva')))
 add('PROFILAXIAS:',s.tevSim?'TEV: '+(nomeProfilaxiaAtual(s.tevTxt,'tev')||'SIM'):'TEV: NÃO',s.lamgSim?'LAMG: '+(nomeProfilaxiaAtual(s.lamgTxt,'lamg')||'SIM'):'LAMG: NÃO')
 add('PARÂMETROS VENTILATÓRIOS:',(_setor==='Enfermaria'&&estadoGeralTexto(s)?'PACIENTE EM '+estadoGeralTexto(s)+', ':'')+respiratoryText(s,_setor))
 add('AVALIAÇÃO NEUROLÓGICA:',line('RASS',s.rass),line('BPS',s.bps),line('GLASGOW',[s.glasgowOcular?'O'+s.glasgowOcular:'',s.glasgowVerbal?'V'+s.glasgowVerbal:'',s.glasgowMotora?'M'+s.glasgowMotora:''].filter(Boolean).join(' ')),line('PUPILAS',s.pupilas),line('DESCRIÇÃO',s.neuroDescricao))
 add('HEMODIÁLISE:',s.hdSim?(s.hdTxt||'EM USO'):'')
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
  const vias=[/\b(?:ORAL|VO|MISTA)\b/.test(n)&&'VIA ORAL',/\b(?:ENTERAL|SNE|SNG|MISTA)\b/.test(n)&&'ENTERAL',/\b(?:PARENTERAL|NPT)\b/.test(n)&&'PARENTERAL'].filter(Boolean)
  return vias.length?vias:valor.trim()?[valor.replace(/^DIETA\s*:?\s*/i,'').split(/\s+[—–-]\s+/)[0]]:[]
 }
 const dieta=ordens.filter(t=>/^DIETA\b/.test(tipoOrdem(t)))
 add('DIETA:',...new Set(viasDieta(s.dietaVia||dieta.map(t=>t.texto).join(' / '))))
 const hidratacao=ordens.filter(t=>/^HIDRATACAO\b/.test(tipoOrdem(t)))
 const hidroEv=hidratacao.filter(t=>/\bVENOSA\b/.test(tipoOrdem(t))).map(t=>t.texto)
 const hidroOral=s.hidroVia==='oral_gavagem'||s.hidroVia==='ambas'||hidratacao.some(t=>/\b(?:ORAL|GAVAGEM)\b/.test(tipoOrdem(t)))
 add('HIDRATAÇÃO:',...(hidroOral?['VIA ORAL/GAVAGEM']:[]),...hidroEv)
 add('PRESCRIÇÃO:',...ordens.filter(t=>t.origem==='adicionada'&&!/^(?:DIETA|HIDRATACAO|ANTIBIOTICO)\b/.test(tipoOrdem(t))).map(t=>t.texto))
 add('SINAIS VITAIS:',line('FC',faixa(vitais.fcMin,vitais.fcMax)||classeVital(s.fc)||(s.fcAfericoes||[]).join(' — ')||leituras(controle?.fcAfericoes)),line('PA',faixa(s.pasMin&&s.padMin?s.pasMin+'/'+s.padMin:'',s.pasMax&&s.padMax?s.pasMax+'/'+s.padMax:'')||classeVital(s.pa)||(s.paAfericoes||[]).map(a=>a.pas+'/'+a.pad).join(' — ')||controle?.paAfericoes?.map(a=>a.pas+'/'+a.pad).join(' — ')),line('FR',s.fr||leituras(controle?.frAfericoes)),line('SPO2',[faixa(s.spo2Min,s.spo2Max)||s.spo2||leituras(controle?.spo2Afericoes),vitais.spo2Status].filter(Boolean).join(' — ')),line('TEMPERATURA',[vitais.tempStatus,s.temp||leituras(controle?.tempAfericoes)].filter(Boolean).join(' — ')),line('GLICEMIA',[s.glicemia,faixa(vitais.glicemiaMin,vitais.glicemiaMax)||s.glicemiaValor||leituras(controle?.glicemiaAfericoes)].filter(Boolean).join(' — ')),...(_setor==='Enfermaria'?[...linhasEliminacoesP6(s),line('BALANÇO HÍDRICO',s.balanco)]:[]))
 if(_setor!=='Enfermaria')add('DIURESE E BALANÇO HÍDRICO:',line('DIURESE',[s.p6Integracoes?.diureseMl?s.p6Integracoes.diureseMl+' ML':s.svdDebito?s.svdDebito+' ML':leituras(controle?.diureseAfericoes),s.p6Integracoes?.diureseHoras?s.p6Integracoes.diureseHoras+' H':'',s.p6Integracoes?.viaUrinaria,s.diureseSemSvd].filter(Boolean).join(' — ')),line('BALANÇO HÍDRICO',s.balanco))
 if(_setor!=='Enfermaria')add('EVACUAÇÃO:',[s.evac==='sim'?'EVACUAÇÕES PRESENTES':s.evac==='nao'?'SEM EVACUAÇÕES NO PERÍODO':'EVACUAÇÕES NÃO REGISTRADAS',s.evac&&s.evacUltima?fmtDate(s.evacUltima):'',s.evac==='sim'?s.evacAspecto:''].filter(Boolean).join(' — '))

 const hda=x.hdaP6??ultima?.hda??''
 add('HDA:',hda)
 const admissoes=(x.admissoesP6||[]).filter(item=>item.texto.trim())
 if(_setor!=='Enfermaria')add('ADMISSÕES:',...admissoes.map(item=>[item.local,fmtDate(item.data),item.texto].filter(Boolean).join(' — ')))
 const evolucao=evolucaoAtual===undefined?(ultima?.evolucao||x.evolucoesClinicasP6?.at(-1)?.texto||''):evolucaoAtual.trim()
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

 const labsSalvos=(s.labHistory||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))
 const labsRecentes=opcoes.todosLabs?labsSalvos:labsSalvos.slice(0,2)
 const labs=labsRecentes.flatMap(item=>{
  const texto=item.text?textoSemGasometriasExcluidasP6(item.text,item.date,s):Object.entries(item.values||{}).filter(([,v])=>String(v||'').trim()).map(([key,value])=>key==='outrosExames'&&Array.isArray(value)?value.map(v=>v.nome+' '+v.valor).join('; '):key.toUpperCase()+' '+value).join('; ')
  return texto?['('+fmtDate(item.date)+'): '+texto]:[]
 })
 if(!labsRecentes.length){
  const atual=[
   s.labTexto,s.outrosLabs,s.outrosLaboratorios,
   [s.hb&&'HB '+s.hb,s.ht&&'HT '+s.ht,s.leuco&&'LEUCO '+s.leuco,s.plaquetas&&'PLAQUETAS '+s.plaquetas,s.creat&&'CR '+s.creat,s.ureia&&'UR '+s.ureia,s.sodio&&'NA '+s.sodio,s.potassio&&'K '+s.potassio,s.magnesio&&'MG '+s.magnesio,s.tp&&'TP '+s.tp,s.ttpa&&'TTPA '+s.ttpa,s.inr&&'INR '+s.inr,s.tgo&&'TGO '+s.tgo,s.tgp&&'TGP '+s.tgp].filter(Boolean).join('; ')
  ].filter((item):item is string=>Boolean(item))
  labs.push(...atual)
 }
 add('LABORATÓRIO:',...labs)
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






