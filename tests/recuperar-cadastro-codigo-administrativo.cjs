const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const api=fs.readFileSync('app/api/auth/route.ts','utf8')
const page=fs.readFileSync('app/login/page.tsx','utf8')
for(const [name,source,kind] of [['api',api,ts.ScriptKind.TS],['page',page,ts.ScriptKind.TSX]]){
 const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind)
 assert.equal(tree.parseDiagnostics.length,0,name+' sem erros de sintaxe')
}
assert.match(api,/admin=body.metodo==='otp-admin'/)
assert.match(api,/type:admin\?'recovery':'email'/)
assert.match(api,/if\(admin\)cookieCadastro/)
assert.match(api,/usuario.email\?\.toLowerCase\(\)!==emailEsperado\|\|!usuario.email_confirmed_at/)
assert.doesNotMatch(api,/auth.admin.generateLink/)
assert.match(page,/Usar código temporário/)
assert.match(page,/acao:'verificar-codigo',metodo:'otp-admin'/)
console.log('OK: recovery OTP validado pelo Supabase sem expor geração administrativa.')

