const assert=require('node:assert/strict')
const React=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const load=require('./helpers/carregar-ts.cjs')()
const {ANTIMICROBIANOS,createLeito,chaveMedicamentoPrescricao:chave,prescricaoVisualAtual}=load('lib/uti')
const {identificarAtbRenal:id,opcoesRenais:op,calcularDosePesoP6:calc,faixaClcr,modalidades}=load('lib/ajuste-renal-atb-p6')
const {nomeAntibioticoCardP6:card,somenteNomeAntibioticoP6:exato}=load('lib/antibioticos-alias-p6')
const {sinonimosAntiP6,gruposAntiP6,apresentacoesAnfoP6:formas,catalogoAntiP6}=load('lib/catalogo-antimicrobianos-p6')
const {AjusteRenalAtbPopup}=load('components/uti/ajuste-renal-atb')
const {reconhecerLinhaEvolucaoP6:ler}=load('lib/leitor-topicos-evolucao')
const {chaveTopicoEvolucaoP6:topico}=load('lib/configuracao-evolucao-p6')
assert.equal(catalogoAntiP6.length,new Set(catalogoAntiP6).size)
for(const [entrada,nome] of [...sinonimosAntiP6,...ANTIMICROBIANOS.map(n=>[n,n])]){
 for(const f of [id,card,exato])assert.equal(f(entrada),nome,entrada)
 assert.equal(chave(entrada),chave(nome),entrada)
}
for(const nome of gruposAntiP6['Antifúngicos sistêmicos'])assert.ok(op(nome,'sem').length,nome)
for(const nome of catalogoAntiP6)for(const modo in modalidades){
 const opcoes=op(nome,modo)
 assert.equal(new Set(opcoes.map(o=>o.fonte.nome)).size,opcoes.length)
 for(const {fonte,regimes} of opcoes){
  assert.equal(new URL(fonte.url).protocol,'https:')
  assert.ok(regimes.length)
  for(const r of regimes)assert.ok(r.titulo&&(r.manutencao||r.faixas?.length||r.nota))
 }
}
const dados={...createLeito(),idade:'60',peso:'72',sexo:'Masculino',creat:'2'}
const html=(medicamento,extra={})=>renderToStaticMarkup(React.createElement(AjusteRenalAtbPopup,{medicamento,dados:{...dados,...extra},onClose(){}}))
assert.match(html('Anfotericina B'),/Selecione a apresentação/)
assert.doesNotMatch(html('Anfotericina B'),/mg\/kg/)
assert.match(html('Rendesivir',{peso:'39'}),/pelo menos 40 kg/)
assert.match(html('Foscarnet'),/Sem esquema/)
assert.doesNotMatch(html('Fluconazol',{idade:'16'}),/Cockcroft|mg|Selecione a fonte/)
assert.doesNotMatch(html(formas[2],{hdSim:true}),/mg\/kg|Peso de dosagem/)
for(const texto of ['Anfotericina B lipossomal desoxicolato','Vfend VO','Aciclovir creme','Valganciclovir solução oral','Fluconazol + Ganciclovir','Aciclovir comprimido','Posaconazol IV','Rendesivir VO','Fluconazol + outro']){
 assert.equal(id(texto),null,texto)
 assert.equal(id(card(texto)),null,texto)
}
const primeira=(n,i=0)=>op(n,'sem')[0].regimes[i]
assert.deepEqual(formas.map(n=>calc(primeira(n),'70',null).mg),[210,350,70])
assert.equal(calc(primeira(formas[0]),'72,5',null).mg,217.5)
for(const p of ['','-1','0','70kg','1e2','700'])assert.equal(calc(primeira(formas[1]),p,40),null)
assert.equal(new Set(formas.map(chave)).size,3)
const flu=primeira('Fluconazol')
assert.match(flu.inicio,/800 mg/)
assert.match(faixaClcr(flu,50)[1],/^200 mg/)
assert.match(faixaClcr(flu,50.01)[1],/^400 mg/)
assert.equal(faixaClcr(primeira('Nirmatrelvir/Ritonavir'),40),null)
assert.equal(calc(primeira('Voriconazol'),'70',49),null)
assert.equal(calc(primeira('Voriconazol'),'70',50).ataque,420)
assert.equal(calc(primeira('Ganciclovir',1),'72',20).mg,45)
assert.equal(calc(primeira('Ganciclovir'),'72',24),null)
assert.equal(calc(primeira('Aciclovir'),'72',null),null)
assert.equal(calc(primeira('Aciclovir',1),'72',40).mg,720)
for(const t of ['ATUAIS','PRÉVIOS']){
 const a='ANTIBIÓTICOS '+t,b='ANTIMICROBIANOS '+t
 assert.equal(topico(a),topico(b))
 for(const titulo of [a,b]){
  const resultado=ler(dados,titulo,'AmBisome (D1 15/12)','2026-12-17','UTI')
  assert.equal(resultado.estado?.[t==='ATUAIS'?'atbs':'atbsPrev'][0].nome,formas[0],titulo)
 }
}
const s={...dados,atbSim:true,atbs:formas.map(nome=>({nome,data:'2026-12-15'})),prescManual:['AmBisome 210 mg EV']}
const ordens=prescricaoVisualAtual(s).filter(i=>/anfotericina|ambisome/i.test(i.texto))
assert.equal(ordens.length,3)
console.log('OK · catálogo, aliases, importação antiga e atual, pesos, ClCr, formulações e prescrição')
