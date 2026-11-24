const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const ts=require('typescript')
const cache=new Map()
function load(p){
 p=path.resolve(p);if(cache.has(p))return cache.get(p)
 const out={};cache.set(p,out)
 const code=ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:1,target:99}}).outputText
 new Function('exports','require',code)(out,k=>k.startsWith('.')?load(path.resolve(path.dirname(p),k)+'.ts'):require(k))
 return out
}
const {lerAdmissaoRapida,dietasAtuaisEmNotaP6}=load('lib/admissao-rapida.ts')
const {aplicarOrdemBundle}=load('lib/importacao-bundle-prescricao.ts')
const {createLeito}=load('lib/uti.ts')
const nota='EVOLUÇÃO CLÍNICA:\nPaciente estável.\n- Dieta: via oral assistida.\nExame físico inalterado.'
const lidos=lerAdmissaoRapida(nota)
const dietas=lidos.filter(x=>x.destino==='dietaVia')
assert.equal(dietas.length,1,'dieta dentro da evolução deve ser um destino separado')
assert.match(dietas[0].valor,/via oral assistida/i)
const aplicado=aplicarOrdemBundle(createLeito(),'DIETA '+dietas[0].valor).estado
assert.equal(aplicado.dietaVia,'Via Oral')
assert.match(aplicado.dietaTipo,/assistida/i)
assert.ok(lidos.some(x=>x.destino==='evolucaoRascunhoP6'),'evolução original continua integral')
const admissao=lerAdmissaoRapida('ADMISSÃO:\nDieta enteral via SNE 40 mL/h.\nPaciente monitorizado.')
assert.equal(admissao.filter(x=>x.destino==='dietaVia').length,1)
assert.equal(aplicarOrdemBundle(createLeito(),'DIETA '+admissao.find(x=>x.destino==='dietaVia').valor).estado.dietaVia,'Enteral')
for(const historico of [
 'Dieta suspensa desde ontem','Dieta anterior: oral','Dieta planejada: enteral','Dieta: a definir',
 'Foi prescrita dieta oral','Iniciar dieta após parecer','Dieta interrompida por vômitos'
])assert.equal(dietasAtuaisEmNotaP6(historico).length,0,historico)
assert.equal(dietasAtuaisEmNotaP6('Dieta zero').length,1)
assert.equal(dietasAtuaisEmNotaP6('Paciente está em dieta via oral assistida.').length,1)
assert.equal(dietasAtuaisEmNotaP6('Paciente permaneceu em dieta enteral anteriormente.').length,0)
console.log('OK: dieta atual em admissão/evolução gera sugestão revisável e espelha card Dieta/Bundle sem inferir ordens históricas.')
