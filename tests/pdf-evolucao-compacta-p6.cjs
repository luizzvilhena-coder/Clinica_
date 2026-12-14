const assert=require('node:assert/strict')
const fs=require('node:fs')
const {PDFDocument}=require('pdf-lib')
const load=require('./helpers/carregar-ts.cjs')()
const {criarEvolucaoPdfP6,downloadEvolucaoEditavelPdf}=load('lib/pdf-evolucao-editavel')
const dados={nome:'PACIENTE DE TESTE',leito:3,data:'2026-12-03',hospital:'HOSPITAL DE REFERÊNCIA',profissional:'MÉDICO DE TESTE',prontuario:'123456.7',idade:'65',setor:'UTI - PLANTÃO DIURNO'}
const texto=Array.from({length:55},(_,i)=>`CONTROLE ${String(i+1).padStart(3,'0')}: paciente estável, avaliação clínica registrada. FIM${i+1}`).join('\n')
const longo=Array.from({length:175},(_,i)=>i%10===0?`# AVALIAÇÃO ${i+1}`:`REGISTRO ${String(i+1).padStart(3,'0')}: PA 120/80 mmHg, FC 85 bpm, SpO2 96%, diurese 1.600 mL; manter conduta. FIM${i+1}`).join('\n')
async function main(){
 fs.mkdirSync('tmp/pdfs',{recursive:true})
 for(const [nome,conteudo,esperadas] of [['compacta',texto,1],['longa',longo,2],['palavra-longa','TOKEN'+ 'A'.repeat(900)+' FINAL',1]]){
  const bytes=await criarEvolucaoPdfP6({...dados,texto:conteudo})
  const pdf=await PDFDocument.load(bytes),fields=pdf.getForm().getFields()
  assert.equal(pdf.getPageCount(),esperadas,nome)
  assert.equal(fields.length,esperadas)
  assert.equal(fields.map(f=>f.getText()).join('').replace(/\s/g,''),conteudo.replace(/\s/g,''),'nenhum conteúdo é truncado')
  for(const field of fields)assert.ok(field.acroField.getWidgets()[0].getAppearances()?.normal,'campo possui aparência visível')
  fs.writeFileSync('tmp/pdfs/evolucao-'+nome+'.pdf',bytes)
 }
 const normal=await criarEvolucaoPdfP6({...dados,texto:longo},false)
 const pdf=await PDFDocument.load(normal)
 assert.equal(pdf.getPageCount(),2)
 assert.equal(pdf.getForm().getFields().length,0,'versão normal permanece sem campos interativos')
 fs.writeFileSync('tmp/pdfs/evolucao-normal.pdf',normal)
 const aberturas=[],links=[]
 let aba={opener:{},location:{replace:url=>aberturas.push(url)},close:()=>{throw Error('fechamento inesperado')}}
 global.window={open:(url,target)=>{assert.equal(url,'about:blank');assert.equal(target,'_blank');aberturas.push('reservada');return aba}}
 global.document={createElement:()=>{const link={click:()=>links.push(link),remove:()=>{}};return link},body:{appendChild:()=>{}}}
 const timeout=global.setTimeout
 global.setTimeout=()=>0
 try{
  const pendente=downloadEvolucaoEditavelPdf('evolucao.pdf',{...dados,texto})
  assert.equal(aberturas[0],'reservada','aba é reservada no clique, antes da operação assíncrona')
  await pendente
  assert.equal(aba.opener,null)
  assert.match(aberturas[1],/^blob:/)
  assert.equal(links.length,0)
  aba=null
  await downloadEvolucaoEditavelPdf('evolucao.pdf',{...dados,texto})
  assert.equal(links.length,1)
  assert.equal(links[0].target,'_blank')
  assert.equal(links[0].download,undefined,'não força salvar no dispositivo')
 }finally{global.setTimeout=timeout;delete global.window;delete global.document}
 console.log('OK: 55 linhas em uma folha, texto longo em duas com ajuste de fonte, conteúdo integral, campos visíveis e abertura no navegador sem download.')
}
main().catch(error=>{console.error(error);process.exitCode=1})
