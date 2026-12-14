// Executado após o Tailwind para incluir também as classes text-*.
module.exports = function fontesTablet() {
  return {
    postcssPlugin: 'fontes-tablet-p6',
    OnceExit(root) {
      root.walkDecls('font-size', declaracao => {
        const tamanho = declaracao.value.trim()
        // em, %, inherit e tamanhos relativos já acompanham a fonte do elemento pai.
        const tamanhoAbsoluto = /^(?:[+-]?(?:\d*\.)?\d+(?:rem|px|pt|vw|vh|dvw|dvh|vmin|vmax)$|(?:var|calc|clamp|min|max)\()/.test(tamanho)
        if (tamanhoAbsoluto && !tamanho.includes('--p6-fator-fonte') && !tamanho.includes('--p6-faixa-padrao-fonte')) {
          declaracao.value = `calc(${tamanho} * var(--p6-fator-fonte, 1))`
        }
      })
    },
  }
}

module.exports.postcss = true
