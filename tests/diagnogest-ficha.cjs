const assert = require('node:assert/strict')
const load = require('./helpers/carregar-ts.cjs')()
const {lerDiagnogest, lerCulturasDaFicha, limparFiltroCulturas, urlDiagnogest} = load('lib/diagnogest-server')
const {BuscaCulturas} = load('lib/culturas-diagnogest')
const {abrirPortal} = load('lib/mobilemed-server')
const paciente={nomeCompleto:'Pessoa Fictícia',dataNascimento:'1990-02-01',admissaoHospital:'2026-01-01'}
const cnes='2694778'
const cabecalho='<div>Paciente: Pessoa Fictícia<br>Data de nascimento: 01/02/1990</div>'
const campos=g=>'<div class="scrollHzProcedimento">'+g.map(l=>'<div class="estiloLinha">'+l.map(c=>'<span class="estiloCampo">'+c+'</span>').join(' ')+'</div>').join('')+'</div>'
const cultura=campos([['HEMOCULTURA'],['Material:','Sangue'],['Amostra:','2'],['Coleta:','14/01/2026 08:30'],['Liberação:','16/01/2026 08:30'],['Microrganismo:','Agente fictício'],['Antibiograma'],['Medicamento fictício','S']])
const laudo=dia=>campos([['CREATININA'],['Coleta:',dia+'/01/2026 07:00'],['Liberação:','19/01/2026 15:25'],['Resultado:','0,83','mg/dL']])
const labs=[18,17,16,15,14,13]
const filtros='<table><thead><tr><th>Pedido</th><th>Procedimento</th><th>Amostra</th><th>Coleta</th><th>Situação</th><th>Ação</th></tr></thead><tbody>'+
 '<tr><td>642</td><td>CULT SECREÇÃO TRAQUEAL</td><td>3</td><td></td><td>Amostra pendente</td><td></td></tr>'+
 '<tr><td>641</td><td>HME1</td><td>1</td><td>15/01/2026 08:30</td><td>Resultado pendente</td><td></td></tr>'+
 '<tr><td>640</td><td>HME2</td><td>2</td><td>14/01/2026 08:30</td><td>Liberado</td><td><button onclick="abrirCultura()">Visualizar resultados</button></td></tr></tbody></table>'
const tabela='<table><thead><tr><th>Pedido</th><th>Coleta</th><th>Exame</th><th>Ação</th></tr></thead><tbody>'+
 labs.map(d=>'<tr><td>'+d+'</td><td>'+d+'/01/2026 07:00</td><td>Creatinina</td><td><button onclick="mostrarDia('+d+')">Visualizar resultados</button></td></tr>').join('')+'</tbody></table>'
