const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {lerDataDocumentoP6,gravarDataDocumentoP6,dataColadaP6,dataValidaP6,layoutDataP6,fonteDataP6}=load('lib/data-documento-p6')
const {dataSinanP6,valorCampoSinanP6}=load('lib/sinan-p6')
const data=['07','02','2026']
for(const v of ['07/02/2026','07-02-2026','7.2.2026','07022026','2026-02-07'])assert.deepEqual(dataColadaP6(v),data)
assert.deepEqual(lerDataDocumentoP6('07/02/2026 08:30'),{partes:data,resto:' 08:30'})
assert.equal(gravarDataDocumentoP6(data,'iso'),'2026-02-07')
assert.equal(gravarDataDocumentoP6(data,'br'),'07/02/2026')
assert.equal(gravarDataDocumentoP6(data,'digitos'),'07022026')
for(const modo of ['br','iso','digitos'])for(const partes of [data,['','02','2026'],['07','','20'],['','',''],['1','0','']]){
 assert.deepEqual(lerDataDocumentoP6(gravarDataDocumentoP6(partes,modo)).partes,partes)
}
assert.equal(dataValidaP6(['29','02','2024']),true)
assert.equal(dataValidaP6(['29','02','2026']),false)
const campo={x:100,y:20,w:80,h:14}
const layout=layoutDataP6('parenteralPinotti','data',campo)
assert.equal(layout.separadores.length,0)
for(const [i,x] of [124.5,152].entries()){
 assert.ok(layout.blocos[i].x+layout.blocos[i].w<x)
 assert.ok(layout.blocos[i+1].x>x)
}
assert.ok(fonteDataP6(layout.blocos,20)<layout.h)
assert.equal(layoutDataP6('outro','data',campo).separadores.length,2)
const f={comb:8,w:120,cells:Array(8),label:'Data de nascimento'}
assert.equal(valorCampoSinanP6(f,'2026-02-07'),'07022026')
assert.equal(dataSinanP6({...f,label:'CEP'}),false)
assert.equal(dataSinanP6({...f,key:'sintomas',comb:0}),false)
