const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript')
function load(path,imports={}){
 const exports={}
 new Function('exports','require',ts.transpileModule(fs.readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:1,target:99}}).outputText)(exports,p=>imports[p]||{})
 return exports
}
const lista=load('lib/itens-linha-unica-p6.ts')
const leitor=load('lib/leitor-topicos-evolucao.ts',{'./itens-linha-unica-p6':lista})
for(const [input,expected] of [['HAS + DM2','HAS; DM2'],['LOSARTANA 50 MG / ANLODIPINO 5 MG','LOSARTANA 50 MG; ANLODIPINO 5 MG'],['0,1 mcg/kg/min; 8/8h; 30/11/2026; edema 2+/4+','0,1 mcg/kg/min; 8/8h; 30/11/2026; edema 2+/4+'],['Amoxicilina + clavulanato','Amoxicilina + clavulanato'],['HIV+ COM TRATAMENTO','HIV+ COM TRATAMENTO']])assert.equal(lista.juntarLinhaUnicaP6(input),expected)
assert.equal(lista.acrescentarItemLinhaUnicaP6('HAS; DM2','DM2 + DRC'),'HAS; DM2; DRC')
assert.equal(leitor.sugestoesTopicosP6('# Q','UTI').length,0)
assert.equal(leitor.sugestoesTopicosP6('# PÃO','UTI').length,0)
assert.equal(leitor.sugestoesTopicosP6('# ATB','UTI').length,2)
assert.equal(leitor.sugestoesTopicosP6('# A ANTI','UTI').length,2)
const v='# RECONCILIAÇÃO MEDICAMENTOSA\n- LOSARTANA\n- ANLODIPINO\n\n# CONDUTA\n- OBSERVAR',pos=v.indexOf('ANLODIPINO')+10
assert.equal(leitor.pontoVinculoEvolucaoP6(v,pos,'UTI').topico,'RECONCILIACAO MEDICAMENTOSA')
assert.equal(leitor.pontoVinculoEvolucaoP6(v,pos-1,'UTI'),null)
assert.equal(leitor.pontoVinculoEvolucaoP6(v,v.indexOf('LOSARTANA')+9,'UTI').topico,'RECONCILIACAO MEDICAMENTOSA')
assert.equal(leitor.pontoVinculoEvolucaoP6(v.replace('ANLODIPINO','ANLODIPINO '),pos+1,'UTI'),null)
const estado={reconciliacaoMedicamentosa:'LOSARTANA; ANLODIPINO'}
const novo=leitor.reconhecerLinhaEvolucaoP6(estado,'RECONCILIACAO MEDICAMENTOSA','- METFORMINA 850 MG','2026-11-30','UTI')
assert.equal(novo.estado.reconciliacaoMedicamentosa,'LOSARTANA; ANLODIPINO; METFORMINA 850 MG')
assert.equal(estado.reconciliacaoMedicamentosa,'LOSARTANA; ANLODIPINO')
console.log('OK: fim de tópico, separadores, preservação de doses e acréscimo sem substituir registros.')

const atb='# ANTIBIÓTICOS ATUAIS\n- MEROPENEM\n- VANCOMICINA\n- CEFTRIAXONA'
const fimTitulo=atb.indexOf('\n')
assert.equal(leitor.pontoVinculoEvolucaoP6(atb,fimTitulo,'UTI').topico,'ANTIBIOTICOS ATUAIS')
for(const item of ['MEROPENEM','VANCOMICINA','CEFTRIAXONA'])assert.equal(leitor.pontoVinculoEvolucaoP6(atb,atb.indexOf(item)+item.length,'UTI').topico,'ANTIBIOTICOS ATUAIS')
assert.equal(leitor.tituloVazioNoCursorP6(atb,fimTitulo,'UTI'),false)
const vazio='# ANTIBIÓTICOS ATUAIS\n\n# CONDUTA'
assert.equal(leitor.tituloVazioNoCursorP6(vazio,vazio.indexOf('\n'),'UTI'),true)
const comPausa=atb.replace('- VANCOMICINA','\n- VANCOMICINA')
assert.equal(leitor.pontoVinculoEvolucaoP6(comPausa,comPausa.indexOf('VANCOMICINA')+11,'UTI').topico,'ANTIBIOTICOS ATUAIS')
assert.equal(leitor.pontoVinculoEvolucaoP6('# ANTIBIÓTICOS ATUAIS\n\nTEXTO LIVRE', '# ANTIBIÓTICOS ATUAIS\n\nTEXTO LIVRE'.length,'UTI'),null)
