const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {lerCulturasDaFicha,urlDiagnogest}=load('lib/diagnogest-server')
const {BuscaCulturas}=load('lib/culturas-diagnogest')
const {gruposPdfCulturas}=load('lib/culturas-pdf-dgs')
const {abrirPortal}=load('lib/mobilemed-server')
const p={nomeCompleto:'Pessoa Fictícia',dataNascimento:'1990-02-01',admissaoHospital:'2026-01-01'}
const cnes='2694778'
const cab='<div>Paciente: Pessoa Fictícia<br>Sexo: F<br>Dt. nascimento: 01/02/1990</div>'
const pedidos=['001-98765-110','001-98765-111','001-98765-112']
const pagina=['Paciente...: PESSOA FICTÍCIA     O.S.: '+pedidos[1],'Idade/Sexo: 01/02/1990   36 anos F','Unidade.: PSM GUAMA - [PSMGUA]','Emissão.: 24/01/2026 - 18:00','HEMOCULTURA - 1ª AMOSTRA','Material: Sangue     Coleta...: 12/01/2026 - 07:12','Método: Exemplo    Liberação: 15/01/2026 - 09:00','Resultado.....: Não houve crescimento na amostra analisada.','Valor de referência: Texto de referência','Assinatura digital: Exemplo']
const anteriores=Array.from({length:5},()=>[...pagina.slice(0,4),'HEMO - HEMOGRAMA','Resultado: outro exame'])
const paginas=[...anteriores,pagina]
const dados=paginas.map(linhas=>linhas.map((str,i)=>({str,transform:[1,0,0,1,20,700-i*14]})))
const html='<!doctype html><meta charset="utf-8"><div id=nomeUsuario>Guamá</div>'+cab+
 '<h3>ORDENS DE SERVIÇO</h3><button onclick="opcoes.hidden=false">Exibir filtros</button>'+
 '<div id=opcoes hidden><label>Procedimento <input id=proc></label></div><div id=lista></div><dialog id=janela></dialog>'+
 '<script>window.eventos=[];const pedidos='+JSON.stringify(pedidos)+',cab='+JSON.stringify(cab)+',pdf='+JSON.stringify(dados)+';'+
 'proc.onkeydown=e=>{if(e.key==="Enter"&&proc.value==="CULT"){eventos.push(proc.value);'+
 'lista.innerHTML="<table><tbody>"+pedidos.map((n,i)=>"<tr onclick=abrir("+i+")><td>"+n+"</td><td>"+(13-i)+"/01/2026 - 07:12</td><td>"+["UCULT - ATBUCULT","HEMO1 - ATBHEM1","CULT - ATBCULT"][i]+"</td></tr>").join("")+"</tbody></table>"}};'+
 'function abrir(i){eventos.push(i);janela.showModal();janela.innerHTML="<button title=Fechar onclick=fechar()>×</button><h3>INFORMAÇÕES DA ORDEM DE SERVIÇO</h3>"+cab+'+
 '"<div>O.S.: "+pedidos[i]+" - "+(13-i)+"/01/2026 - 07:12</div><div>Unidade de coleta: PSM GUAMA</div><button onclick=ver("+i+")>Visualizar resultados</button>"+'+
 '"<table><thead><tr><th>Procedimento</th><th>Data/hora entrega</th><th>Status</th><th>Material</th></tr></thead><tbody>"+'+
 '"<tr><td><input type=checkbox checked>HEMO - HEMOGRAMA</td><td>24/01/2026</td><td>Consultado WEB</td><td>Sangue</td></tr>"+'+
 '"<tr><td><input type=checkbox checked>"+["UCULT - UROCULTURA","HEMO1 - HEMOCULTURA - 1ª AMOSTRA","CULT - CULTURAS DIVERSAS"][i]+"</td><td>24/01/2026</td><td>"+["Não pronto","Consultado WEB","Amostra pendente"][i]+"</td><td>"+["Urina","Sangue","Secreção traqueal"][i]+"</td></tr>"+'+
 '"<tr><td><input type=checkbox disabled>ATBHEM1 - ANTIBIOGRAMA HEMOCULTURA</td><td>24/01/2026</td><td>Não realizado*</td><td>Sangue</td></tr></tbody></table>"}'+
 'function fechar(){janela.close();delete window.PDFViewerApplication}'+
 'function ver(i){eventos.push("ver"+i);window.PDFViewerApplication={pdfDocument:{numPages:pdf.length,getPage:async n=>({getTextContent:async()=>({items:pdf[n-1]})})}}}</script>'
async function testar(){
 const {browser,page}=await abrirPortal('dgs.shiftcloud.com.br')
 try{
  await page.route('**/*',r=>r.request().url()===urlDiagnogest?r.fulfill({contentType:'text/html; charset=utf-8',body:html}):r.abort())
  const consultar=async(anteriores,tempo)=>{
   await page.goto(urlDiagnogest)
   const culturas=new BuscaCulturas(cnes)
   const ctx={culturas,cnes,anteriores,falhas:new Set(),concluidos:new Set()}
   await lerCulturasDaFicha(page.mainFrame(),p,()=>{},Date.now()+tempo,ctx,culturas)
   const eventos=await page.evaluate(()=>window.eventos)
   console.log(eventos,[...ctx.falhas],culturas.resultados().map(a=>[a.tipo,a.situacao]))
   return {ctx,eventos,lista:culturas.resultados()}
  }
  const primeiro=await consultar(new Set(),2400)
  assert.deepEqual(primeiro.eventos,['CULT',0])
  assert.equal(primeiro.ctx.continuarCulturas,true)
  assert.equal(primeiro.lista[0].tipo,'Urocultura')
  assert.equal(primeiro.lista[0].situacao,'Resultado pendente')
  const fim=await consultar(primeiro.ctx.concluidos,15000)
  assert.deepEqual(fim.eventos,['CULT',1,'ver1',2])
  assert.equal(fim.ctx.falhas.size,0)
  assert.equal(fim.ctx.retomados,1)
  assert.equal(fim.lista.length,2)
  const [hemo,secrecao]=fim.lista
  assert.equal(hemo.tipo,'Hemocultura')
  assert.equal(hemo.material,'Sangue')
  assert.equal(hemo.situacao,'Resultado liberado')
  assert.equal(hemo.data,'2026-01-12')
  assert.equal(hemo.hora,'07:12')
  assert.equal(hemo.resultadoData,'2026-01-15')
  assert.match(hemo.detalhe,/Não houve crescimento/)
  assert.doesNotMatch(hemo.leitura,/referência|Paciente|FICTÍCIA|HEMOGRAMA|assinatura/i)
  assert.equal(hemo.sensibilidade,'')
  assert.equal(secrecao.tipo,'Secreção traqueal')
  assert.equal(secrecao.situacao,'Amostra pendente')
  const ler=s=>gruposPdfCulturas([s],p,pedidos[1],()=>{})
  const original=pagina.join('\n')
  assert.throws(()=>ler(original.replace('FICTÍCIA','OUTRA')),/nome/)
  assert.throws(()=>ler(original.replace('1990','1991')),/nascimento/)
  assert.throws(()=>ler(original.replace(pedidos[1],pedidos[0])),/troca/)
  console.log('OK · janela, pendências, última página, identidade e retomada')
 }finally{await browser.close()}
}
testar().catch(e=>{console.error(e);process.exitCode=1})
