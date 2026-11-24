const n=(s:string)=>s.trim()!==''&&/^\d+(?:[.,]\d+)?$/.test(s.trim())?Number(s.replace(',','.')):NaN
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
export function dadosFluidosComProntuario(d:Record<string,string>,s:LeitoState):Record<string,string>{
 const origem=diureseDoProntuario(s)
 return {...d,fluidosHoras:d.fluidosHoras??origem.horas,fluidosDiurese:d.fluidosDiurese??origem.volume}
}
export function laboratorioFluidos(s:LeitoState,hoje:string){
 const valida=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v&&v<=hoje
 const h=(s.labHistory||[]).filter(x=>valida(x.date)).slice().sort((a,b)=>b.date.localeCompare(a.date)),atual=h[0],antes=h.find(x=>x.date<atual?.date)
 const values=atual?.values||{creat:s.creat,ureia:s.ureia,sodio:s.sodio,potassio:s.potassio,magnesio:s.magnesio}
 const c=n(values.creat||''),a=n(antes?.values.creat||''),dias=atual&&antes?(Date.parse(atual.date)-Date.parse(antes.date))/86400000:NaN
 const alertaRenal=Number.isFinite(c)&&a>0&&((dias>0&&dias<=2&&c-a>=.3-1e-8)||(dias>0&&dias<=7&&c/a>=1.5))
 return {values,data:atual?.date||'',anterior:antes,alertaRenal}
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
