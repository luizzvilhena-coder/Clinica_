const CONTROLES = 'button, summary, input:not([type="hidden"]), select, textarea, a[href], [contenteditable="true"], [tabindex]'

/** Used exclusively by keyboard navigation, never by card click/toggle. */
export function focarEAcompanhar(alvo:HTMLElement,leito?:HTMLElement){
 alvo.focus({preventScroll:true})
 alvo.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 const cabecalho=leito?.querySelector<HTMLElement>('[data-p6-cabecalho-leito]')?.getBoundingClientRect()
 const topo=Math.max(0,cabecalho&&cabecalho.top>=0?cabecalho.bottom:0)+8
 let fim=window.innerHeight-8
 for(const nav of document.querySelectorAll<HTMLElement>('nav[aria-label="Atalhos dos leitos"],nav[aria-label="Ações rápidas do leito"]')){
  if(nav.getClientRects().length)fim=Math.min(fim,nav.getBoundingClientRect().top-8)
 }
 const rect=alvo.getBoundingClientRect()
 const delta=rect.top<topo?rect.top-topo:rect.bottom>fim?Math.min(rect.bottom-fim,rect.top-topo):0
 if(delta)window.scrollBy({top:delta,behavior:'instant'})
}

function porOrdemVisual(container: HTMLElement) {
  return Array.from(container.children).sort((a, b) =>
    (Number(getComputedStyle(a).order) || 0) - (Number(getComputedStyle(b).order) || 0))
}

function podeFocar(alvo: HTMLElement) {
  if (alvo.matches(':disabled, [aria-disabled="true"], [tabindex="-1"], [role="option"]') || !alvo.getClientRects().length) return false
  if (alvo.closest('[hidden], [inert], [role="listbox"]')) return false
  for (let pai = alvo.parentElement; pai; pai = pai.parentElement) {
    if (pai.matches('details:not([open])') && !pai.querySelector(':scope > summary')?.contains(alvo)) return false
  }
  return true
}

export function alvosTecladoLeito(leito: HTMLElement, pesquisa: HTMLElement | null, incluirCampos = true, incluirCamposBundle = false) {
  const grade = leito.querySelector<HTMLElement>('.p6-topics-grid')
  const alvos = new Set<HTMLElement>()
  const adicionar = (alvo: HTMLElement | null) => {
    if (alvo && podeFocar(alvo)) alvos.add(alvo)
  }
  const adicionarDetalhes = (cartao: Element) => {
    const titulo=cartao.querySelector<HTMLElement>(':scope > summary')
    adicionar(titulo)
    if ((incluirCampos || (incluirCamposBundle && cartao.matches('[data-p6-bundle-card="true"]'))) && cartao.hasAttribute('open')) {
      cartao.querySelectorAll<HTMLElement>(CONTROLES).forEach(adicionar)
    }
  }

  const adicionarFaixas=(container:Element)=>{
    for(const controle of container.querySelectorAll<HTMLElement>('.p6-faixa-cartao,.p6-especialista-previa')) adicionar(controle)
  }

  adicionar(pesquisa)
  if (pesquisa && incluirCampos && pesquisa.getAttribute('aria-expanded') === 'true') {
    pesquisa.closest('[data-p6-pesquisa-inline]')?.querySelectorAll<HTMLElement>(CONTROLES).forEach(adicionar)
  }
  if (grade) for (const cartao of porOrdemVisual(grade)) {
    if (cartao.hasAttribute('data-grupo-card')) {
      adicionar(cartao.querySelector<HTMLElement>(':scope > .p6-grupo-cabecalho'))
      const filhos = cartao.querySelector<HTMLElement>(':scope > .p6-grupo-subtopicos')
      if (filhos) {
        adicionarFaixas(filhos)
        for (const filho of porOrdemVisual(filhos)) adicionarDetalhes(filho)
      }
    } else if (cartao.matches('details[data-topico-leito]')) {
      adicionarDetalhes(cartao)
      adicionarFaixas(cartao)
    }
  }
  return [...alvos]
}

/** Resolve o card CENTRAL real para o id destacado na barra esquerda.
 * Em grupos como Bundle o elemento central é section; nos demais details. */
export function localizarCardCentralP6(leito:HTMLElement,numero:number,id:string):HTMLElement|null{
 if(!id)return null
 const direto=leito.querySelector<HTMLElement>(`[id="leito-${numero}-topico-${id}"]`)
 if(direto)return direto
 return Array.from(leito.querySelectorAll<HTMLElement>('[data-grupo-card]'))
  .find(item=>item.dataset.grupoCard===id)||null
}

export function idTopicoLeito(alvo: Element, numero: number) {
  const prefixo = `leito-${numero}-topico-`
  const associado=alvo.closest('.p6-faixa-cartao')?.getAttribute('aria-controls')
  if(associado?.startsWith(prefixo))return associado.slice(prefixo.length)
  return alvo.closest(`details[data-posicao-topico][id^="${prefixo}"]`)?.id.slice(prefixo.length) ??
    alvo.closest<HTMLElement>('[data-grupo-card]')?.dataset.grupoCard ?? ''
}

