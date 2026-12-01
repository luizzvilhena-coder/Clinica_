import {PROBLEMAS,computeAutoProblems,isProblemaAtivo,detalheLaboratorialProblema,type LeitoState} from './uti'
import {nomesAlteracoesLaboratoriaisP6} from './nomes-problemas-laboratoriais-p6'
export const chaveProblemaP6=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ')
export const problemaManualAtivoP6=(status:string)=>['ativo','manejado'].includes(chaveProblemaP6(status||''))
export type ProblemaVisivelP6={chave:string;nome:string;manejado:boolean;id?:string;agrupados?:Array<{chave:string;id?:string}>}
export function problemasAtivosP6(s:LeitoState,setor:string):ProblemaVisivelP6[]{
 const auto=computeAutoProblems(s),out:ProblemaVisivelP6[]=[]
 const vistos=new Set<string>()
 const incluir=(chave:string,nome:string,id?:string,manejado?:boolean)=>{
  const k=chaveProblemaP6(nome);if(!k||vistos.has(k))return
  vistos.add(k);out.push({chave,nome:nome.trim(),id,manejado:manejado??!!s.probResolvido?.[chave]})
 }
 // Manual confirmation takes precedence over an identical automatic label.
 for(const p of s.p6Problemas||[])if(problemaManualAtivoP6(p.status))incluir('manual:'+p.id,p.nome,p.id,chaveProblemaP6(p.status)==='manejado')
 for(const p of PROBLEMAS.filter(p=>isProblemaAtivo(s,p.k,auto))){
  const nome=p.k==='dhel'?'Distúrbio hidroeletrolítico':p.k==='dist_hemato'&&auto.dist_hemato?'Anemia':p.k==='rass_profundo'?'Sedação profunda':p.k==='dor_bps'?'Dor / desconforto':p.k==='delirium'?'Delirium':p.k==='ira_hd'&&auto.ira_hd&&!s.probOverride?.ira_hd?'Em hemodiálise':p.label
  incluir(p.k,nome)
 }
 for(const nome of nomesAlteracoesLaboratoriaisP6(s,setor))incluir('lab:'+chaveProblemaP6(nome),nome)
 if(s.outrosSim)for(const nome of (s.outrosTxt||'').split(/\r?\n/))incluir('outros:'+chaveProblemaP6(nome),nome.replace(/^[-•*]\s*/,''))
 const eletrolito=(nome:string)=>/^(hipo|hiper)(natremia|calemia|magnesemia|fosfatemia|cloremia)$/.test(chaveProblemaP6(nome))
 const generico=(nome:string)=>chaveProblemaP6(nome)==='disturbio hidroeletrolitico'
 const grupo=out.filter(p=>generico(p.nome)||eletrolito(p.nome))
 if(grupo.length){
  const nomes=[...new Set(grupo.filter(p=>eletrolito(p.nome)).map(p=>p.nome))]
  // Reuse the existing detected details; no new thresholds or clinical inference.
  if(setor!=='Pediatria'&&grupo.some(p=>p.chave==='dhel'))for(const parte of detalheLaboratorialProblema(s,'dhel').split(' • ')){const nome=parte.split(':')[0].trim();if(eletrolito(nome)&&!nomes.some(n=>chaveProblemaP6(n)===chaveProblemaP6(nome)))nomes.push(nome)}
  const raiz=grupo.find(p=>p.chave==='dhel')||grupo.find(p=>generico(p.nome))||grupo[0]
  const compacto:ProblemaVisivelP6={chave:raiz.chave,nome:'Distúrbio hidroeletrolítico'+(nomes.length?' ('+nomes.join(', ')+')':''),manejado:grupo.every(p=>p.manejado),agrupados:grupo.map(({chave,id})=>({chave,...(id?{id}:{})}))}
  const primeiro=out.indexOf(grupo[0]);return out.flatMap((p,i)=>i===primeiro?[compacto]:grupo.includes(p)?[]:[p])
 }
 return out
}
export function marcarProblemaManejadoP6(s:LeitoState,p:Pick<ProblemaVisivelP6,'chave'|'id'|'agrupados'>,valor:boolean):LeitoState{
 if(p.agrupados?.length)return p.agrupados.reduce((atual,parte)=>marcarProblemaManejadoP6(atual,parte,valor),s)
 if(p.id)return {...s,p6Problemas:(s.p6Problemas||[]).map(x=>x.id===p.id&&problemaManualAtivoP6(x.status)?{...x,status:valor?'manejado':'Ativo'}:x)}
 return {...s,probResolvido:{...s.probResolvido,[p.chave]:valor}}
}