function simular(modo){
 return '<!doctype html><meta charset=utf-8><input id=control_42><input type=password id=control_45><button onclick="entrar()">Entrar</button>'+
 '<main hidden id=app><div id=nomeUsuario>Guamá</div><input id=input_97 placeholder="Nome do paciente"><div id=lista hidden>'+
 '<table><thead><tr><th>Paciente</th><th>Nascimento</th></tr></thead><tbody><tr onclick="erro()"><td>Pessoa Fictícia</td><td>01/02/1991</td></tr>'+
 '<tr onclick="selecionar()"><td>Pessoa Fictícia</td><td>01/02/1990</td></tr></tbody></table></div>'+
 '<section id=ficha hidden>'+cabecalho+'<button onclick="mostrar()">Exibir filtros</button>'+
 '<div id=filtros hidden><span>Procedimento</span> <input id=proc></div>'+
 '<div id=pedidos></div><button id=control_54 onclick="executar()">Último resultado</button></section>'+
 '<article id=relatorio hidden>Imprimir laudo'+cabecalho+'Pedido: 640<br>'+cultura+'<button onclick="voltar()">Voltar</button></article>'+
 '<aside id=laudos hidden>Imprimir laudo'+cabecalho+'<select id=historico>'+labs.map(d=>'<option>'+d+'/01/2026</option>').join('')+'</select><div id=valores></div><button id=volta hidden onclick="restaurar()">Voltar</button></aside></main>'+
 '<script>window.eventos=[];const modo='+JSON.stringify(modo)+',amostras='+JSON.stringify(filtros)+',dados='+JSON.stringify(labs.map(laudo))+';'+
 'function entrar(){eventos.push("login");app.hidden=false}function erro(){eventos.push("homonimo")}'+
 'input_97.onkeydown=e=>{if(e.key==="Enter"&&input_97.value==="Pessoa Fictícia"){eventos.push("nome");lista.hidden=false;ficha.hidden=true}};'+
 'function selecionar(){eventos.push("paciente");lista.hidden=true;ficha.hidden=false;filtros.hidden=true;proc.value="";pedidos.innerHTML=""}'+
 'function mostrar(){eventos.push("filtros");filtros.hidden=false}'+
 'proc.onkeydown=e=>{if(e.key==="Enter"){eventos.push("procedimento="+proc.value);pedidos.innerHTML=proc.value==="CULT"?amostras:""}};'+
 'function abrirCultura(){eventos.push("cultura");ficha.hidden=true;relatorio.hidden=false}'+
 'function voltar(){relatorio.hidden=true;ficha.hidden=false;if(modo==="recriado"){filtros.remove();ficha.querySelector("button").remove()}}'+
 'function executar(){eventos.push("ultimo");mostrarDia(18)}'+
 'function mostrarDia(d){ficha.hidden=true;laudos.hidden=false;valores.innerHTML=dados[18-d];if(modo==="tabela"){eventos.push(d);historico.hidden=true;volta.hidden=false}}'+
 'function restaurar(){laudos.hidden=true;ficha.hidden=false;pedidos.innerHTML='+JSON.stringify(tabela)+'}'+
 'historico.onchange=()=>{eventos.push(historico.value);valores.innerHTML=dados[historico.selectedIndex]};</script>'
}
async function testar(){
 const {browser,page}=await abrirPortal('dgs.shiftcloud.com.br')
 try{
  let html
  await page.route('**/*',r=>r.request().url()===urlDiagnogest?r.fulfill({contentType:'text/html; charset=utf-8',body:html}):r.abort())
  for(const modo of ['normal','recriado','tabela']){
   html=simular(modo)
   const culturas=new BuscaCulturas(cnes)
   const filtro={culturas,cnes,falhas:new Set(),concluidos:new Set()}
   const ctx={falhas:new Set(),naFicha:async tela=>{
    await lerCulturasDaFicha(tela,paciente,()=>{},Date.now()+6500,filtro,culturas)
    return limparFiltroCulturas(filtro).catch(()=>false)
   }}
   const resultado=await lerDiagnogest(page,{usuario:'teste',senha:'exemplo'},paciente,cnes,()=>{},ctx)
   const eventos=await page.evaluate(()=>window.eventos)
   const lista=culturas.resultados()
   console.log(modo,eventos,lista.map(a=>a.situacao),resultado.blocos.map(b=>b.date),[...ctx.falhas,...filtro.falhas])
   assert.equal(eventos.filter(e=>e==='cultura').length,1)
   if(modo==='tabela')assert(!eventos.includes(13))
   assert(!eventos.includes('homonimo'))
   assert.equal(eventos.filter(e=>e==='login').length,1)
   assert(eventos.includes('procedimento=CULT'))
   assert.deepEqual(lista.map(a=>a.situacao).sort(),['Amostra pendente','Resultado liberado','Resultado pendente'])
   const final=lista.find(a=>a.estado==='Resultado disponível')
   assert.match(final.detalhe,/Agente fictício/)
   assert.match(final.sensibilidade,/Medicamento fictício/)
   assert.deepEqual(resultado.blocos.map(b=>b.date),labs.slice(0,5).map(d=>'2026-01-'+d))
   assert.equal(ctx.falhas.size+filtro.falhas.size,0)
  }
 }finally{await browser.close()}
}
testar().catch(e=>{console.error(e);process.exitCode=1})
