const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm')
const src=fs.readFileSync('components/uti/documentos-prontuario-p6.tsx','utf8'),ast=ts.createSourceFile('doc.tsx',src,99,true,4),found={}
function visit(n){if(ts.isVariableDeclaration(n)&&['selecionarCid','selecionarProcedimento'].includes(n.name.getText(ast)))found[n.name.getText(ast)]=n.initializer.getText(ast);if(ts.isFunctionDeclaration(n)&&n.name?.text==='defaultsFor')found.defaultsFor=n.getText(ast);ts.forEachChild(n,visit)}visit(ast)
const fields={},persisted={},ctx={cidDestino:'cidPrincipal',cidRequestRef:{current:0},type:'AIH',alterarFormulario:(_,key,v)=>fields[key]=v,setOverrides:f=>f({AIH:{},APAC:{}}),setCidQuery(){},setCidSuggestions(){},setCidInfo(){},persistDocument:p=>Object.assign(persisted,p),update(){},fetch:async()=>({json:async()=>({procedimentos:[]})}),setCompetencia(){},documentosState:()=>({}),value:(s,key)=>s[key]||'',formatDateBR:v=>v,sexoMarcado:()=>'',cleanProfessionalName:v=>v}
vm.createContext(ctx)
const run=code=>vm.runInContext(ts.transpileModule(code,{compilerOptions:{target:99}}).outputText,ctx)
run(found.defaultsFor+';globalThis.defaults=defaultsFor');const base=ctx.defaults({nomeCompleto:'PACIENTE SINTÉTICO'},2,'2026-12-06','HOSPITAL TESTE','MÉDICO TESTE');assert.equal(base.setor,'UTI');assert.equal(base.carater,'URGENTE');assert.equal(base.documentoTipo,'CPF')
run('globalThis.cid='+found.selecionarCid+';globalThis.proc='+found.selecionarProcedimento)
ctx.cid({codigo:'A00',nome:'Diagnóstico sintético'});assert.equal(fields.cidPrincipal,'A00')
ctx.proc({codigo:'1234567890',nome:'Procedimento sintético'});assert.equal(fields.codigoProcedimento,'1234567890');assert.equal(fields.procedimento,'Procedimento sintético')
ctx.cidDestino='cidSecundario';ctx.cid({codigo:'B00',nome:'Secundário sintético'});assert.equal(fields.cidSecundario,'B00');assert.equal(fields.cidPrincipal,'A00');assert.equal(fields.procedimento,'Procedimento sintético')
const auth=fs.readFileSync('app/api/auth/route.ts','utf8');assert.ok(auth.includes('propriaSessao=await sessaoProfissional(req)'));assert.ok(auth.includes('if(!propriaSessao?.perfil)return resposta'));assert.ok(auth.includes('cpf:propriaSessao.perfil.cpf'))
console.log('OK: AIH UTI/URGENTE/CPF, pesquisa preenche CID principal e secundário, procedimento sem redigitação; CPF obtido da própria sessão autenticada.')
