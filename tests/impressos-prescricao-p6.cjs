const assert=require('assert/strict'),load=require('./helpers/carregar-ts.cjs')(),p=load('lib/impressos-prescricao-p6.ts')
assert.equal(p.doseDiariaImpresso('1 g','8/8h'),'3 g')
assert.equal(p.doseDiariaImpresso('1 g','12/12h'),'2 g')
assert.equal(p.doseDiariaImpresso('500 mg','a cada 6 horas'),'2000 mg')
assert.equal(p.doseDiariaImpresso('1 g','48/48h'),'')
assert.equal(p.doseDiariaImpresso('1 g/mL','8/8h'),'')
assert.equal(p.doseDiariaImpresso('1 g','SOS'),'')
assert.equal(p.chaveImpresso('Tramal'),'TRAMADOL')
assert.ok(p.formasImpresso('Haloperidol').includes('Comprimido'))
const ordens=[{nome:'Vancomicina',via:'EV',dose:'1 g',doseDiaria:'2 g',forma:'Frasco-ampola'},{nome:'Meropenem',via:'EV',dose:'1 g',doseDiaria:'3 g',forma:'Frasco-ampola'}]
assert.equal(p.associadosImpressos(ordens,'Vancomicina'),'Meropenem')
assert.equal(p.sugestaoOrdemImpressos(ordens,'Meropenem').doseDiaria,'3 g')
assert.equal(p.sugestaoOrdemImpressos([...ordens,ordens[1]],'Meropenem').doseDiaria,'')
console.log('OK: doses diárias, associações, apresentações e ordens ambíguas.')

const {createLeito}=load('lib/uti')
const primeiro={...createLeito(),prescManual:[
 'Meronem 1 g EV 8/8h','Tramal 50 mg VO 8/8h','Meropenem 1 g EV 8/8h',
 'Vancocin 500 mg EV 12/12h','Item fictício',
],prescManualMarcadores:{'1':{sos:true}}}
const atuais=p.ordensImpressos(primeiro)
assert.deepEqual(atuais.map(o=>o.nome),['Meropenem','Tramadol','Meropenem','Vancomicina'])
assert.deepEqual(p.nomesAtuaisImpresso(atuais,'antimicrobiano'),['Meropenem','Vancomicina'])
assert.deepEqual(p.nomesAtuaisImpresso(atuais,'controlados'),['Tramadol'])
assert.equal(p.sugestaoOrdemImpressos(atuais,'Tramal').doseDiaria,'')
assert.equal(p.sugestaoOrdemImpressos(atuais,'Meronem').doseDiaria,'')
assert.equal(p.associadosImpressos(atuais,'Vancocin'),'Meropenem')
const outro=p.ordensImpressos({...createLeito(),prescManual:['Haldol 5 mg IM']})
assert.deepEqual(p.nomesAtuaisImpresso(outro,'antimicrobiano'),[])
assert.deepEqual(p.nomesAtuaisImpresso(outro,'controlados'),['Haloperidol'])
const editadas=p.ordensImpressos({...primeiro,prescManual:['Meronem 1 g EV 12/12h']})
assert.equal(p.sugestaoOrdemImpressos(editadas,'Meropenem').doseDiaria,'2 g')
assert.deepEqual(p.nomesAtuaisImpresso(editadas,'controlados'),[])
console.log('OK: sugestões por catálogo, aliases, edições, SOS e isolamento entre leitos.')
