import {prescricaoVisualAtual,type LeitoState} from './uti'
export type AfericaoGlicemiaP6={id:string;valor:number;data:string;hora:string;momento?:string}
export type PerfilGlicemiaP6='hiper'|'eu'|'hipo'|''
export type ExtremoGlicemiaP6={data?:string;hora?:string;momento?:string;registradoEm?:string}
export type EstabilidadeGlicemiaP6='Estável'|'Instável'|''
export type AvaliacaoGlicemiaP6={fatores:string;justificativa:string;estabilidade?:EstabilidadeGlicemiaP6;estabilidadeEm?:string}
export type RevisaoGlicemiaP6={ajusteNph?:{manha:string;noite:string};perfil?:PerfilGlicemiaP6;perfilEm?:string;extremos?:{min?:ExtremoGlicemiaP6;max?:ExtremoGlicemiaP6};persistencia?:'Sim'|'Não'|'Não avaliado';afericoes?:AfericaoGlicemiaP6[];afericoesSuprimidas?:string[];faixa?:{min:number;max:number;confirmadoEm:string;persistente:'Sim'|'Não'|'Não avaliado'};avaliacoes?:Record<string,AvaliacaoGlicemiaP6>}
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
const n=(v:unknown)=>String(v??'').trim()?Number(String(v).replace(',','.')):NaN
export const glicemiaNumeroP6=(v:unknown)=>Number.isInteger(n(v))&&n(v)>0&&n(v)<=1000
export function horarioGlicemiaP6(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Belem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T')}
export function instanteGlicemiaP6(data:string,hora:string){return /^\d{4}-\d{2}-\d{2}$/.test(data)&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)?Date.parse(data+'T'+hora+':00-03:00'):NaN}
export function resumoIntegradoGlicemiaP6(s:LeitoState,agora=Date.now()){
 const suprimidas=new Set(s.glicemiaRevisaoP6?.afericoesSuprimidas||[])
 const atuais: AfericaoGlicemiaP6[]=[...(s.glicemiaRevisaoP6?.afericoes||[])]
 for(const snap of s.p6ControlesHistorico||[])for(const [i,a] of (snap.glicemiaAfericoes||[]).entries())if(a.hora&&!suprimidas.has(snap.data+'T'+a.hora))atuais.push({id:'foto-'+snap.id+'-'+i,valor:a.valor,data:snap.data,hora:a.hora})
 const faixaExt=s.glicemiaRevisaoP6?.extremos
 for(const k of ['min','max'] as const){const ext=faixaExt?.[k],valor=n(k==='min'?s.glicemiaMin:s.glicemiaMax);if(ext?.data&&ext.hora&&!suprimidas.has(ext.data+'T'+ext.hora)&&glicemiaNumeroP6(valor))atuais.push({id:'extremo-'+k,valor,data:ext.data,hora:ext.hora,momento:ext.momento})}
 const byTime=new Map<string,AfericaoGlicemiaP6>(),registrados=new Map<string,AfericaoGlicemiaP6>();const conflito=new Set<string>()
 for(const a of atuais){const t=instanteGlicemiaP6(a.data,a.hora);if(!glicemiaNumeroP6(a.valor)||!Number.isFinite(t)||t>agora||agora-t>86400000)continue;const k=a.data+'T'+a.hora,ant=byTime.get(k),registro=k+':'+a.valor;if(!registrados.has(registro)||a.momento)registrados.set(registro,a);if(ant&&ant.valor!==a.valor)conflito.add(k);if(!ant||a.momento)byTime.set(k,a)}
 const registros=[...registrados.values()].sort((a,b)=>instanteGlicemiaP6(a.data,a.hora)-instanteGlicemiaP6(b.data,b.hora))
 const leituras=[...byTime.entries()].filter(([k])=>!conflito.has(k)).map(([,a])=>a).sort((a,b)=>instanteGlicemiaP6(a.data,a.hora)-instanteGlicemiaP6(b.data,b.hora))
 const faixa=s.glicemiaRevisaoP6?.faixa,idade=agora-Date.parse(faixa?.confirmadoEm||'')
 const confirmada=faixa&&idade>=0&&idade<=86400000&&String(s.glicemiaMin||'')===String(faixa.min)&&String(s.glicemiaMax||'')===String(faixa.max)&&glicemiaNumeroP6(faixa.min)&&glicemiaNumeroP6(faixa.max)&&faixa.min<=faixa.max?faixa:undefined
 const valores=leituras.map(a=>a.valor)
 if(confirmada)valores.push(confirmada.min,confirmada.max)
 for(const k of ['min','max'] as const){const ext=faixaExt?.[k],idadeExt=agora-Date.parse(ext?.registradoEm||''),v=n(k==='min'?s.glicemiaMin:s.glicemiaMax);if(!ext?.hora&&idadeExt>=0&&idadeExt<=86400000&&glicemiaNumeroP6(v))valores.push(v)}
 const altas=leituras.filter(a=>a.valor>=180).length
 const consecutivas=leituras.some((a,i)=>i>0&&a.valor>=180&&leituras[i-1].valor>=180)
 const rev=s.glicemiaRevisaoP6,idadePerfil=agora-Date.parse(rev?.perfilEm||'')
 const relatada=rev?.perfil==='hiper'&&rev.persistencia==='Sim'&&idadePerfil>=0&&idadePerfil<=86400000
 const persistente=!!(altas>=2||confirmada?.persistente==='Sim'&&confirmada.max>=180||relatada)
 return {min:valores.length?Math.min(...valores):null,max:valores.length?Math.max(...valores):null,ultima:leituras.at(-1)||null,leituras,registros,altas,consecutivas,persistente,confirmada,conflitos:conflito.size}
}
const insulina=/\b(?:INSULINA|NPH|GLARGINA|DEGLUDECA|DETEMIR|LISPRO|ASPART[EA]?|GLULISINA|HUMULIN|NOVOLIN|LANTUS|TOUJEO|TRESIBA|HUMALOG|NOVORAPID|APIDRA|FIASP)\b/
export function insulinasPrescritasP6(s:LeitoState){
 return prescricaoVisualAtual(s).flatMap(item=>{
  const texto=item.texto
  if(!insulina.test(norm(texto)))return []
  const d=item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:s.prescManualDetalhes?.[String(item.index)]
  const flags=item.sourceText?s.prescEditadosMarcadores?.[item.sourceText]:s.prescManualMarcadores?.[String(item.index)]
  const via=norm(d?.via||''),unidade=norm(d?.unidade||'')
  const qtd=['UI','U.I.','UNIDADES INTERNACIONAIS'].includes(unidade)?n(d?.quantidade):NaN
  const dose=Number.isFinite(qtd)&&qtd>0?qtd:null
  const tipo=flags?.sos||flags?.acm||/\b(?:SOS|ACM|CORRECAO|ESCALA|CONFORME GLICEMIA)\b/.test(norm(texto+' '+(d?.modoAdministracao||'')))?'Correção':via==='EV'||via==='IV'||/\b(?:EV|IV|BIC|INFUSAO CONTINUA)\b/.test(norm(texto))?'EV':'Horário a confirmar'
  return [{texto,via:d?.via||'',dose,horario:d?.aprazamento||'',tipo,apresentacao:d?.apresentacao||'',index:item.index,sourceText:item.sourceText}]
 })
}
export function avaliarGlicemiaP6(s:LeitoState,uti:boolean,agora=Date.now()){
 const r=resumoIntegradoGlicemiaP6(s,agora),alvoMin=uti?140:100
 const status=r.conflitos?'Conferir aferições divergentes':r.min!==null&&r.min<70?'Hipoglicemia — avaliação imediata':r.persistente?'Hiperglicemia persistente':r.max!==null&&r.max>=180?'Hiperglicemia isolada — obter novas aferições':r.min!==null&&r.min<alvoMin?'Abaixo da meta habitual — revisar risco de hipoglicemia':r.min!==null&&r.max!==null&&r.min>=alvoMin&&r.max<=180&&!r.persistente?'Na meta habitual — avaliar manutenção':'Dados insuficientes'
 return {...r,status,alvoMin}
}
/** Arithmetic only: selected percentage of a verified total daily dose. */
export function calcularDtdP6(dtd:string,percentual:string,acao:'aumentar'|'reduzir'){
 const d=n(dtd),p=n(percentual);if(!Number.isFinite(d)||d<=0||![10,15,20].includes(p))return null
 return {variacao:Math.round(d*p/100*100)/100,total:Math.round(d*(1+(acao==='aumentar'?1:-1)*p/100)*100)/100}
}

