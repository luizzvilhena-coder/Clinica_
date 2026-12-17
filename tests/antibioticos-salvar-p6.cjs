const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {createLeito,emptyAtb,prescricaoVisualAtual}=load('lib/uti')
const {ajustarQuantidadeAntibioticosPrescricaoP6,prepararEdicoesAtbP6}=load('lib/reincluir-antibioticos-prescricao-p6')
const atbs=['Meropenem','Vancomicina'].map(nome=>({...emptyAtb(),nome,data:'2026-12-11'}))
const fonte='Antibiótico: Meropenem (Início: 11/12/2026)',detalhe={dose:'TESTE',via:'EV'}
const inicio={...createLeito(),atbSim:true,atbs,prescEditadosDetalhes:{[fonte]:detalhe}}
const s=ajustarQuantidadeAntibioticosPrescricaoP6(inicio,3).estado
const nova={nome:'Cefepime',data:'2026-12-17'}
const edicoes=new Map([[s.atbs[2],nova]])
const {estado,erro}=prepararEdicoesAtbP6(s,edicoes)
assert.equal(erro,'')
assert.deepEqual(estado.atbs.slice(0,2),atbs)
assert.deepEqual(estado.prescEditadosDetalhes[fonte],detalhe)
assert.equal(estado.atbs[2].nome,nova.nome)
assert.equal(estado.atbs[2].data,nova.data)
assert.equal(s.atbs[2].nome,'')
assert.equal(prescricaoVisualAtual(estado).filter(a=>/cefepime/i.test(a.texto)).length,1)
edicoes.set(s.atbs[2],{...nova,nome:'meropenem'})
assert.match(prepararEdicoesAtbP6(s,edicoes).erro,/já está/)
edicoes.set(s.atbs[2],{...nova,nome:'  '})
assert.equal(prepararEdicoesAtbP6(s,edicoes).estado,s)
const anterior={nome:'Ceftriaxona',data:'2026-12-01',fim:'2026-12-10'}
const dupla=new Map([[estado.atbs[0],{nome:'Meropenem',data:'2026-12-12'}],[estado.atbsPrev[0],anterior]])
const final=prepararEdicoesAtbP6({...estado,atbPrevSim:true},dupla)
assert.equal(final.erro,'')
assert.equal(final.estado.atbsPrev[0].fim,anterior.fim)
assert.equal(final.estado.atbs[0].data,'2026-12-12')
assert.deepEqual(final.estado.prescEditadosDetalhes[fonte.replace('11/12','12/12')],detalhe)
assert.deepEqual(final.estado.atbs.slice(1),estado.atbs.slice(1))
