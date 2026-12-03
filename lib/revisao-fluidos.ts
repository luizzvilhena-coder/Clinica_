const n=(s:string)=>s.trim()!==''&&/^\d+(?:[.,]\d+)?$/.test(s.trim())?Number(s.replace(',','.')):NaN


// Estimativa operacional de perdas não medidas, não uma dose de reposição.
// Basal operacional: 0,5 mL/kg/h (12 mL/kg/dia).
// CMDT 2026: adicional adulto de 100–150 mL/dia/°C acima de 37.
// Preservar o método por peso quando um fator térmico anterior foi salvo.
// Ajuste térmico proporcional às horas informadas; sudorese visível é separada.
export function estimarPerdasInsensiveis(d:Record<string,string>,peso:string){
 const p=n(peso),h=n(d.fluidosHoras||''),base=n(d.piBaseKgDia??'12')
 const faltam:string[]=[]
 const pesoValido=Number.isFinite(p)&&p>0,periodoValido=h>0&&h<=168,baseValida=base>=0&&base<=30
 if(!pesoValido)faltam.push('peso de cálculo: informar kg maiores que zero')
 if(!periodoValido)faltam.push('período total avaliado: informar horas maiores que zero e até 168 h')
 if(!baseValida)faltam.push('perda basal: usar 0–30 mL/kg/dia (referência 12); o valor 125 pertence ao adicional da febre')
 let febre:number|null=0,suor:number|null=0
 if(d.piFebre==='sim'){
  const temp=n(d.piTemperatura||''),horas=n(d.piHorasFebre||''),fator=n(d.piFatorFebre??'1')
  const tempValida=temp>=35&&temp<=43,horasValidas=horas>=0&&horas<=168&&(!periodoValido||horas<=h)
  if(!tempValida)faltam.push('temperatura da febre: informar 35–43 °C')
  if(!horasValidas)faltam.push('duração da febre: informar horas dentro do período total avaliado')
  const porPeso=(d.piMetodoFebre??(d.piFatorFebre!==undefined?'peso':'adulto-dia'))==='peso'
  const adicional=n(d.piAdicionalFebreDia??'125')
  const fatorValido=porPeso?fator>=0&&fator<=5:adicional>=100&&adicional<=150
  if(porPeso&&!fatorValido)faltam.push('fator térmico por peso: informar 0–5 mL/kg/dia/°C')
  if(!porPeso&&!fatorValido)faltam.push('adicional adulto da febre: informar 100–150 mL/dia/°C')
  // No método adulto, a febre independe do peso e da estimativa basal.
  febre=tempValida&&horasValidas&&fatorValido&&(!porPeso||pesoValido)?(porPeso?p*fator:adicional)*Math.max(0,temp-37)*horas/24:null
 }
 if(d.piSudorese==='sim'){
  const taxa=n(d.piSuorMlHora||''),horas=n(d.piHorasSuor||'')
  const contagemValida=['sim','nao'].includes(d.piSuorJaContado)
  if(!contagemValida)faltam.push('sudorese: confirmar se já foi contada nas outras perdas')
  if(d.piSuorJaContado==='sim')suor=0
  else{
   const taxaValida=Number.isFinite(taxa),horasValidas=horas>=0&&horas<=168&&(!periodoValido||horas<=h)
   if(!taxaValida)faltam.push('taxa estimada de sudorese em mL/h')
   if(!horasValidas)faltam.push('horas de sudorese dentro do período')
   suor=contagemValida&&taxaValida&&horasValidas?taxa*horas:null
  }
 }
 const basal=pesoValido&&periodoValido&&baseValida?p*base*h/24:null
 const total=!faltam.length&&basal!==null&&febre!==null&&suor!==null?basal+febre+suor:null
 const metodo=total===null?'':base+' mL/kg/dia × '+p+' kg × '+h+'/24 h; adicional térmico '+febre!.toFixed(0)+' mL; sudorese não contabilizada '+suor!.toFixed(0)+' mL'
 return {faltam,basal,febre,sudorese:suor,total,metodo}
}