/** Display only the applicable branch; measured hypoglycemia always wins. */
export function fluxoGlicemiaP6(s:LeitoState,uti:boolean,agora=Date.now(),estabilidade:EstabilidadeGlicemiaP6=''){
 const r=resumoIntegradoGlicemiaP6(s,agora),rev=s.glicemiaRevisaoP6
 const idade=agora-Date.parse(rev?.perfilEm||''),perfil=idade>=0&&idade<=86400000?rev?.perfil:''
 const sess=s.bundleUtiP6?.glicemico
 const ativa=sess?.sessoes?.[sess.sessaoAtiva||'']
 const ev=uti&&!!ativa&&!ativa.encerradaEm&&Object.keys(ativa.registros||{}).length>0
 // Do not hide an active infusion or a documented low glucose because a different profile was selected.
 if((r.min!==null&&r.min<70)||perfil==='hipo')return 'hipo'
 if(r.conflitos)return 'conferir'
 if(ev)return 'ev'
 if(r.persistente||perfil==='hiper'||r.max!==null&&r.max>=180){
  if(!estabilidade)return 'estabilidade'
  if(estabilidade==='Instável')return uti&&r.persistente?'ev':'instavel'
  return 'hiper'
 }
 if(perfil==='eu'||r.min!==null&&r.max!==null)return 'eu'
 return 'pendente'
}

