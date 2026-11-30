'use client'
import type {LeitoState} from '@/lib/uti'
import {DVAS,SEDATIVOS,infusaoAtiva,prescricaoVisualAtual,PROBLEMAS,computeAutoProblems,isProblemaAtivo} from '@/lib/uti'
import {nomesAlteracoesLaboratoriaisP6} from '@/lib/nomes-problemas-laboratoriais-p6'
import {normalizarNomeDispositivoP6} from '@/lib/nomes-dispositivos-p6'
import {respiratoryText} from './evolucao-plantao'
import {nomesStopInfusao} from '@/lib/stop-infusao'
import {pendenciasVisiveisP6} from './pendencias-alertas-p6'
import {montarSecoesEvolucaoPediatrica} from '@/lib/evolucao-pediatrica'
import {filtrarSecoesEvolucaoP6} from '@/lib/configuracao-evolucao-p6'
type Extra=LeitoState&{hdaP6?:string;hdaDataP6?:string;admissoesP6?:{local:string;data:string;texto:string}[];evolucoesEstruturadasP6?:{data:string;hda:string;evolucao:string;exameFisico:string}[];evolucoesClinicasP6?:{data:string;texto:string}[];examesFisicosP6?:{id:string;data:string;geral:string;neurologico:string;cardiovascular:string;respiratorio:string;abdominal:string;geniturinario:string;extremidades:string}[]}
type Sec={heading:string;lines:string[]}
export type OpcoesEvolucaoTexto={todosLabs?:boolean;incluirAtbs?:boolean;topicosExcluidos?:string[]}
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
 add('HIPÓTESE DIAGNÓSTICA:',s.diag)
 add('DIAGNÓSTICO SECUNDÁRIO:',s.diagSecundaria)
 add('ANTECEDENTES PESSOAIS:',s.antecedentes)
 add('ALERGIAS:',s.alergias)
 if(_setor==='Pediatria')add('ANTECEDENTES FAMILIARES:',s.pediatricHistory?.familiares)
 if(s.procedencia?.trim())add('PROCEDÊNCIA:',s.procedencia)
 add('RECONCILIAÇÃO MEDICAMENTOSA:',s.reconciliacaoMedicamentosa)

 const atbAtuais=(s.atbSim?s.atbs:[]).filter(a=>a.nome.trim())
 const linhasRxAtb=prescricaoVisualAtual(s).map(item=>item.texto).filter(text=>/^ANTIBI[ÓO]TICO\s*:/i.test(text))
 const linhasAtb=linhasRxAtb.map(text=>{
  const nome=norm(text.replace(/^ANTIBI[ÓO]TICO\s*:\s*/i,'').split(/\s+[—–-]\s+/)[0])
  const registro=atbAtuais.find(atb=>nome.includes(norm(atb.nome))||norm(atb.nome).includes(nome))
  return [text.replace(/^ANTIBI[ÓO]TICO\s*:\s*/i,''),registro?.data?'(D1: '+fmtDate(registro.data)+')':''].filter(Boolean).join(' ')
 })
 for(const atb of atbAtuais)if(!linhasRxAtb.some(text=>{
  const nome=norm(text.replace(/^ANTIBI[ÓO]TICO\s*:\s*/i,'').split(/\s+[—–-]\s+/)[0])
  return nome.includes(norm(atb.nome))||norm(atb.nome).includes(nome)
 }))linhasAtb.push([atb.nome,atb.data?'(D1: '+fmtDate(atb.data)+')':''].filter(Boolean).join(' '))
 const linhasPrev=(s.atbPrevSim?s.atbsPrev:[]).filter(a=>a.nome.trim()).map(a=>[a.nome,a.data?'(INÍCIO: '+fmtDate(a.data)+')':'',a.fim?'(FIM: '+fmtDate(a.fim)+')':''].filter(Boolean).join(' '))
 add('ANTIBIÓTICOS ATUAIS:',...(opcoes.incluirAtbs===false?[]:linhasAtb.length?linhasAtb:s.atbSim===false?['SEM']:[]))
 add('ANTIBIÓTICOS PRÉVIOS:',...(opcoes.incluirAtbs===false?[]:linhasPrev.length?linhasPrev:s.atbPrevSim===false?['SEM']:[]))

 const culturas=Object.entries(s.culturas||{}).flatMap(([nome,grupo])=>{
  const registros=[grupo,...(grupo.coletas||[])].filter(c=>c.on||c.data||c.solicitacao||c.detalhe||c.resultadoData||c.sensibilidade)
  const coletas=registros.map((c,i)=>[
   nome,
   registros.length>1?'COLETA '+String(i+1).padStart(2,'0'):'',
   c.data?'COLETADA: '+fmtDate(c.data):c.solicitacao?'SOLICITADA: '+fmtDate(c.solicitacao):'',
   c.resultadoData?'DATA DO RESULTADO: '+fmtDate(c.resultadoData):'',
   c.detalhe?'RESULTADO: '+c.detalhe:'',
   c.sensibilidade?'SENSIBILIDADE: '+c.sensibilidade:''
  ].filter(Boolean).join('; '))
  const resultadosAntigos=(grupo.resultados||[]).filter(r=>r.detalhe?.trim()).map(r=>[
   nome,r.coletaData?'COLETADA: '+fmtDate(r.coletaData):'',
   r.resultadoData?'DATA DO RESULTADO: '+fmtDate(r.resultadoData):'',
   'RESULTADO: '+r.detalhe,r.sensibilidade?'SENSIBILIDADE: '+r.sensibilidade:''
  ].filter(Boolean).join('; '))
  return [...coletas,...resultadosAntigos]
 })
 culturas.push(...(s.outrasCulturas||[]).filter(c=>c.texto.trim()).map(c=>[c.texto,c.data?fmtDate(c.data):''].filter(Boolean).join('; ')))
 add('CULTURAS:',...culturas)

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
 add('DISPOSITIVOS:',...linhasDispositivosAtivosFinal)
 const dispositivosPrevios=registrosDispositivos.filter(d=>Boolean(d.retirado)).map(d=>{
  const nome=normalizarDispositivo(d.nome)
  const local=/DRENO TORACICO|PIGTAIL PLEURAL/.test(nome)?ladoDispositivo(d.local||''):d.local
  const status=nome==='TOT'?'EXTUBADO EM '+fmtDate(d.retirado!):'RETIRADO EM '+fmtDate(d.retirado!)
  return [d.nome,local,status].filter(Boolean).join(' — ')
 })
 add('DISPOSITIVOS PRÉVIOS:',...dispositivosPrevios)

 const sedativos=SEDATIVOS.filter(d=>s.sedoSim&&s.sedo?.[d.k]?.on).map(d=>{
  const v=s.sedo[d.k]
  return [d.n,v.conc?'CONCENTRAÇÃO: '+v.conc:'',v.vazao?'VAZÃO: '+v.vazao+' ML/H':''].filter(Boolean).join('; ')
 })
 const linhaStop=(tipo:'dva'|'sedo')=>{
  const stop=tipo==='dva'?s.dvaStop:s.sedoStop
  if(!stop)return []
  const nomes=nomesStopInfusao(s,tipo)
  const data=tipo==='dva'?s.dvaStopData:s.sedoStopData
  const hora=tipo==='dva'?s.dvaStopHora:s.sedoStopHora
  return (nomes.length?nomes:[tipo==='dva'?'DROGAS VASOATIVAS':'SEDAÇÃO']).map(nome=>['STOP '+nome,data?fmtDate(data):'DATA NÃO INFORMADA',hora?'ÀS '+hora:'HORÁRIO NÃO INFORMADO'].join('; '))
 }
 add('SEDAÇÃO:',...sedativos,...linhaStop('sedo'))
 const dvas=DVAS.flatMap(d=>{
  const v=s.dva?.[d.k]
  if(!s.dvaSim||!infusaoAtiva(v))return []
  return [[d.n,v.conc?'CONCENTRAÇÃO: '+v.conc+' '+d.unidade:'',v.vazao?'VAZÃO: '+v.vazao+' ML/H':''].filter(Boolean).join('; ')]
 })
 add('DROGAS VASOATIVAS:',...dvas,...linhaStop('dva'))
 add('PROFILAXIAS:',s.tevSim?'TEV: '+(s.tevTxt||'SIM'):'TEV: NÃO',s.lamgSim?'LAMG: '+(s.lamgTxt||'SIM'):'LAMG: NÃO')
 add('PARÂMETROS VENTILATÓRIOS:',respiratoryText(s))
 add('AVALIAÇÃO NEUROLÓGICA:',line('RASS',s.rass),line('BPS',s.bps),line('GLASGOW',[s.glasgowOcular?'O'+s.glasgowOcular:'',s.glasgowVerbal?'V'+s.glasgowVerbal:'',s.glasgowMotora?'M'+s.glasgowMotora:''].filter(Boolean).join(' ')),line('PUPILAS',s.pupilas),line('DESCRIÇÃO',s.neuroDescricao))
 add('HEMODIÁLISE:',s.hdSim?(s.hdTxt||'EM USO'):'')
 const vitais=s as LeitoState&{fcMin?:string;fcMax?:string;glicemiaMin?:string;glicemiaMax?:string;tempStatus?:string;spo2Status?:string}
 const controle=[...(s.p6ControlesHistorico||[])].sort((a,b)=>(b.data+' '+b.hora).localeCompare(a.data+' '+a.hora))[0]
 const faixa=(a?:string,b?:string)=>[a,b].filter((x,i,arr)=>x&&arr.indexOf(x)===i).join(' — ')
 const leituras=(v?:{valor:number}[])=>v?.map(a=>a.valor).join(' — ')||''
 const ordens=prescricaoVisualAtual(s)
 const tipoOrdem=(item:typeof ordens[number])=>norm(item.sourceText||item.texto)
 add('DIETA:',...ordens.filter(t=>/^DIETA\b/.test(tipoOrdem(t))).map(t=>t.texto))
 add('HIDRATAÇÃO:',...ordens.filter(t=>/^HIDRATACAO\b/.test(tipoOrdem(t))).map(t=>t.texto))
 add('PRESCRIÇÃO:',...ordens.filter(t=>t.origem==='adicionada'&&!/^(?:DIETA|HIDRATACAO|ANTIBIOTICO)\b/.test(tipoOrdem(t))).map(t=>t.texto))
 add('SINAIS VITAIS:',line('FC',faixa(vitais.fcMin,vitais.fcMax)||s.fc||(s.fcAfericoes||[]).join(' — ')||leituras(controle?.fcAfericoes)),line('PA',faixa(s.pasMin&&s.padMin?s.pasMin+'/'+s.padMin:'',s.pasMax&&s.padMax?s.pasMax+'/'+s.padMax:'')||s.pa||(s.paAfericoes||[]).map(a=>a.pas+'/'+a.pad).join(' — ')||controle?.paAfericoes?.map(a=>a.pas+'/'+a.pad).join(' — ')),line('FR',s.fr||leituras(controle?.frAfericoes)),line('SPO2',faixa(s.spo2Min,s.spo2Max)||s.spo2||leituras(controle?.spo2Afericoes)||vitais.spo2Status),line('TEMPERATURA',[vitais.tempStatus,s.temp||leituras(controle?.tempAfericoes)].filter(Boolean).join(' — ')),line('GLICEMIA',[s.glicemia,faixa(vitais.glicemiaMin,vitais.glicemiaMax)||s.glicemiaValor||leituras(controle?.glicemiaAfericoes)].filter(Boolean).join(' — ')))
 add('DIURESE E BALANÇO HÍDRICO:',line('DIURESE',[s.p6Integracoes?.diureseMl?s.p6Integracoes.diureseMl+' ML':s.svdDebito?s.svdDebito+' ML':leituras(controle?.diureseAfericoes),s.p6Integracoes?.diureseHoras?s.p6Integracoes.diureseHoras+' H':'',s.p6Integracoes?.viaUrinaria,s.diureseSemSvd].filter(Boolean).join(' — ')),line('BALANÇO HÍDRICO',s.balanco))
 add('EVACUAÇÃO:',[s.evac==='sim'?'PRESENTE':s.evac==='nao'?'AUSENTE':'',s.evacUltima?fmtDate(s.evacUltima):'',s.evacAspecto].filter(Boolean).join(' — '))

 const hda=x.hdaP6??ultima?.hda??''
 add('HDA:',hda)
 const admissoes=(x.admissoesP6||[]).filter(item=>item.texto.trim())
 add('ADMISSÕES:',...admissoes.map(item=>[item.local,fmtDate(item.data),item.texto].filter(Boolean).join(' — ')))
 const evolucao=evolucaoAtual===undefined?(ultima?.evolucao||x.evolucoesClinicasP6?.at(-1)?.texto||''):evolucaoAtual.trim()
 add('EVOLUÇÃO:',evolucao)

 const linhasExame=exame?[
  line('GERAL',exame.geral),
  line('NEUROLÓGICO',exame.neurologico),
  line('AP',exame.respiratorio),
  line('AC',exame.cardiovascular),
  line('ABD',exame.abdominal),
  line('GU',exame.geniturinario),
  line('EXTREMIDADES',exame.extremidades),
 ].filter(Boolean):x.examesFisicosP6!==undefined?[]:ultima?.exameFisico?.split(/\r?\n/).filter(value=>value.trim()&&!/^\s*(?:DATA|EXAME FÍSICO)\s*[:—-]?/i.test(value))||[]
 add('EXAME FÍSICO:',...linhasExame)

 const labsSalvos=(s.labHistory||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))
 const labsRecentes=opcoes.todosLabs?labsSalvos:labsSalvos.slice(0,2)
 const labs= labsRecentes.map(item=>['('+fmtDate(item.date)+')',item.text||Object.entries(item.values||{}).filter(([,v])=>String(v||'').trim()).map(([key,value])=>key==='outrosExames'&&Array.isArray(value)?value.map(v=>v.nome+' '+v.valor).join('; '):key.toUpperCase()+' '+value).join('; ')].filter(Boolean).join(': '))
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
 const autoProblemas=computeAutoProblems(s)
 const problemas=[
  ...PROBLEMAS.filter(p=>isProblemaAtivo(s,p.k,autoProblemas)).map(p=>p.k==='dhel'?'Distúrbio hidroeletrolítico':p.k==='dist_hemato'&&autoProblemas.dist_hemato?'Anemia':p.k==='rass_profundo'?'Sedação profunda':p.k==='dor_bps'?'Dor / desconforto':p.k==='delirium'?'Delirium':p.k==='ira_hd'&&autoProblemas.ira_hd&&!s.probOverride?.ira_hd?'Em hemodiálise':p.label),
  ...nomesAlteracoesLaboratoriaisP6(s,_setor),
  ...(s.p6Problemas||[]).filter(p=>p.status==='Ativo').map(p=>p.nome),
  s.outrosSim?s.outrosTxt:''
 ]
 const problemasVistos=new Set<string>()
 add('PROBLEMAS ATIVOS:',...problemas.filter(item=>{const chave=norm(item);if(!chave||problemasVistos.has(chave))return false;problemasVistos.add(chave);return true}))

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

 return _setor==='Pediatria'?montarSecoesEvolucaoPediatrica(s,hoje,filtrarSecoesEvolucaoP6(secoes,opcoes.topicosExcluidos),prescricaoVisualAtual(s).map(item=>item.texto),opcoes.todosLabs,opcoes.topicosExcluidos):secoes
}




