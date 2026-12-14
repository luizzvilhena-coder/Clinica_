const TITULOS='summary,button.p6-grupo-cabecalho,button.p6-subtopico-prontuario,button.p6-nav-card[aria-expanded]'
let frame=0,segundo=0
function visivel(el:HTMLElement){return el.isConnected&&el.getClientRects().length>0}
function cabecalho(el:HTMLElement){return el.matches(TITULOS)?el:el.querySelector<HTMLElement>(':scope > summary,:scope > .p6-grupo-cabecalho,:scope > .p6-subtopico-prontuario')||el}
function rolador(el:HTMLElement):HTMLElement|null{let p=el.parentElement;while(p&&p!==document.body&&p!==document.documentElement){if(/auto|scroll/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight+2)return p;p=p.parentElement}return null}
/** The selected heading sits below the sticky bed heading, with a small context strip. */
export function destinoRolagemCard(atual:number,topoAlvo:number,limite:number,alturaAnterior:number){return Math.max(0,atual+topoAlvo-limite-Math.min(48,Math.max(0,alturaAnterior))-8)}
export function rolarCardSuave(alvo:HTMLElement,contexto=true){
 cancelAnimationFrame(frame);cancelAnimationFrame(segundo)
 frame=requestAnimationFrame(()=>{segundo=requestAnimationFrame(()=>{
  if(!visivel(alvo))return
  const cabecalhoOriginal=cabecalho(alvo)
  const titulo=visivel(cabecalhoOriginal)?cabecalhoOriginal:alvo
  if(!visivel(titulo))return
  const scroll=rolador(titulo),rect=titulo.getBoundingClientRect(),area=scroll?.getBoundingClientRect()
  const raiz=titulo.closest('nav.p6-nav-clinica,article[id^="leito-"],.p6-editor-card-painel,[role="dialog"]')||titulo.closest('.p6-nextpep-shell')||document.body
  const anteriores=Array.from(raiz.querySelectorAll<HTMLElement>(TITULOS)).filter(x=>x!==titulo&&visivel(x)&&!titulo.contains(x)&&x.getBoundingClientRect().top<rect.top-1).sort((a,b)=>b.getBoundingClientRect().top-a.getBoundingClientRect().top)
  const alturaAnterior=contexto?(anteriores[0]?.getBoundingClientRect().height||0):0
  let limite=area?.top||0
  for(const el of Array.from(document.querySelectorAll<HTMLElement>('.p6-header,[data-p6-barra-leitos],.p6-leito-heading-active,.p6-diaria-painel'))){
   if(!visivel(el))continue
   const r=el.getBoundingClientRect(),position=getComputedStyle(el).position
   if((position==='sticky'||position==='fixed')&&r.top<=limite+8&&r.bottom>limite&&r.bottom<window.innerHeight*.65)limite=r.bottom
  }
  const behavior=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'
  const atual=scroll?scroll.scrollTop:window.scrollY,destino=destinoRolagemCard(atual,rect.top,limite,alturaAnterior)
  if(Math.abs(destino-atual)<3)return
  if(scroll)scroll.scrollTo({top:destino,behavior});else window.scrollTo({top:destino,behavior})
 })})
}
export function observarRolagemCards(raiz:Document|HTMLElement=document){
 const clinico=(el:Element)=>!!el.closest('.p6-nextpep-shell,.p6-clinical-ui,.p6-editor-card-painel,.p6-prontuario-conteudo')
 const aberturas=new WeakMap<HTMLDetailsElement,number>()
 const semRolagem=(el:Element)=>!!el.closest('[data-p6-sem-rolagem-automatica]')
 const aoAlternar=(e:Event)=>{
  if(!(e.target instanceof HTMLDetailsElement))return
  const quando=aberturas.get(e.target);aberturas.delete(e.target)
  // Montagem, importação e atualização de dados também disparam toggle.
  // Só reposicionar após abertura explícita pelo summary correspondente.
  if(e.target.open&&quando!==undefined&&Date.now()-quando<1500&&clinico(e.target)&&!semRolagem(e.target))rolarCardSuave(e.target)
 }
 const aoClicar=(e:Event)=>{
  if(!(e.target instanceof Element)||semRolagem(e.target))return
  const summary=e.target.closest('summary'),details=summary?.parentElement
  if(details instanceof HTMLDetailsElement&&!details.open&&clinico(details))aberturas.set(details,Date.now())
  const botao=e.target.closest<HTMLElement>('button.p6-grupo-cabecalho,button.p6-subtopico-prontuario,button.p6-nav-card[aria-expanded]')
  if(!botao||!clinico(botao))return
  requestAnimationFrame(()=>{if(botao.isConnected&&botao.getAttribute('aria-expanded')==='true')rolarCardSuave(botao)})
 }
 raiz.addEventListener('toggle',aoAlternar,true);raiz.addEventListener('click',aoClicar,true)
 return()=>{raiz.removeEventListener('toggle',aoAlternar,true);raiz.removeEventListener('click',aoClicar,true);cancelAnimationFrame(frame);cancelAnimationFrame(segundo)}
}
