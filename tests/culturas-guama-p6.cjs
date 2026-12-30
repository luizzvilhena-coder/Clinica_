const {test}=require('node:test')
const assert=require('node:assert/strict')
const React=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const load=require('./helpers/carregar-ts.cjs')()
const {BuscaCulturas}=load('lib/culturas-diagnogest')
const {ResultadosCulturasP6}=load('components/uti/exames-automaticos-p6')
const {consultarCulturasGuamaP6}=load('lib/diagnogest-server')
const {importarExamesAutomaticosP6}=load('lib/exames-automaticos-p6')
const {identidadePortal}=load('lib/portal-imagem')
const p={nomeCompleto:'Paciente Sintético',dataNascimento:'1980-03-10',admissaoHospital:'2024-04-01',prontuario:''}
const render=dados=>renderToStaticMarkup(React.createElement(ResultadosCulturasP6,{dados}))

test('preserva lançamentos manuais, não transfere culturas entre internações e não considera laudo provisório liberado',()=>{
 const busca=new BuscaCulturas('2694778')
 for(const [tipo,dia,resultado] of [['EMO 01','04','Preliminar'],['EMO 02','04','Negativo'],['UROCULTURA','01','Negativo']]){
  busca.ler([[[tipo],['Coleta: 02/'+dia+'/2024'],['Resultado: '+resultado],['Liberação: 03/'+dia+'/2024']]],p,'2024-04-05','')
 }
 assert.deepEqual(busca.resultados().map(a=>a.estado),['Conferir','Resultado disponível'])
 const anterior={...p,culturas:{Hemocultura:{on:true,detalhe:'Manual'}}}
 const consulta={identidade:identidadePortal(p),unidade:'2694778',culturasDgs:{itens:[],consultadoEm:123,parcial:false}}
 const atualizado=importarExamesAutomaticosP6(anterior,'laboratorio',consulta)
 assert.equal(atualizado.culturas,anterior.culturas)
 assert.equal(atualizado.examesAutomaticosP6.laboratorio.culturasDgs,consulta.culturasDgs)
 const outro={...anterior,admissaoHospital:'2024-04-05'}
 assert.equal(importarExamesAutomaticosP6(outro,'laboratorio',consulta),outro)
})

const pagina=`<div id="nomeUnidade">Humberto Maradei Pereira</div>
<button onclick="filtro.hidden=false">Exibir filtros</button>
<div id="filtro" hidden><label>Procedimento<input id="procedimento" onkeydown="if(event.key==='Enter'){
 window.buscas.push(this.value);rotina.hidden=!!this.value;lista.hidden=!this.value||window.vazia;vazio.hidden=!this.value||!window.vazia
}"></label></div>
<p id="rotina">Hemograma</p><p id="vazio" hidden>Nada encontrado</p>
<table id="lista" hidden><thead><tr><th>Pedido</th><th>Data do pedido</th><th>Procedimento</th></tr></thead>
<tbody><tr><td>123456</td><td>02/04/2024</td><td onclick="ordem.hidden=false">Hemocultura</td></tr></tbody></table>
<div hidden id="ordem">
 <p>Informações da Ordem de Serviço</p><p id="paciente">Paciente: Paciente Sintético</p>
 <p>Nascimento: 10/03/1980</p><p>O.S.: 123456 02/04/2024</p>
 <p>Unidade: Humberto Maradei Pereira</p>
 <table><thead><tr><th>Procedimento</th><th>Status</th><th>Coleta</th></tr></thead>
 <tbody>
 <tr><td>EMO 01</td><td>Liberado</td><td>02/04/2024</td></tr>
 <tr><td>EMO 02</td><td>Em processamento</td><td>02/04/2024</td></tr>
 <tr><td>UROCULTURA</td><td>Aguardando coleta</td><td></td></tr>
 <tr><td>Hemograma</td><td>Pendente</td><td></td></tr>
 </tbody></table>
 <button onclick="laudo.hidden=false">Visualizar resultados</button>
 <div id="laudo" hidden class="scrollHzProcedimento">
 <div class="estiloLinha">EMO 01</div><div class="estiloLinha">Coleta: 02/04/2024 06:00</div>
 <div class="estiloLinha">Resultado: Negativo</div><div class="estiloLinha">Liberação: 03/04/2024</div>
 </div>
 <button onclick="ordem.hidden=true;laudo.hidden=true">Fechar</button>
</div><script>window.buscas=[]</script>`
test('DGS simulado no Chromium abre o filtro, verifica a OS e o laudo, limpa o filtro e separa pendências',{skip:!process.env.P6_BROWSER_EXECUTABLE},async t=>{
 const portal=await load('lib/mobilemed-server').abrirPortal('dgs.shiftcloud.com.br')
 t.after(async()=>{await portal.fechar();await portal.browser.close()})
 const {page}=portal
 await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:pagina}))
 await page.goto('https://dgs.shiftcloud.com.br/sintetico')
 const consultar=anterior=>consultarCulturasGuamaP6(page.mainFrame(),p,Date.now()+10000,anterior)
 const {culturas,limpo}=await consultar()
 assert.equal(limpo,true)
 assert.deepEqual(await page.evaluate(()=>window.buscas),['CULTURA',''])
 assert.equal(await page.locator('#rotina').isVisible(),true)
 assert.equal(culturas.parcial,false)
 assert.equal(culturas.itens.length,3)
 const html=render(culturas)
 for(const texto of ['Liberadas 1','Pendentes 2','Amostra 1','Amostra 2','Resultado liberado em 03/04/2024','Negativo','Aguardando coleta','Resultado pendente','Pedido em 02/04/2024'])assert.ok(html.includes(texto),texto)
 assert.doesNotMatch(JSON.stringify(culturas),/Paciente Sintético|Hemograma|leitura|123456|10\/03\/1980/)
 await page.locator('#paciente').evaluate(el=>el.innerText='Paciente: Outro Sintético')
 const parcial=(await consultar(culturas)).culturas
 assert.equal(parcial.parcial,true)
 assert.match(render(parcial),/Leitura anterior/)
 assert.doesNotMatch(render(parcial),/Liberadas 1/)
 await page.evaluate(()=>window.vazia=true)
 const vazio=(await consultar(culturas)).culturas
 assert.equal(vazio.parcial,false);assert.equal(vazio.itens.length,0)
 await page.locator('#nomeUnidade').evaluate(el=>el.innerText='Mário Pinotti')
 await assert.rejects(()=>consultar(),/divergente/)
})

