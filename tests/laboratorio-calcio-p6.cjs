const test=require('node:test'),assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {lerLaboratorioLocalP6:ler}=load('lib/importacao-laboratorio-local-p6')
const {validarExtracaoLaboratorioIAP6:validar}=load('lib/importacao-laboratorio-ia-p6')
const {parseLabText}=load('lib/lab-history')
const {salvarLabGasoP6,lerBlocoLabGasoP6,textoResumoLabGasoP6}=load('lib/laboratorio-gasometria-p6')
const coleta='Coleta: 17/12/2026 10:30'
test('aceita grafias coladas, invertidas, abreviadas, por extenso e com carga elétrica',()=>{
 for(const nome of ['Caí','Cai\u0301','Ca I','Ca(i)','CaI','Ca Ion','Ion Ca','iCa','Ca-ion','CAION','Ca iônico','cálcio ionizado','cálcio livre','Ca++','Ca2+','Ca²⁺','Ca+2','cCa2+','iCa++','ionized calcium','Free calcium','CAI (mmol/L)']){
  const {blocos}=ler(nome+': 1,11',[],2026)
  assert.deepEqual(blocos.map(b=>b.values),[{calcioIonico:'1,11'}],nome)
 }
 for(const nome of ['Ca','Cálcio','CaT','Ca total','Ca tot','Calcium','Total calcium','Cálcio (Ca)']){
  assert.deepEqual(ler(nome+' 8,5',[],2026).blocos.map(b=>b.values),[{calcio:'8,5'}],nome)
 }
})
test('mantém os cálcios separados em uma só linha na edição e no histórico',()=>{
 const {blocos}=ler(coleta+'\nHB 11,2\nCaI 1,11\nCa total 8,2\nCa corrigido pela albumina 8,9',[],2026)
 const valores={hb:'11,2',calcioIonico:'1,11',calcio:'8,2',calcioCorrigido:'8,9'}
 assert.deepEqual(blocos.map(b=>b.values),[valores])
 const salvo=salvarLabGasoP6(load('lib/uti').createLeito(),blocos)
 assert.equal(salvo.labHistory.length,1)
 assert.deepEqual(salvo.labHistory[0].values,valores)
 assert.deepEqual(lerBlocoLabGasoP6(textoResumoLabGasoP6(blocos[0],true),2026).values,valores)
})
test('pH do rótulo não vira uma medição e o cálcio iônico medido é preservado',()=>{
 for(const nome of ['cCa2+(7.4)','Ca++ (pH 7,40)','CaI (pH 7,4)']){
  const [b]=ler(coleta+'\n'+nome+' 1,22 / Ca++ 1,16',[],2026).blocos
  const valores={calcioIonicoPh74:'1,22',calcioIonico:'1,16'}
  assert.deepEqual(b.values,valores)
  assert.deepEqual(lerBlocoLabGasoP6(textoResumoLabGasoP6(b,true),2026).values,valores)
 }
})
test('não interpreta marcador tumoral, cálcio urinário, produto ou intervalo como cálcio sanguíneo',()=>{
 for(const entrada of ['CA 125: 30','CA 19-9 45','CA 15-3 23','Cálcio urinário: 800','Gluconato de cálcio 10%','Cálcio iônico\nValores de referência: 1,1 a 1,3']){
  assert.deepEqual(Object.keys(parseLabText(entrada)).filter(k=>k.startsWith('calcio')),[],entrada)
 }
})
test('na extração assistida o nome original diferencia resultados com a mesma chave',()=>{
 const exames=[{nome:'Ca total',valor:'8,5',campo:'calcio',evidencia:'Ca total: 8,5'},{nome:'Ion Ca',valor:'1,18',campo:'calcio',evidencia:'Ion Ca: 1,18'}]
 const {blocos}=validar({coletas:[{evidenciaColeta:coleta,exames}]},[coleta,...exames.map(x=>x.evidencia)].join('\n'))
 assert.deepEqual(blocos.map(b=>b.values),[{calcio:'8,5',calcioIonico:'1,18'}])
})
test('gasometria corrida e pontilhada preservam pH real e os dois cálcios',()=>{
 for(const texto of [
  'Gasometria arterial: pH 7,31 / pCO2 38 / cCa2+(7.4) 1,15 / iCa 1,12',
  'Gasometria arterial: cCa2+(7.4) 1,15 / iCa 1,12 / pCO2 38 / pH 7,31',
  'Gasometria arterial\n'+coleta+'\nPH........ 7,31\nPCO2........ 38\ncCa2+(7.4)........ 1,15\nCa++........ 1,12'
 ]){
  const {blocos}=ler(texto,[],2026)
  assert.equal(blocos.length,1)
  assert.deepEqual(blocos[0].values,{calcioIonicoPh74:'1,15',calcioIonico:'1,12'})
  assert.equal(blocos[0].gasometrias[0].valores.ph,'7,31')
  assert.equal(blocos[0].gasometrias[0].valores.pco2,'38')
 }
})
