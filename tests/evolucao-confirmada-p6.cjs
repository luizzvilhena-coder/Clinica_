const test=require('node:test'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {atualizarEvolucaoConfirmadaP6:sincronizar}=load('lib/evolucao-confirmada-p6')
const {createLeito,prescricaoAuto,prescricaoVisualAtual}=load('lib/uti')
const {gerarBaseCardsEvolucaoP6:gerar}=load('components/uti/evolucao-completa-resumo')
const {chaveAutorEvolucaoP6}=load('lib/evolucao-por-autor-p6')
const {narrativaEvolucaoP6}=load('lib/narrativa-evolucao-p6')
const data='2026-12-13',autor=chaveAutorEvolucaoP6('Teste'),gerador=s=>gerar(s,data,'UTI',1,'Hospital fictício',false)
const novo=()=>({...createLeito(),nomeCompleto:'Paciente Fictício',prontuario:'TESTE',evolucaoRascunhoP6:'Minha avaliação diária.',pendOutrasTexto:'Pendência original'})
test('confirmar cards atualiza o documento do autor sem gerar outro nem apagar edições',()=>{
 const inicio=novo(),base=gerador(inicio),texto=base.replace('Minha avaliação diária.','Avaliação escrita manualmente.')+'\n\n# NOTA LIVRE\nManter esta anotação.'
 inicio.evolucoesRecentesP6={[autor]:{id:'atual',data,texto,baseGerada:base,salvoEm:'2026-12-13T10:00:00Z',profissional:'Teste'},outro:{id:'outro',data,texto:'Documento de outro profissional',salvoEm:'',profissional:'Outro'}}
 inicio.evolucoesEstruturadasP6=[{id:'assinada',data,textoCompleto:texto}]
 let atualizado=sincronizar(inicio,{...inicio,p6Pendencias:[{id:'pendencia',nome:'Solicitar parecer',detalhe:'',prazo:'',status:'Pendente'}],culturas:{...inicio.culturas,Hemocultura:{on:true,data:'2026-12-13',detalhe:'Sem crescimento'}}},autor,data,gerador)
 const documento=atualizado.evolucoesRecentesP6[autor]
 assert.equal(documento.id,'atual');assert.match(documento.texto,/Solicitar parecer/i);assert.match(documento.texto,/Sem crescimento/i)
 assert.match(documento.texto,/Avaliação escrita manualmente/);assert.match(documento.texto,/Manter esta anotação/)
 assert.deepEqual(atualizado.evolucoesRecentesP6.outro,inicio.evolucoesRecentesP6.outro);assert.deepEqual(atualizado.evolucoesEstruturadasP6,inicio.evolucoesEstruturadasP6)
 assert.equal(sincronizar(atualizado,atualizado,autor,data,gerador).evolucoesRecentesP6[autor].texto,documento.texto)
 const diario=sincronizar(atualizado,{...atualizado,evolucaoRascunhoP6:'Nova evolução pelo card.'},autor,data,gerador)
 assert.equal(narrativaEvolucaoP6(diario.evolucoesRecentesP6[autor].texto),'Nova evolução pelo card.')
 assert.match(diario.evolucoesRecentesP6[autor].texto,/Solicitar parecer/i);assert.match(diario.evolucoesRecentesP6[autor].texto,/Manter esta anotação/)
})
test('troca de paciente e data antiga não modificam documentos',()=>{
 const inicio=novo();inicio.evolucoesRecentesP6={[autor]:{id:'a',data,texto:gerador(inicio),baseGerada:gerador(inicio),salvoEm:'',profissional:'Teste'}}
 const outro={...inicio,prontuario:'OUTRO',nomeCompleto:'Outro paciente',pendencias:['Outra pendência']}
 assert.equal(sincronizar(inicio,outro,autor,data,gerador),outro)
 assert.equal(sincronizar(inicio,{...inicio,pendencias:['Nova']},autor,'2026-12-14',gerador).evolucoesRecentesP6,inicio.evolucoesRecentesP6)
})
test('hemodiálise permanece nos controles e não entra automaticamente na prescrição; dieta intacta',()=>{
 const s={...novo(),hdSim:true,hdTxt:'2500',dietaVia:'Parenteral central',dietaVazao:'25',hidroVia:'venosa',hidroSol:'Aporte glicêmico',peso:'70',aporteMeta:'100',aporteUnidade:'g/dia',aporteConcentracao:'50',hidroMlH:'25'}
 assert.ok(prescricaoAuto(s).every(t=>!/hemodi[aá]lise/i.test(t)))
 const linhas=prescricaoVisualAtual(s).map(x=>x.texto)
 assert.ok(linhas.some(t=>/SORO GLICOSADO 50% 200 ML \+ SORO FISIOLÓGICO 0,9% 400 ML/i.test(t)))
 assert.ok(linhas.every(t=>!/aporte glic[eê]mico|hidrata[çc][aã]o venosa/i.test(t)))
 assert.ok(linhas.some(t=>/DIETA: PARENTERAL CENTRAL.*25 ML\/H/i.test(t)));assert.equal(s.hdSim,true);assert.equal(s.hdTxt,'2500')
})
