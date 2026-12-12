const test=require('node:test')
const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {CAMPOS_NPT_PRESCRICAO_P6,selecionarTipoNptPrescricaoP6,lerNptPrescricaoP6,revisarNptPrescricaoP6}=load('lib/npt-prescricao-p6')

const paciente=()=>({...createLeito(),nomeCompleto:'PACIENTE FICTÍCIO',prontuario:'TESTE-NPT',dietaVia:'Parenteral central',dietaVazao:'26'})
test('aditivos das duas etapas persistem por paciente e respeitam a troca de padrão',()=>{
 const s=paciente()
 s.dietaNptP6=selecionarTipoNptPrescricaoP6(s,'individual')
 const aditivos={'np-vitamina-c-1':'5','np-vitamina-c-2':'3','np-complexo-b-1':'2','np-complexo-b-2':'1','np-oligo4-1':'2','np-oligo5-2':'1'}
 Object.assign(s.dietaNptP6.componentes,aditivos)
 const salvo=JSON.parse(JSON.stringify(s))
 assert.deepEqual(lerNptPrescricaoP6(salvo).componentes,aditivos)
 assert.deepEqual(selecionarTipoNptPrescricaoP6(salvo,'individual').componentes,aditivos)
 assert.equal(lerNptPrescricaoP6({...salvo,prontuario:'OUTRO-PACIENTE'}),undefined)
 const novo=selecionarTipoNptPrescricaoP6(salvo,'padrao31')
 for(const campo of Object.keys(aditivos))assert.ok(!novo.componentes[campo])
 assert.equal(salvo.dietaNptP6.componentes['np-vitamina-c-1'],'5')
})

test('vitaminas e oligoelementos em mL entram no volume sem alterar a energia dos macros',()=>{
 const s=paciente()
 s.dietaNptP6=selecionarTipoNptPrescricaoP6(s,'individual')
 Object.assign(s.dietaNptP6.componentes,{'np-amino10-1':'300','np-glicose50-1':'200','np-lip20-1':'100',
  'np-oligo4-1':'2','np-vitamina-c-1':'5','np-complexo-b-1':'2',bolsasDia:'1'})
 assert.deepEqual(revisarNptPrescricaoP6(s).total,{volume:609,kcal:660,proteina:30})
 Object.assign(s.dietaNptP6.componentes,{'volumeTotal-1':'700','np-amino10-2':'200','np-oligo5-2':'1',
  'np-vitamina-c-2':'3','np-complexo-b-2':'1','volumeTotal-2':'300',bolsasDia:'2'})
 const resultado=revisarNptPrescricaoP6(s)
 assert.deepEqual(resultado.total,{volume:1000,kcal:740,proteina:50})
 assert.equal(resultado.dia.volume,624)
 assert.ok(Math.abs(resultado.dia.proteina-30*624/700)<1e-8)
 delete s.dietaNptP6.componentes['volumeTotal-2']
 assert.match(revisarNptPrescricaoP6(s).aviso,/volume total da 2ª etapa/)
 const campos=CAMPOS_NPT_PRESCRICAO_P6.filter(f=>/vitamina-c|complexo-b/.test(f.name))
 assert.equal(campos.length,4)
})
