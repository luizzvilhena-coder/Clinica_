import {PROBLEMAS,computeAutoProblems,isProblemaAtivo,detalheLaboratorialProblema,type LeitoState} from './uti'
import {nomesAlteracoesLaboratoriaisP6} from './nomes-problemas-laboratoriais-p6'
import {currentLab,labTrend,previousLab,type LabField} from './lab-history'
export const chaveProblemaP6=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ')
export const problemaManualAtivoP6=(status:string)=>['ativo','manejado'].includes(chaveProblemaP6(status||''))
export type ProblemaVisivelP6={chave:string;nome:string;manejado:boolean;valor?:string;id?:string;agrupados?:Array<{chave:string;id?:string}>}
export function problemasAtivosP6(s:LeitoState,setor:string):ProblemaVisivelP6[]{
 const auto=computeAutoProblems(s),out:ProblemaVisivelP6[]=[]
 const vistos=new Set<string>()
 const lab=currentLab(s)
 const incluir=(chave:string,nome:string,id?:string,manejado?:boolean)=>{
  const k=chaveProblemaP6(nome);if(!k||vistos.has(k))return
  vistos.add(k);out.push({chave,nome:nome.trim(),id,valor:valorProblemaP6(s,lab,chave,k),manejado:manejado??!!s.probResolvido?.[chave]})
 }
 // Manual confirmation takes precedence over an identical automatic label.
 for(const p of s.p6Problemas||[])if(problemaManualAtivoP6(p.status))incluir('manual:'+p.id,p.nome,p.id,chaveProblemaP6(p.status)==='manejado')
 for(const p of PROBLEMAS.filter(p=>isProblemaAtivo(s,p.k,auto))){
  const nome=p.k==='dhel'?'Distúrbio hidroeletrolítico':p.k==='dist_hemato'&&auto.dist_hemato?'Anemia':p.k==='rass_profundo'?'Sedação profunda':p.k==='dor_bps'?'Dor / desconforto':p.k==='delirium'?'Delirium':p.k==='ira_hd'&&auto.ira_hd&&!s.probOverride?.ira_hd?'Em hemodiálise':p.label
  incluir(p.k,nome)
 }
 for(const nome of nomesAlteracoesLaboratoriaisP6(s,setor)){const k=chaveLabP6(nome);if(s.probOverride?.[k]!==false)incluir(k,nome)}
 if(s.outrosSim)for(const linha of (s.outrosTxt||'').split(/\r?\n/)){const nome=nomeOutroP6(linha);incluir('outros:'+chaveProblemaP6(nome),nome)}
 const eletrolito=(nome:string)=>/^(hipo|hiper)(natremia|calemia|magnesemia|fosfatemia|cloremia)$/.test(chaveProblemaP6(nome))
 const generico=(nome:string)=>chaveProblemaP6(nome)==='disturbio hidroeletrolitico'
 const grupo=out.filter(p=>generico(p.nome)||eletrolito(p.nome))
 if(grupo.length){
  const nomes=[...new Set(grupo.filter(p=>eletrolito(p.nome)).map(p=>p.nome))]
  // Reuse the existing detected details; no new thresholds or clinical inference.
  if(setor!=='Pediatria'&&grupo.some(p=>p.chave==='dhel'))for(const parte of detalheLaboratorialProblema(s,'dhel').split(' • ')){const nome=parte.split(':')[0].trim();if(eletrolito(nome)&&!nomes.some(n=>chaveProblemaP6(n)===chaveProblemaP6(nome)))nomes.push(nome)}
  const raiz=grupo.find(p=>p.chave==='dhel')||grupo.find(p=>generico(p.nome))||grupo[0]
  const compacto:ProblemaVisivelP6={chave:raiz.chave,nome:'Distúrbio hidroeletrolítico'+(nomes.length?' ('+nomes.join(', ')+')':''),manejado:grupo.every(p=>p.manejado),valor:[...new Set(grupo.flatMap(p=>p.valor?[p.valor]:[]))].join(' · ')|| (grupo.some(p=>p.chave==='dhel')?detalheLaboratorialProblema(s,'dhel'):undefined),agrupados:grupo.map(({chave,id})=>({chave,...(id?{id}:{})}))}
  const primeiro=out.indexOf(grupo[0]);return out.flatMap((p,i)=>i===primeiro?[compacto]:grupo.includes(p)?[]:[p])
 }
 return out
}
export function marcarProblemaManejadoP6(s:LeitoState,p:Pick<ProblemaVisivelP6,'chave'|'id'|'agrupados'>,valor:boolean):LeitoState{
 if(p.agrupados?.length)return p.agrupados.reduce((atual,parte)=>marcarProblemaManejadoP6(atual,parte,valor),s)
 if(p.id)return {...s,p6Problemas:(s.p6Problemas||[]).map(x=>x.id===p.id&&problemaManualAtivoP6(x.status)?{...x,status:valor?'manejado':'Ativo'}:x)}
 return {...s,probResolvido:{...s.probResolvido,[p.chave]:valor}}
}

