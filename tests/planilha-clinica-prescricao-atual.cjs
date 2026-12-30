const assert=require('node:assert/strict')
const {test}=require('node:test')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito,prescricaoVisualAtual,removerItemPrescricao}=load('lib/uti')
const {itemPrescricaoSOS}=load('lib/prescricao-padrao')
const {lerFontePlanilha,complementarPacientePlanilha,planejarSincronizacaoPlanilha}=load('lib/planilha-clinica')
const {historicoPrescricaoDaDataP6}=load('lib/historico-prescricao-p6')
const {itensHistoricoPrescricaoPlanilha}=load('lib/planilha-clinica-prescricao')
const {avisoDataPrescricao}=load('lib/sincronizar-prescricao-planilha')
const fonte=(campos,data='10/12/26')=>{
 const grade=Array.from({length:10},()=>[])
 Object.assign(grade[8],{3:'DN',7:'PEP',117:'T E X T O',129:'DATA'})
 Object.assign(grade[9],{1:'UTI 1',2:'TESTE DE SINCRONIZAÇÃO',3:'01/01/1970',14:data,15:'TESTE',...campos})
 return lerFontePlanilha(grade)[0]
}
const importar=(s,p)=>complementarPacientePlanilha(s||createLeito(),p,'2026-12-14T09:00:00Z',!s).dados
const ativos=s=>prescricaoVisualAtual(s).map(x=>x.texto)
const anterior='CEFTRIAXONA 1G EV 12/12H',atual='CEFTRIAXONA 2G EV 24/24H'
const antigo=fonte({21:anterior,28:'OMEPRAZOL 40 MG EV',53:'DIPIRONA 500 MG SE DOR',63:'CABECEIRA 30°'})
const novo=fonte({22:atual,53:'DIPIRONA 1G SE DOR',63:'CABECEIRA 45°'},'11/12/26')

test('atualiza a prescrição atual, retira somente itens importados e mantém o histórico por data',()=>{
 const s=importar(null,antigo)
 const copia=structuredClone(s)
 const n=importar(s,novo)
 assert.deepEqual(s,copia)
 assert.deepEqual(ativos(n),[atual,'DIPIRONA 1G SE DOR','CUIDADO: CABECEIRA 45°'])
 assert.ok(itemPrescricaoSOS(prescricaoVisualAtual(n)[1],n))
 assert.equal(n.prescricaoDataAtualP6,'2026-12-11')
 assert.equal(n.prescricaoHistorico.length,2)
 assert.deepEqual(n.prescricaoHistorico[1],s.prescricaoHistorico[0])
 assert.equal(n.lamgTxt,'')
 assert.equal(complementarPacientePlanilha(n,novo).alterado,false)
})

test('corrige o acúmulo da versão 5 sem mudar o hash e sem repor campos apagados',()=>{
 const a=importar(null,antigo)
 const atualFonte=fonte({22:atual,30:'ORDEM JÁ REMOVIDA NO P6',109:'HISTÓRIA DA PLANILHA'},'11/12/26')
 const b=importar(null,atualFonte)
 const legada={...a,hdaP6:'',condutas:['EDIÇÃO LOCAL'],prescricaoHistorico:[...a.prescricaoHistorico,...b.prescricaoHistorico],
  planilhaClinicaP6:{...b.planilhaClinicaP6,versaoMapeamento:5,divergencias:['Prescrição · Ceftriaxona','hdaP6'],
   registros:[...a.planilhaClinicaP6.registros,...b.planilhaClinicaP6.registros]}}
 delete legada.prescricaoDataAtualP6
 delete legada.planilhaClinicaP6.prescricao
 const leito={setor:'UTI',numero:1,versao:3,dados:legada}
 const plano=planejarSincronizacaoPlanilha([atualFonte],[leito])
 assert.equal(plano.operacoes.length,1)
 const n=plano.operacoes[0].dados
 assert.deepEqual(ativos(n),[atual])
 assert.deepEqual(n.prescricaoHistorico,legada.prescricaoHistorico)
 assert.deepEqual(n.condutas,legada.condutas)
 assert.equal(n.hdaP6,'')
 assert.ok(n.planilhaClinicaP6.divergencias.includes('hdaP6'))
 assert.equal(planejarSincronizacaoPlanilha([atualFonte],[{...leito,dados:n}]).operacoes.length,0)
})

test('preserva aprazamento, dose, marcação e exclusão manuais, inclusive ao mudar a data',()=>{
 let s=importar(null,antigo)
 s=removerItemPrescricao(s,prescricaoVisualAtual(s).find(x=>x.texto.includes('DIPIRONA')))
 s.prescManualDetalhes={'0':{aprazamento:'MANUAL'}}
 s.prescManual.splice(-1,0,'ORDEM LOCAL')
 const i=s.prescManual.indexOf('ORDEM LOCAL')
 s.prescManualMarcadores={[i]:{acm:true}}
 s.prescManualDetalhes[i]={via:'LOCAL'}
 const n=importar(s,novo)
 assert.deepEqual(ativos(n),[anterior,'ORDEM LOCAL','CUIDADO: CABECEIRA 45°'])
 assert.deepEqual(n.prescManualDetalhes,{'0':{aprazamento:'MANUAL'},'1':{via:'LOCAL'}})
 assert.deepEqual(n.prescManualMarcadores,{'1':{acm:true}})
 const deNovo=importar(n,fonte({22:atual,53:'DIPIRONA 1G SE DOR',63:'CABECEIRA 45°'},'12/12/26'))
 assert.deepEqual(ativos(deNovo),ativos(n))
 const edicao=importar(null,antigo)
 edicao.prescManual[0]='CEFTRIAXONA COM AJUSTE LOCAL'
 assert.deepEqual(ativos(importar(edicao,novo)).filter(t=>t.includes('CEFTRIAXONA')),['CEFTRIAXONA COM AJUSTE LOCAL'])
})