export function estabilidadeGlicemiaP6(s:LeitoState,chave:string,agora=Date.now()):EstabilidadeGlicemiaP6{
 const rev=s.glicemiaRevisaoP6?.avaliacoes?.[chave],idade=agora-Date.parse(rev?.estabilidadeEm||'')
 return idade>=0&&idade<=86400000?rev?.estabilidade||'':''
}


/** Conservative reference for twice-daily NPH in stable noncritical adults.
 * DEAN trial, SBD R10–12: basal +/- 10–20% according to fasting and pre-dinner
 * values. Mixed patterns need individualized basal/prandial review.
 * Never extrapolate to unstable patients, correction insulin or active EV infusion.
 */
export function sugerirAjusteNphP6(leituras:AfericaoGlicemiaP6[],manha:string,noite:string){
 const m=n(manha),v=n(noite)
 const falha=(motivo:string)=>({motivo,percentual:null,manha:null,noite:null})
 if(leituras.some(a=>a.valor<70))return falha('Hipoglicemia: seguir correção e revisar esquema antes de titular.')
 if(!Number.isFinite(m)||!Number.isFinite(v)||m<=0||v<=0)return falha('Confirme as duas doses de NPH efetivamente administradas em UI.')
 const jejum=leituras.filter(a=>a.momento==='Jejum').at(-1)?.valor
 const jantar=leituras.filter(a=>a.momento==='Pré-jantar').at(-1)?.valor
 if(jejum===undefined||jantar===undefined)return falha('Identifique a glicemia de jejum e a pré-jantar.')
 let percentual:number
 if(jejum>180&&jantar>180)percentual=20
 else if(jejum>=140&&jejum<=180&&jantar>=140&&jantar<=180)percentual=10
 else if(jejum>=70&&jejum<100&&jantar>=70&&jantar<100)percentual=-10
 else if(jejum>=100&&jejum<140&&jantar>=100&&jantar<180)percentual=0
 else return falha(jejum>=180&&jantar<180?'Predomínio de hiperglicemia em jejum: avaliar NPH noturna, glicemia de madrugada e cobertura do jantar; sem aumento global automático.':jantar>=180&&jejum<180?'Predomínio vespertino: avaliar NPH matinal e cobertura do almoço; sem aumento global automático.':'Padrão misto: individualizar o componente responsável; não aplicar um percentual global.')
 const arredondar=(dose:number)=>Math.round(dose*(1+percentual/100)*10)/10
 return {motivo:'Jejum '+jejum+' / pré-jantar '+jantar+' mg/dL',percentual,manha:arredondar(m),noite:arredondar(v)}
}


/** Replace a confirmed reading by its original timestamp, without mutating archived photo snapshots.
 * Suppression applies only to legacy readings; the corrected manual reading remains visible.
 */
