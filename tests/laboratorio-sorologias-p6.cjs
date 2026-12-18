const test=require('node:test')
const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {lerLaboratorioLocalP6:ler}=load('lib/importacao-laboratorio-local-p6')
const {lerLaboratorioComIAP6:importar}=load('lib/laboratorio-ia-cliente-p6')
const {salvarLabGasoP6,labGasoSalvoP6,lerBlocoLabGasoP6,textoResumoLabGasoP6}=load('lib/laboratorio-gasometria-p6')
const {createLeito}=load('lib/uti')
const valores=texto=>ler(texto,[],2026).blocos.flatMap(b=>b.values.outrosExames||[])
const laudo=(nome,resultado)=>[nome,'Material: Soro Coleta: 17/12/2026 07:00','Método: Imunocromatografia','Resultado.....: '+resultado,'Valor de referência: Amostra não reagente'].join('\n')

test('sorologia HIV com amostra, laudo em linhas separadas e texto de PDF',()=>{
 for(const texto of [
  'HIV\nResultado: Amostra não reagente',
  'Anti-HIV 1 e 2\nResultado: A amostra não reagente para HIV',
  'HIV 1 e 2 (anticorpos)\nResultado: Amostra não reagente',
  'HIV 1 e 2\nResultado\nNão reagente',
  'HIV 1/2\nResultado:\nAMOSTRA NÃO REAGENTE PARA HIV',
  'HIV 1 e 2\nResultado\nAmostra não\nreagente',
  'HIV\nAmostra NÃO-REAGENTE',
  'HIV 1 e 2: Amostra não reagente',
  'HIV\nAmostra: Soro\nResultado: Amostra não reagente',
  'Resultado: Amostra não reagente para HIV',
  'HIV\nResultado: Não reagente',
  'HIV 1 e 2\nÍndice: 0,14\nResultado: Amostra não reagente',
  laudo('Anti HIV 1/2','AMOSTRA NÃO REAGENTE PARA HIV').replace(/ /g,'\u00a0').replace(/\n/g,'\r\n')
 ]){
  const {blocos,pendencias}=ler(texto,[],2026)
  assert.deepEqual(pendencias,[],texto)
  assert.equal(blocos.length,1,texto)
  assert.equal(blocos[0].values.outrosExames?.length,1,texto)
  assert.match(blocos[0].values.outrosExames[0].valor,/^não reagente$/i,texto)
  assert.match(blocos[0].text,/HIV não reagente/i,texto)
 }
})

test('ignora referências, históricos e identificação do material',()=>{
 for(const nome of ['HIV 1 e 2','HBsAg','Anti-HCV','VDRL']){
  for(const declaracao of ['Valor de referência: Amostra não reagente','Valores de referência:\nAmostra reagente','Resultados anteriores: Amostra reagente','Amostra: Soro','Resultado:\nValor de referência: Amostra não reagente']){
   let resultado
   try{resultado=ler(nome+'\n'+declaracao,[],2026)}catch(e){assert.match(e.message,/Nenhum resultado/);continue}
   assert.ok(resultado.blocos.every(b=>!Object.keys(b.values).length),nome+' '+declaracao)
  }
 }
 assert.deepEqual(valores('HIV 1 e 2\nValor de referência: Amostra não reagente\nResultado: Amostra reagente'),[{nome:'HIV',valor:'reagente'}])
 assert.deepEqual(valores('HIV\nResultado: Amostra reagente\nResultados anteriores:\nAmostra não reagente'),[{nome:'HIV',valor:'reagente'}])
 assert.deepEqual(valores('HIV\nResultado: Amostra não reagente\nResultado: Amostra reagente'),[])
})

test('usa a coluna de resultado e preserva o título da sorologia',()=>{
 const texto='Exame | Referência | Resultado\nAnti-HIV 1/2 | Amostra Reagente | Amostra não reagente\nHBsAg | Amostra não reagente | Amostra reagente\nVDRL | Não reagente | Amostra reagente 1:8'
 assert.deepEqual(valores(texto),[{nome:'HIV',valor:'não reagente'},{nome:'HBSAG',valor:'reagente'},{nome:'VDRL',valor:'reagente (1:8)'}])
})

test('importação, conferência e gravação da coleta mantêm cada resultado',async()=>{
 const texto=[laudo('HIV 1/2 - Teste Rápido','AMOSTRA NÃO REAGENTE PARA HIV'),laudo('HBsAg','Amostra reagente'),laudo('Anti-HCV','Amostra não reagente'),laudo('VDRL','Amostra indeterminada')].join('\n')
 const {blocos,pendencias}=await importar(texto)
 assert.deepEqual(pendencias,[])
 assert.equal(blocos.length,1)
 const [b]=blocos
 assert.equal(b.date,'2026-12-17')
 assert.equal(b.horaColeta,'07:00')
 assert.deepEqual(b.values.outrosExames.map(x=>x.valor),['NÃO REAGENTE','reagente','não reagente','indeterminada'])
 const revisao=textoResumoLabGasoP6(b,true,'revisao')
 assert.deepEqual(lerBlocoLabGasoP6(revisao,2026,true).values,b.values)
 const salvo=salvarLabGasoP6(createLeito(),blocos)
 assert.ok(labGasoSalvoP6(salvo,b))
 assert.deepEqual(salvo.labHistory[0].values.outrosExames,b.values.outrosExames)
})
