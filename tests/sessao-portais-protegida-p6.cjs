const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const anterior=process.env.SUPABASE_SECRET_KEY
process.env.SUPABASE_SECRET_KEY='chave-sintetica-exclusiva-do-teste'
try{
 const {guardarSessaoPortalP6,abrirSessaoPortalP6,metadadosPublicosP6,CHAVE_PORTAIS}=load('lib/metadados-portais-server-p6')
 const exemplo={storage:{cookies:[{name:'sessao',value:'VALOR SINTETICO'}]},session:{'https://portal.invalid':{token:'TESTE'}}}
 const cifra=guardarSessaoPortalP6(exemplo)
 assert(!cifra.includes('VALOR SINTETICO'))
 assert.deepEqual(abrirSessaoPortalP6(cifra),exemplo)
 const adulterada=Buffer.from(cifra,'base64');adulterada[adulterada.length-1]^=1
 assert.equal(abrirSessaoPortalP6(adulterada.toString('base64')),null)
 assert.deepEqual(metadadosPublicosP6({hospital:'TESTE',[CHAVE_PORTAIS]:{sessao:cifra},__p6PortaisRevisao:3}),{hospital:'TESTE'})
 console.log('OK sessão protegida no servidor e removida dos metadados públicos.')
}finally{if(anterior===undefined)delete process.env.SUPABASE_SECRET_KEY;else process.env.SUPABASE_SECRET_KEY=anterior}