export function aplicarPerdasInsensiveis(d:Record<string,string>,peso:string){
 if(d.fluidosInsensiveisModo!=='calculado')return d
 const e=estimarPerdasInsensiveis(d,peso)
 return {...d,fluidosInsensiveis:e.total===null?'':String(e.total),fluidosMetodo:e.metodo}
}
export const criteriosTrs=[
 ['trsAcidose','A — Acidose metabólica grave / refratária'],
 ['trsHipercalemia','E — Hipercalemia ameaçadora / refratária'],
 ['trsIntoxicacao','I — Intoxicação dializável com indicação de tratamento extracorpóreo'],
 ['trsSobrecarga','O — Sobrecarga / edema pulmonar refratário'],
 ['trsUremia','U — Complicações urêmicas (encefalopatia, pericardite, sangramento)'],
] as const
export function statusUrgenciaTrs(d:Record<string,string>){
 if(criteriosTrs.some(([k])=>d[k]==='Sim')||d.trsUrgencia==='Sim')return 'Sim'
 if(criteriosTrs.every(([k])=>d[k]==='Não'))return 'Não'
 return ''
}
export function avaliarSuporteRenal(d:Record<string,string>,peso:string,alertaRenal=false){
 const r=calcularRevisaoFluidos(dadosParaCalculoFluidos(d),peso)
 const presentes=criteriosTrs.filter(([k])=>d[k]==='Sim').map(([,label])=>label)
 if(presentes.length||d.trsUrgencia==='Sim')return {urgencia:'imediata',titulo:'Discutir TRS imediatamente',texto:(presentes.length?'Há complicação potencialmente indicativa de TRS: '+presentes.join('; ')+'. ':'Urgência dialítica assinalada; identificar o critério AEIOU. ')+'Acionar nefrologia/intensivista para início oportuno conforme avaliação, resposta ao tratamento e objetivos de cuidado.'}
 if(d.fluidosRenal==='Terapia renal substitutiva')return {urgencia:'acompanhamento',titulo:'Paciente já em TRS',texto:'Revisar modalidade, meta de ultrafiltração, perfusão e eletrólitos com a equipe responsável.'}
 const oliguria=r.diureseKgHora!==null&&r.diureseKgHora<.5&&n(d.fluidosHoras||'')>=6
 if(alertaRenal||oliguria||d.fluidosRenal==='Disfunção renal'||d.fluidosCongestao==='Sinais de congestão'&&d.fluidosDiureticoResposta==='Insuficiente')
  return {urgencia:'prioritaria',titulo:'Solicitar avaliação da nefrologia / discutir em até 24 h',texto:'Há oligúria persistente, piora renal ou dificuldade de controle de volume. Rever causas reversíveis, tendência renal e resposta terapêutica. Creatinina, ureia e balanço isolados não definem início de TRS.'}
 const incompletos=criteriosTrs.some(([k])=>!['Sim','Não'].includes(d[k]))
 return {urgencia:incompletos?'pendente':'acompanhamento',titulo:incompletos?'Completar avaliação de indicação de TRS':'Sem indicação urgente de TRS identificada nesta revisão',texto:incompletos?'Confirme presença ou ausência de urgência dialítica após avaliar AEIOU. Não é possível excluir indicação com campos pendentes.':'Manter vigilância clínica e laboratorial. Reavaliar prontamente se houver hipercalemia, acidose, complicações urêmicas ou sobrecarga refratárias.'}
}
export function sugerirAlvoManutencao(d:Record<string,string>,peso:string,alertaRenal=false){
 const r=calcularRevisaoFluidos(dadosParaCalculoFluidos(d),peso)
 const renal=avaliarSuporteRenal(d,peso,alertaRenal)
 if(renal.urgencia==='imediata'||d.fluidosRenal==='Disfunção renal'||d.fluidosRenal==='Terapia renal substitutiva'||alertaRenal||r.diureseKgHora!==null&&r.diureseKgHora<.5||d.fluidosCongestao==='Sinais de congestão'||d.fluidosEdemaPulmonar==='Sim'||d.fluidosPerfusao==='Comprometida'||d.fluidosFase==='Expansão necessária / DVA em escalada'||d.fluidosCasoComplexo==='Sim')
  return {alvo:null,faixa:'Individualizar',texto:'O cenário exige avaliação hemodinâmica/renal; não selecionar 20, 25 ou 30 mL/kg/dia apenas pelo balanço. Reduzir aportes dispensáveis se congesto e definir a estratégia à beira-leito.'}
 if(!(Number.isFinite(n(d.fluidosPesoCalculo??peso))&&n(d.fluidosPesoCalculo??peso)>0)||r.balanco===null||r.diureseKgHora===null||d.fluidosInsensiveisModo==='calculado'&&estimarPerdasInsensiveis(d,peso).total===null||renal.urgencia==='pendente'||d.fluidosPerfusao!=='Adequada'||d.fluidosCongestao!=='Sem sinais identificados'||d.fluidosFase!=='Estabilizado / sem necessidade de expansão'||!['Sem disfunção identificada','Doença renal crônica estável'].includes(d.fluidosRenal)||d.fluidosEletrolitos!=='Sem alteração relevante'||d.fluidosCasoComplexo!=='Não')
  return {alvo:null,faixa:'Completar avaliação',texto:'Completar balanço, diurese, estimativa selecionada, perfusão, congestão, fase hemodinâmica, função renal, eletrólitos e situações complexas antes de sugerir manutenção.'}
 const reduzir=['Idoso / frágil','Insuficiência cardíaca / renal','Desnutrição / risco de realimentação'].includes(d.fluidosPerfil)||d.fluidosIdosoFragil==='sim'||d.fluidosCardiopatia==='sim'||d.fluidosDesnutricao==='sim'||d.fluidosRenal==='Doença renal crônica estável'
 return {alvo:reduzir?20:25,faixa:reduzir?'20–25 mL/kg/dia':'25–30 mL/kg/dia',texto:reduzir?'Referência inicial menor para idoso/frágil, insuficiência cardíaca/renal estável ou risco de realimentação: considerar 20 mL/kg/dia e titular na faixa de 20–25.':'Para manutenção simples em paciente estável, considerar 25 mL/kg/dia como referência inicial; titular entre 25–30 conforme avaliação e perdas. Não corresponde a bolus de expansão.'}
}