export function corrigirAfericoesGlicemiaP6(s:LeitoState,novas:AfericaoGlicemiaP6[],retirar:string[]=[],agora=Date.now()):LeitoState{
 const rev=s.glicemiaRevisaoP6||{}
 const chave=(a:AfericaoGlicemiaP6)=>a.data+'T'+a.hora
 const alteradas=new Set([...retirar,...novas.map(chave)])
 if(novas.some(a=>!glicemiaNumeroP6(a.valor)||!Number.isFinite(instanteGlicemiaP6(a.data,a.hora))||instanteGlicemiaP6(a.data,a.hora)>agora)||new Set(novas.map(chave)).size!==novas.length)return s
 const anteriores=rev.afericoes||[]
 const legadas=resumoIntegradoGlicemiaP6(s,agora).leituras.filter(a=>a.id.startsWith('extremo-')&&!anteriores.some(x=>chave(x)===chave(a)))
 const afericoes=[...anteriores,...legadas].filter(a=>!alteradas.has(chave(a))).concat(novas)
 const suprimidas=[...new Set([...(rev.afericoesSuprimidas||[]),...alteradas])]
 // Editing/deleting a value invalidates prior manual confirmation of persistence.
 const corrigiu=retirar.length>0
 const base:LeitoState={...s,glicemiaRevisaoP6:{...rev,afericoes,afericoesSuprimidas:suprimidas,extremos:undefined,faixa:undefined,...(corrigiu?{persistencia:'Não avaliado' as const}:{})}}
 const r=resumoIntegradoGlicemiaP6(base,agora)
 return {...base,glicemiaMin:r.min===null?'':String(r.min),glicemiaMax:r.max===null?'':String(r.max),glicemiaValor:r.ultima?String(r.ultima.valor):''}
}

/** Show explicitly confirmed classifications without requiring a measurement.
 * Numeric previews still use dated readings; expired profiles stay out of the preview. */
export function previaGlicemiaAtualP6(s:LeitoState,agora=Date.now()){
 const r=resumoIntegradoGlicemiaP6(s,agora),rev=s.glicemiaRevisaoP6,idade=agora-Date.parse(rev?.perfilEm||'')
 const classificacao=norm(s.glicemia||'')
 const perfilConfirmado=s.confirmacoes?.glicemia?(classificacao==='EUGLICEMICO'||classificacao==='EUGLICEMICA'?'eu':classificacao==='HIPERGLICEMICO'||classificacao==='HIPERGLICEMICA'?'hiper':classificacao==='HIPOGLICEMICO'||classificacao==='HIPOGLICEMICA'?'hipo':''):''
 const dia=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Belem',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(agora))
 const semAlteracoes=s.controlesSemAlteracoesDataP6===dia&&perfilConfirmado==='eu'
 const perfil=semAlteracoes?'eu':idade>=0&&idade<=86400000?rev?.perfil:!rev?.perfilEm?perfilConfirmado:''
 const feminino=s.sexo==='Feminino'
 const status=perfil==='hiper'?(feminino?'Hiperglicêmica':'Hiperglicêmico'):perfil==='hipo'?(feminino?'Hipoglicêmica':'Hipoglicêmico'):perfil==='eu'?(feminino?'Euglicêmica':'Euglicêmico'):''
 const leituras=r.leituras.filter(a=>!a.id.startsWith('extremo-'))
 const valores=leituras.map(a=>a.valor),min=valores.length?Math.min(...valores):null,max=valores.length?Math.max(...valores):null,ultima=leituras.at(-1)||null
 const faixa=min===null||max===null?'':min===max?String(min):min+'–'+max
 return {min,max,ultima,valor:ultima?.valor??null,status,faixa,label:[status,faixa?faixa+' mg/dL':''].filter(Boolean).join(' · ')}
}
export function controleRecenteParaPreviaP6(s:LeitoState,agora=Date.now()){
 return [...(s.p6ControlesHistorico||[])].filter(a=>{const t=instanteGlicemiaP6(a.data,a.hora||'00:00');return Number.isFinite(t)&&t<=agora&&agora-t<=86400000}).sort((a,b)=>instanteGlicemiaP6(b.data,b.hora||'00:00')-instanteGlicemiaP6(a.data,a.hora||'00:00'))[0]
}