test('a ficha com links de OS lê o laboratório e depois culturas sem realce da OS, na mesma página',{skip:!process.env.P6_BROWSER_EXECUTABLE},async t=>{
 const portal=await load('lib/mobilemed-server').abrirPortal('dgs.shiftcloud.com.br')
 t.after(async()=>{await portal.fechar();await portal.browser.close()})
 const {page}=portal
 const body=`<div id="nomeUsuario">Guamá</div>
 <input id="input_97" placeholder="Nome do paciente" onkeydown="if(event.key==='Enter')ficha.hidden=false">
 <div hidden id="ficha">
 <p>Paciente: Paciente Sintético</p><p>Nascimento: 10/03/1980</p>
 <button onclick="filtro.hidden=false">Exibir filtros</button>
 <div id="filtro" hidden><input id="procedimento" placeholder="Procedimento" onkeydown="if(event.key==='Enter'){
  rotina.hidden=!!this.value;cult.hidden=!this.value
 }"></div>
 <div id="cult" hidden><a id="campo_1" onclick="os.hidden=false;teste.innerText='Urocultura';titulo.innerText='Informações da Ordem de Serviço O.S.: 241-11223-001'">241-11223-001 02/04/24</a></div>
 <div id="rotina"><a id="campo_2" onclick="this.className='osMarcada';os.hidden=false;teste.innerText='Hemograma'">241-11223-002 03/04/24</a></div>
 <div id="os" hidden><p id="titulo"></p>
 <table><thead><tr><th>Procedimento</th><th>Status</th></tr></thead>
 <tbody><tr><td id="teste"></td><td>Em processamento</td></tr></tbody></table>
 <input id="control_71" type="button" value="Fechar" onclick="os.hidden=true">
 </div></div>`
 await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body}))
 let ficha
 const rotina=new BuscaCulturas('2694778')
 const ctx={falhas:new Set(),culturasRotina:rotina,limite:Date.now()+18000,naFicha:async tela=>{ficha=tela;return true}}
 const r=await load('lib/diagnogest-server').lerDiagnogest(page,{},p,'2694778',()=>{},ctx)
 assert.equal(r.estado,'pendente')
 assert.equal(r.pendentes,1)
 assert.equal(ctx.falhas.size,0)
 assert.equal(await page.locator('#teste').innerText(),'Hemograma')
 const {culturas:cultura}=await consultarCulturasGuamaP6(ficha,p,Date.now()+10000,undefined,rotina)
 assert.equal(cultura?.itens.length,1)
 assert.equal(cultura.itens[0].tipo,'Urocultura')
 assert.equal(cultura.itens[0].estado,'Pendente')
 assert.equal(cultura.parcial,false)
 // Há fichas em que o DGS mantém cartões de rotina mesmo com o filtro.
 await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:body.replace('Urocultura','Hemograma')}))
 await page.goto('https://dgs.shiftcloud.com.br/sintetico')
 await page.locator('#input_97').press('Enter')
 const semCulturas=await consultarCulturasGuamaP6(page.mainFrame(),p,Date.now()+10000)
 assert.equal(semCulturas.limpo,true)
 assert.equal(semCulturas.culturas.parcial,false)
 assert.deepEqual(semCulturas.culturas.itens,[])
 const indice=body.replace("os.hidden=false;teste.innerText='Urocultura'","throw Error('O índice não abre laudos');teste.innerText='Urocultura'")
  .replace('<div id="rotina">',`<div id="rotina"><a id="campo_3" style="position:absolute;left:-1000px" onclick="this.className='osMarcada';os.hidden=false;teste.innerText='EMO 02'">241-11223-001 02/04/24</a>`)
 await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:indice}))
 await page.goto('https://dgs.shiftcloud.com.br/sintetico')
 await page.locator('#input_97').press('Enter')
 const reaberta=await consultarCulturasGuamaP6(page.mainFrame(),p,Date.now()+11000)
 assert.equal(reaberta.culturas.parcial,false)
 assert.equal(reaberta.culturas.itens.length,1)
 assert.equal(reaberta.culturas.itens[0].amostra,'Amostra 2')
 assert.equal(reaberta.culturas.itens[0].estado,'Pendente')
})

