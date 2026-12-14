const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {HEMOPA_CAMPOS,HEMOPA_MARCAS,HEMOPA_W,HEMOPA_H,subcamposHemopaP6}=load('lib/hemopa-rev3.ts')
// Espaços sublinhados medidos no PDF anexado, sem usar as coordenadas do editor.
const limites={nome:[134.04,564.75,120.35],mae:[90.03,565.77,140.6],hospital:[65.93,566.69,181.2],prontuario:[90.02,205.19,203.5],setor:[256.68,376.85,203.5],leito:[403.86,564.1,203.5],cns:[73.01,238.24,225.75],transfusaoPeriodo:[241,311.13,248],transfusaoLocal:[340.12,565.48,248],ht:[91.52,131.55,270.25],hb:[204.59,239.66,270.25],plaquetas:[340.19,395.27,270.25],tp:[409.29,434.31,270.25],ttpa:[459.77,564.93,270.25],diagnostico:[129.07,564.75,292.5],justificativa:[184.06,564.65,314.75],medico:[138.92,419.36,607.7],medicoTermo:[125.62,411.06,708.6],medicoIncompativel:[133.36,444.65,782.75]}
for(const [key,[x,fim,base]] of Object.entries(limites)){
 const f=HEMOPA_CAMPOS.find(f=>f.key===key);assert.ok(f,key);assert.ok(f.x>x+.7,key+' invade o rótulo');assert.ok(f.x+f.w<fim-.7,key+' invade o próximo campo');assert.ok(f.y+f.h<base-.5,key+' sobrepõe o sublinhado')
}
const keys=new Set()
for(const f of HEMOPA_CAMPOS)for(const s of subcamposHemopaP6(f,'')){
 assert.ok(!keys.has(s.key));keys.add(s.key);assert.ok(s.x>=0&&s.y>=0&&s.x+s.w<=HEMOPA_W&&s.y+s.h<=HEMOPA_H,s.key)
}
const nascimento=HEMOPA_CAMPOS.find(f=>f.key==='nascimento'),partes=subcamposHemopaP6(nascimento,'1980-05-12')
assert.deepEqual(partes.map(p=>p.valor),['12','05','1980'])
assert.ok(partes[0].x+partes[0].w<144.58);assert.ok(partes[1].x>147.07);assert.ok(partes[1].x+partes[1].w<177.13);assert.ok(partes[2].x>179.63)
assert.equal(HEMOPA_MARCAS.filter(m=>m.key==='consente').length,1)
console.log('OK: limites do impresso, datas separadas das barras e campos únicos nas duas páginas.')
