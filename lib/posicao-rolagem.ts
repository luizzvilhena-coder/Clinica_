/** Guarda somente a posição atual, para restaurar uma única vez antes da pintura.
 * Não agenda rolagens posteriores nem impede uma rolagem manual do usuário. */
export function guardarPosicaoRolagem(alvo:HTMLElement|null){
 const elementos:Array<{el:HTMLElement;top:number;left:number}>=[]
 let el=alvo?.parentElement
 while(el&&el!==document.body&&el!==document.documentElement){
  if(el.scrollHeight>el.clientHeight||el.scrollWidth>el.clientWidth)elementos.push({el,top:el.scrollTop,left:el.scrollLeft})
  el=el.parentElement
 }
 const top=window.scrollY,left=window.scrollX
 return ()=>{
  for(const p of elementos)if(p.el.isConnected&&(p.el.scrollTop!==p.top||p.el.scrollLeft!==p.left))p.el.scrollTo({top:p.top,left:p.left,behavior:'instant'})
  if(window.scrollY!==top||window.scrollX!==left)window.scrollTo({top,left,behavior:'instant'})
 }
}
