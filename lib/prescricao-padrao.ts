import type {LeitoState} from './uti'
export type ItemPadrao={id:string;nome:string;dose:string;quantidade:string;unidade:string;via:string;horario:string;modo:string;apresentacao:string;concentracao:string;volumeAmpola:string;incluir:boolean}
export function itensPrescricaoPadrao():ItemPadrao[]{
 const base={dose:'',quantidade:'1',unidade:'Ampola',via:'EV',horario:'',modo:'',apresentacao:'',concentracao:'',volumeAmpola:'',incluir:true}
 return [
 {...base,id:'dipirona',nome:'DIPIRONA',dose:'1 g',horario:'6/6h',apresentacao:'Ampola 1 g/2 mL',modo:'+10 ML SF SE DOR OU FEBRE'},
 {...base,id:'ondansetrona',nome:'ONDANSETRONA',horario:'8/8h',modo:'+10 ML SF SE NÁUSEAS OU ÊMESE'},
 {...base,id:'glicose',nome:'GLICOSE 50%',dose:'50%',quantidade:'4',modo:'SE GC <70'},
 {...base,id:'insulina',nome:'INSULINA REGULAR',quantidade:'DISPENSAR 1',via:'SC',modo:'4 UI SE GC 181–220 / 6 UI SE GC 221–260 / 8 UI SE GC 261–300 / 10 UI SE GC 301–350 / 12 UI SE GC >350'},
 {...base,id:'tramadol',nome:'TRAMADOL',quantidade:'1',unidade:'Ampola',via:'SC',horario:'8/8h',modo:'SE DOR INTENSA'},
 {...base,id:'morfina',nome:'MORFINA',quantidade:'1',unidade:'Ampola',horario:'6/6h',modo:'+10 ML SF SE DOR REFRATÁRIA'}
 ]
}
export function adicionarPrescricaoPadrao(s:LeitoState,itens:ItemPadrao[]):LeitoState{
 const escolhidos=itens.filter(i=>i.incluir);if(!escolhidos.length)throw Error('SELECIONE AO MENOS UM ITEM.')
 const lista=[...s.prescManual],detalhes={...(s.prescManualDetalhes||{})},flags={...(s.prescManualMarcadores||{})}
 for(const i of escolhidos){
  if(lista.some(n=>n.trim().toUpperCase()===i.nome||n.trim().toUpperCase().startsWith(i.nome+' ')))continue
  const index=lista.length;lista.push(i.nome)
  // Copy the clinician-authored template without inventing missing doses,
  // ampoule volumes or concentrations. Insulin packaging is explicitly dispensing.
  const dose=i.dose.trim()
  detalhes[String(index)]={dose,quantidade:i.quantidade,unidade:i.unidade,via:i.via,aprazamento:i.horario,diluicao:i.modo,apresentacao:i.apresentacao}
  flags[String(index)]={sos:true,acm:false}
 }
 if(lista.at(-1)!=='')lista.push('')
 return {...s,prescManual:lista,prescManualDetalhes:detalhes,prescManualMarcadores:flags}
}
export function itemPrescricaoSOS(item:{sourceText?:string;index?:number;texto:string},s:LeitoState){
 const flag=item.sourceText?s.prescEditadosMarcadores?.[item.sourceText]:s.prescManualMarcadores?.[String(item.index)]
 return !!flag?.sos||/\bSOS\b|\bS\/N\b|SE NECESS[ÁA]RIO/i.test(item.texto)
}
export function ordenarPrescricaoSOS<T extends {sourceText?:string;index?:number;texto:string}>(itens:T[],s:LeitoState){return [...itens].sort((a,b)=>Number(itemPrescricaoSOS(a,s))-Number(itemPrescricaoSOS(b,s)))}
