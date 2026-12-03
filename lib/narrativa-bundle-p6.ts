const limpar=(v:string)=>v.trim().replace(/[.;\s]+$/,'')
const inicialMinuscula=(v:string)=>v.charAt(0).toLocaleLowerCase('pt-BR')+v.slice(1)
const primeiraPessoa=/^(?:não\s+)?(?:aumento|ajusto|administro|retiro|troco|inicio|intensifico|descalono|escalono|trato|mantenho|planejo|registro|avalio|reavalio|defino|identifico|observo|confirmo|realizo|progrido|reduzo|suspendo|retomo|considero|programo|converso|oriento|solicito|reviso|encontro|consigo|indico)\b/i

/** Clinical prose from explicit selections. Proposed actions remain proposals. */
export function narrarItemBundleP6(id:string,valor:string):string{
 const t=limpar(valor)
 if(!t||primeiraPessoa.test(t))return t
 let m:RegExpExecArray|null
 if(id==='dieta'){
  if(/^Não progressão da dieta/.test(t))return 'Não progrido a dieta nesta revisão'
  if(/^Progressão da dieta proposta/.test(t))return 'Planejo progredir a dieta'
  if((m=/^Pode progredir a dieta: (Sim|Não)/.exec(t)))return m[1]==='Sim'?'Planejo progredir a dieta':'Não progrido a dieta nesta revisão'
  if((m=/^Evolução da dieta registrada: ([\s\S]+)$/.exec(t))){
   const a:Record<string,string>={Mantida:'Mantenho a dieta atual',Progredida:'Progrido a dieta',Reduzida:'Reduzo a dieta',Suspensa:'Suspendo a dieta',Retomada:'Retomo a dieta'}
   return a[limpar(m[1])]||'Registro evolução da dieta: '+m[1]
  }
  if((m=/^Critério para adiar a dieta: ([\s\S]+)$/.exec(t)))return 'Identifico impedimento à progressão da dieta: '+m[1]
  if((m=/^([\s\S]+): (confirmado|não confirmado)$/.exec(t)))return (m[2]==='confirmado'?'Confirmo: ':'Não confirmo: ')+m[1]
  if((m=/^Dieta\s*:?\s*([\s\S]+)$/i.exec(t)))return 'Registro dieta '+m[1]
  if((m=/^Vômitos no período: (Sim|Não)$/.exec(t)))return m[1]==='Sim'?'Registro vômitos no período':'Não registro vômitos no período'
 }
 if(id==='hidratacao'){
  if(t==='Congestão: Sinais de congestão')return 'Identifico sinais de congestão'
  if(t==='Congestão: Sem sinais identificados')return 'Não identifico sinais de congestão'
  if(t==='Resposta ao diurético: Insuficiente')return 'Observo resposta insuficiente ao diurético'
  if(t==='Resposta ao diurético: Adequada')return 'Observo resposta adequada ao diurético'
  if(t==='Resposta ao diurético: Não utilizado')return 'Registro ausência de uso de diurético no período'
  if(t==='Ajuste de hidratação realizado: Não')return 'Não realizo ajuste da hidratação nesta revisão'
  if(t==='Ajuste de hidratação realizado: Sim')return 'Realizo ajuste da hidratação'
  if((m=/^Meta de balanço \(mL\): ([\s\S]+)$/.exec(t)))return 'Defino meta de balanço hídrico de '+m[1]+' mL'
  if((m=/^Reavaliação: ([\s\S]+)$/.exec(t)))return 'Programo reavaliação: '+m[1]
  if((m=/^Plano de fluidos: ([\s\S]+)$/.exec(t)))return 'Defino o plano de fluidos: '+m[1]
  if((m=/^(Diurese|Balanço hídrico)([\s\S]+)$/.exec(t)))return 'Registro '+inicialMinuscula(m[1])+m[2]
 }
 if(id==='bundle-dor'){
  const escolhas:Record<string,string>={'Sedação: Manter':'Mantenho a sedação atual','Sedação: Reduzir':'Planejo reduzir a sedação','Sedação: Avaliar troca':'Avalio a troca da sedação','Sedação: Sem sedação / não se aplica':'Registro ausência de sedação / avaliação não aplicável nesta revisão'}
  if(escolhas[t])return escolhas[t]
  if((m=/^RASS atual: ([\s\S]+)$/.exec(t)))return 'Registro RASS atual de '+m[1]
  if((m=/^BPS atual: ([\s\S]+)$/.exec(t)))return 'Avalio a dor com BPS de '+m[1]
  if((m=/^Meta RASS mantida: ([\s\S]+)$/.exec(t)))return 'Mantenho a meta de RASS em '+m[1]
  if((m=/^Meta RASS: ([\s\S]+)$/.exec(t)))return 'Defino meta de RASS em '+m[1]
  if((m=/^Indicação de sedação profunda: ([\s\S]+)$/.exec(t)))return 'Registro indicação de sedação profunda: '+m[1]
 }
 if(id==='bundle-tre'){
  const escolhas:Record<string,string>={'Despertar: Possível / programado':'Programo despertar / redução da sedação','Despertar: Realizado':'Realizo despertar / redução da sedação','Despertar: Não indicado no momento':'Não indico despertar / redução da sedação no momento','TRE: Elegível / programado':'Programo teste de respiração espontânea','TRE: Não elegível':'Não identifico elegibilidade para teste de respiração espontânea'}
  if(escolhas[t])return escolhas[t]
  if((m=/^TRE previamente registrado([\s\S]*)$/.exec(t)))return 'Registro TRE realizado'+m[1]
  if((m=/^Via aérea após TRE: ([\s\S]+)$/.exec(t)))return 'Registro situação da via aérea após o TRE: '+m[1]
 }
 if(id==='bundle-delirium'){
  if((m=/^CAM-ICU: ([\s\S]+)$/.exec(t)))return 'Avalio delirium pelo CAM-ICU: '+m[1]
  if((m=/^Medidas registradas: ([\s\S]+)$/.exec(t)))return 'Realizo as medidas de prevenção: '+m[1]
  if((m=/^([\s\S]+): (Realizada|Não realizada|Impedida)([\s\S]*)$/.exec(t)))return (m[2]==='Realizada'?'Realizo ':m[2]==='Não realizada'?'Não realizo ':'Não consigo realizar ')+inicialMinuscula(m[1])+m[3]
 }
 if(id==='9'&&(m=/^Conclusão da revisão de ([^:]+): ([\s\S]+)$/.exec(t)))return 'Registro minha conclusão sobre as profilaxias em '+m[1]+': '+m[2]
 if(id==='bundle-mobilizacao'){
  const escolhas:Record<string,string>={'Mobilização: Manter':'Mantenho a mobilização no nível atual','Mobilização: Progredir':'Planejo progredir a mobilização','Mobilização: Reduzir / reavaliar':'Planejo reduzir a mobilização e reavaliar'}
  if(escolhas[t])return escolhas[t]
  if((m=/^IMS atual: ([\s\S]+)$/.exec(t)))return 'Avalio IMS atual em '+m[1]
  if((m=/^IMS alvo: ([\s\S]+)$/.exec(t)))return 'Defino IMS alvo em '+m[1]
  if((m=/^Atividade planejada \/ impedimentos: ([\s\S]+)$/.exec(t)))return 'Registro atividade planejada e impedimentos: '+m[1]
  if((m=/^Revisão em (.+?): (ajustes realizados|ajustes impossibilitados|ajustes não realizados)([\s\S]*)$/.exec(t)))return 'Registro '+m[2]+' em '+m[1]+m[3]
 }
 if(id==='bundle-dispositivos'&&(m=/^(.+?) — (Manter|Reavaliar|Planejar retirada|retirado em .+?)(,.*)?$/.exec(t)))return (m[2]==='Manter'?'Mantenho '+m[1]:m[2]==='Reavaliar'?'Reavalio '+m[1]:m[2]==='Planejar retirada'?'Planejo a retirada de '+m[1]:'Registro '+m[1]+' '+m[2])+(m[3]||'')
 if(id==='21'&&(m=/^(.+?) — revisão cadastrada: ([\s\S]+)$/.exec(t))){
  const [conduta,...detalhes]=m[2].split('; ')
  const acao=conduta==='Manter'?'Mantenho '+m[1]:conduta==='Suspender'?'Planejo suspender '+m[1]:conduta==='Escalonar'?'Planejo escalonar '+m[1]:conduta==='Descalonar'?'Planejo descalonar '+m[1]:conduta==='Trocar'?'Planejo trocar '+m[1]:'Registro revisão de '+m[1]+': '+conduta
  return acao+(detalhes.length?'; '+detalhes.join('; '):'')
 }
 if(id==='bundle-glicemia'){
  if((m=/^Glicemia na revisão: ([\s\S]+)$/.exec(t)))return 'Registro glicemia de '+m[1]
  if((m=/^Protocolo registrado: ([\s\S]+)$/.exec(t)))return 'Registro protocolo glicêmico: '+m[1]
 }
 if(id==='bundle-cabeceira'){
  if((m=/^Cabeceira atual: ([\s\S]+)$/.exec(t)))return 'Registro cabeceira em '+m[1]
  if((m=/^Alvo: ([\s\S]+)$/.exec(t)))return 'Defino cabeceira alvo em '+m[1]
 }
 if(id==='bundle-familia'){
  if((m=/^Contato: Realizada([\s\S]*)$/.exec(t)))return 'Realizo contato com a família'+m[1]
  if((m=/^Contato: Tentativa sem sucesso([\s\S]*)$/.exec(t)))return 'Registro tentativa de contato com a família sem sucesso'+m[1]
  if((m=/^Retorno \/ apoio: ([\s\S]+)$/.exec(t)))return 'Programo retorno / apoio: '+m[1]
 }
 if((m=/^Revisão: ([\s\S]+)$/.exec(t)))return 'Registro revisão '+m[1]
 if((m=/^Observação registrada: ([\s\S]+)$/.exec(t)))return 'Registro: '+m[1]
 if((m=/^Ação: ([\s\S]+)$/.exec(t)))return 'Registro a ação como '+inicialMinuscula(m[1])
 // Free text is preserved verbatim; no treatment or completion is inferred.
 return 'Registro: '+t
}


