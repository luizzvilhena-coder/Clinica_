const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),pdf=require('pdf-lib')
const root=path.resolve(__dirname,'..'),load=require('./helpers/carregar-ts.cjs')(root)
const fonte=fs.readFileSync(path.join(root,'components/uti/formularios-hospitalares-p6.tsx'),'utf8')
const codigo=ts.transpileModule(fonte,{fileName:'form.tsx',compilerOptions:{module:1,target:99,jsx:4}}).outputText
const nos=n=>!n?.props?[]:[n,...[n.props.children].flat(Infinity).flatMap(nos)]
async function imprimir(hospital,local){
 const modulo={exports:{}},storage={getItem:()=>local}
 const react={useEffect(){},useRef:v=>({current:v}),useMemo:f=>f(),useDeferredValue:v=>v,useState:v=>[typeof v==='function'?v():v,()=>{}]}
 let arquivo,blob
 const mocks={
  module:modulo,exports:modulo.exports,localStorage:storage,sessionStorage:storage,
  require:n=>n==='react'?react:n==='./fonte-documento-p6'?{useFonteDocumentoP6:()=>({escalaFonte:1})}
   :n.startsWith('@/')?load(n.slice(2)):n.startsWith('./')?load('components/uti/'+n.slice(2)):require(n),
  window:{open:()=>({location:{},close(){}}),setTimeout(){}},
  URL:{createObjectURL:b=>{blob=b;return 'blob:teste'}},
  fetch:async url=>{arquivo=url;return {ok:true,arrayBuffer:async()=>fs.readFileSync(path.join(root,'public',url))}}
 }
 new Function(...Object.keys(mocks),codigo)(...Object.values(mocks))
 const ui=modulo.exports.FormularioHospitalarP6({modelo:'antimicrobiano',nomePaciente:'TESTE',idadePaciente:'45',dataHoje:'28/12/2026',dataAdmissao:'',setor:'UTI',sugestoes:[],catalogo:[],dadosAutomaticos:{hospital},valores:{Medicamento:'TESTE','Via adm':'TESTE','Diagnóstico infeccioso':'TESTE','Dose diária':'TESTE',T:'sim',N:'sim'},onChange(){}})
 const elementos=nos(ui)
 await elementos.find(n=>n.type==='button'&&n.props.children==='Gerar PDF editável').props.onClick()
 const form=(await pdf.PDFDocument.load(await blob.arrayBuffer())).getForm()
 assert.equal(form.getFields().length,83)
 for(const nome of ['NOME','Medicamento']){
  assert.equal(form.getTextField(nome).getText(),'TESTE')
  assert.equal(form.getTextField(nome).acroField.getWidgets().length,2)
 }
 for(const nome of ['T','P','N','S']){
  const check=form.getCheckBox(nome),marcado=nome==='T'||nome==='N'
  assert.equal(check.isChecked(),marcado)
  const widgets=check.acroField.getWidgets()
  assert.equal(widgets.length,2)
  for(const widget of widgets){
   assert.equal(widget.getAppearanceState(),marcado?widget.getOnValue():pdf.PDFName.of('Off'))
   const normal=widget.getAppearances().normal
   const desenho=Buffer.from(pdf.decodePDFRawStream(normal.lookup(widget.getOnValue())).decode()).toString('latin1')
   assert.equal(desenho.match(/^S$/gm)?.length,2)
   assert.equal(pdf.decodePDFRawStream(normal.lookup(pdf.PDFName.of('Off'))).decode().length,0)
  }
 }
 return [arquivo,elementos.find(n=>n.type==='img').props.src]
}
test('a solicitação usa a unidade do plantão na prévia e no PDF das duas vias',async()=>{
 const pinotti=['/formularios/antimicrobiano-pinotti-editavel.pdf','/formularios/antimicrobiano-pinotti-original.png']
 const guama=['/formularios/antimicrobiano-humberto-editavel.pdf','/formularios/antimicrobiano-original.png']
 assert.deepEqual(await imprimir('Mário Pinotti','Guamá'),pinotti)
 assert.deepEqual(await imprimir('PS do Guamá','Mário Pinotti'),guama)
 assert.deepEqual(await imprimir('','2337339'),pinotti)
})
