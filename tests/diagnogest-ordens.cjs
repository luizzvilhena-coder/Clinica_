const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {lerDiagnogest,lerCulturasDaFicha,limparFiltroCulturas,urlDiagnogest}=load('lib/diagnogest-server')
const {BuscaCulturas}=load('lib/culturas-diagnogest')
const {abrirPortal}=load('lib/mobilemed-server')
const p={nomeCompleto:'Pessoa Fictícia',dataNascimento:'1990-02-01',admissaoHospital:'2026-01-01'}
const cnes='2694778'
const cabecalho='<div>Paciente: Pessoa Fictícia Código: 1<br>Dt.Nascimento: 01/02/1990 Sexo: F</div>'
const campos=g=>'<div class="scrollHzProcedimento">'+g.map(l=>'<div class="estiloLinha">'+l.map(c=>'<span class="estiloCampo">'+c+'</span>').join(' ')+'</div>').join('')+'</div>'
const laudo=(d,v)=>campos([['CREATININA'],['Coleta:',d+'/01/2026 07:12'],['Liberação:','19/01/2026 14:05'],['Resultado:',v,'mg/dL']])
const cultura=campos([['HEMOCULTURA'],['Material:','Sangue'],['Amostra:','2'],['Coleta:','08/01/2026 08:30'],['Liberação:','12/01/2026 08:30'],['Microrganismo:','Agente fictício'],['Antibiograma'],['Medicamento fictício','S']])
const dia=n=>String(n).padStart(2,'0')
const ordens=[18,18,17,16,15,14,13,10,9,8].map((d,i)=>({
 codigo:'001-6000-'+(110+i),data:dia(d)+'/01/2026 - 06:14',laudo:i===9?cultura:laudo(dia(d),'0,8'+i),
 nomes:i===0?['Sódio','Ureia','Creatinina','Potássio']:i===7?['CULT secreção traqueal']:i===8?['HME1']:i===9?['HME2']:['Creatinina'],
 status:i===0?'Não pronto':i===7?'Amostra pendente':i===8?'Resultado pendente':'Pronto'
}))
// Nenhuma navegação sai do teste. A pesquisa CULT retorna cartões comuns,
// sem sigla de cultura no cartão e sem uma segunda pesquisa por código.
const html='<!doctype html><meta charset=utf-8><input id=control_42><input type=password id=control_45><button onclick="app.hidden=false">Entrar</button>'+
 '<main hidden id=app><div id=nomeUsuario>Guamá</div><input id=input_97 placeholder="Nome do paciente"><div id=lista hidden>'+
 '<table><thead><tr><th>Paciente</th><th>Nascimento</th></tr></thead><tbody><tr onclick="selecionar()"><td>Pessoa Fictícia</td><td>01/02/1990</td></tr></tbody></table></div>'+
 '<section id=ficha hidden>'+cabecalho+'<button onclick="eventos.push(-1)">Último resultado</button><h3>ORDENS DE SERVIÇO</h3>'+
 '<button onclick="filtros.hidden=false">Exibir filtros</button><div id=filtros hidden><label>Procedimento <input id=proc></label></div>'+
 '<nav id=cartoes></nav><h3>INFORMAÇÕES DA ORDEM DE SERVIÇO</h3><div id=destino></div><article id=painel></article></section></main>'+
 '<script>window.eventos=[];const ordens='+JSON.stringify(ordens)+',cab='+JSON.stringify(cabecalho)+';'+
 String.raw`
 let atual
 input_97.onkeydown=e=>{if(e.key==='Enter'&&input_97.value==='Pessoa Fictícia')lista.hidden=false}
 function selecionar(){lista.hidden=true;ficha.hidden=false;buscar(false)}
 proc.onkeydown=e=>{if(e.key==='Enter'){eventos.push(proc.value);setTimeout(()=>buscar(proc.value==='CULT'),130)}}
 function buscar(cult,mais=false){
  cartoes.innerHTML=ordens.map((o,i)=>(cult?(mais?i===9:i===7||i===8):i<7)?'<button onclick="mostrar('+i+')"><div>'+o.codigo+'</div><div>'+o.data+'</div><div>...</div></button>':'').join('')
  if(cult&&!mais)cartoes.innerHTML+='<button aria-label="Próximas ordens" onclick="buscar(true,true)">›</button>'
  mostrar(cult?(mais?9:7):0)
 }
 function mostrar(i){
  atual=i
  const o=ordens[i]
  destino.innerText='O.S.: '+o.codigo+' - '+o.data
  painel.innerHTML='<table><thead><tr><th></th><th>Procedimento</th><th>Data/hora entrega</th><th>Status</th><th>Material</th></tr></thead><tbody>'+
   o.nomes.map(nome=>'<tr><td><input type=checkbox></td><td>'+nome+'</td><td onclick="eventos.push(-2)">18/01/2026 - 18:00</td><td>'+o.status+'</td><td>Sangue</td></tr>').join('')+
   '</tbody></table><div role=button onclick="ler()">Visualizar resultados</div>'
 }
 function ler(){
  eventos.push(atual)
  if(!painel.querySelector('input:checked'))return
  if(atual===2&&window.falhar)return
  painel.innerHTML='<button onclick="mostrar(atual)">Visualizar procedimentos</button>Imprimir laudo'+cab+'O.S.: '+ordens[atual].codigo+ordens[atual].laudo
 }
 </script>`
