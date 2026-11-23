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

export function alvosTecladoLeito(leito: HTMLElement, pesquisa: HTMLElement | null, incluirCampos = true) {
  const grade = leito.querySelector<HTMLElement>('.p6-topics-grid')
  const alvos = new Set<HTMLElement>()
  const adicionar = (alvo: HTMLElement | null) => {
    if (alvo && podeFocar(alvo)) alvos.add(alvo)
  }
  const adicionarDetalhes = (cartao: Element) => {
    const titulo=cartao.querySelector<HTMLElement>(':scope > summary')
    if(!titulo || !podeFocar(titulo))return
    alvos.add(titulo)
    if (incluirCampos && cartao.hasAttribute('open')) {
      cartao.querySelectorAll<HTMLElement>(CONTROLES).forEach(adicionar)
    }
  }

  adicionar(pesquisa)
  if (pesquisa && incluirCampos && pesquisa.getAttribute('aria-expanded') === 'true') {
    pesquisa.closest('[data-p6-pesquisa-inline]')?.querySelectorAll<HTMLElement>(CONTROLES).forEach(adicionar)
  }
  if (grade) for (const cartao of porOrdemVisual(grade)) {
    if (cartao.hasAttribute('data-grupo-card')) {
      adicionar(cartao.querySelector<HTMLElement>(':scope > .p6-grupo-cabecalho'))
      const filhos = cartao.querySelector<HTMLElement>(':scope > .p6-grupo-subtopicos')
      if (filhos) for (const filho of porOrdemVisual(filhos)) adicionarDetalhes(filho)
    } else if (cartao.matches('details[data-topico-leito]')) adicionarDetalhes(cartao)
  }
  return [...alvos]
}

export function idTopicoLeito(alvo: Element, numero: number) {
  const prefixo = `leito-${numero}-topico-`
  return alvo.closest(`details[data-posicao-topico][id^="${prefixo}"]`)?.id.slice(prefixo.length) ??
    alvo.closest<HTMLElement>('[data-grupo-card]')?.dataset.grupoCard ?? ''
}

export function indiceAlvoTeclado(atual: number, total: number, sentido: 1 | -1, ignorarPesquisaAoVoltar = false) {
  if (sentido === -1) return atual <= 0 ? total - 1 : atual - 1
  if (atual + 1 < total) return atual + 1
  return ignorarPesquisaAoVoltar && total > 1 ? 1 : 0
}

export function setaDentroDoCampo(alvo: Element, tecla: string) {
  if (alvo.closest('[role="combobox"][aria-expanded="true"], input[list], [contenteditable="true"]')) return true
  if (!(alvo instanceof HTMLTextAreaElement)) return false
  const cursor = alvo.selectionStart
  return alvo.selectionEnd !== cursor ||
    (tecla === 'ArrowUp' ? alvo.value.slice(0, cursor).includes('\n') : alvo.value.slice(cursor).includes('\n'))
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
          attributeFilter:['open','hidden','disabled','aria-disabled','aria-expanded','tabindex'],
        })
      }
      if(observer?.takeRecords().length)invalidar()
      if(pesquisaAnterior!==pesquisa){pesquisaAnterior=pesquisa;invalidar()}
      if(!itens)itens=alvosTecladoLeito(leito,pesquisa)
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
