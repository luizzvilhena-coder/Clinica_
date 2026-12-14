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

const cliquesAbertura=new WeakSet<Event>()
const ancoraBloqueada=new WeakMap<HTMLElement,{valor:string;contagem:number}>()

/** Keep click-to-expand in place while the fields below the heading mount.
 * Do not touch horizontal position: the card rail may center independently. */
export function manterAberturaAbaixoP6({target,nativeEvent}:{target:EventTarget;nativeEvent:Event}){
 if(!(target instanceof Element)||!target.closest('summary,.p6-faixa-cartao,.p6-sedo-adicionar,.p6-dva-adicionar,[data-p6-abre-abaixo]')||cliquesAbertura.has(nativeEvent))return
 cliquesAbertura.add(nativeEvent)
 const raiz=document.scrollingElement as HTMLElement|null
 const areas:Array<{elemento:HTMLElement;top:number}>=[]
 const travar=(elemento:HTMLElement)=>{
  const existente=ancoraBloqueada.get(elemento)
  if(existente)existente.contagem++
  else{
   ancoraBloqueada.set(elemento,{valor:elemento.style.overflowAnchor,contagem:1})
   elemento.style.overflowAnchor='none'
  }
  areas.push({elemento,top:elemento===raiz?window.scrollY:elemento.scrollTop})
 }
 for(let el=target.parentElement;el&&el!==document.body&&el!==document.documentElement;el=el.parentElement){
  if(/^(auto|scroll|overlay)$/.test(getComputedStyle(el).overflowY))travar(el)
 }
 if(raiz)travar(raiz)
 requestAnimationFrame(()=>{
  for(const {elemento,top} of areas){
   if(elemento.isConnected){
    if(elemento===raiz){if(Math.abs(window.scrollY-top)>1)window.scrollTo({top,left:window.scrollX,behavior:'instant'})}
    else if(Math.abs(elemento.scrollTop-top)>1)elemento.scrollTop=top
   }
   const trava=ancoraBloqueada.get(elemento)
   if(trava&&--trava.contagem===0){elemento.style.overflowAnchor=trava.valor;ancoraBloqueada.delete(elemento)}
  }
 })
}
