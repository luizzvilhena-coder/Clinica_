const test=require('node:test'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti'),{evolutionText}=load('components/uti/evolucao-plantao')
const {linhasDispositivosEvolucaoP6}=load('lib/controles-dispositivos-p6')
const {gerarTextoEvolucaoResumo}=load('components/uti/evolucao-completa-resumo')
const dispositivo=(id,nome,debito='',debitoHoras='')=>({id,nome,debito,debitoHoras,local:'',data:'',aspecto:'',revisao:'',justificativa:''})
test('evolução usa o estado hemodinâmico informado, DVA e apenas dispositivos com débito mensurável',()=>{
 const s={...createLeito(),estadoHemodinamicoP6:'instavel',dvaSim:true,peso:'70',dva:{noradrenalina:{on:true,conc:'64',vazao:'5'}},cvcSim:true,cvcTxt:'Jugular',o2Sim:true,o2Interface:'iot',p6Integracoes:{dispositivos:[dispositivo('c','CVC','20','24'),dispositivo('t','TOT'),dispositivo('a','AVP'),dispositivo('d','Dreno tubular','0','24'),dispositivo('p','Penrose','','12'),dispositivo('i','Ileostomia','300','24')]}}
 const linhas=linhasDispositivosEvolucaoP6(s,true)
 assert.equal(linhas.length,3);assert.match(linhas.join('\n'),/Dreno tubular: débito de 0 mL em 24 h/);assert.match(linhas.join('\n'),/Dreno Penrose: débito não informado, intervalo de 12 h/);assert.doesNotMatch(linhas.join('\n'),/CVC|TOT|AVP|Jugular/)
 const texto=evolutionText(s,'2026-12-13')
 assert.match(texto,/INSTÁVEL HEMODINAMICAMENTE/);assert.match(texto,/EM USO DE NORADRENALINA/);assert.doesNotMatch(texto,/CVC|AVP|Jugular/i)
 const semDva={...s,dvaSim:false,confirmacoes:{dva:true},estadoHemodinamicoP6:'estavel'}
 assert.match(evolutionText(semDva,'2026-12-13'),/ESTÁVEL HEMODINAMICAMENTE\. SEM USO DE DROGAS VASOATIVAS/)
 assert.doesNotMatch(evolutionText({...semDva,estadoHemodinamicoP6:''},'2026-12-13'),/(?:ESTÁVEL|INSTÁVEL) HEMODINAMICAMENTE/)
 const completo=gerarTextoEvolucaoResumo(s,'2026-12-13','UTI','',true,{topicosExcluidos:[]})
 assert.doesNotMatch(completo,/\bCVC\b|\bAVP\b|Jugular/i)
 assert.equal((completo.match(/Dreno tubular/gi)||[]).length,1)
})
