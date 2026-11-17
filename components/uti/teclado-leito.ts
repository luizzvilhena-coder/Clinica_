function porOrdemVisual(container: HTMLElement) {
  return Array.from(container.children).sort((a, b) =>
    (Number(getComputedStyle(a).order) || 0) - (Number(getComputedStyle(b).order) || 0))
}

export function alvosTecladoLeito(leito: HTMLElement, pesquisa: HTMLElement | null) {
  const grade = leito.querySelector<HTMLElement>('.p6-topics-grid')
  const alvos = pesquisa ? [pesquisa] : []
  if (!grade) return alvos
  const adicionar = (alvo: HTMLElement | null) => {
    if (alvo?.getClientRects().length) alvos.push(alvo)
  }
  for (const cartao of porOrdemVisual(grade)) {
    if (cartao.hasAttribute('data-grupo-card')) {
      adicionar(cartao.querySelector<HTMLElement>(':scope > .p6-grupo-cabecalho'))
      const filhos = cartao.querySelector<HTMLElement>(':scope > .p6-grupo-subtopicos')
      if (filhos) for (const filho of porOrdemVisual(filhos)) {
        adicionar(filho.querySelector<HTMLElement>(':scope > summary'))
      }
    } else if (cartao.matches('details[data-topico-leito]')) {
      adicionar(cartao.querySelector<HTMLElement>(':scope > summary'))
    }
  }
  return alvos
}

export function indiceAlvoTeclado(atual: number, total: number, sentido: 1 | -1, temPesquisa: boolean) {
  if (sentido === -1) return atual <= 0 ? total - 1 : atual - 1
  if (atual + 1 < total) return atual + 1
  return temPesquisa && total > 1 ? 1 : 0
}
