const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript')
const catalogo={ANTIMICROBIANOS:['Piperacilina/Tazobactam','Ceftriaxona','Meropenem'],DVAS:[{k:'noradrenalina',n:'Noradrenalina'}]}
const real=require('./helpers/carregar-ts.cjs')()
const exportsD={}
const imports={'./uti':catalogo,'./antibioticos-alias-p6':{antibioticoNoInicioP6:()=>null},'./culturas-importacao':{lerCulturaImportada:()=>({tipo:''})},'./importacao-clinica':{lerInfusaoImportada:()=>({key:''})}}
new Function('exports','require',ts.transpileModule(fs.readFileSync('lib/dicionario-clinico-p6.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText)(exportsD,p=>imports[p]||real('lib/'+p))
const d=exportsD
assert.equal(d.aplicarAliasDicionarioP6('EXAMES DE IMAGEM','- TCTorax 30/11: sem alterações'),'- TC de tórax 30/11: sem alterações')
assert.equal(d.aplicarAliasDicionarioP6('ANTIBIOTICOS ATUAIS','TAZOCIM 30/11'),'Piperacilina/Tazobactam 30/11')
assert.equal(d.aplicarAliasDicionarioP6('DIETA','VO'),'VIA ORAL')
assert.equal(d.aplicarAliasDicionarioP6('PARAMETROS VENTILATORIOS','AA'),'AR AMBIENTE')
assert.equal(d.aplicarAliasDicionarioP6('CONDUTA','TCTORAX'),'TCTORAX')
assert.equal(d.aplicarAliasDicionarioP6('EXAMES DE IMAGEM','TCTORAXX 30/11',[{topico:'EXAMES DE IMAGEM',termo:'TCTORAXX',canonico:'TC de tórax'}]),'TC de tórax 30/11')
assert.equal(d.termoSeguroDicionarioP6('ANTIBIOTICOS','CEFMET'),false)
assert.equal(d.termoSeguroDicionarioP6('EXAMES DE IMAGEM','TC 30/11 PACIENTE'),false)
assert.equal(d.termoSeguroDicionarioP6('EXAMES DE IMAGEM','MARIA'),false)
assert.equal(d.termoSeguroDicionarioP6('EXAMES DE IMAGEM','TCTORAXX'),true)
assert.equal(d.termoDesconhecidoDicionarioP6('EXAMES DE IMAGEM','TCTORAX 30/11'),'')
assert.equal(d.termoDesconhecidoDicionarioP6('EXAMES DE IMAGEM','TCTORAXX 30/11: paciente fictício'),'TCTORAXX')
assert.equal(d.canonicoDicionarioP6('ANTIBIOTICOS','medicamento inventado'),'')
console.log('OK: aliases exatos, categorias, preservação de datas, bloqueio de termos ambíguos e filtragem de entrada.')

for(const v of ['TC.TÓRAX','TC  TORAX','TC DE TÓRAX','TC:TÓRAX'])assert.equal(d.aplicarAliasDicionarioP6('EXAMES DE IMAGEM',v+' 30/11: sem alterações'),'TC de tórax 30/11: sem alterações')
assert.equal(d.aplicarAliasDicionarioP6('DIETA','DIETA:VO'),'VIA ORAL')
assert.equal(d.aplicarAliasDicionarioP6('CULTURAS','UROC 30/11 - NHCB'),'Urocultura 30/11 - NHCB')
assert.equal(d.aplicarAliasDicionarioP6('ANTIBIOTICOS ATUAIS','TAZOCIM 4,5 G 8/8H'),'Piperacilina/Tazobactam 4,5 G 8/8H')
assert.equal(d.correcaoDicionarioP6('EXAMES DE IMAGEM','TCTORAXX 30/11','TC de tórax 30/11').canonico,'TC de tórax')
assert.equal(d.correcaoDicionarioP6('EXAMES DE IMAGEM','TCTORAXX 30/11','TC de tórax 29/11'),null)
assert.equal(d.correcaoDicionarioP6('EXAMES DE IMAGEM','MARIA 30/11','TC de tórax 30/11'),null)
