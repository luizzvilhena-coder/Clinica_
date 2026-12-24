const assert=require('node:assert/strict')
if(!process.env.P6_BROWSER_EXECUTABLE){console.log('SKIP navegador local não configurado.');process.exit(0)}
const load=require('./helpers/carregar-ts.cjs')()
const {abrirPortal,entrarMobilemedP6}=load('lib/mobilemed-server')
const {entrarDiagnogestP6}=load('lib/diagnogest-server')
let browser
;(async()=>{
 for(const tipo of ['imagem','laboratorio']){
  const host=tipo==='imagem'?'laudos.mobilemed.com.br':'dgs.shiftcloud.com.br'
  const inicio='https://'+host
  let logins=0,estado
  for(let vez=0;vez<3;vez++){
   if(vez===2)estado.storage.cookies=[]
   console.log('Tentativa sintética',tipo,vez)
   const p=await abrirPortal(host,()=>{},estado);browser=p.browser
   await p.page.context().exposeBinding('loginSintetico',()=>{logins++})
   await p.page.route('**/*',async r=>{
    const url=new URL(r.request().url()),app=url.pathname==='/app'
    const ok='<input id="'+(tipo==='imagem'?'nomePaciente':'input_97')+'" placeholder="Nome do paciente"><span id="nomeUsuario">TESTE</span>'
    const form=tipo==='imagem'?'<input type="email"><button id="next">Próximo</button>':'<input id="control_42"><input id="control_45" type="password"><button id="enter">Entrar</button>'
    const script=`<script>
    const valido=document.cookie.includes('sessaoTeste=ok')&&sessionStorage.getItem('sintetico')==='ok';
    if(${app}&&!valido)location.href='/login';
    if(!${app}&&valido)location.href='/app';
    const entrar=async()=>{await window.loginSintetico();document.cookie='sessaoTeste=ok; path=/; SameSite=Strict; Secure';sessionStorage.setItem('sintetico','ok');location.href='/app'};
    if(document.querySelector('#next'))document.querySelector('#next').onclick=()=>{const input=document.createElement('input');input.type='password';document.body.append(input);const b=document.createElement('button');b.textContent='Entrar';b.onclick=entrar;document.body.append(b)};
    if(document.querySelector('#enter'))document.querySelector('#enter').onclick=entrar;
    </script>`
    await r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><body>'+(app?ok:form)+script})
   })
   const acesso={usuario:tipo==='imagem'?'teste@example.invalid':'TESTE',senha:'SENHA SINTETICA'}
   try{
    if(tipo==='imagem')await entrarMobilemedP6(p.page,acesso,()=>{},estado?.entrada)
    else await entrarDiagnogestP6(p.page,acesso,()=>{},estado?.entrada)
   }catch(e){throw e}
   assert(p.page.url().endsWith('/app'))
   const session={};session[inicio]=await p.page.evaluate(()=>Object.fromEntries(Object.entries(sessionStorage)))
   estado={storage:await p.page.context().storageState({indexedDB:true}),session,entrada:p.page.url()}
   await p.fechar()
   assert.equal(logins,vez===2?2:1)
  }
  console.log('OK',tipo,'reutiliza a sessão e renova automaticamente quando expira.')
 }
 await browser.close()
})().catch(async e=>{console.error(e);await browser?.close();process.exitCode=1})
