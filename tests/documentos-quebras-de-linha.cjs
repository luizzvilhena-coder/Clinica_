const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const ts = require('typescript')
const pdfLib = require('pdf-lib')

const carregar = require('./helpers/carregar-ts.cjs')()
const repo = path.resolve(__dirname, '..')
const pastaModelos = process.env.PDF_FORMULARIOS_DIR || path.join(repo, 'public/formularios')
const arquivo = process.env.FORMULARIO_FONTE || path.join(repo, 'components/uti/formularios-hospitalares-p6.tsx')

// Executa o gerador usado pelo botão, com os PDFs reais e sem abrir uma janela.
function montar(props, resultados) {
  let fonte = fs.readFileSync(arquivo, 'utf8')
  fonte = fonte.slice(0, fonte.indexOf('  const grupos = campos.reduce')) + '\n  return { gerarPdf }\n}\n'
  const module = { exports: {} }
  const estados = []
  const react = {
    useState: initial => [typeof initial === 'function' ? initial() : initial, v => estados.push(v)],
    useRef: initial => ({ current: initial }),
    useEffect: () => {},
    useMemo: fn => fn(), useDeferredValue: v=>v,
  }
  const aba = { location: {}, close: () => { resultados.fechou = true } }
  const contexto = {
    module, exports: module.exports,
    require: name => name.startsWith('@/lib/data-documento-') ? carregar(name.slice(2)) : name === './fonte-documento-p6' ? {useFonteDocumentoP6:()=>({escalaFonte:1,controleFonte:null})} : name === 'react' ? react : name === 'pdf-lib' ? pdfLib :
      { lerLocalPlantao:()=>'',hospitalDocumento:()=>({cnes:'2694778'}),HOSPITAIS_DOCUMENTOS:[{cnes:'2694778',nome:'TESTE'}], LAYOUTS: Object.fromEntries(['antimicrobiano','controlados','sumarioAlta'].map(m=>[m,{largura:842,altura:1191}])) },
    fetch: async url => ({ ok: true, arrayBuffer: async () => fs.readFileSync(path.join(pastaModelos, path.basename(url))) }),
    localStorage:{getItem:()=>null},sessionStorage:{getItem:()=>null},
    window: { open: () => aba, setTimeout: () => {} },
    URL: { createObjectURL: blob => { resultados.blob = blob; return 'blob:teste' }, revokeObjectURL: () => {} },
    Blob, Uint8Array,
  }
  const codigo = ts.transpileModule(fonte, {fileName: 'formulario.tsx', compilerOptions: {module: 1, target: 99, jsx: 4}}).outputText
  new Function(...Object.keys(contexto), codigo)(...Object.values(contexto))
  resultados.estados = estados
  return module.exports.FormularioHospitalarP6(props)
}

;(async () => {
  // Reproduz a exceção original, antes do ajuste da fonte.
  const pdf = await pdfLib.PDFDocument.create()
  const font = await pdf.embedFont(pdfLib.StandardFonts.Helvetica)
  assert.throws(() => font.widthOfTextAtSize('Primeira linha\nSegunda linha', 1), /WinAnsi.*0x000a/s)

  for (const modelo of ['antimicrobiano', 'controlados', 'sumarioAlta']) {
    for (const separador of ['\n','\r\n','\t','\f']) {
      const nomePaciente = 'PACIENTE TESTE' + separador + 'SEM REGISTRO'
      const carimbo = 'MEDICO TESTE' + separador + 'CRM 0000'
      const resultados = {}
      const props = {
        modelo, nomePaciente, idadePaciente: '40', dataHoje: '20/11/2026', dataAdmissao: '19/11/2026',
        setor: 'UTI', sugestoes: [], catalogo: [], dadosAutomaticos: {}, valores: {},
        onChange: () => {}, onSave: () => {}, salvando: false, avisoSalvamento: '',
      }
      if (modelo === 'antimicrobiano') props.valores={Medicamento:'TESTE','Via adm':'TESTE','Diagnóstico infeccioso':'TESTE','Dose diária':'TESTE',T:'sim',N:'sim','CARIMBO E ASSINATURA DO MÉDICO':carimbo}
      if (modelo === 'controlados') props.valores.Carimbo = carimbo
      if (modelo === 'sumarioAlta') props.valores['secao:motivo'] = 'PRIMEIRA LINHA\nSEGUNDA LINHA'
      await montar(props, resultados).gerarPdf()
      assert.ok(resultados.blob, modelo + ': ' + resultados.estados.join(' / '))
      assert.ok(!resultados.fechou, modelo + ': a prévia não deve fechar por erro')
      const reaberto = await pdfLib.PDFDocument.load(await resultados.blob.arrayBuffer())
      const form = reaberto.getForm()
      assert.equal(form.getTextField(modelo === 'sumarioAlta' ? 'PACIENTE LEITO' : 'NOME').getText(), nomePaciente)
      if (modelo === 'antimicrobiano') {
        const campo = form.getTextField('CARIMBO E ASSINATURA DO MÉDICO')
        assert.equal(campo.getText(), carimbo)
        assert.ok(campo.isMultiline(), 'Mantém o campo de várias linhas')
      }
      if (modelo === 'controlados') assert.equal(form.getTextField('Carimbo').getText(), carimbo)
      if (modelo === 'sumarioAlta') {
        assert.equal(form.getTextField('MOTIVO DA INTERNAÇÃO 1').getText(), 'PRIMEIRA LINHA')
        assert.equal(form.getTextField('MOTIVO DA INTERNAÇÃO 2').getText(), 'SEGUNDA LINHA')
      }
    }
  }
  console.log('Documentos: 12 PDFs gerados e reabertos sem WinAnsi; campos preservados e sumário distribuído em linhas.')
})().catch(erro => {console.error(erro);process.exitCode = 1})