export function perfilManutencao(d:Record<string,string>,peso:string){
 const p=n(d.fluidosPesoCalculo??peso),h=n(d.fluidosHorasPlano??(d.fluidosHoras||'24'))
 const reduzido=['Idoso / frágil','Insuficiência cardíaca / renal','Desnutrição / risco de realimentação'].includes(d.fluidosPerfil)||d.fluidosIdosoFragil==='sim'||d.fluidosCardiopatia==='sim'||d.fluidosDesnutricao==='sim'||d.fluidosRenal==='Doença renal crônica estável'
 const alvo=reduzido?20:25
 return {alvo,faixa:reduzido?'20–25':'25–30',volume:p>0&&h>0&&h<=24?p*alvo*h/24:null,mlHora:p>0?p*alvo/24:null}
}
export function metaBalancoFluidos(d:Record<string,string>){
 if(d.fluidosPerfusao!=='Adequada'||d.fluidosFase!=='Estabilizado / sem necessidade de expansão')return 'Individualizar após estabilização e avaliação de perfusão; não fixar retirada de volume.'
 if(d.fluidosCongestao==='Sinais de congestão')return 'Considerar balanço negativo progressivo conforme tolerância; definir meta numérica e reavaliar perfusão, peso, diurese e eletrólitos.'
 if(d.fluidosCongestao==='Sem sinais identificados')return 'Se euvolemia confirmada, buscar balanço próximo de zero; repor perdas anormais conforme avaliação.'
 return 'Completar avaliação de congestão antes de definir meta.'
}
export function calcularRevisaoFluidos(d:Record<string,string>,peso:string){
 const horas=n(d.fluidosHoras||''),p=n(peso),du=n(d.fluidosDiurese||''),entradas=n(d.fluidosEntradas||''),outras=n(d.fluidosOutrasPerdas||''),ins=n(d.fluidosInsensiveis||'')
 const periodo=horas>0&&horas<=168
 const diureseKgHora=periodo&&p>0&&Number.isFinite(du)?du/p/horas:null
 const balanco=periodo&&[entradas,du,outras].every(Number.isFinite)?entradas-du-outras:null
 return {diureseKgHora,balanco,balancoEstimado:balanco!==null&&Number.isFinite(ins)&&!!d.fluidosMetodo?.trim()?balanco-ins:null}
}

