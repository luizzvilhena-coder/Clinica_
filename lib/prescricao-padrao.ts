import {CUIDADOS_PRESCRICAO_P6,itemPrescricaoCuidadoP6,cuidadoCabeceiraP6,nomeCuidadoCabeceiraP6,sugestaoCabeceiraPrescricaoP6} from './cuidados-prescricao-p6'
import type {LeitoState} from './uti'
import {aplicarProfilaxiasPrescritas} from './profilaxias-prescricao'
export type ItemPadrao={id:string;nome:string;dose:string;quantidade:string;unidade:string;via:string;horario:string;modo:string;apresentacao:string;concentracao:string;volumeAmpola:string;incluir:boolean;sos?:boolean;grupo?:'dieta'|'profilaxia'|'cuidado';diluicao?:string}
export function itensPrescricaoPadrao(s?:LeitoState):ItemPadrao[]{
 const base={dose:'',quantidade:'1',unidade:'Ampola',via:'EV',horario:'',modo:'',apresentacao:'',concentracao:'',volumeAmpola:'',incluir:true,sos:true,diluicao:''}
 return [
 {...base,id:'dieta-zero',nome:'DIETA ZERO',quantidade:'',unidade:'',via:'',grupo:'dieta',sos:false,incluir:!s?.dietaVia},
 ...(!s?.tevSim||!s?.tevTxt?.trim()?[{...base,id:'enoxaparina',nome:'ENOXAPARINA',quantidade:'',unidade:'',via:'SC',grupo:'profilaxia' as const,sos:false,incluir:false},{...base,id:'heparina',nome:'HEPARINA NÃO FRACIONADA',quantidade:'',unidade:'',via:'SC',grupo:'profilaxia' as const,sos:false,incluir:false}]:[]),
 {...base,id:'dipirona',nome:'DIPIRONA',dose:'1 g',horario:'6/6h',apresentacao:'Ampola 1 g/2 mL',diluicao:'+10 ML SF',modo:'SE DOR OU FEBRE'},
 {...base,id:'ondansetrona',nome:'ONDANSETRONA',horario:'8/8h',diluicao:'+10 ML SF',modo:'SE NÁUSEAS OU ÊMESE'},
 {...base,id:'glicose',nome:'GLICOSE 50%',dose:'50%',quantidade:'4',modo:'SE GC <70'},
 {...base,id:'insulina',nome:'INSULINA REGULAR',quantidade:'DISPENSAR 1',via:'SC',modo:'4 UI SE GC 181–220 / 6 UI SE GC 221–260 / 8 UI SE GC 261–300 / 10 UI SE GC 301–350 / 12 UI SE GC >350'},
 {...base,id:'tramadol',nome:'TRAMADOL',quantidade:'1',unidade:'Ampola',via:'SC',horario:'8/8h',modo:'SE DOR INTENSA'},
 {...base,id:'morfina',nome:'MORFINA',quantidade:'1',unidade:'Ampola',horario:'6/6h',diluicao:'+10 ML SF',modo:'SE DOR REFRATÁRIA'},
 ...CUIDADOS_PRESCRICAO_P6.filter(c=>c.padrao).map((c,i)=>({...base,id:'cuidado-'+i,nome:'CUIDADO: '+(cuidadoCabeceiraP6(c.nome)?nomeCuidadoCabeceiraP6(sugestaoCabeceiraPrescricaoP6(s)):c.nome),horario:c.frequencia,modo:c.observacao||'',quantidade:'',unidade:'',via:'',sos:false,grupo:'cuidado' as const}))
 ]
}
export function adicionarPrescricaoPadrao(s:LeitoState,itens:ItemPadrao[]):LeitoState{
 const escolhidos=itens.filter(i=>i.incluir);if(!escolhidos.length)throw Error('SELECIONE AO MENOS UM ITEM.')
 let estado={...s}
 const lista=[...s.prescManual],detalhes={...(s.prescManualDetalhes||{})},flags={...(s.prescManualMarcadores||{})}
 for(const i of escolhidos){
  if(i.grupo==='dieta'){estado={...estado,dietaVia:'Zero',dietaTipo:''};continue}
  if(i.grupo==='profilaxia'){if(estado.tevSim&&estado.tevTxt?.trim())continue;estado=aplicarProfilaxiasPrescritas(estado,[i.nome])}
  if(i.grupo==='cuidado'&&cuidadoCabeceiraP6(i.nome)&&lista.some(cuidadoCabeceiraP6))continue
  if(lista.some(n=>n.trim().toUpperCase()===i.nome||n.trim().toUpperCase().startsWith(i.nome+' ')))continue
  const index=lista.length;lista.push(i.nome)
  // Copy the clinician-authored template without inventing missing doses,
  // ampoule volumes or concentrations. Insulin packaging is explicitly dispensing.
  const dose=i.dose.trim()
  detalhes[String(index)]={dose,quantidade:i.quantidade,unidade:i.unidade,via:i.via,aprazamento:i.horario,diluicao:i.diluicao||'',modoAdministracao:i.modo,apresentacao:i.apresentacao,camposAdministracaoSeparados:true}
  flags[String(index)]={sos:i.sos!==false,acm:false}
 }
 if(lista.at(-1)!=='')lista.push('')
 return {...estado,prescManual:lista,prescManualDetalhes:detalhes,prescManualMarcadores:flags}
}
export function itemPrescricaoSOS(item:{sourceText?:string;index?:number;texto:string},s:LeitoState){
 if(itemPrescricaoCuidadoP6(item))return false
 const flag=item.sourceText?s.prescEditadosMarcadores?.[item.sourceText]:s.prescManualMarcadores?.[String(item.index)]
 return !!flag?.sos||/\bSOS\b|\bS\/N\b|SE NECESS[ÁA]RIO/i.test(item.texto)
}
export function prioridadePrescricao(item:{sourceText?:string;index?:number;texto:string},s:LeitoState){
 if(itemPrescricaoCuidadoP6(item))return 100
 if(itemPrescricaoSOS(item,s))return 99
 const n=(item.sourceText||item.texto).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/^\s*\d+[.)]\s*/,'').trim()
 if(/^DIETA\b/.test(n))return 0
 if(/^(?:HIDRATACAO|AGUA|RINGER|SOLUCAO\s+(?:FISIO|GLICO)|SF\s*0|SG\s*5)/.test(n))return 1
 const atb=(s.atbs||[]).some(a=>a.nome.trim()&&n.startsWith(a.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()))
 if(atb||/^ANTIBIOTICO:|^(?:MEROPENEM|VANCOMICINA|CEF\w+|PIPERACILINA|TAZOBACTAM|AMOXICILINA|AMPICILINA|CIPROFLOXACINO|LEVOFLOXACINO|POLIMIXINA|AMICACINA|GENTAMICINA|METRONIDAZOL|LINEZOLIDA|DAPTOMICINA|OXACILINA)\b/.test(n))return 2
 if(/^(?:NORADRENALINA|NOREPINEFRINA|ADRENALINA|EPINEFRINA|VASOPRESSINA|DOBUTAMINA|DOPAMINA|NITROPRUSSIATO|NITROGLICERINA|MIDAZOLAM|PROPOFOL|FENTANIL|DEXMEDETOMIDINA|CETAMINA|KETAMINA|REMIFENTANIL|ROCURONIO|CISATRACURIO)\b/.test(n))return 3
 if(/^(?:HEPARINA|HNF|ENOXAPARINA|OMEPRAZOL|PANTOPRAZOL|FAMOTIDINA)\b/.test(n))return 4
 const d=item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:s.prescManualDetalhes?.[String(item.index)]
 return d?.aprazamento||/\b\d+\s*\/\s*\d+\s*H\b/.test(n)?5:6
}
export function ordenarPrescricaoSOS<T extends {sourceText?:string;index?:number;texto:string}>(itens:T[],s:LeitoState){return [...itens].sort((a,b)=>prioridadePrescricao(a,s)-prioridadePrescricao(b,s))}