async function testar(){
 const {browser,page}=await abrirPortal('dgs.shiftcloud.com.br')
 try{
  let falhar=true
  await page.route('**/*',r=>r.request().url()===urlDiagnogest?r.fulfill({contentType:'text/html; charset=utf-8',body:html+'<script>window.falhar='+falhar+'</script>'}):r.abort())
  const culturas=new BuscaCulturas(cnes)
  const filtro={culturas,cnes,falhas:new Set(),concluidos:new Set()}
  const ctx={falhas:new Set(),concluidos:new Set(),naFicha:async tela=>{
   await lerCulturasDaFicha(tela,p,()=>{},Date.now()+12000,filtro,culturas)
   return limparFiltroCulturas(filtro)
  }}
  const consultar=contexto=>lerDiagnogest(page,{usuario:'teste',senha:'exemplo'},p,cnes,()=>{},contexto)
  const r=await consultar(ctx)
  const eventos=await page.evaluate(()=>window.eventos)
  const avisos=[...ctx.andamentos?.values()||[]]
  const amostras=culturas.resultados()
  console.log('DGS simulado',eventos,[...ctx.falhas,...filtro.falhas],amostras.map(x=>x.situacao),r.blocos.map(x=>x.date))
  assert.deepEqual(eventos,['CULT',9,'',1,2,3,4,5])
  assert.deepEqual(amostras.map(a=>a.situacao).sort(),['Amostra pendente','Resultado liberado','Resultado pendente'])
  assert.match(amostras.find(x=>x.estado==='Resultado disponível').sensibilidade,/Medicamento fictício/)
  assert.equal(filtro.falhas.size,0)
  assert.equal(avisos.length,5)
  assert(avisos.every(x=>x.horaColeta==='06:14'&&x.pedido))
  assert.equal(avisos.filter(x=>x.situacaoPortal==='incompleto').length,1)
  assert.equal(avisos.filter(x=>x.situacaoPortal==='pendente').length,4)
  assert.deepEqual(r.blocos.map(x=>x.date),['2026-01-18','2026-01-16','2026-01-15','2026-01-14'])
  assert(r.blocos.every(x=>x.horaColeta==='07:12'))
  assert.equal(r.historicoParcial,true)
  falhar=false
  const retomada={falhas:new Set(),concluidos:new Set(),anteriores:ctx.concluidos}
  const final=await consultar(retomada)
  assert.deepEqual(await page.evaluate(()=>window.eventos),[2])
  assert.equal(retomada.retomados,4)
  assert.equal(final.blocos[0].date,'2026-01-17')
  assert.equal(final.historicoParcial,false)
  console.log('OK · CULT, horários de entrega repetidos, cinco dias, retomada por número da ordem')
 }finally{await browser.close()}
}
testar().catch(e=>{console.error(e);process.exitCode=1})