test('duas OS no carrossel, laudo PDF e antibiograma pendente em janelas consecutivas',{skip:!process.env.P6_BROWSER_EXECUTABLE},async t=>{
 const portal=await load('lib/mobilemed-server').abrirPortal('dgs.shiftcloud.com.br')
 t.after(async()=>{await portal.fechar();await portal.browser.close()})
 const {page}=portal
 const body=`<p>Paciente: Paciente Sintético</p><p>Nascimento: 10/03/1980</p>
 <button onclick="filtro.hidden=false">Exibir filtros</button>
 <div id="filtro" hidden><input placeholder="Procedimento" id="procedimento"></div>
 <a id="campo_1" onclick="abrir(this,true)">240-11003-001 03/04/24</a>
 <a id="campo_2" onclick="abrir(this,false)">240-11003-002 02/04/24</a>
 <div hidden id="ordem">
 <table><thead><tr><th>Procedimento</th><th>Status</th></tr></thead>
 <tbody><tr><td id="tipo"></td><td id="situacao"></td></tr></tbody></table>
 <button style="position:absolute;left:-1400px" onclick="laudo()">Visualizar resultados</button>
 <input style="position:absolute;left:-1000px" id="control_71" type="button" onclick="ordem.hidden=true;window.PDFViewerApplication=null" value="Fechar">
 </div>
 <script>
 function abrir(link,primeiro){
  document.querySelectorAll('a').forEach(a=>a.className='')
  link.className='osMarcada';ordem.hidden=false
  tipo.innerText=primeiro?'Urocultura':'Antibiograma'
  situacao.innerText=primeiro?'Liberado':'Aguardando coleta'
 }
 function laudo(){
  const linhas=['Paciente: Paciente Sintético','O.S.: 240-11003-001','Nascimento: 10/03/1980','UROCULTURA','Coleta: 03/04/2024','Resultado: Negativo','Liberação: 04/04/2024']
  window.PDFViewerApplication={pdfDocument:{numPages:1,getPage:async()=>({getTextContent:async()=>({items:linhas.map((str,i)=>({str,transform:[1,0,0,1,0,1000-i*20]}))})})}}
 }
 </script>`
 await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body}))
 await page.goto('https://dgs.shiftcloud.com.br/sintetico')
 const {culturas}=await consultarCulturasGuamaP6(page.mainFrame(),p,Date.now()+17000)
 assert.equal(culturas.itens.length,2)
 assert.equal(culturas.parcial,false)
 assert.equal(culturas.itens[0].estado,'Resultado disponível')
 assert.equal(culturas.itens[0].detalhe,'Negativo')
 assert.equal(culturas.itens[1].estado,'Pendente')
 assert.equal(culturas.itens[1].amostraPendente,true)
 assert.equal(await page.locator('#ordem').isVisible(),false)
})
