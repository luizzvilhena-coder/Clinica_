const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{test}=require('node:test')
const ts=require('typescript'),{PDFDocument}=require('pdf-lib'),repo=path.resolve(__dirname,'..')
const modelos=require('../lib/modelos-hospitalares-imagem-p6.json')
const compilar=(file)=>ts.transpileModule(fs.readFileSync(path.join(repo,file),'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText
test('modelo e imagem da APAC passam pela rota de formulários sem redirecionar ao login',async()=>{
 let consultasSessao=0
 const m={exports:{}},requireTeste=n=>n==='next/server'?{NextResponse:{next:()=>({tipo:'arquivo'}),json:(body,options)=>({tipo:'json',body,status:options?.status}),redirect:()=>({tipo:'login'})}}:n.includes('autenticacao-profissional')?{contextoSessao:async()=>{consultasSessao++;return null}}:{}
 new Function('module','exports','require',compilar('middleware.ts'))(m,m.exports,requireTeste)
 for(const arquivo of [modelos.APAC.pdf,...modelos.APAC.pages.map(p=>p.imagem)]){
  const resposta=await m.exports.middleware({nextUrl:new URL('https://clinica-p6.vercel.app'+arquivo),method:'GET'})
  assert.equal(resposta.tipo,'arquivo',arquivo)
 }
 assert.equal(consultasSessao,0)
 const privado=await m.exports.middleware({nextUrl:new URL('https://clinica-p6.vercel.app/api/leito'),method:'GET'})
 assert.equal(privado.status,401)
 assert.equal(consultasSessao,1)
})
function carregar(file,cache=new Map()){
 const absoluto=path.resolve(repo,file),f=[absoluto,absoluto+'.ts'].find(p=>fs.existsSync(p)&&fs.statSync(p).isFile())
 if(!f)throw Error('Arquivo ausente: '+file)
 if(cache.has(f))return cache.get(f).exports
 const m={exports:{}};cache.set(f,m)
 const req=n=>n.startsWith('.')?carregar(path.relative(repo,path.resolve(path.dirname(f),n)),cache):require(n)
 new Function('module','exports','require',compilar(path.relative(repo,f)))(m,m.exports,req)
 return m.exports
}
test('APAC original gera PDF editável com identificação e observações preservadas',async()=>{
 const m=modelos.APAC,bytes=fs.readFileSync(path.join(repo,'public',m.pdf)),{preencherSinanPdfP6}=carregar('lib/sinan-pdf-p6.ts')
 const gerado=await preencherSinanPdfP6(bytes,m,{paciente:'PACIENTE DE TESTE',cns:'012345678901234',hospital:'HOSPITAL DE TESTE',cnes:'2694778',observacoes:'OBSERVAÇÃO DE TESTE\nSEGUNDA LINHA'})
 const pdf=await PDFDocument.load(gerado)
 assert.equal(pdf.getPageCount(),1)
 assert.equal(pdf.getForm().getTextField('p6_paciente-0').getText(),'PACIENTE DE TESTE')
 assert.equal(pdf.getForm().getTextField('p6_observacoes-0').getText(),'OBSERVAÇÃO DE TESTE\nSEGUNDA LINHA')
 assert.ok(pdf.getForm().getFields().length>=m.fields.length)
})
