const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(process.cwd());
const {itensLinhaUnicaP6,juntarLinhaUnicaP6}=load('lib/itens-linha-unica-p6.ts');
for(const sep of [' e ',' + ', ', ', '; ', ' / ', ' | ', ' \\ ', '  ','\n- ']){
 const v='CA DE COLO DE ÚTERO'+sep+'PNEUMONIA';
 assert.deepEqual(itensLinhaUnicaP6(v),['CA DE COLO DE ÚTERO','PNEUMONIA']);
 assert.equal(juntarLinhaUnicaP6(v),'CA DE COLO DE ÚTERO e PNEUMONIA');
}
assert.deepEqual(itensLinhaUnicaP6('IRA (CR 2,5) / AVC EM 27/11/2026'),['IRA (CR 2,5)','AVC EM 27/11/2026']);
assert.deepEqual(itensLinhaUnicaP6('DOSE 0,5 MG/KG'),['DOSE 0,5 MG/KG']);
const {semHifensExportacaoP6}=load('lib/copiar-condutas-colunas.ts');
assert.equal(semHifensExportacaoP6('- PNEUMONIA\n- COVID-19\n- 2026-11-30\n# CONDUTA:'),'PNEUMONIA\nCOVID-19\n2026-11-30\n# CONDUTA:');