import type { LeitoState } from './uti'
export function diureseDoProntuario(s:LeitoState){
 const raw=(s.svdDebito||s.p6Integracoes?.diureseMl||'').trim(),horas=(s.p6Integracoes?.diureseHoras||'').trim()
 const limpo=raw.replace(/mL/gi,'').trim()
 let volume=Number.isFinite(n(limpo))?limpo:''
 const par=limpo.match(/^(\d+(?:[.,]\d+)?)\s*h?\s*\/\s*(\d+(?:[.,]\d+)?)\s*h?$/i)
 if(!volume&&par&&n(horas)>0){
  if(n(par[1])===n(horas)&&n(par[2])!==n(horas))volume=par[2]
  else if(n(par[2])===n(horas)&&n(par[1])!==n(horas))volume=par[1]
 }
 return {volume,horas,raw}
}
/** O BH aceita sinal, ao contrário de entradas, diurese e perdas. */
export function numeroBalancoFluidos(raw?:string){
 const v=(raw??'').trim().replace(/^[−–]/,'-').replace(/\s*mL\s*$/i,'').replace(/^([+-])\s+/,'$1').trim()
 if(!/^[+-]?\d+(?:[.,]\d+)?$/.test(v))return null
 const x=Number(v.replace(',','.'))
 return Number.isFinite(x)?x:null
}
export function balancoDoProntuario(s:LeitoState){
 const bh=numeroBalancoFluidos(s.balanco)
 return bh===null?'':String(bh)
}
export function dadosFluidosComProntuario(d:Record<string,string>,s:LeitoState):Record<string,string>{
 const origem=diureseDoProntuario(s)
 return {...d,fluidosHoras:d.fluidosHoras??origem.horas,fluidosDiurese:d.fluidosDiurese??origem.volume,fluidosBalancoInformado:d.fluidosBalancoInformado??balancoDoProntuario(s)}
}
export function laboratorioFluidos(s:LeitoState,hoje:string){
 const valida=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v&&v<=hoje
 const h=(s.labHistory||[]).filter(x=>valida(x.date)).slice().sort((a,b)=>b.date.localeCompare(a.date))
 const campos=['creat','ureia','sodio','potassio','magnesio'] as const
 const values={creat:'',ureia:'',sodio:'',potassio:'',magnesio:''},datas:Record<string,string>={}
 for(const key of campos){const amostra=h.find(x=>String(x.values[key]??'').trim());values[key]=String(amostra?.values[key]??s[key]??'');datas[key]=amostra?.date||''}
 const atual=h.find(x=>String(x.values.creat??'').trim()),antes=atual?h.find(x=>x.date<atual.date&&String(x.values.creat??'').trim()):undefined
 const c=n(values.creat||''),a=n(antes?.values.creat||''),dias=atual&&antes?(Date.parse(atual.date)-Date.parse(antes.date))/86400000:NaN
 const alertaRenal=Number.isFinite(c)&&a>0&&((dias>0&&dias<=2&&c-a>=.3-1e-8)||(dias>0&&dias<=7&&c/a>=1.5))
 return {values,datas,data:atual?.date||h[0]?.date||'',anterior:antes,alertaRenal}
}
// Maintenance arithmetic is a simulation, separate from the clinical decision to give fluids.
// NICE CG174 §1.4; SCCM SSC 2026 (dynamic assessment and fluid removal);
// NICE NG148 §1.5.3–1.5.8 (diuretics and fluid overload in AKI).
export const entradasFluidos = [
 ['fluidosEntradaEnteral','Água / dieta oral e enteral'],
 ['fluidosEntradaEv','Soluções EV'],
 ['fluidosEntradaMedicacoes','Medicações / diluentes'],
 ['fluidosEntradaNpt','Nutrição parenteral'],
 ['fluidosEntradaSangue','Hemocomponentes'],
 ['fluidosEntradaOutras','Outras entradas'],
] as const
export function somarEntradasFluidos(d:Record<string,string>){
 const valores=entradasFluidos.map(([k])=>n(d[k]||''))
 return valores.every(Number.isFinite)?valores.reduce((a,b)=>a+b,0):null
}
export function dadosParaCalculoFluidos(d:Record<string,string>){
 const soma=somarEntradasFluidos(d)
 return d.fluidosEntradasModo==='detalhar'?{...d,fluidosEntradas:soma===null?'':String(soma)}:d
}
export function planoFluidos(d:Record<string,string>,peso:string,alertaRenal=false){
 d=dadosParaCalculoFluidos(d)
 const r=calcularRevisaoFluidos(d,peso),p=n(d.fluidosPesoCalculo??peso),alvo=n(d.fluidosAlvoKgDia||''),horas=n(d.fluidosHorasPlano??(d.fluidosHoras||'24')),outros=n(d.fluidosAportePlanejado||''),reposicao=n(d.fluidosReposicao||'')
 const elegivel=!(r.diureseKgHora!==null&&r.diureseKgHora<.5)&&d.fluidosManutencao==='sim'&&d.fluidosPerfusao==='Adequada'&&d.fluidosCongestao==='Sem sinais identificados'&&!alertaRenal&&d.fluidosRenal==='Sem disfunção identificada'&&d.fluidosEletrolitos==='Sem alteração relevante'&&d.fluidosCasoComplexo==='Não'&&d.fluidosFase!=='Expansão necessária / DVA em escalada'&&d.fluidosEdemaPulmonar!=='Sim'
 const periodo=horas>0&&horas<=24
 const referencias=p>0&&periodo?[20,25,30].map(alvo=>({alvo,volume:p*alvo*horas/24,mlHora:p*alvo/24})):[]
 const alvoTotal=n(d.fluidosAlvoTotal||'')
 const total=periodo?(d.fluidosAlvoModo==='total'?(Number.isFinite(alvoTotal)?alvoTotal:null):(p>0&&alvo>0&&alvo<=100?p*alvo*horas/24:null)):null
 const liquido=total!==null&&Number.isFinite(outros)&&Number.isFinite(reposicao)?total+reposicao-outros:null
 const restante=liquido!==null?Math.max(0,liquido):null,excesso=liquido!==null?Math.max(0,-liquido):null
 const decisao=avaliarCondutaFluidos(d,peso,alertaRenal)
 const sugestoes=[...decisao.orientacoes]
 if((d.fluidosPerdas||'').split('|').some(v=>v&&!['Sem aumento identificado','Não avaliadas'].includes(v)))sugestoes.push('Quantificar perdas adicionais e definir sua reposição separadamente. Febre não determina acréscimo fixo de soro.')
 if(restante!==null)sugestoes.push(`Simulação para ${horas} h: alvo total ${total!.toFixed(0)} mL + reposição adicional ${reposicao.toFixed(0)} mL − outros aportes planejados ${outros.toFixed(0)} mL = restante EV ${restante.toFixed(0)} mL (${(restante/horas).toFixed(1)} mL/h).${excesso!>0?' Aportes já excedem o alvo ajustado em '+excesso!.toFixed(0)+' mL.':''}${!elegivel?' Cálculo aritmético; individualizar a conduta pelos alertas clínicos.':' Confirmar o alvo antes de prescrever.'}`)
 if(d.fluidosReavaliar?.trim())sugestoes.push('Próxima reavaliação: '+d.fluidosReavaliar.trim()+'. Reavaliar antes se houver deterioração clínica.')
 return {total,restante,excesso,mlHora:restante!==null?restante/horas:null,sugestoes,elegivel,referencias,decisao}
}
export function avaliarCondutaFluidos(d:Record<string,string>,peso:string,alertaRenal=false){
 const r=calcularRevisaoFluidos(dadosParaCalculoFluidos(d),peso)
 const congestionado=d.fluidosCongestao==='Sinais de congestão',semCongestao=d.fluidosCongestao==='Sem sinais identificados',perfundido=d.fluidosPerfusao==='Adequada',hipoperfusao=d.fluidosPerfusao==='Comprometida',estavel=d.fluidosFase==='Estabilizado / sem necessidade de expansão'
 let titulo='Completar avaliação volêmica',tom:'warning'|'info'='info'
 const orientacoes:string[]=[]
 if(hipoperfusao&&congestionado){
  titulo='Hipoperfusão com congestão: avaliação imediata';tom='warning'
  orientacoes.push('Perfusão comprometida com congestão: avaliar choque e função cardíaca à beira-leito. Evitar expansão ou diurese reflexas; definir estratégia hemodinâmica individual com monitorização.')
 }else if(hipoperfusao){
  titulo='Hipoperfusão: avaliar responsividade e tolerância';tom='warning'
  if(semCongestao&&d.fluidosResponsividade==='Responsivo')orientacoes.push('Hipoperfusão com responsividade documentada e sem sinais de congestão: considerar reposição monitorizada conforme causa e protocolo local, com reavaliação imediata de perfusão e tolerância após cada intervenção. A fórmula de manutenção não é uma dose de expansão.')
  else if(d.fluidosResponsividade==='Não responsivo')orientacoes.push('Perfusão comprometida sem responsividade documentada ao teste: não insistir em volume apenas por hipotensão ou diurese baixa; investigar outras causas e necessidade de suporte hemodinâmico.')
  else orientacoes.push('Perfusão comprometida: avaliar responsividade com medida dinâmica apropriada (elevação passiva de pernas com medida de débito/volume sistólico, por exemplo) e tolerância pulmonar/venosa antes de decidir por mais volume.')
 }else if(congestionado){
  titulo=perfundido&&estavel?'Congestão: considerar redução de aportes e desressuscitação':'Congestão: confirmar estabilidade antes de retirar volume';tom='warning'
  orientacoes.push('Congestão: revisar e reduzir aportes dispensáveis (inclusive diluentes e dieta), definir meta de balanço e acompanhar peso, perfusão, oxigenação e função renal.')
  if(perfundido&&estavel){
   if(d.fluidosRenal==='Terapia renal substitutiva')orientacoes.push('Em terapia renal substitutiva: discutir meta de remoção e tolerância hemodinâmica com a equipe; não deduzir dose de diurético da fórmula de manutenção.')
   else orientacoes.push('Com perfusão adequada e sem necessidade de expansão: considerar diurético de alça para sobrecarga, conforme avaliação médica e protocolo local. Conferir pressão, função renal, Na/K/Mg e resposta urinária; definir dose pela exposição prévia e contexto, não apenas pelo peso.')
  }else orientacoes.push('Confirmar perfusão e fase de estabilização, incluindo dose/tendência de vasopressores e necessidade de expansão, antes de planejar remoção ativa de fluidos.')
 }else if(d.fluidosFase==='Expansão necessária / DVA em escalada'){
  titulo='Fase aguda: reavaliar antes de ajustar manutenção';tom='warning'
  orientacoes.push('Necessidade de expansão ou DVA em escalada: reavaliar perfusão, responsividade e tolerância à beira-leito; não tratar a fórmula de manutenção como estratégia de ressuscitação ou iniciar remoção automática de volume.')
 }else if(perfundido&&semCongestao){
  titulo='Perfusão adequada e sem congestão identificada'
  orientacoes.push('Sem indicação de expansão pelos campos preenchidos: ajustar manutenção ao aporte oral/enteral e às medicações, e repor perdas anormais quantificadas. Não aumentar soro apenas por oligúria ou balanço negativo.')
 }else orientacoes.push('Preencher perfusão e congestão; balanço hídrico isolado não diferencia hipovolemia de congestão nem define indicação de soro ou diurético.')
 if(d.fluidosEdemaPulmonar==='Sim'){titulo='Comprometimento respiratório com suspeita de sobrecarga';tom='warning';orientacoes.push('Edema pulmonar / piora respiratória: avaliação imediata, suporte respiratório e revisão hemodinâmica. Se sobrecarga não responder ao tratamento, discutir urgentemente terapia renal substitutiva.')}
 if(r.diureseKgHora!==null&&r.diureseKgHora<.5)orientacoes.push('Diurese reduzida: conferir coleta, permeabilidade da sonda, perfusão, congestão e duração. Diurese baixa isolada não indica reposição nem diurético para tratar lesão renal.')
 if(alertaRenal||d.fluidosRenal==='Disfunção renal')orientacoes.push('Rever tendência renal, medicamentos e necessidade de avaliação especializada. Diurético não trata a lesão renal em si; eventual uso visa sobrecarga documentada.')
 if(d.fluidosEletrolitos==='Alterados')orientacoes.push('Eletrólitos alterados: conferir valores e tendência antes de escolher solução, repor eletrólitos ou intensificar diurese.')
 if(d.fluidosDiureticoResposta==='Insuficiente'&&congestionado)orientacoes.push('Resposta insuficiente ao diurético: confirmar dose/via, exposição prévia, coleta e perfusão; reavaliar estratégia. Sobrecarga/edema pulmonar refratários exigem discussão urgente de suporte renal.')
 if(d.fluidosDiureticoResposta==='Adequada')orientacoes.push('Após diurético: acompanhar resposta no intervalo registrado, pressão, balanço e eletrólitos; ajustar à meta clínica sem perseguir diurese isolada.')
 if(d.fluidosResponsividade==='Responsivo'&&!hipoperfusao)orientacoes.push('Responsividade a fluidos isolada não é indicação de expansão na ausência de hipoperfusão ou outra necessidade clínica.')
 return {titulo,tom,orientacoes}
}

