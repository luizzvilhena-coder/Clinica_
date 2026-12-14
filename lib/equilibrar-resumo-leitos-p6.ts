/** Mantém as âncoras e escolhe a divisão com menor diferença entre as alturas. */
export function equilibrarResumoLeitosP6(esquerda:number[],direita:number[],moveis:number[],gap=8){
 const altura=(itens:number[])=>itens.reduce((a,b)=>a+b,0)+Math.max(0,itens.length-1)*gap
 let melhor:number[]=[],diferenca=Infinity
 const combinar=(i:number,lado:number[])=>{
  if(i<moveis.length){combinar(i+1,[...lado,0]);combinar(i+1,[...lado,1]);return}
  const a=altura([...esquerda,...moveis.filter((_,i)=>lado[i]===0)]),b=altura([...moveis.filter((_,i)=>lado[i]===1),...direita]),delta=Math.abs(a-b)
  if(delta<diferenca){diferenca=delta;melhor=lado}
 }
 combinar(0,[])
 return melhor
}
