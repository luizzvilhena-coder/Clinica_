const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),{NextRequest}=require('next/server')
function mod(file,imports={}){const m={exports:{}};const src=fs.readFileSync(file,'utf8');assert.equal(ts.createSourceFile(file,src,99,true,file.endsWith('tsx')?4:3).parseDiagnostics.length,0);new Function('module','exports','require',ts.transpileModule(src,{compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,p=>imports[p]||require(p));return m.exports}
;(async()=>{
 const old=process.env.CLINICA_SESSION_SECRET;process.env.CLINICA_SESSION_SECRET='test-only-admin-key'
 const acesso=mod('lib/acesso-assinado.ts',{'./config-profissional':{CONFIG_PROFISSIONAL:{app:'p6'}}})
 const auth=mod('lib/admin-auth.ts',{'./acesso-assinado':acesso})
 const a=await auth.emitirAcessoAdmin('admin-A')
 assert.equal(await auth.validarAcessoAdmin(a.token,'admin-A'),true)
 assert.equal(await auth.validarAcessoAdmin(a.token,'admin-B'),false)
 assert.equal(await auth.validarAcessoAdmin(a.token+'x','admin-A'),false)
 assert.equal(await auth.validarAcessoAdmin(await acesso.assinarAcesso({id:'admin-A',exp:Date.now()-1},'p6-administracao-v1'),'admin-A'),false)
 assert.equal(await auth.validarAcessoAdmin(await acesso.assinarAcesso({id:'admin-A',exp:Date.now()+60000},'contexto-rota'),'admin-A'),false)
 let admin=false
 const route=mod('app/api/admin/desbloquear/route.ts',{'@/lib/autenticacao-profissional':{sessaoProfissional:async()=>({usuario:{id:'admin-A'},acessos:{administrador:admin}})},'@/lib/acesso-assinado':acesso,'@/lib/premium-auth':{conferirSenhaPremium:p=>p==='senha-teste'},'@/lib/admin-auth':auth})
 const req=(password,origin='https://app.test')=>new NextRequest('https://app.test/api/admin/desbloquear',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({password})})
 assert.equal((await route.POST(req('senha-teste'))).status,403);admin=true
 assert.equal((await route.POST(req('errada'))).status,401)
 assert.equal((await route.POST(req('senha-teste','https://externo.test'))).status,403)
 const ok=await route.POST(req('senha-teste'));assert.equal(ok.status,200);assert.equal(await auth.validarAcessoAdmin((await ok.json()).token,'admin-A'),true)
 if(old===undefined)delete process.env.CLINICA_SESSION_SECRET;else process.env.CLINICA_SESSION_SECRET=old
 console.log('OK: senha administrativa, assinatura, expiração, conta vinculada e origem.')
})().catch(e=>{console.error(e);process.exitCode=1})
