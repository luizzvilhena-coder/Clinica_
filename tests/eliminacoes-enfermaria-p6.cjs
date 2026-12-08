const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti'),{identidadeCondutas}=load('lib/identidade-condutas')
const {alterarEliminacoesP6,estadosEliminacoesP6,linhasEliminacoesP6,aplicarEventoEliminacoesP6}=load('lib/funcoes-eliminacoes-p6')
const {alternarControlesSemAlteracoes,controlesSemAlteracoesAtivo}=load('lib/controles-sem-alteracoes')
const {evolutionText}=load('components/uti/evolucao-plantao'),{montarEvolucaoP6}=load('components/uti/documentos-evolucao-p6')
const base={...createLeito(),nomeCompleto:'PACIENTE FICTÍCIO',prontuario:'TESTE',spo2:'96',spo2Min:'94',spo2Status:'Hipoxemia leve',svdDebito:'700',balanco:'100',evac:'nao',evacUltima:'2026-12-01'}
const normal=alternarControlesSemAlteracoes(base,'2026-12-08')
assert.equal(normal.spo2Status,'Adequada');assert.equal(normal.spo2,'96');assert.equal(normal.spo2Min,'94');assert.equal(normal.evac,'nao');assert.ok(controlesSemAlteracoesAtivo(normal,'2026-12-08'))
assert.equal(alternarControlesSemAlteracoes(normal,'2026-12-08').spo2Status,'Hipoxemia leve','desfazer restaura a classificação anterior sem inventar valores')
let s=alterarEliminacoesP6(base,{diurese:'presente',evacuacoes:'presente'})
assert.deepEqual(linhasEliminacoesP6(s),['Funções de eliminações presentes']);assert.equal(s.svdDebito,'700');assert.equal(s.evacUltima,'2026-12-01')
for(const diurese of ['presente','ausente','nao_registrada'])for(const evacuacoes of ['presente','ausente','nao_registrada']){
 const atual=alterarEliminacoesP6(s,{diurese,evacuacoes}),texto=linhasEliminacoesP6(atual).join('. ')
 assert.deepEqual(estadosEliminacoesP6(atual),{diurese,evacuacoes})
 if(diurese==='presente'&&evacuacoes==='presente')assert.equal(texto,'Funções de eliminações presentes')
 else{assert.ok(texto.includes(diurese==='nao_registrada'?'Diurese não registrada':'Diurese '+diurese));assert.ok(texto.includes(evacuacoes==='nao_registrada'?'Evacuações não registradas':evacuacoes==='ausente'?'Evacuações ausentes':'Evacuações presentes'))}
}
assert.equal(estadosEliminacoesP6({...createLeito(),diureseSemSvd:'anurico'}).diurese,'ausente');assert.equal(estadosEliminacoesP6(base).diurese,'presente');assert.equal(estadosEliminacoesP6(createLeito()).diurese,'nao_registrada')
const d={numero:1,setor:'Enfermaria',identidade:identidadeCondutas(1,'Enfermaria',base),alteracao:{diurese:'ausente',evacuacoes:'nao_registrada'}}
assert.equal(aplicarEventoEliminacoesP6(base,d,2,'Enfermaria'),base);assert.equal(aplicarEventoEliminacoesP6(base,d,1,'UTI'),base)
const outro={...base,prontuario:'OUTRO'};assert.equal(aplicarEventoEliminacoesP6(outro,d,1,'Enfermaria'),outro)
assert.equal(aplicarEventoEliminacoesP6({...base,fc:'DADO NOVO'},d,1,'Enfermaria').fc,'DADO NOVO')
const enfermaria=evolutionText({...normal,diureseEnfermariaP6:'presente',evac:'sim',confirmacoes:{...normal.confirmacoes,dva:true}},'2026-12-08','Enfermaria')
assert.ok(enfermaria.includes('FUNÇÕES DE ELIMINAÇÕES PRESENTES'));assert.ok(enfermaria.includes('SATURAÇÃO DE O2 ADEQUADA'));assert.doesNotMatch(enfermaria,/DROGAS VASOATIVAS|BALANÇO HÍDRICO NÃO INFORMADO/)
assert.ok(evolutionText({...normal,confirmacoes:{...normal.confirmacoes,dva:true}},'2026-12-08','UTI').includes('SEM USO DE DROGAS VASOATIVAS'))
const misto=evolutionText(alterarEliminacoesP6(base,{diurese:'ausente',evacuacoes:'nao_registrada'}),'2026-12-08','Enfermaria');assert.ok(misto.includes('DIURESE AUSENTE'));assert.ok(misto.includes('EVACUAÇÕES NÃO REGISTRADAS'));assert.ok(!misto.includes('FUNÇÕES DE ELIMINAÇÕES PRESENTES'))
const secoes=montarEvolucaoP6({...s,confirmacoes:{...s.confirmacoes,dva:true}},'2026-12-08','Enfermaria');assert.ok(!secoes.some(x=>['DROGAS VASOATIVAS:','DIURESE E BALANÇO HÍDRICO:','EVACUAÇÃO:'].includes(x.heading)));assert.ok(secoes.find(x=>x.heading==='SINAIS VITAIS:').lines.some(l=>l.includes('FUNÇÕES DE ELIMINAÇÕES PRESENTES')))
assert.ok(montarEvolucaoP6(s,'2026-12-08','UTI').some(x=>x.heading==='DIURESE E BALANÇO HÍDRICO:'))
for(const setor of ['UTI','UTI 2','Pediatria'])assert.ok(!evolutionText(s,'2026-12-08',setor).includes('FUNÇÕES DE ELIMINAÇÕES'))
for(const pa of ['Estável','Instável','Hemodinamicamente estável']){
 const atual={...base,pa};assert.doesNotMatch(evolutionText(atual,'2026-12-08','Enfermaria'),/\b(?:ESTÁVEL|INSTÁVEL)\b/)
 assert.ok(!montarEvolucaoP6(atual,'2026-12-08','Enfermaria').find(x=>x.heading==='SINAIS VITAIS:').lines.some(l=>/ESTÁVEL|INSTÁVEL/.test(l)))
}
console.log('OK: sem alterações inclui SpO₂ e desfaz; eliminações distinguem presença/ausência/falta de registro, preservam dados e paciente; evolução específica da enfermaria.')
