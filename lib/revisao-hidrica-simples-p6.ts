type Dados=Record<string,string>

/** Adapta registros antigos uma vez, preservando uma seleção vazia como não avaliada. */
export function prepararRevisaoHidricaSimplesP6(d:Dados):Dados{
 const perfusaoOriginal=d.fluidosPerfusaoClinica??(d.fluidosPerfusao==='Comprometida'||d.fluidosFase==='Expansão necessária / DVA em escalada'?'Comprometida / instável':d.fluidosPerfusao==='Adequada'&&d.fluidosFase==='Estabilizado / sem necessidade de expansão'?'Adequada e estável':'')
 const volemiaOriginal=d.fluidosVolemia??(d.fluidosCongestao==='Sinais de congestão'?'Congesto':d.fluidosDeficitVolume==='Provável / confirmado'?'Hipovolêmico':'')
 const perfusao=['Adequada e estável','Comprometida / instável'].includes(perfusaoOriginal)?perfusaoOriginal:''
 const volemia=['Hipovolêmico','Euvolêmico','Congesto','Indeterminado'].includes(volemiaOriginal)?volemiaOriginal:''
 return {...d,fluidosRevisaoSimplificada:'sim',fluidosPerfusaoClinica:perfusao,fluidosVolemia:volemia,
  fluidosTendenciaRenal:['Piora','Estável','Melhora'].includes(d.fluidosTendenciaRenal)?d.fluidosTendenciaRenal:'',
  fluidosOfertaInsuficiente:['Sim','Não'].includes(d.fluidosOfertaInsuficiente)?d.fluidosOfertaInsuficiente:'',
  fluidosPerfusao:perfusao==='Adequada e estável'?'Adequada':perfusao==='Comprometida / instável'?'Comprometida':'Não avaliada',
  fluidosFase:perfusao==='Adequada e estável'?'Estabilizado / sem necessidade de expansão':perfusao==='Comprometida / instável'?'Expansão necessária / DVA em escalada':'Indeterminada',
  fluidosCongestao:volemia==='Congesto'?'Sinais de congestão':['Hipovolêmico','Euvolêmico'].includes(volemia)?'Sem sinais identificados':'Indeterminada',
  fluidosDeficitVolume:volemia==='Hipovolêmico'?'Provável / confirmado':volemia==='Euvolêmico'?'Não identificado':'Indeterminado',
  // Campos removidos não podem decidir a orientação após a revisão simplificada.
  fluidosTolerancia:'Não avaliada',fluidosCausaRenal:'',fluidosViaCorrecao:'',fluidosRespostaRenal:'',fluidosEvidenciasDeficit:'',fluidosPosOperatorio:'',
 }
}
