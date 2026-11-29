import type {LeitoState} from './uti'
export type ItemPadrao={id:string;nome:string;dose:string;quantidade:string;unidade:string;via:string;horario:string;modo:string;apresentacao:string;concentracao:string;volumeAmpola:string;incluir:boolean}
export function itensPrescricaoPadrao():ItemPadrao[]{
 const base={dose:'',quantidade:'1',unidade:'Ampola',via:'EV',horario:'',modo:'',apresentacao:'',concentracao:'',volumeAmpola:'',incluir:true}
 return [
 {...base,id:'dipirona',nome:'DIPIRONA',dose:'1 g',horario:'6/6h',apresentacao:'Ampola 1 g/2 mL',modo:'+10 ML SF SE DOR OU FEBRE'},
 {...base,id:'ondansetrona',nome:'ONDANSETRONA',horario:'8/8h',modo:'+10 ML SF SE NÁUSEAS OU ÊMESE'},
 {...base,id:'glicose',nome:'GLICOSE 50%',dose:'50%',quantidade:'4',modo:'SE GC <70 MG/DL; REAVALIAR GLICEMIA APÓS CORREÇÃO'},
 {...base,id:'insulina',nome:'INSULINA REGULAR',quantidade:'DISPENSAR 1',via:'SC',modo:'ADMINISTRAR DOSE EM UI CONFORME GC: 4 UI SE GC 181–220 / 6 UI SE GC 221–260 / 8 UI SE GC 261–300 / 10 UI SE GC 301–350 / 12 UI SE GC >350 MG/DL. 1 AMPOLA É PARA DISPENSAÇÃO, NÃO PARA ADMINISTRAR INTEGRALMENTE.'},
 {...base,id:'tramadol',nome:'TRAMADOL',quantidade:'',unidade:'mL',via:'SC',horario:'8/8h',modo:'SE DOR INTENSA'},
 {...base,id:'morfina',nome:'MORFINA',quantidade:'',unidade:'mL',horario:'6/6h',modo:'+10 ML SF SE DOR REFRATÁRIA'}
 ]
}
export function validarItemPadrao(i:ItemPadrao){
 const num=(v:string)=>{const n=Number(v.replace(',','.'));return Number.isFinite(n)?n:NaN}
 if(!i.modo.trim())return 'PREENCHA A CONDIÇÃO DE USO SOS E O MODO DE ADMINISTRAÇÃO.'
 if(i.id==='insulina'&&!/\b\d+(?:[.,]\d+)?\s*UI\b/i.test(i.modo))return 'A DOSE ADMINISTRADA DE INSULINA PRECISA ESTAR EXPLÍCITA EM UI.'
 if(['ondansetrona','tramadol','morfina'].includes(i.id)&&!(num(i.dose)>0))return 'CONFIRME A DOSE EM MG.'
 if(['tramadol','morfina'].includes(i.id)&&!(num(i.concentracao)>0))return 'INFORME A CONCENTRAÇÃO EM MG/ML PARA CALCULAR O VOLUME ADMINISTRADO.'
 if(i.id==='glicose'&&!(num(i.volumeAmpola)>0))return 'CONFIRME O VOLUME DE CADA AMPOLA DE GLICOSE 50%.'
 if(i.id==='glicose'&&4*num(i.volumeAmpola)>50)return 'QUATRO AMPOLAS DESTE VOLUME EXCEDEM 25 G DE GLICOSE. NÃO USAR ESTE MODELO SEM INDIVIDUALIZAR A PRESCRIÇÃO.'
 if(['ondansetrona','insulina'].includes(i.id)&&!i.apresentacao.trim())return 'CONFIRME A APRESENTAÇÃO DISPONÍVEL (CONCENTRAÇÃO E VOLUME).'
 return ''
}
export function adicionarPrescricaoPadrao(s:LeitoState,itens:ItemPadrao[]):LeitoState{
 const escolhidos=itens.filter(i=>i.incluir);if(!escolhidos.length)throw Error('SELECIONE AO MENOS UM ITEM.')
 for(const i of escolhidos){const erro=validarItemPadrao(i);if(erro)throw Error(i.nome+': '+erro)}
 const lista=[...s.prescManual],detalhes={...(s.prescManualDetalhes||{})},flags={...(s.prescManualMarcadores||{})}
 for(const i of escolhidos){
  if(lista.some(n=>n.trim().toUpperCase()===i.nome||n.trim().toUpperCase().startsWith(i.nome+' ')))continue
  const index=lista.length;lista.push(i.nome)
  const opioide=i.id==='tramadol'||i.id==='morfina'
  const qtd=opioide?String(Number((Number(i.dose.replace(',','.'))/Number(i.concentracao.replace(',','.'))).toFixed(3))):i.quantidade
  const dose=['ondansetrona','tramadol','morfina'].includes(i.id)?i.dose+' mg':i.dose
  const apresentacao=opioide?'Ampola '+i.concentracao+' mg/mL':i.id==='glicose'?'Ampola 50% '+i.volumeAmpola+' mL':i.apresentacao
  detalhes[String(index)]={dose,quantidade:qtd,unidade:i.unidade,via:i.via,aprazamento:i.horario,diluicao:i.modo,apresentacao}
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
