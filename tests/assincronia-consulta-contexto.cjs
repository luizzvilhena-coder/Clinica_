const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(process.cwd())
const {ConsultarAjustesVm}=load('components/uti/revisao-ventilatoria.tsx'),{PARAMETROS_VM_VAZIOS}=load('lib/revisao-ventilatoria.ts')
const text=n=>Array.isArray(n)?n.map(text).join(' '):n&&typeof n==='object'?text(n.props?.children):typeof n==='string'||typeof n==='number'?String(n):''
const atual={modo:'PCV',parametros:PARAMETROS_VM_VAZIOS,observacoes:'',sincronia:{estado:'assincronico',tipo:'duplo',associadas:[]}}
const pcv=text(ConsultarAjustesVm({atual}));assert.ok(pcv.includes('Duplo disparo'));assert.ok(/PCV\s*:/.test(pcv));assert.ok(!/VCV\s*:/.test(pcv));assert.ok(!/PSV\s*:/.test(pcv))
const multiplas=text(ConsultarAjustesVm({atual:{...atual,modo:'PSV',sincronia:{estado:'assincronico',tipo:'multiplas',associadas:['duplo','ineficaz']}}}));assert.ok(multiplas.includes('Duplo disparo'));assert.ok(multiplas.includes('Disparo ineficaz'));assert.ok(/PSV\s*:/.test(multiplas));assert.ok(!/PCV\s*:/.test(multiplas))
assert.ok(!text(ConsultarAjustesVm({atual:{...atual,sincronia:{estado:'sincronico',tipo:'',associadas:[]}}})).includes('Duplo disparo'))
console.log('OK: consulta filtra tipo, múltiplas assincronias e modo atual sem misturar modos.')
