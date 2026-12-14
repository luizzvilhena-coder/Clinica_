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
  for(const [campo,valor] of Object.entries({amilase:'67',calcio:'1,11',creat:'0,5',tfg:'>90,0',lipase:'66,27',magnesio:'2,02',potassio:'2,80',pcr:'61,66',ureia:'22'}))assert.equal(bio.values[campo],valor,campo)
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
 const b=ler(t,[alias],2026).blocos[0];assert.equal(b.values.calcio,'1,11');assert.equal(b.rotulos.calcio,'CA IÔNICO')
 assert.equal(ler(t,[{...alias,status:'sugerido'}],2026).blocos[0].values.calcio,undefined)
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
