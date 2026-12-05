const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { PDFDocument } = require('pdf-lib')
const load = require('./helpers/carregar-ts.cjs')()
const { buscarFichasSinanP6 } = load('lib/catalogo-sinan-p6.ts')
const { dadosSinanP6, celulasCampoSinanP6 } = load('lib/sinan-p6.ts')
const { preencherSinanPdfP6 } = load('lib/sinan-pdf-p6.ts')
const modelo = require('../lib/sivep-malaria-modelo-p6.json')

;(async () => {
  for (const busca of ['malaria', 'Malária', 'Sivep Malária', 'malaria Pará']) {
    assert.equal(buscarFichasSinanP6(busca)[0]?.id, 'sivep-malaria')
  }
  assert.deepEqual(buscarFichasSinanP6('malaria extra amazônica').map(f => f.id), ['sinan-36'])
  assert.match(buscarFichasSinanP6('malaria')[1].nome, /extra-amazônica/)
  const dados = dadosSinanP6({
    nomeCompleto: 'PACIENTE FICTÍCIO DE BELÉM',
    nomeMae: 'MARIA EXEMPLO',
    dataNascimento: '1990-04-12',
    cartaoSus: '123456789012345',
    sexo: 'Masculino',
  }, '2026-12-05', 'HPSM DR HUMBERTO MARADEI PEREIRA')
  assert.equal(dados.ufNotificacao, 'PA')
  assert.equal(dados.municipioNotificacao, 'BELÉM')
  assert.equal(dados.municipioResidencia, '')
  assert.equal(dados.endereco, '')
  const publico = p => path.join(__dirname, '../public', p)
  assert.ok(fs.existsSync(publico(modelo.pages[0].imagem)))
  const bytes = fs.readFileSync(publico(modelo.pdf))
  const valores = { ...dados, numeroNotificacao: '1234567', dataExame: '05/12/2026' }
  const editavel = await preencherSinanPdfP6(bytes, modelo, valores)
  const doc = await PDFDocument.load(editavel)
  assert.equal(doc.getPageCount(), 1)
  assert.match(doc.getTitle(), /Sivep-Malária/)
  const get = id => doc.getForm().getTextField('p6_sivep-' + id)
  const read = id => get(id).getText() || ''
  const digits = (id, len) => Array.from({length: len}, (_, i) => read(id + '_digito_' + (i + 1))).join('')
  assert.equal(read('6'), 'BELÉM')
  assert.equal(digits('5', 2), 'PA')
  assert.equal(read('8'), dados.unidade.toUpperCase())
  assert.equal(digits('9', 8), dados.cnes)
  assert.equal(read('12'), dados.nome)
  assert.equal(read('12-comprovante'), dados.nome)
  assert.equal(read('24'), dados.mae)
  assert.equal(read('18'), 'M')
  assert.equal(digits('2', 8), '05122026')
  assert.equal(digits('15', 15), dados.cns)
  assert.equal(digits('16', 8), '12041990')
  assert.equal(digits('1-comprovante', 7), '1234567')
  assert.equal(digits('42-comprovante', 8), '05122026')
  for (const id of ['26', '29', '3', '4', '36', '52', '53']) assert.equal(read(id), '')
  assert.equal(digits('44', 2), '')
  for (const f of modelo.fields) for (const [i, c] of celulasCampoSinanP6(f).entries()) {
    const field = doc.getForm().getTextField('p6_' + f.id + '_digito_' + (i + 1))
    const r = field.acroField.getWidgets()[0].getRectangle()
    assert.ok(Math.abs(r.x + r.width / 2 - (c.x + c.w / 2)) < .1)
    assert.ok(Math.abs(r.y + r.height / 2 - (modelo.pages[0].h - c.y - c.h / 2)) < .1)
  }
  if (process.env.P6_SIVEP_PDF_TESTE) fs.writeFileSync(process.env.P6_SIVEP_PDF_TESTE, editavel)
  console.log('Sivep-Malária: busca, pré-preenchimento, PDF editável e campos em branco OK')
})().catch(error => { console.error(error); process.exitCode = 1 })