test('uma retificação na mesma data vira a versão consultada, sem duplicar nem perder a original',()=>{
 const a=importar(null,antigo)
 const retificada=fonte({21:atual})
 const b=importar(a,retificada)
 assert.deepEqual(ativos(b),[atual])
 assert.equal(b.prescricaoHistorico.length,2)
 assert.deepEqual(historicoPrescricaoDaDataP6(b,'2026-12-10').prescricoes[0].itens,[atual])
 assert.deepEqual(b.prescricaoHistorico[1].itens,itensHistoricoPrescricaoPlanilha(antigo.celulas))
 const repete=importar(b,fonte({21:atual,109:'NOVA HDA'}))
 assert.deepEqual(repete.prescricaoHistorico,b.prescricaoHistorico)
 assert.deepEqual(repete.prescManual,b.prescManual)
})

test('não substitui a lista por fonte vazia, inválida ou mais antiga, nem invade rascunhos e registros locais',()=>{
 const s=importar(null,novo)
 for(const p of [antigo,fonte({},'12/12/26'),fonte({21:'#REF!'},'12/12/26'),fonte({21:anterior},'31/11/26')]){
  const n=importar(s,p)
  assert.deepEqual(ativos(n),ativos(s))
  assert.equal(n.prescricaoDataAtualP6,s.prescricaoDataAtualP6)
  assert.deepEqual(n.prescricaoHistorico,s.prescricaoHistorico)
 }
 const local={id:'local',itens:['ORDEM LOCAL'],data:'2026-12-11',snapshot:{prescManual:['ORDEM LOCAL']}}
 for(const patch of [{prescricaoRascunhoP6:local},{prescricaoHistorico:[local]},{prescEscolhas:{'0-1':'ambos'}}]){
  const a={...importar(null,antigo),...patch}
  const n=importar(a,novo)
  assert.deepEqual(ativos(n),ativos(a))
  assert.deepEqual(n.prescricaoRascunhoP6,a.prescricaoRascunhoP6)
  if(patch.prescricaoHistorico)assert.ok(n.prescricaoHistorico.some(x=>x.id==='local'))
 }
})

test('atualiza espelhos da fonte, sem apagar ajustes locais de dieta nem criar duplicatas',()=>{
 const a=importar(null,fonte({16:'DIETA ENTERAL 35 ML/H',18:'AGUA FILTRA 250 ML 6/6H VIA SNG',27:'ENOXAPARINA 40 MG SC/DIA'}))
 const p=fonte({16:'DIETA ENTERAL 30 ML/H',18:'AGUA FILTRA 200 ML 6/6H VIA SNG',27:'ENOXAPARINA 60 MG SC/DIA'})
 const b=importar(a,p)
 assert.equal(b.dietaVazao,'30')
 assert.equal(b.hidroDoseMl,'200')
 assert.equal(b.tevTxt,p.celulas[27])
 assert.equal(ativos(b).length,3)
 const c=importar(b,fonte({16:'DIETA ZERO'}))
 assert.deepEqual(ativos(c),['DIETA ZERO'])
 assert.ok(!c.hidroDoseMl&&!c.tevTxt&&!c.dietaVazao)
 const manual=importar({...a,dietaVazao:'38'},p)
 assert.equal(manual.dietaVazao,'38')
 assert.equal(ativos(manual).filter(x=>/^DIETA/.test(x)).length,1)
})

test('uma data que passou a ser válida libera a prescrição mesmo sem mudança na linha',()=>{
 const s=importar(null,antigo)
 s.planilhaClinicaP6.hash=novo.hash
 s.planilhaClinicaP6.divergencias=[avisoDataPrescricao]
 s.hdaP6='EDIÇÃO LOCAL'
 const n=importar(s,novo)
 assert.equal(n.prescricaoDataAtualP6,'2026-12-11')
 assert.ok(ativos(n).includes(atual))
 assert.equal(n.hdaP6,'EDIÇÃO LOCAL')
 assert.equal(complementarPacientePlanilha(n,novo).alterado,false)
})

test('um campo sem resposta admite novas ordens, uma negativa confirmada e o STOP prevalecem',()=>{
 const a=importar(null,fonte({63:'CUIDADO A'}))
 const p=fonte({21:atual,31:'CETAMINA 50MG EV',40:'NORADRENALINA EV'})
 assert.equal(ativos(importar(a,p)).length,3)
 assert.deepEqual(ativos(importar({...a,confirmacoes:{atb:true,dva:true},sedoStop:true},p)),[])
})

test('ao sair da planilha o antibiótico não volta como nome avulso e pode ser prescrito de novo',()=>{
 const campos={96:'CEFTRIAXONA',97:'01/12/26',63:'CUIDADO A'}
 const a=importar(null,fonte({...campos,21:anterior}))
 const b=importar(a,fonte(campos,'11/12/26'))
 assert.deepEqual(ativos(b),['CUIDADO: CUIDADO A'])
 assert.deepEqual(b.atbs,a.atbs)
 const c=importar(b,fonte({...campos,21:atual},'12/12/26'))
 assert.deepEqual(ativos(c),[atual,'CUIDADO: CUIDADO A'])
})
