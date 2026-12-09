const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const load = require('./helpers/carregar-ts.cjs')()

const gasometria = load('lib/gasometria')
const separar = gasometria.separarGasometrias
let leituras = 0
gasometria.separarGasometrias = (...args) => {
  leituras++
  return separar(...args)
}
const { currentLab } = load('lib/lab-history')
const { createLeito, reconcileProblems } = load('lib/uti')
const base = createLeito()
const bruto = 'HB 8,3 / LEUCO 19810'
const primeira = currentLab({ ...base, outrosLaboratorios: bruto, potassio: '4,1' })
assert.equal(primeira.hb, '8,3')
assert.equal(primeira.leuco, '19810')
assert.equal(primeira.potassio, '4,1')
primeira.hb = 'resultado alterado pelo chamador'
const outroLeito = currentLab({ ...base, outrosLaboratorios: bruto, potassio: '4,6' })
assert.equal(outroLeito.hb, '8,3')
assert.equal(outroLeito.potassio, '4,6')
assert.equal(leituras, 1, 'edições no leito não devem reler o mesmo rascunho')

assert.equal(currentLab({ ...base, outrosLaboratorios: 'HB 12,4' }).hb, '12,4')
assert.equal(leituras, 2)
const labHistory = [
  { date: '2026-01-09', values: { hb: '7,2' }, text: '' },
  { date: '2026-01-13', values: { hb: '9,1' }, text: '' },
]
assert.equal(currentLab({ ...base, labHistory }).hb, '9,1')
assert.equal(currentLab({ ...base, labHistory: [labHistory[0]] }).hb, '7,2')
assert.deepEqual(labHistory.map(r => r.date), ['2026-01-09', '2026-01-13'])

const tempAlterada = { ...base, temp: '39' }
const anteriores = { ...base, probOverride: { febre: false, leuco: false } }
assert.equal(reconcileProblems(base, tempAlterada), tempAlterada)
assert.deepEqual(reconcileProblems(anteriores, { ...anteriores, temp: '39' }).probOverride, { leuco: false })

const painel = fs.readFileSync(path.resolve(__dirname, '../components/uti/painel.tsx'), 'utf8')
const inicio = painel.indexOf('    const atalhos = (e: KeyboardEvent) => {')
const fim = painel.indexOf("    window.addEventListener('keydown', atalhos, true)", inicio)
assert.ok(inicio >= 0 && fim > inicio)
class Campo {
  closest(seletor) {
    return seletor.startsWith('input,textarea,select,') ? this : null
  }
}
let buscas = 0
const leitos = []
const contexto = {
  document: { querySelector() { buscas++; return null } },
  Element: Campo,
  navegador: false,
  leitoAtivo: null,
  pesquisaTopicoAberta: false,
  pendenciasAberto: false,
  LEITOS: [1, 2, 3],
  irParaLeito: numero => leitos.push(numero),
}
vm.createContext(contexto)
vm.runInContext(ts.transpileModule(painel.slice(inicio, fim) + '\nglobalThis.atalho=atalhos', {
  compilerOptions: { target: ts.ScriptTarget.ES2022 },
}).outputText, contexto)
const tecla = (key, props = {}) => ({
  key, target: new Campo(), preventDefault() { this.interceptada = true }, stopImmediatePropagation() {}, ...props,
})
for (const key of ['7', 'a', 'Backspace', 'Delete', 'ArrowUp', 'ArrowLeft']) {
  const evento = tecla(key)
  contexto.atalho(evento)
  assert.equal(evento.interceptada, undefined)
}
assert.equal(buscas, 0, 'digitar, apagar e mover o cursor não devem consultar o documento')
const global = tecla('2', { altKey: true, code: 'Digit2' })
contexto.atalho(global)
assert.equal(global.interceptada, true)
assert.deepEqual(leitos, [2])
const antesDeTab = buscas
contexto.atalho(tecla('Tab'))
assert.ok(buscas > antesDeTab, 'Tab ainda passa pela navegação do painel')

console.log('OK: digitação sem busca global, atalhos preservados e laboratório reutilizado sem dados obsoletos.')

const estilos = fs.readFileSync(path.resolve(__dirname, '../components/uti/padrao-subcards.ts'), 'utf8')
const eventos = new Map()
let observar, quadro, espera
let consultas = 0
const card = new Campo()
card.closest = seletor => seletor.includes('.p6-topics-grid') ? card : null
const input = new Campo()
input.closest = seletor => seletor.startsWith('textarea,input:not') ? input : null
const estiloContexto = {
  exports: {},
  require: () => ({ useEffect: fn => fn(), useControlesLimpaveis() {} }),
  Element: Campo,
  MutationObserver: class {
    constructor(callback) { observar = callback }
    disconnect() {}
    observe() {}
  },
  document: { body: {}, querySelectorAll() { consultas++; return [] }, addEventListener(nome, fn) { eventos.set(nome, fn) } },
  window: { addEventListener() {} },
  requestAnimationFrame(fn) { quadro = fn; return 1 },
  cancelAnimationFrame() { quadro = undefined },
  setTimeout(fn) { espera = fn; return 1 },
  clearTimeout() { espera = undefined },
}
vm.runInNewContext(ts.transpileModule(estilos, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText, estiloContexto)
estiloContexto.exports.usePadraoSubcards()
const antesDeEditar = consultas
const mudanca = [{ target: card, addedNodes: [] }]
observar(mudanca)
assert.equal(typeof quadro, 'function')
eventos.get('input')({ target: input })
assert.equal(quadro, undefined, 'o processamento pendente deve ceder à digitação')
observar(mudanca)
eventos.get('input')({ target: input })
assert.equal(quadro, undefined)
assert.equal(consultas, antesDeEditar)
espera()
quadro()
assert.equal(consultas, antesDeEditar + 2, 'reaplica a padronização após a pausa')
console.log('OK: atualizações visuais são adiadas durante a digitação e retomadas automaticamente.')