const chaveLabP6=(nome:string):`lab:${string}`=>`lab:${chaveProblemaP6(nome)}`
const nomeOutroP6=(linha:string)=>linha.trim().replace(/^[-•*]\s*/,'')
function valorProblemaP6(s:LeitoState,lab:ReturnType<typeof currentLab>,chave:string,nome:string):string|undefined{
 const med=(key:LabField,rotulo:string,unidade='')=>{
  const v=lab[key]?.trim()
  return v&&/^[+-]?\d+(?:[.,]\d+)?$/.test(v)?[rotulo,v,unidade].filter(Boolean).join(' '):''
 }
 if(nome==='anemia')return med('hb','Hb','g/dL')
 if(nome==='leucocitose'||nome==='leucopenia'){
  const valor=med('leuco','Leucócitos','/mm³')
  if(!valor)return undefined
  // Compare with a distinct saved collection only when the newest value matches the one shown.
  const hist=s.labHistory||[]
  const ultima=hist.reduce<(typeof hist)[number]|undefined>((a,b)=>!a||b.date>a.date?b:a,undefined)
  const anterior=ultima&&ultima.values.leuco===lab.leuco?previousLab(hist,ultima.date,'leuco'):undefined
  const tend=labTrend(lab.leuco!,anterior)
  return valor+(tend==='up'?' · em ascensão':tend==='down'?' · em redução':tend==='same'?' · estável':'')
 }
 if(/^(hipo|hiper)natremia$/.test(nome))return med('sodio','Na','mEq/L')
 if(/^(hipo|hiper)calemia$/.test(nome))return med('potassio','K','mEq/L')
 if(/^(hipo|hiper)magnesemia$/.test(nome))return med('magnesio','Mg','mg/dL')
 if(/^(hipo|hiper)fosfatemia$/.test(nome))return med('fosforo','P','mg/dL')
 if(/^(hipo|hiper)cloremia$/.test(nome))return med('cloro','Cl','mEq/L')
 if(/^(trombocitopenia|trombocitose)$/.test(nome))return med('plaquetas','Plaquetas','/mm³')
 if(nome==='creatinina elevada')return med('creat','Cr')
 if(nome==='ureia elevada')return med('ureia','Ureia')
 if(nome==='azotemia')return [med('creat','Cr'),med('ureia','Ureia')].filter(Boolean).join(' · ')
 if(nome==='hipoglicemia')return med('glicose','Glicemia','mg/dL')
 if(/^inr /.test(nome))return med('inr','INR')
 if(/^ttpa /.test(nome))return med('ttpa','TTPA','s')
 if(chave==='coagulacao')return detalheLaboratorialProblema(s,'coagulacao')
 if(chave==='lesao_pressao')return [s.lesaoPressaoLocal,s.lesaoPressaoGrau&&'Estágio '+s.lesaoPressaoGrau].filter(Boolean).join(' · ')
 if(chave==='pospcr')return [s.pcrData&&s.pcrData.split('-').reverse().join('/'),s.pcrHora,s.pcrCiclos&&s.pcrCiclos+' ciclo(s)'].filter(Boolean).join(' · ')
 return undefined
}

// Exclusion is scoped to the problem list. Sources (lab, devices and clinical fields) are not edited.
export function excluirProblemaAtivoP6(s:LeitoState,setor:string,chave:string):LeitoState{
 const item=problemasAtivosP6(s,setor).find(x=>x.chave===chave)
 if(!item)return s
 let atual=s
 for(const parte of item.agrupados||[item]){
  if(parte.id){
   atual={...atual,p6Problemas:(atual.p6Problemas||[]).map(x=>x.id===parte.id?{...x,status:'Excluído'}:x)}
  }else if(parte.chave.startsWith('outros:')){
   const outrosTxt=atual.outrosTxt.split(/\r?\n/).filter(l=>('outros:'+chaveProblemaP6(nomeOutroP6(l)))!==parte.chave).join('\n')
   atual={...atual,outrosTxt,outrosSim:!!outrosTxt.trim()}
  }else{
   atual={...atual,probOverride:{...atual.probOverride,[parte.chave]:false},probResolvido:{...atual.probResolvido,[parte.chave]:false}}
  }
 }
 // Identical manual/automatic labels, including the grouped electrolyte row, must not immediately reappear.
 const duplicado=problemasAtivosP6(atual,setor).find(x=>chaveProblemaP6(x.nome)===chaveProblemaP6(item.nome))
 return duplicado?excluirProblemaAtivoP6(atual,setor,duplicado.chave):atual
}

export type AcaoProblemaAtivoP6={chave:string}&({tipo:'marcar';valor:boolean}|{tipo:'excluir'})
export function aplicarAcaoProblemaP6(s:LeitoState,setor:string,acao:AcaoProblemaAtivoP6):LeitoState{
 if(acao.tipo==='excluir')return excluirProblemaAtivoP6(s,setor,acao.chave)
 const item=problemasAtivosP6(s,setor).find(x=>x.chave===acao.chave)
 return item?marcarProblemaManejadoP6(s,item,acao.valor):s
}
