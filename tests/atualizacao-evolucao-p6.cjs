const assert=require('node:assert/strict')
const {test}=require('node:test')
const load=require('./helpers/carregar-ts.cjs')()
const {atualizarEvolucaoIncrementalP6:atualizar,acrescentarDispositivosAusentesP6:dispositivos}=load('lib/atualizacao-evolucao-p6')

test('preserva edições manuais inclusive dentro do parágrafo atualizado',()=>{
 const base='# EVOLUÇÃO\nPaciente estável. BH -400 ML. Dreno esquerdo: débito de 0 mL em 24 h.\n\n# EXAME FÍSICO\n- GERAL: regular\n- AP: normal\n\n# LABORATÓRIOS\nCR 1 / UR 40\n'
 const manual=base.replace('Paciente estável.','Paciente confortável, segundo minha avaliação.').replace('AP: normal','AP: alteração descrita manualmente').replace('CR 1 / UR 40','CR 1 / UR 40\nAnotação manual do laboratório.')
 const novo=base.replace('BH -400 ML.','BH -400 ML. Ileostomia: débito de 300 mL em 12 h.').replace('GERAL: regular','GERAL: bom')
 const r=atualizar(manual,base,novo)
 assert.match(r.texto,/Paciente confortável, segundo minha avaliação/)
 assert.match(r.texto,/BH -400 ML\. Ileostomia: débito de 300 mL em 12 h/)
 assert.match(r.texto,/GERAL: bom/)
 assert.match(r.texto,/AP: alteração descrita manualmente/)
 assert.match(r.texto,/Anotação manual do laboratório/)
 assert.deepEqual(r.conflitos,[])
 assert.equal(atualizar(r.texto,r.base,novo).texto,r.texto)
 const editado=novo.replace('débito de 0 mL','débito de 275 mL')
 const depois=atualizar(r.texto,r.base,editado)
 assert.match(depois.texto,/débito de 275 mL/)
 assert.equal((depois.texto.match(/Ileostomia:/g)||[]).length,1)
})
test('conflitos preservam o texto e permanecem pendentes na referência',()=>{
 const base='# EXAME FÍSICO\n- GERAL: regular\n'
 const atual=base.replace('regular','descrição manual')
 const novo=base.replace('regular','bom')
 const r=atualizar(atual,base,novo)
 assert.equal(r.texto,atual)
 assert.deepEqual(r.conflitos,['EXAME FISICO'])
 assert.deepEqual(atualizar(r.texto,r.base,novo).conflitos,['EXAME FISICO'])
 const criadoManualmente='# EVOLUÇÃO\nDescrição\n\n# EXAME FÍSICO\nExame livre\n'
 const novoTopico=atualizar(criadoManualmente,'# EVOLUÇÃO\nDescrição\n\n','# EVOLUÇÃO\nDescrição\n\n'+novo)
 assert.equal(novoTopico.texto,criadoManualmente)
 assert.deepEqual(novoTopico.conflitos,['EXAME FISICO'])
})
test('mantém textos livres, tópicos removidos e isolamento entre documentos',()=>{
 const base='# EVOLUÇÃO\nPrimeira versão.\n\n# LABORATÓRIOS\nCR 1\n'
 const atual='Nota antes do cabeçalho\n'+base.replace('# LABORATÓRIOS\nCR 1\n','')+'\n# NOTA PARTICULAR\nDescrição livre.'
 const novo=base.replace('Primeira versão.','Segunda versão.')
 const r=atualizar(atual,base,novo)
 assert.match(r.texto,/Nota antes do cabeçalho/)
 assert.match(r.texto,/Descrição livre/)
 assert.doesNotMatch(r.texto,/# LABORATÓRIOS/)
 assert.equal(atualizar('',base,novo).texto,novo)
})
test('documento legado recebe só os dispositivos ausentes e mantém débito zero',()=>{
 const antigo='# EVOLUÇÃO\nDescrição manual. BH -400 ML. Dreno tubular à esquerda: débito de 0 mL em 24 h.\n\n# LABORATÓRIOS\nCR 1\n'
 const linhas=['Dreno tubular à esquerda: débito de 0 mL em 24 h','Dreno Penrose à direita: débito de 250 mL em 12 h']
 const texto=dispositivos(antigo,linhas)
 assert.match(texto,/BH -400 ML\. Dreno Penrose à direita: débito de 250 mL em 12 h\./)
 assert.match(texto,/Dreno tubular à esquerda: débito de 0 mL em 24 h/)
 assert.equal(dispositivos(texto,linhas),texto)
})

test('usa o snapshot local sem cadastro e protege a identidade do paciente',async()=>{
 const {createLeito}=load('lib/uti')
 const {identidadeCondutas}=load('lib/identidade-condutas')
 const {dadosConfirmadosGeracaoP6}=load('lib/dados-geracao-evolucao-p6')
 const anterior=global.window
 global.window=new EventTarget()
 try{
  const local=createLeito(),identidade=identidadeCondutas(1,'UTI',local)
  assert.equal(await dadosConfirmadosGeracaoP6(1,'UTI',identidade,local),local)
  const atualizado={...local,balanco:'-600'}
  const receber=e=>{e.detail.recebido();e.detail.concluir(atualizado)}
  window.addEventListener('uti:preparar-geracao-evolucao',receber)
  assert.equal(await dadosConfirmadosGeracaoP6(1,'UTI',identidade,local),atualizado)
  window.removeEventListener('uti:preparar-geracao-evolucao',receber)
  await assert.rejects(dadosConfirmadosGeracaoP6(1,'UTI',identidade,{...local,nomeCompleto:'Outro paciente'}))
 }finally{global.window=anterior}
})
