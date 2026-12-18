const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {conferirLinha,lerMobilemed,abrirPortal,origem}=load('lib/mobilemed-server')
const {incorporarEstudos,identidadePortal,extrairConclusao,unidadePlantao,pacienteValido}=load('lib/portal-imagem')
const {selar,abrir}=load('lib/sessao-portal-server')
const p={nomeCompleto:'Paciente Fictício',dataNascimento:'1990-01-01',admissaoHospital:'2026-01-01',prontuario:'teste'}
const l={nome:'PACIENTE FICTICIO',nascimento:'Nascimento: 01/01/1990',unidade:'HPSM Guamá Humberto Maradei',data:'05/01/26 14:33',tipo:'TC Exemplo'}
const guama='2694778',pinotti='2337339',hoje='2026-01-06'
assert.equal(unidadePlantao('HPSM DR HUMBERTO MARADEI PEREIRA'),guama)
assert.equal(unidadePlantao('HOSPITAL PRONTO SOCORRO MUNICIPAL MARIO PINOTTI'),pinotti)
assert.equal(unidadePlantao('outro'),undefined)
assert(pacienteValido(p))
assert(!pacienteValido({...p,dataNascimento:''}))
assert.equal(conferirLinha(l,p,pinotti,hoje),null)
for(const patch of [{nascimento:'Nascimento: 01/02/1990'},{nome:'Paciente Ficticio Filho'},{data:'32/01/26 05:15'},{data:'31/12/25 09:00'},{data:'07/01/26 08:11'}])assert.equal(conferirLinha({...l,...patch},p,guama,hoje),null)
assert.equal(extrairConclusao('Achados\nImpressão diagnóstica:\nLinha um\nLinha dois\nAssinado por teste'),'Linha um\nLinha dois')
assert.equal(extrairConclusao('Rascunho\nConclusão: texto'), '')
assert.equal(extrairConclusao('Sem título de conclusão'),'')
assert.equal(extrairConclusao('Conclusão: A\nConclusão: B'),'')
const estudo={...conferirLinha(l,p,guama,hoje),estado:'liberado',conclusao:'Exemplo'}
assert.equal(estudo.data,'2026-01-05')
const chave=identidadePortal(p)
const inicial=incorporarEstudos(p,chave,[estudo,estudo])
assert.equal(inicial.examesImagem.length,1)
assert.equal(incorporarEstudos(inicial,chave,[{...estudo,conclusao:'Outro'}]),inicial)
assert.equal(incorporarEstudos(p,chave,[{...estudo,estado:'pendente'}]),p)
assert.equal(incorporarEstudos({...p,nomeCompleto:'Outra Pessoa'},chave,[estudo]).examesImagem,undefined)
assert.equal(incorporarEstudos({...p,imagensIgnoradas:[estudo.id]},chave,[estudo]).examesImagem,undefined)
process.env.CLINICA_SESSION_SECRET=require('node:crypto').randomBytes(32).toString('hex')
const cred={usuario:'teste@example.invalid',senha:require('node:crypto').randomUUID()}
const dado=selar(cred,guama+'-profissional')
assert(!dado.includes(cred.senha))
assert.deepEqual(abrir(dado,guama+'-profissional'),cred)
assert.equal(abrir(dado,pinotti+'-profissional'),null)
assert.equal(abrir(dado,guama+'-outro'),null)
assert.equal(abrir('X0'+dado.slice(3),guama+'-profissional'),null)
async function simular(cnes){
 const {browser,page}=await abrirPortal('laudos.mobilemed.com.br')
 try{
  const unidade=cnes===guama?l.unidade:'HPSM14 Mario Pinotti'
  const dia=new Date().toLocaleDateString('pt-BR',{timeZone:'America/Belem'})
  const linha=(hora,classe,nasc=l.nascimento)=>'<tr>'+(cnes===guama?'<td>0</td>':'')+'<td title="'+nasc+'">Idade</td><td title="'+l.nome+'">Nome</td><td title="TC Teste">TC</td><td title="'+dia+' '+hora+'">Hoje</td><td><img class="img-circle" title="'+unidade+'"></td><td><span class="colors-prioridade '+(classe?'pendente':'assinado')+'">'+(classe?'Aguardando laudo':'Assinado')+'</span></td><td class="td-acoes"><a style="display:none" title="Pré visualizar impressão do laudo"><i class="fa fa-file-word-o"></i></a><button class="md-fab" onclick="document.querySelector(\\x27.modal\\x27).hidden=false"><i class="fa fa-file-word-o">W</i></button></td></tr>'
  const html='<input type=email><button>PROXIMO</button><input type=password><button>ENTRAR</button><input type=radio id="30d"><input id=nomePaciente><button><i class=fa-search>Pesquisar</i></button><table>'+linha('10:02','')+linha('11:22','ng-hide')+linha('09:50','','Nascimento: 02/01/1990')+'</table><div class=modal hidden>Paciente: PACIENTE FICTICIO<br>Conclusão: Laudo simulado<br>Assinado por teste<button class=close onclick="this.parentNode.hidden=true">Fechar</button></div>'
  await page.route('**/*',route=>route.request().url()===origem+'/login'?route.fulfill({contentType:'text/html; charset=utf-8',body:html.replaceAll('\\x27',"'")}):route.abort())
  const r=await lerMobilemed(page,cred,{...p,admissaoHospital:''},cnes)
  assert.equal(r.estudos.length,2)
  assert.equal(r.estudos[0].conclusao,'Laudo simulado')
  assert.equal(r.estudos[1].estado,'pendente')
  assert(r.homonimo)
 }finally{await browser.close()}
}
Promise.resolve().then(()=>simular(guama)).then(()=>simular(pinotti)).then(()=>console.log('OK · duas unidades simuladas, homônimo, conclusão, pendência, troca de leito, duplicação e sessão cifrada.')).catch(e=>{console.error(e);process.exitCode=1})
