const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {test}=require('node:test'),{stripTypeScriptTypes}=require('node:module')
const source=fs.readFileSync(path.join(__dirname,'../lib/diagnogest-server.ts'),'utf8'),inicio=source.indexOf('async function ordensShift('),fim=source.indexOf('\ntype PainelShift',inicio)
assert.ok(inicio>0&&fim>inicio)
const codigo=stripTypeScriptTypes(source.slice(inicio,fim))
const origem='https://dgs.shiftcloud.com.br'
const ordemPedido=t=>{const m=t.match(/(\d\d)[/.-](\d\d)[/.-](\d{4}|\d{2})(?:\s*(?:às|[-–])?\s*(\d\d:\d\d))?/);return m?(m[3].length===2?'20':'')+m[3]+'-'+m[2]+'-'+m[1]+' '+(m[4]||''):''}
const {ordensShift,aguardarOrdensShift,voltarProcedimentosShift,fecharModalProcedimentosShift}=vm.runInNewContext(codigo+';({ordensShift,aguardarOrdensShift,voltarProcedimentosShift,fecharModalProcedimentosShift})',{origem,ordemPedido})
class Elemento{
 constructor(texto,selecionada=false,visivel=true){this.innerText=this.textContent=texto;this.selecionada=selecionada;this.visivel=visivel;this.attrs={};this.childNodes=[];this.parentElement=null}
 matches(s){return s==='.osMarcada'&&this.selecionada}
 getClientRects(){return this.visivel?[{}]:[]}
 closest(s){return this.emRolagem&&s.includes('.scrollHzProcedimento')?this.parentElement:null}
 setAttribute(k,v){this.attrs[k]=v}
 removeAttribute(k){delete this.attrs[k]}
}
function tela(links){
 const document={body:new Elemento('Resultados do paciente — sem títulos de ordens de serviço'),querySelectorAll:s=>s==='a[id^="campo_"]'?links:s==='[data-eclinic-os]'?links.filter(l=>l.attrs['data-eclinic-os']):[]}
 return {url:()=>origem+'/shift/lis/diagnogest/elis/s01.iu.interface.web.consulta.Resultado.cls',evaluate:async(fn,input)=>vm.runInNewContext('('+fn.toString()+')(input)',{document,input,HTMLElement:Elemento,getComputedStyle:el=>({visibility:el.visibilidade||'visible'})})}
}
test('lê links de OS sem o título antigo, incluindo a data em dois dígitos',async()=>{
 const atual=new Elemento('O.S. 111-00000-002\n24/12/26 21:50',true),anterior=new Elemento('111-00000-001')
 anterior.parentElement=new Elemento('111-00000-001\n23/12/2026 - 19:48')
 const r=await ordensShift(tela([anterior,atual]))
 assert.equal(r.ativa,'111-00000-002')
 assert.equal(r.modal,true)
 assert.deepEqual(Array.from(r.itens,x=>[x.codigo,x.ordem]),[['111-00000-002','2026-12-24 21:50'],['111-00000-001','2026-12-23 19:48']])
 assert.equal(anterior.attrs['data-eclinic-os'],'111-00000-001')
})
test('consulta da OS ativa usa osMarcada e ignora links ocultos',async()=>{
 const atual=new Elemento('111-00000-002\n24/12/2026',true),oculta=new Elemento('111-00000-001\n23/12/2026',true,false)
 const r=await ordensShift(tela([oculta,atual]),false,true)
 assert.equal(r.ativa,'111-00000-002');assert.equal(r.itens.length,0)
})
test('duas ordens marcadas preservam a lista sem adivinhar uma seleção única',async()=>{
 const r=await ordensShift(tela([new Elemento('111-00000-002\n24/12/2026',true),new Elemento('111-00000-001\n23/12/2026',true)]))
 assert.equal(r.ativa,'');assert.equal(r.itens.length,2)
})
test('não interpreta uma tela de outra origem',async()=>{
 const f=tela([]);f.url=()=> 'https://exemplo.invalid/'
 await assert.rejects(()=>ordensShift(f),/origem/)
})
test('links de ordens continuam válidos no contêiner de rolagem e com espaços no HTML',async()=>{
 const link=new Elemento('111-00000-001\n23/12/2026 - 19:48',true)
 link.emRolagem=true;link.parentElement=new Elemento('Rolagem');link.textContent=' '.repeat(3000)+link.innerText
 const r=await ordensShift(tela([link]))
 assert.equal(r.ativa,'111-00000-001');assert.equal(r.itens.length,1)
})
test('não descarta a lista sem seleção inicial; ignora marcador invisível por CSS',async()=>{
 const atual=new Elemento('111-00000-002\n24/12/2026'),oculta=new Elemento('111-00000-001\n23/12/2026',true)
 oculta.visibilidade='hidden'
 const r=await ordensShift(tela([atual,oculta]))
 assert.equal(r.ativa,'');assert.equal(r.itens.length,1)
})
test('repetição da mesma OS no próprio cartão não invalida a linha',async()=>{
 const r=await ordensShift(tela([new Elemento('111-00000-001 23/12/2026 - 19:48 OS 111-00000-001',true)]))
 assert.equal(r.ativa,'111-00000-001');assert.equal(r.itens.length,1)
})
test('aguarda os links que chegam depois do botão de último resultado',async()=>{
 const links=[],f=tela(links);let esperou=false
 const locator={first(){return this},count:async()=>links.length,waitFor:async o=>{assert.ok(o.timeout>0&&o.timeout<=6000);esperou=true;links.push(new Elemento('111-00000-001 23/12/2026 - 19:48',true))}}
 f.locator=()=>locator
 const r=await aguardarOrdensShift(f,Date.now()+10000)
 assert.equal(esperou,true);assert.equal(r.itens.length,1);assert.equal(r.ativa,'111-00000-001')
})
test('não espera quando a lista de ordens já está carregada',async()=>{
 const f=tela([new Elemento('111-00000-001 23/12/2026',true)])
 f.locator=()=>assert.fail('lista já disponível')
 assert.equal((await aguardarOrdensShift(f,Date.now()+10000)).itens.length,1)
})
test('retorno à grade espera Visualizar resultados e não o desaparecimento da classe compartilhada',async()=>{
 const eventos=[]
 await voltarProcedimentosShift({isVisible:async()=>true,click:async()=>eventos.push('voltar')},{waitFor:async o=>{assert.equal(o.state,'visible');eventos.push('grade')}},{waitFor:async o=>{assert.equal(o.state,'hidden');eventos.push('carregamento')}})
 assert.deepEqual(eventos,['voltar','grade','carregamento'])
})
test('grade de uma coleta pendente basta para navegar sem botão de laudo disponível',async()=>{
 let gradePronta=false
 const grade={first(){return this},waitFor:async o=>{assert.equal(o.state,'visible');gradePronta=true}}
 const visualizar={or:outro=>{assert.equal(outro,grade);return outro}}
 await voltarProcedimentosShift({isVisible:async()=>false},visualizar,{waitFor:async()=>{}},grade)
 assert.equal(gradePronta,true)
})
test('fecha o modal da coleta pendente antes de permitir clicar na ordem anterior',async()=>{
 const eventos=[]
 await fecharModalProcedimentosShift({isVisible:async()=>true,click:async()=>eventos.push('fechar'),waitFor:async o=>{assert.equal(o.state,'hidden');eventos.push('fechado')}})
 assert.deepEqual(eventos,['fechar','fechado'])
 await fecharModalProcedimentosShift({isVisible:async()=>false,click:async()=>assert.fail('não há modal')})
})