export function indiceAlvoTeclado(atual: number, total: number, sentido: 1 | -1, ignorarPesquisaAoVoltar = false) {
  if (sentido === -1) return atual <= 0 ? total - 1 : atual - 1
  if (atual + 1 < total) return atual + 1
  return ignorarPesquisaAoVoltar && total > 1 ? 1 : 0
}

export function setaDentroDoCampo(alvo: Element, _tecla: string) {
  // Campos e regiões de rolagem explícita mantêm suas próprias setas.
  if((_tecla==='ArrowLeft'||_tecla==='ArrowRight')&&alvo.closest('[data-p6-rolagem-horizontal]'))return true;
  return Boolean(alvo.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]'))
}

export function centralizarCartaoNaFaixaP6(cartao:Element){
 const trilho=cartao.closest<HTMLElement>('.p6-faixa-rolagem')
 if(!trilho||trilho.scrollWidth-trilho.clientWidth<=1)return
 const area=trilho.getBoundingClientRect(),r=cartao.getBoundingClientRect()
 const escala=area.width/(trilho.offsetWidth||1)||1
 const centro=trilho.scrollLeft+(r.left+r.width/2-area.left-area.width/2)/escala
 const vitaisNoCelular=window.matchMedia('(max-width:767px)').matches&&trilho.closest('[data-tipo-faixa="vitais"]')
 // Deixar o próximo card acessível ao toque, mesmo nas telas mais estreitas.
 const destino=vitaisNoCelular?trilho.scrollLeft+(r.left-area.left)/escala:centro
 const behavior=window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
 trilho.scrollTo({left:Math.max(0,Math.min(destino,trilho.scrollWidth-trilho.clientWidth)),behavior})
}

export function moverNaFaixaP6(leito:HTMLElement,alvo:Element|null,sentido:1|-1){
 const seletor='.p6-faixa-itens > *'
 let atual=alvo&&leito.contains(alvo)?alvo.closest<HTMLElement>(seletor):null
 const titulos=()=>Array.from(leito.querySelectorAll<HTMLElement>('.p6-faixa-cartao')).filter(podeFocar)
 if(!atual&&alvo&&leito.contains(alvo)){
  const controles=titulos()
  // Um botão dentro do editor (inclusive um laudo de imagem) pertence
  // ao cartão da faixa que abriu esse editor, não à lista de leitos.
  for(let pai:Element|null=alvo;pai&&pai!==leito;pai=pai.parentElement){
   if(!pai.id)continue
   const titulo=controles.find(e=>e.getAttribute('aria-controls')===pai.id)
   if(titulo){atual=titulo.closest<HTMLElement>(seletor);break}
  }
 }
 if(!atual&&(!alvo||alvo===document.body||leito.contains(alvo))){
  const ativo=titulos().filter(e=>e.getAttribute('aria-expanded')==='true').at(-1)
  const ultimo=Array.from(leito.querySelectorAll<HTMLElement>('[data-p6-faixa-ultimo]')).find(e=>e.getClientRects().length)
  atual=ativo?.closest<HTMLElement>(seletor)||ultimo||null
 }
 const itens=atual?.parentElement
 if(!atual||!itens?.matches('.p6-faixa-itens'))return false
 const cartoes=Array.from(itens.children).filter((e):e is HTMLElement=>e instanceof HTMLElement&&e.getClientRects().length>0)
 const vizinho=cartoes[cartoes.indexOf(atual)+sentido]
 if(!vizinho)return true
 const titulo=vizinho.matches('button')?vizinho:vizinho.querySelector<HTMLElement>(':scope > .p6-faixa-cartao')||vizinho
 if(titulo===vizinho&&!titulo.matches('button,[tabindex]'))titulo.tabIndex=-1
 titulo.focus({preventScroll:true})
 // Ativar cabeçalhos, mas só focar registros com ações de edição para
 // não descartar rascunhos nem disparar Editar/Excluir com uma seta.
 if(titulo.matches('.p6-faixa-cartao')&&titulo.getAttribute('aria-expanded')!=='true')titulo.click()
 else centralizarCartaoNaFaixaP6(vizinho)
 return true
}

export function criarLeitorNavegacao() {
  let raiz: HTMLElement | null = null
  let pesquisaAnterior: HTMLElement | null = null
  let itens: HTMLElement[] | null = null
  const invalidar = () => { itens = null }
  const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(invalidar)
  return {
    ler(leito: HTMLElement, pesquisa: HTMLElement | null) {
      if(raiz!==leito){
        observer?.disconnect()
        raiz=leito
        invalidar()
        observer?.observe(leito,{
          subtree:true,childList:true,attributes:true,
          attributeFilter:['open','hidden','disabled','aria-disabled','aria-expanded','tabindex','data-expandido','data-mobile-grupo'],
        })
      }
      if(observer?.takeRecords().length)invalidar()
      if(pesquisaAnterior!==pesquisa){pesquisaAnterior=pesquisa;invalidar()}
      if(itens?.some(item=>!item.isConnected||!podeFocar(item)))invalidar()
      // Preserve title-only navigation elsewhere; traverse all visible controls in open Bundle cards.
      if(!itens)itens=alvosTecladoLeito(leito,pesquisa,false,true)
      return itens
    },
    limpar() {
      observer?.disconnect()
      raiz=null
      pesquisaAnterior=null
      invalidar()
    },
  }
}