/** Missing inputs are explained separately for each independent calculation. */
export function orientacoesPreviaFluidos(d:Record<string,string>,s:LeitoState,hoje:string){
 if(!['Adequada','Comprometida'].includes(d.fluidosPerfusao)&&d.fluidosCongestao!=='Sinais de congestão'&&d.fluidosEdemaPulmonar!=='Sim'&&statusUrgenciaTrs(d)!=='Sim')return []
 const f=dadosParaCalculoFluidos(aplicarPerdasInsensiveis(dadosFluidosComProntuario(d,s),s.peso)),lab=laboratorioFluidos(s,hoje)
 const decisao=avaliarCondutaFluidos(f,s.peso,lab.alertaRenal),renal=avaliarSuporteRenal(f,s.peso,lab.alertaRenal),sug=sugerirAlvoManutencao(f,s.peso,lab.alertaRenal)
 return [...decisao.orientacoes,...(renal.urgencia==='imediata'||renal.urgencia==='prioritaria'?[renal.titulo+': '+renal.texto]:[]),...(sug.alvo!==null?['Referência de manutenção sugerida: '+sug.alvo+' mL/kg/dia.']:[]),...(d.fluidosMetaBalanco?.trim()?['Meta de balanço definida: '+d.fluidosMetaBalanco+' mL.']:[])]
}
export function pendenciasCalculoFluidos(d:Record<string,string>,peso:string){
 d=dadosParaCalculoFluidos(d)
 const horas=n(d.fluidosHoras||''),horasPlano=n(d.fluidosHorasPlano??(d.fluidosHoras||'24'))
 const periodo=horas>0&&horas<=168
 const du=Number.isFinite(n(d.fluidosDiurese||''))
 const diurese:string[]=[],balanco:string[]=[],manutencao:string[]=[]
 if(!(n(peso)>0))diurese.push('peso do paciente maior que zero')
 if(!periodo){diurese.push('período avaliado maior que zero e até 168 h');balanco.push('período avaliado maior que zero e até 168 h')}
 if(!du){diurese.push('diurese em mL, inclusive zero');balanco.push('diurese em mL, inclusive zero')}
 if(d.fluidosEntradasModo==='detalhar'){
  entradasFluidos.forEach(([k,label])=>{if(!Number.isFinite(n(d[k]||'')))balanco.push(label+' em mL, inclusive zero')})
 }else if(!Number.isFinite(n(d.fluidosEntradas||'')))balanco.push('entradas totais em mL, inclusive zero')
 if(!Number.isFinite(n(d.fluidosOutrasPerdas||'')))balanco.push('outras perdas medidas em mL, inclusive zero')
 if(!(horasPlano>0&&horasPlano<=24))manutencao.push('período do planejamento maior que zero e até 24 h')
 if(d.fluidosAlvoModo==='total'){
  if(!Number.isFinite(n(d.fluidosAlvoTotal||'')))manutencao.push('alvo total em mL')
 }else{
  if(!(n(d.fluidosPesoCalculo??peso)>0))manutencao.push('peso de cálculo maior que zero')
  const alvo=n(d.fluidosAlvoKgDia||'')
  if(!(alvo>0&&alvo<=100))manutencao.push('alvo definido maior que zero e até 100 mL/kg/dia')
 }
 if(!Number.isFinite(n(d.fluidosAportePlanejado||'')))manutencao.push('outros aportes planejados em mL, inclusive zero')
 if(!Number.isFinite(n(d.fluidosReposicao||'')))manutencao.push('reposição adicional em mL, inclusive zero')
 return {diurese,balanco,manutencao}
}


