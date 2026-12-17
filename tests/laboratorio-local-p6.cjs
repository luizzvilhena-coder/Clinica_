const test=require('node:test'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {lerLaboratorioLocalP6:ler,pareceLaudoLaboratorialLocalP6:identificar}=load('lib/importacao-laboratorio-local-p6')
const {salvarLabGasoP6:salvar,labGasoSalvoP6}=load('lib/laboratorio-gasometria-p6')
const {chaveCadastroP6}=load('lib/dicionario-clinico-p6')
const {texto}=require('./fixtures/laudo-laboratorio-completo-local-p6.cjs')
test('laudo completo: todos os analitos, data da coleta, sem referências ou históricos',()=>{
 for(const original of [texto,texto.replace(/\n/g,'\r\n'),texto.replace(/ /g,'\u00a0')]){
  const {blocos,pendencias}=ler(original,[],2026)
  assert.deepEqual(pendencias,[]);assert.equal(blocos.length,1)
  const hemo=blocos[0],bio=blocos[0]
  assert.equal(hemo.values.hb,'7,6');assert.equal(hemo.values.leuco,'10.250');assert.equal(hemo.values.plaquetas,'383.000')
  assert.equal(hemo.values.neutrofilos,'75,3% (7.720)');assert.equal(hemo.values.linfocitos,'13,1% (1.340)')
  assert.equal(hemo.values.promielocitos,'0,0% (0)');assert.ok(!hemo.text.includes('% %'))
  assert.equal(bio.date,'2026-12-08');assert.equal(bio.horaColeta,'19:41')
  for(const [campo,valor] of Object.entries({amilase:'67',calcioIonico:'1,11',creat:'0,5',tfg:'>90,0',lipase:'66,27',magnesio:'2,02',potassio:'2,80',pcr:'61,66',ureia:'22'}))assert.equal(bio.values[campo],valor,campo)
  assert.deepEqual(bio.values.outrosExames,[{nome:'CT',valor:'86'},{nome:'HDL',valor:'11,0'},{nome:'LDL',valor:'43,24'},{nome:'TG',valor:'270'}])
  assert.equal(Object.keys(hemo.values).length,32);assert.equal((hemo.text.match(/HEMOGRAMA:/g)||[]).length,1);assert.equal((hemo.text.match(/BIOQUÍMICA:/g)||[]).length,1)
 }
})
test('nome seguido de resultado funciona para analitos fora do catálogo, sem exigir data',()=>{
 const nomes=['ALFA TESTE','DOSAGEM BETA','ANTÍGENO TESTE','ÍNDICE GAMA','ANALITO DELTA (A/B)']
 for(const metadata of ['', 'Material: Soro\nMétodo: Automatizado\nLiberação: 09/12/2026 01:55\n','Material: Soro Coleta: 08/12/2026 19:41\n']){
  const t=nomes.map((n,i)=>`${n}\n${metadata}Resultado: ${i===0?'0':i+',25'} U/L\nValores de referência: 100 a 200 U/L\nResultados anteriores: 01/12/2026 - 999`).join('\n')
  const {blocos,pendencias}=ler(t,[],2026);assert.deepEqual(pendencias,[])
  const extras=blocos.flatMap(b=>b.values.outrosExames||[])
  assert.deepEqual(extras,nomes.map((nome,i)=>({nome,valor:i===0?'0':i+',25'})))
  assert.ok(blocos.every(b=>b.date===(metadata.includes('Coleta')?'2026-12-08':'')))
  assert.ok(identificar(t))
 }
 const q=ler('EXAME QUALITATIVO\nResultado: Não reagente\nValores de referência: Reagente',[],2026)
 assert.deepEqual(q.blocos[0].values.outrosExames,[{nome:'EXAME QUALITATIVO',valor:'Não reagente'}])
})
test('coagulação: Resultado.: e índices mantêm sua coleta, sem virar faixas de referência',()=>{
 const {blocos}=ler(require('./fixtures/laudo-laboratorio-ia-p6.cjs').texto,[],2026)
 assert.equal(blocos.length,1)
 const bio=blocos[0]
 for(const [k,v] of Object.entries({tp:'11,2',tpAtividade:'113',inr:'0,94',ttpa:'29',ttpaRatio:'1,0',tgo:'68',tgp:'38',pcr:'66,78',ureia:'229'}))assert.equal(bio.values[k],v,k)
 assert.equal(bio.date,'2026-12-11');assert.equal(bio.horaColeta,'19:19')
})
test('dicionário confirmado associa só o nome; valores e referências continuam independentes',()=>{
 const alias={topico:'LABORATORIO',termo:chaveCadastroP6('ANALITO-LOCAL-ZX'),canonico:'Cálcio iônico',status:'confirmado'}
 const t='ANALITO-LOCAL-ZX\nMaterial: Soro Coleta: 08/12/2026 19:41\nResultado: 1,11 mEq/L\nValores de referência: 1,09 a 1,30'
 const b=ler(t,[alias],2026).blocos[0];assert.equal(b.values.calcioIonico,'1,11');assert.equal(b.rotulos.calcioIonico,'CA IÔNICO')
 assert.equal(ler(t,[{...alias,status:'sugerido'}],2026).blocos[0].values.calcioIonico,undefined)
})
test('tabelas identificam a coluna Resultado mesmo quando a referência vem antes dela',()=>{
 const t='Coleta: 08/12/2026 19:41\nExame | Referência | Resultado | Unidade\nHemoglobina | 12 a 17 | 7,6 | g/dL\nPlaquetas | 150.000 a 450.000 | 383.000 | /mm³\nAnalito novo | 0 a 5 | 42 | U/L'
 const {blocos}=ler(t,[],2026);assert.equal(blocos.length,1)
 assert.equal(blocos[0].values.hb,'7,6');assert.equal(blocos[0].values.plaquetas,'383.000')
 assert.deepEqual(blocos[0].values.outrosExames,[{nome:'ANALITO NOVO',valor:'42'}])
 assert.equal(blocos[0].date,'2026-12-08');assert.equal(blocos[0].horaColeta,'19:41')
 const novo=ler('Coleta: 08/12/2026\nALFA DOSAGEM\nResultado: 2 ng/mL',[],2026)
 assert.equal(novo.blocos[0].date,'2026-12-08')
})
test('coletas repetidas e gasometrias não se sobrescrevem ao salvar nem ao editar',()=>{
 const t=['06:00','18:00'].map((h,i)=>`CREATININA\nMaterial: Soro Coleta: 08/12/2026 ${h}\nResultado: ${i?'0,5':'0,7'} mg/dL`).join('\n')
 const {blocos}=ler(t,[],2026);assert.equal(blocos.length,2)
 const base={labHistory:[{id:'anterior',date:'2026-12-07',text:'CR 2,9',values:{creat:'2,9'}}]}
 let s=salvar(base,blocos);assert.equal(s.labHistory.length,3)
 const editado={...blocos[1],values:{creat:'0,6'},text:blocos[1].text.replace('0,5','0,6')}
 s=salvar(s,[editado]);assert.equal(s.labHistory.length,3);assert.ok(labGasoSalvoP6(s,editado));assert.equal(s.labHistory.find(b=>b.id==='anterior').values.creat,'2,9')
 const gas=ler(['06:00','18:00'].map(h=>`GASOMETRIA ARTERIAL\nMaterial: Sangue Coleta: 08/12/2026 ${h}\npH: 7,40\nPCO2: 40\nHCO3: 24`).join('\n'),[],2026)
 assert.equal(gas.blocos.length,2);assert.ok(gas.blocos.every(b=>b.gasometrias?.length===1))
})
test('hemograma e bioquímica formam um único registro ao salvar e editar',()=>{
 const {blocos}=ler(texto,[],2026);assert.equal(blocos.length,1)
 let s=salvar({labHistory:[]},blocos);assert.equal(s.labHistory.length,1)
 assert.equal(s.labHistory[0].values.hb,'7,6');assert.equal(s.labHistory[0].values.pcr,'61,66')
 const editado={...blocos[0],values:{...blocos[0].values,pcr:'60'},text:blocos[0].text.replace('61,66','60')}
 s=salvar(s,[editado]);assert.equal(s.labHistory.length,1);assert.equal(s.labHistory[0].values.pcr,'60');assert.equal(s.labHistory[0].values.hb,'7,6')
 const semData=ler('HEMOGRAMA\nHemoglobina: 7,6 g/dL\nCREATININA\nResultado: 0,5 mg/dL',[],2026)
 assert.equal(semData.blocos.length,1);assert.equal(semData.blocos[0].date,'');assert.equal(semData.blocos[0].values.creat,'0,5')
})
test('o agrupamento não atribui coleta ambígua nem apaga controles repetidos',()=>{
 const hemo='HEMOGRAMA\nHemoglobina: 7,6 g/dL\n'
 for(const [datas,horas] of [[['08/12/2026','09/12/2026'],['06:00','06:00']],[['08/12/2026','08/12/2026'],['06:00','18:00']]]){
  const t=hemo+`CREATININA\nMaterial: Soro Coleta: ${datas[0]} ${horas[0]}\nResultado: 0,5 mg/dL\nUREIA\nMaterial: Soro Coleta: ${datas[1]} ${horas[1]}\nResultado: 22 mg/dL`
  const {blocos}=ler(t,[],2026);assert.equal(blocos.length,3);assert.equal(blocos[0].date,'')
  assert.equal(blocos[1].values.creat,'0,5');assert.equal(blocos[2].values.ureia,'22')
 }
 const repetido=ler(hemo+hemo+'CREATININA\nResultado: 0,5 mg/dL',[],2026)
 assert.equal(repetido.blocos.length,3);assert.equal(repetido.blocos.filter(b=>b.values.hb==='7,6').length,2)
})
test('cliente lê sem rede, sem chave e aceita cancelamento',async()=>{
 const fetchAnterior=global.fetch;global.fetch=()=>{throw Error('Não deve consultar serviço externo')}
 try{
  const cliente=load('lib/laboratorio-ia-cliente-p6').lerLaboratorioComIAP6
  assert.equal((await cliente(texto)).blocos[0].values.pcr,'61,66')
  const c=new AbortController();c.abort();await assert.rejects(cliente(texto,c.signal),{name:'AbortError'})
 }finally{global.fetch=fetchAnterior}
})

test('uma coleta com HB, HT, LEU e creatinina em linha, em páginas ou em painéis separados',()=>{
 const {textoResumoLabGasoP6:formatar,lerBlocoLabGasoP6:editar}=load('lib/laboratorio-gasometria-p6')
 const coleta='Coleta: 14/12/2026 06:30'
 for(const fonte of [
  coleta+'\nHEMOGRAMA\nHB 8,3 / HT 25% / LEU 19.810 / CR 1,6',
  coleta+'\nHemoglobina: 8,3 Hematócrito: 25% Leucócitos: 19.810 Creatinina: 1,6',
  coleta+'\nHEMOGRAMA\nHB 8,3 HT 25% LEU 19.810\fBIOQUÍMICA: CR 1,6',
  '14/12/2026 06:30 HB 8,3 HT 25% LEU 19.810 CREATININA 1,6',
  '14/12/2026 (06:30): HEMOGRAMA: HB 8,3 / HT 25% / LEU 19.810 / BIOQUÍMICA: CREATININA 1,6',
  'HEMOGRAMA\nHemoglobina: 8,3\nHematócrito: 25%\nLeucócitos: 19.810\nCREATININA\nMaterial: Soro '+coleta+'\nResultado: 1,6 mg/dL\nResultados anteriores: 12/12/2026 - 2,4',
 ]){
  const {blocos}=ler(fonte,[],2026)
  assert.equal(blocos.length,1,fonte)
  const b=blocos[0]
  assert.equal(b.date,'2026-12-14');assert.equal(b.horaColeta,'06:30')
  assert.deepEqual(b.values,{hb:'8,3',ht:'25%',leuco:'19.810',creat:'1,6'})
  const resultado=formatar(b,true,'resultado')
  assert.equal(resultado,'HB 8,3 / HT 25% / LEUCO 19.810 / CR 1,6')
  const valores=editar(resultado.replace('1,6','1,7'),2026,true).values
  assert.deepEqual(valores,{...b.values,creat:'1,7'})
  const salvo=salvar({labHistory:[]},blocos)
  assert.equal(salvo.labHistory.length,1);assert.ok(labGasoSalvoP6(salvo,b))
 }
})
test('seções sem horário se juntam por data mesmo sem hemograma, sem misturar coletas distintas',()=>{
 const exames='Creatinina\nResultado: 1,6\nUreia\nResultado: 32\nSódio\nResultado: 140'
 const [b,...resto]=ler('Data da coleta: 14/12/2026\n'+exames,[],2026).blocos
 assert.equal(resto.length,0);assert.equal(b.date,'2026-12-14');assert.equal(b.horaColeta,'')
 assert.deepEqual(b.values,{creat:'1,6',ureia:'32',sodio:'140'})
 const dias=['13','14'].map(d=>'HEMOGRAMA\nColeta: '+d+'/12/2026\nHB: 8,3\nCREATININA\nColeta: '+d+'/12/2026\nResultado: 1,6').join('\n')
 assert.deepEqual(ler(dias,[],2026).blocos.map(b=>[b.date,b.values]),['13','14'].map(d=>['2026-12-'+d,{hb:'8,3',creat:'1,6'}]))
})
test('horários distintos só podem ser reunidos na revisão, sem substituir resultados',()=>{
 const {juntarColetaRevisadaP6:juntar}=load('lib/importacao-laboratorio-local-p6')
 const {blocos}=ler('Coleta: 14/12/2026 06:30\nHemoglobina: 8,3\nColeta: 14/12/2026 06:31\nCreatinina: 1,6',[],2026)
 assert.deepEqual(blocos.map(b=>b.horaColeta),['06:30','06:31'])
 const combinado=juntar(blocos)
 assert.equal(combinado.horaColeta,'');assert.deepEqual(combinado.values,{hb:'8,3',creat:'1,6'})
 assert.equal(juntar([blocos[0],{...blocos[1],date:'2026-12-13'}]),undefined)
 assert.equal(juntar([blocos[0],{...blocos[1],values:{hb:'9,1'}}]),undefined)
})

const bioquimica=[
 ['CREATININA','Calorimétrico','1,45 mg/dL','creat','CR','Creatinina'],
 ['MAGNÉSIO','Colorimétrico','1,9 mg/dL','magnesio','MG','Magnésio'],
 ['POTÁSSIO','Eletrodo seletivo','4,2 mEq/L','potassio','K','Potássio'],
 ['PROTEÍNA C REATIVA','Imunoturbidimetria','<5 mg/L','pcr','PCR','Proteína C reativa'],
 ['UREIA','Cinético UV','64 mg/dL','ureia','UR','Ureia'],
]
test('métodos separados pelo PDF não são exames nem roubam os cinco resultados',()=>{
 const {lerBlocoLabGasoP6:reler}=load('lib/laboratorio-gasometria-p6')
 const esperado={hb:'8,7',creat:'1,45',magnesio:'1,9',potassio:'4,2',pcr:'<5',ureia:'64'}
 for(const formato of ['MÉTODO:\nTÉCNICA\nResultado: VALOR','TÉCNICA\nResultado: VALOR','TÉCNICA\nVALOR','Método..:\fTÉCNICA\nResultado.....:\nVALOR','TÉCNICA Resultado: VALOR','Método: TÉCNICA\nResultado: VALOR']){
  const laudo='HEMOGRAMA\nHB: 8,7\n'+bioquimica.map(([nome,metodo,valor])=>[
   nome,'Material: Soro Coleta: 15/12/2026 06:20',formato.replace('TÉCNICA',metodo).replace('VALOR',valor),
   'Valores de referência: 100 a 200','Resultados anteriores: 11/12/2026 - 999',
  ].join('\n')).join('\n')
  const {blocos,pendencias}=ler(laudo,[],2026)
  assert.equal(blocos.length,1,formato)
  const [b]=blocos
  assert.deepEqual(b.values,esperado,formato)
  assert.equal(b.date,'2026-12-15');assert.equal(b.horaColeta,'06:20')
  assert.deepEqual(pendencias,[])
  assert.doesNotMatch(b.text,/m[ée]todo|c[ao]lorim|eletrodo|turbidim|cin[eé]tico|999/i)
  assert.deepEqual(reler(b.text,2026).values,esperado)
  assert.deepEqual(salvar({labHistory:[]},blocos).labHistory[0].values,esperado)
 }
 const solto='CR\nCOLORIMETRICO\nResultado: 1,45 mg/dL\nMG\nCALORIMETRICO\n1,9\nmg/dL\nK\nEletrodo íon seletivo\nResultado: 4,2\nPCR\nMétodo:\nTurbidimetria\nResultado: <5\nU\nUrease\nResultado: 64'
 assert.deepEqual(ler('Hemograma\nHB 8,7\n'+solto,[],2026).blocos[0].values,esperado)
 for(const metodo of ['ELETRODO SELETIVO','CALORIMÉTRICO','Colorimetria']){
  assert.throws(()=>ler(metodo+'\nResultado: 4,4 mg/dL',[],2026))
  assert.deepEqual(ler('HB 8,7\n'+metodo+'\nResultado: 4,4 mg/dL',[],2026).blocos[0].values,{hb:'8,7'})
 }
})

test('a revisão identifica o exame, aceita só o valor informado e não mistura horários',()=>{
 const {examesParaConferirP6:conferir,incluirResultadoRevisadoP6:incluir}=load('lib/importacao-laboratorio-local-p6')
 const React=require('react'),render=require('react-dom/server').renderToStaticMarkup
 const {ConferenciaLaboratorioP6}=load('components/uti/conferencia-laboratorio-p6')
 const laudo=bioquimica.map(([nome,metodo])=>[nome,'Material: Soro Coleta: 15/12/2026 06:20','Método:',metodo,'Resultado:','Valores de referência: 10 a 50','Resultados anteriores: 01/12/2026 - 999'].join('\n')).join('\n')
 const {blocos}=ler(laudo,[],2026)
 assert.equal(blocos.length,1)
 let [b]=blocos
 assert.deepEqual(b.values,{})
 assert.equal(salvar({labHistory:[]},blocos).labHistory.length,0)
 const html=render(React.createElement(ConferenciaLaboratorioP6,{bloco:b,onIncluir:()=>{}}))
 assert.equal(html.split('>Incluir na coleta<').length-1,5)
 assert.doesNotMatch(html,/999|10 a 50/)
 for(const [,,resultado,campo,sigla,nome] of bioquimica){
  assert.ok(html.includes('Resultado de '+nome+' ('+sigla+')'))
  for(const invalido of ['','1,2 a 3,4','15/12/2026','Colorimétrico','4,1 / K 9'])assert.equal(incluir(b,sigla,invalido),undefined)
  const valor=resultado.split(' ')[0]
  b=incluir(b,sigla,valor)
  assert.equal(b.values[campo],valor)
  assert.equal(incluir(b,sigla,'999'),undefined)
 }
 assert.equal(conferir(b).length,0)
 assert.equal(b.horaColeta,'06:20')
 assert.equal(b.id,blocos[0].id)
 assert.deepEqual(blocos[0].values,{})
 const salvo=salvar({labHistory:[]},[b]).labHistory[0]
 assert.equal(salvo.trechosRevisao,undefined)
 assert.deepEqual(salvo.values,{creat:'1,45',magnesio:'1,9',potassio:'4,2',pcr:'<5',ureia:'64'})
 const [a,tarde]=ler('POTÁSSIO\nMaterial: Soro Coleta: 15/12/2026 06:20\nMétodo:\nEletrodo seletivo\nResultado:\n4,2 mEq/L\nResultado:\n5,6 mEq/L\nPOTÁSSIO\nMaterial: Soro Coleta: 15/12/2026 19:00\nResultado: 4,7 mEq/L',[],2026).blocos
 assert.equal(a.values.potassio,undefined)
 assert.match(conferir(a)[0].trecho,/4,2.*5,6/)
 assert.doesNotMatch(conferir(a)[0].trecho,/4,7/)
 assert.equal(incluir(a,'K','4,2').values.potassio,'4,2')
 assert.equal(tarde.values.potassio,'4,7')
 assert.equal(conferir(tarde).length,0)
})

// Dados sintéticos com dois painéis sem horário e um com horário.
const paineisDaColeta=()=>[
 {id:'coag',date:'2026-04-10',text:'10/04/2026: COAGULOGRAMA: INR 1,05',values:{inr:'1,05'}},
 {id:'hemo',date:'2026-04-10',text:'10/04/2026: HEMOGRAMA: HB 12,1 / HT 35,8 / LEUCO 8.120 / PLAQ 242.000',values:{hb:'12,1',ht:'35,8',leuco:'8.120',plaquetas:'242.000'}},
 {id:'bio',date:'2026-04-10',horaColeta:'17:20',text:'10/04/2026 (17:20): BIOQUÍMICA: CR 1,1 / UR 26 / NA 141 / K 4,10',values:{creat:'1,1',ureia:'26',sodio:'141',potassio:'4,10'}}
]
const {linhasHistoricoLabP6:linhas,excluirLinhaLabP6:excluir}=load('lib/laboratorio-gasometria-p6')
const reabrir=s=>JSON.parse(JSON.stringify(s))
test('Laboratórios recentes exibe uma linha e uma exclusão para três painéis já salvos, sem regravar o histórico',()=>{
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server')
 const {Laboratorio}=load('components/uti/sections/laboratorio')
 const s={...load('lib/uti').createLeito(),labHistory:paineisDaColeta()}
 const html=renderToStaticMarkup(React.createElement(Laboratorio,{s,hoje:'2026-04-10',numero:1,parte:'separado',set:()=>{},update:()=>{}}))
 const tabela=html.match(/<tbody>(.*?)<\/tbody>/s)[1]
 assert.equal(tabela.match(/<tr\b/g).length,1)
 assert.equal(tabela.match(/Excluir/g).length,1)
 assert.ok(tabela.includes('10/04/2026 · 17:20'))
 for(const b of s.labHistory)for(const v of Object.values(b.values))assert.ok(tabela.includes('>'+v+'<'),v)
 assert.deepEqual(s.labHistory,paineisDaColeta())
})
test('a mesma coleta fica em um registro após colar, salvar tudo, salvar em etapas, reabrir e corrigir um painel',()=>{
 const paineis=paineisDaColeta()
 const esperado=Object.assign({},...paineis.map(b=>b.values))
 const {blocos}=ler(paineis.map(p=>p.text).join('\n'),[],2026)
 assert.equal(blocos.length,1)
 assert.equal(blocos[0].horaColeta,'17:20')
 assert.deepEqual(blocos[0].values,esperado)
 for(const lotes of [[paineis],paineis.map(p=>[p]),[...paineis].reverse().map(p=>[p])]){
  let s={labHistory:[]}
  for(const lote of lotes)s=reabrir(salvar(s,lote))
  assert.equal(s.labHistory.length,1)
  const [item]=s.labHistory
  assert.equal(item.horaColeta,'17:20')
  assert.equal(item.text.match(/10\/04\/2026/g).length,1)
  assert.deepEqual(item.values,esperado)
  for(const p of paineis)assert.ok(labGasoSalvoP6(s,p))
  const edicao={...paineis[0],values:{inr:'1,02'},text:'INR 1,02'}
  s=reabrir(salvar(s,[edicao]))
  assert.equal(s.labHistory.length,1)
  assert.deepEqual(s.labHistory[0].values,{...esperado,inr:'1,02'})
  assert.ok(labGasoSalvoP6(s,edicao))
  assert.ok(!labGasoSalvoP6(s,paineis[0]))
  assert.equal(s.labHistory[0].partesColeta.length,3)
 }
})
test('não atribui uma hora ambígua, não combina controles repetidos nem altera outras datas',()=>{
 const [coag,hemo,bio]=paineisDaColeta()
 const cedo={...hemo,horaColeta:'07:30'}
 const lotes=[coag,cedo,bio]
 assert.equal(linhas(lotes).length,3)
 assert.equal(salvar({},lotes).labHistory.length,3)
 assert.equal(linhas([hemo,{...hemo,id:'controle'}]).length,2)
 assert.equal(linhas([hemo,{...hemo,id:'controle',values:{hb:'10'}}]).length,2)
 assert.equal(linhas([hemo,{...bio,date:'2026-04-11'}]).length,2)
 const outro={...coag,date:'2026-04-11',id:'outro',text:'INR 1,05'}
 const s=salvar({labHistory:[hemo,bio]},[outro])
 assert.equal(s.labHistory.length,3)
 assert.equal(linhas(s.labHistory).length,2)
 const junto=salvar(s,[coag])
 assert.equal(junto.labHistory.length,2)
 assert.deepEqual(reabrir(junto).labHistory[1],outro)
})
test('exclusão só alcança a linha confirmada, inclusive nos históricos sem identificadores',()=>{
 const origens=paineisDaColeta().map(({id,...resto})=>resto)
 const outro={...origens[2],horaColeta:'10:00'}
 const salvo=[...reabrir(origens),outro]
 assert.deepEqual(excluir(salvo,origens),[outro])
 assert.equal(excluir(salvo,[{...origens[0],values:{inr:'1,1'}},origens[1]]),salvo)
 const s=salvar({},paineisDaColeta())
 const [linha]=linhas(s.labHistory)
 assert.deepEqual(excluir([...s.labHistory,outro],linha.origens),[outro])
})

test('revisão, salvamento e nova evolução mantêm os três painéis na mesma linha, inclusive no histórico antigo',()=>{
 const {gerarTextoEvolucaoResumo:gerar}=load('components/uti/evolucao-completa-resumo')
 const {textoResumoLabGasoP6:formatar,lerBlocoLabGasoP6:editar}=load('lib/laboratorio-gasometria-p6')
 const base=load('lib/uti').createLeito()
 const paineis=paineisDaColeta()
 const [b]=ler(paineis.map(p=>p.text).join('\n'),[],2026).blocos
 const revisao=formatar(b,true,'revisao')
 assert.match(revisao,/^HEMOGRAMA: HB .* • BIOQUÍMICA: CR .* • COAGULOGRAMA: INR /)
 assert.deepEqual(editar(revisao.replace('CR 1,1','CR 1,3'),2026,true).values,{...b.values,creat:'1,3'})
 const salvas=reabrir(paineis.reduce((s,p)=>salvar(s,[p]),base)).labHistory
 assert.equal(salvas.length,1)
 assert.equal(salvas[0].text,'10/04/2026 (17:20): '+revisao)
 const legado=salvas.map(p=>({...p,text:'10/04/2026 (17:20): 17:20'}))
 for(const labHistory of [paineis,[b],salvas,legado]){
  const linhas=gerar({...base,labHistory},b.date,'UTI','',false).split('# LABORATÓRIOS\n')[1].split('\n\n')[0]
  assert.equal(linhas,'- (10/04/2026 · 17:20): '+revisao)
  const reimportado=ler(linhas,[],2026).blocos
  assert.equal(reimportado.length,1)
  assert.equal(reimportado[0].horaColeta,'17:20')
  assert.deepEqual(reimportado[0].values,b.values)
 }
})
test('um valor idêntico repetido entre painéis complementares não separa o restante nem apaga controles',()=>{
 const [coag,hemo,bio]=paineisDaColeta()
 const parcial={...hemo,text:hemo.text+' / BIOQUÍMICA: CR 1,1',values:{...hemo.values,creat:'1,1'}}
 const paineis=[parcial,bio,coag]
 const salvos=salvar({},paineis)
 assert.equal(salvos.labHistory.length,1)
 assert.equal(salvos.labHistory[0].text.match(/CR 1,1/g).length,1)
 assert.ok(paineis.every(p=>labGasoSalvoP6(salvos,p)))
 assert.equal(ler(paineis.map(p=>p.text).join('\n'),[],2026).blocos.length,1)
 const divergente={...parcial,values:{...parcial.values,creat:'2,0'}}
 assert.equal(salvar({},[divergente,bio]).labHistory.length,2)
 assert.equal(linhas([parcial,{...bio,horaColeta:'06:10'},{...coag,horaColeta:'17:20'}]).length,3)
})
test('o limite das duas últimas coletas da evolução é aplicado depois de reunir os painéis',()=>{
 const {montarEvolucaoP6}=load('components/uti/documentos-evolucao-p6')
 const [coag,hemo,bio]=paineisDaColeta()
 const anterior={...hemo,date:'2026-04-09',text:'HB 10',values:{hb:'10'}}
 const outra={...hemo,date:'2026-04-08',text:'HB 9',values:{hb:'9'}}
 const s={...load('lib/uti').createLeito(),labHistory:[coag,hemo,bio,anterior,outra]}
 const resultado=montarEvolucaoP6(s,'2026-04-10','UTI','').find(t=>t.heading==='LABORATÓRIO:').lines
 assert.equal(resultado.length,2)
 assert.match(resultado[0],/HB 12,1 .*CR 1,1 .*INR 1,05/)
 assert.match(resultado[1],/09\/04\/2026.*HB 10/)
})
