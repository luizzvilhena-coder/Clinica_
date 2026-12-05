const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(),{PDFDocument,StandardFonts}=require('pdf-lib')
const {HEMOPA_CAMPOS,HEMOPA_TEXTOS}=load('lib/hemopa-rev3.ts')
const linhas={nome:[0,96,0],mae:[0,113.4,0],hospital:[0,147.9,0],prontuario:[0,165.1,0],setor:[0,165.1,0],leito:[0,165.1,0],cns:[0,182.3,0],planoNumero:[0,182.3,1],transfusaoPeriodo:[0,199.6,0],transfusaoLocal:[0,199.6,1],ht:[0,216.9,0],hb:[0,216.9,1],plaquetas:[0,216.9,2],tp:[0,216.9,3],ttpa:[0,216.9,4],diagnostico:[0,234.1,0],justificativa:[0,251.3,0],medico:[0,634.1,0],medicoTermo:[0,761.4,0],tecnico:[1,414.2,0],horaColeta:[1,414.2,0],horaProgramada:[0,553.6,0]}
;(async()=>{
 const pdf=await PDFDocument.create(),regular=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold)
 for(const [key,[pagina,y,indice]] of Object.entries(linhas)){
  const campo=HEMOPA_CAMPOS.find(f=>f.key===key)
  const texto=HEMOPA_TEXTOS[pagina].find(t=>t.y===y&&t.x<campo.x&&t.text.includes('_')&&(pagina!==0||y!==165.1||Math.abs(t.x-campo.x)<100)&&(pagina!==1||y!==414.2||key==='tecnico'||t.x>400))
  assert.ok(texto,key)
  const font=texto.bold?bold:regular,size=Math.min(texto.size,texto.width/font.widthOfTextAtSize(texto.text,1))
  const trecho=[...texto.text.matchAll(/_+/g)][indice]
  const inicio=texto.x+font.widthOfTextAtSize(texto.text.slice(0,trecho.index),size)
  const fim=inicio+font.widthOfTextAtSize(trecho[0],size)
  assert.ok(campo.x>=inicio+.7,key+' invade o rótulo anterior')
  assert.ok(campo.x+campo.w<=fim-.7,key+' invade o próximo rótulo')
 }
 for(const f of HEMOPA_CAMPOS){
  assert.ok(f.x>=0&&f.x+f.w<=594.96&&f.y>=0&&f.y+f.h<=842.04)
 }
 console.log('OK: campos HEMOPA dentro das linhas de preenchimento, sem invadir os rótulos impressos.')
})().catch(e=>{console.error(e);process.exitCode=1})
