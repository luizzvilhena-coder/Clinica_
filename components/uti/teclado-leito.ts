const CONTROLES = 'button, summary, input:not([type="hidden"]), select, textarea, a[href], [contenteditable="true"], [tabindex]'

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
    adicionar(cartao.querySelector<HTMLElement>(':scope > summary'))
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
