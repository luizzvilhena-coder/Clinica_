/** Move action buttons, preserving field geometry, button order and card styling. */
export function alinharBotoesDireita(root:HTMLElement){
 // Remove only this pass's markers before measuring responsive layout again.
 for(const el of root.querySelectorAll<HTMLElement>('[data-p6-botoes-direita],[data-p6-acao-direita],[data-p6-fechar-direita]')){
  delete el.dataset.p6BotoesDireita;delete el.dataset.p6AcaoDireita;delete el.dataset.p6AcaoFechar;delete el.dataset.p6PrimeiraAcao;delete el.dataset.p6FecharDireita
 }
 delete root.dataset.p6BotoesDireita
 const botoes=Array.from(root.querySelectorAll<HTMLButtonElement>('button')).filter(b=>!b.matches('.p6-nav-card,.p6-grupo-cabecalho,.p6-subtopico-prontuario,.p6-card-retrair,.p6-grupo-retrair'))
 const elegiveis=new Set<Element>(botoes),grupos=new Map<Element,boolean>(),pais=new Set<HTMLElement>()
 const grupo=(el:Element):boolean=>{
  if(elegiveis.has(el))return true
  if(grupos.has(el))return grupos.get(el)!
  const filhos=Array.from(el.children),puro=filhos.length>0&&!!el.querySelector('button')&&filhos.every(f=>grupo(f))&&!Array.from(el.childNodes).some(n=>n.nodeType===3&&n.textContent?.trim())
  grupos.set(el,puro);return puro
 }
 const fechar=(el:Element):boolean=>el instanceof HTMLButtonElement?(/^[×✕xX]$/.test((el.textContent||'').trim())||/^fechar\b/i.test(el.getAttribute('aria-label')||'')):Array.from(el.querySelectorAll('button')).some(b=>fechar(b))
 const fecharPosicionados:HTMLButtonElement[]=[]
 for(const botao of botoes){
  let pai=botao.parentElement
  for(let nivel=0;pai&&root.contains(pai)&&nivel<4;nivel++,pai=pai.parentElement)pais.add(pai)
  const pos=getComputedStyle(botao).position
  if(fechar(botao)&&(pos==='absolute'||pos==='fixed'))fecharPosicionados.push(botao)
 }
 const estilos=new Map(Array.from(pais,p=>{const s=getComputedStyle(p);return [p,{display:s.display,flexDirection:s.flexDirection}] as const}))
 for(const b of fecharPosicionados)b.dataset.p6FecharDireita='true'
 for(const pai of pais){
  const filhos=Array.from(pai.children).filter((el):el is HTMLElement=>el instanceof HTMLElement)
  const acoes=filhos.filter(f=>grupo(f));if(!acoes.length)continue
  const estilo=estilos.get(pai)!;if(estilo.display==='none'||pai.hidden)continue
  const flex=estilo.display==='flex'||estilo.display==='inline-flex',coluna=flex&&estilo.flexDirection.startsWith('column'),grade=estilo.display==='grid'||estilo.display==='inline-grid'
  const puro=filhos.every(f=>grupo(f))&&!Array.from(pai.childNodes).some(n=>n.nodeType===3&&n.textContent?.trim())
  pai.dataset.p6BotoesDireita=pai.matches('td,th')?'conteudo':grade?'grade':coluna?'coluna':flex?(puro?'linha':'misto'):puro?'bloco':'conteudo'
  for(const acao of acoes){acao.dataset.p6AcaoDireita='true';if(fechar(acao))acao.dataset.p6AcaoFechar='true'}
  if(flex&&!coluna&&!puro){const primeira=acoes.find(a=>!fechar(a))||acoes[0];primeira.dataset.p6PrimeiraAcao='true'}
 }
}
