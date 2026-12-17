const {test}=require('node:test'),fs=require('node:fs'),assert=require('node:assert/strict')
const {PDFDocument}=require('pdf-lib'),load=require('./helpers/carregar-ts.cjs')()
const {preencherDocumentoAdicionadoP6}=load('lib/pdf-documentos-adicionados-p6')
const {gerarPdfLaudoMedico}=load('lib/pdf-laudo-medico')
const {gerarPdfReceituario}=load('lib/pdf-receituario')
const modelos=require('../lib/documentos-adicionados-p6.json')

for(const [id,modelo] of Object.entries(modelos))test(id+' altera a fonte real do PDF e mantém o conteúdo',async()=>{
 const chave=id==='pep'?'09-nomeCivil':'nome'
 const seletor=modelo.fields.find(f=>f.kind==='select')
 const dados={[chave]:'PACIENTE TESTE'}
 if(seletor)dados[seletor.name]=seletor.options.find(v=>v.trim()&&!/^Selecione/i.test(v))
 const original=fs.readFileSync('public'+modelo.pdf)
 const tamanhos=[]
 for(const escala of [.7,1,1.5]){
  const doc=await PDFDocument.load(await preencherDocumentoAdicionadoP6(original,id,dados,escala))
  const campo=doc.getForm().getTextField(chave)
  assert.equal(campo.getText(),dados[chave])
  if(seletor)assert.deepEqual(doc.getForm().getDropdown(seletor.name).getSelected(),[dados[seletor.name]])
  tamanhos.push(Number(campo.acroField.getDefaultAppearance().match(/([\d.]+) Tf/)[1]))
 }
 assert.ok(tamanhos[0]<tamanhos[1]&&tamanhos[1]<tamanhos[2],JSON.stringify(tamanhos))
})
test('laudo e receituário paginam o texto ao aumentar a fonte',async()=>{
 const dados={paciente:'TESTE',data:'2026-12-17',texto:Array.from({length:25},(_,i)=>'Linha '+i).join('\n'),hospitalCnes:'2694778',autor:{nomeCompleto:'TESTE',crmNumero:'123',crmUf:'PA'}}
 for(const gerar of [gerarPdfLaudoMedico,gerarPdfReceituario]){
  for(const escala of [.7,1,1.5]){
   const pdf=await PDFDocument.load(await gerar(dados,escala))
   assert.equal(pdf.getPageCount(),escala>1?2:1)
  }
 }
})
test('ficha com volume final divergente não imprime dois totais diferentes',async()=>{
 const arquivo=fs.readFileSync('public'+modelos.parenteral.pdf)
 const v={'np-amino10-1':'250','np-amino10-2':'300',volumeFinal:'400'}
 await assert.rejects(preencherDocumentoAdicionadoP6(arquivo,'parenteral',v),/volume final difere/)
 const pdf=await PDFDocument.load(await preencherDocumentoAdicionadoP6(arquivo,'parenteral',{...v,volumeFinal:''}))
 assert.equal(pdf.getForm().getTextField('volumeFinal').getText(),'550')
})

for(const [id,chave] of [['parenteral','np-amino10-1'],['parenteralPinotti','componente-0-1']]){
 test(id+' redimensiona inclusive os 500 mL digitados em uma linha estreita',async()=>{
  const modelo=modelos[id],original=fs.readFileSync('public'+modelo.pdf)
  const {fonteFichaP6}=load('lib/fonte-ficha-p6')
  const altura=modelo.fields.find(f=>f.name===chave).h
  let anterior=0
  for(const escala of [.7,1,1.1,1.5]){
   const pdf=await PDFDocument.load(await preencherDocumentoAdicionadoP6(original,id,{[chave]:'500'},escala))
   const campo=pdf.getForm().getTextField(chave)
   assert.equal(campo.getText(),'500')
   const tamanho=Number(campo.acroField.getDefaultAppearance().match(/([\d.]+) Tf/)[1])
   assert.ok(tamanho>anterior)
   assert.ok(Math.abs(tamanho-fonteFichaP6(altura,escala))<.01)
   anterior=tamanho
  }
 })
}
