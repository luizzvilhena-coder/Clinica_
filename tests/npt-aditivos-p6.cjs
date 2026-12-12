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

test('padrão renal mostra volumes automáticos por etapa e acompanha componentes opcionais',()=>{
 const {valoresNptPrescricaoP6}=load('lib/npt-prescricao-p6')
 const s=paciente();s.dietaNptP6=selecionarTipoNptPrescricaoP6(s,'nefro')
 let v=valoresNptPrescricaoP6(s);assert.equal(v['volumeTotal-1'],'1040');assert.equal(v['volumeTotal-2'],'1050')
 s.dietaNptP6.componentes['np-amino10-1']='200'
 v=valoresNptPrescricaoP6(s);assert.equal(v['volumeTotal-1'],'990');assert.equal(v['volumeTotal-2'],'1050')
 s.dietaNptP6.componentes={'np-glicose5-1':'100','np-lip20-2':'0'}
 assert.deepEqual(revisarNptPrescricaoP6(s).total,{volume:100,kcal:17,proteina:0})
 assert.equal(valoresNptPrescricaoP6(s)['volumeTotal-2'],'0')
})

test('oligoelementos com selênio em mL entram na soma, sem converter ampolas antigas',()=>{
 const {valoresNptPrescricaoP6,alterarComponenteNptP6}=load('lib/npt-prescricao-p6')
 const s=paciente();s.dietaNptP6=selecionarTipoNptPrescricaoP6(s,'individual')
 s.dietaNptP6.componentes={'np-amino10-1':'100','np-glicose50-1':'300','np-oligo5-1':'1'}
 assert.equal(valoresNptPrescricaoP6(s)['volumeTotal-1'],undefined)
 assert.match(revisarNptPrescricaoP6(s).aviso,/ampolas/)
 s.dietaNptP6=alterarComponenteNptP6(s.dietaNptP6,'np-oligo5ml-1','2')
 assert.equal(s.dietaNptP6.componentes['np-oligo5-1'],undefined)
 assert.equal(valoresNptPrescricaoP6(s)['volumeTotal-1'],'402')
 assert.deepEqual(revisarNptPrescricaoP6(s).total,{volume:402,kcal:550,proteina:10})
 const reaberto=JSON.parse(JSON.stringify(s));assert.equal(valoresNptPrescricaoP6(reaberto)['volumeTotal-1'],'402')
})

test('volume final informado é preservado; limpar o ajuste volta à soma automática',()=>{
 const {valoresNptPrescricaoP6}=load('lib/npt-prescricao-p6')
 const s=paciente();s.dietaNptP6=selecionarTipoNptPrescricaoP6(s,'individual')
 s.dietaNptP6.componentes={'np-amino10-1':'100','np-glicose50-1':'300','volumeTotal-1':'500'}
 assert.equal(valoresNptPrescricaoP6(s)['volumeTotal-1'],'500')
 s.dietaNptP6.componentes['volumeTotal-1']='';assert.equal(valoresNptPrescricaoP6(s)['volumeTotal-1'],'400')
})

test('soma todos os volumes conhecidos, inclui aditivos e mantém UI fora da soma',()=>{
 const {volumesEtapasParenteralP6}=load('lib/aporte-parenteral-p6')
 const volumes=volumesEtapasParenteralP6({'np-agua-1':'100','np-frutovitam-1':'1','np-insulina-1':'10','np-oligo5ml-2':'0'},CAMPOS_NPT_PRESCRICAO_P6)
 assert.equal(volumes[0].soma,110);assert.equal(volumes[1].soma,0);assert.equal(volumes[1].preenchido,true)
 const invalido=volumesEtapasParenteralP6({'np-agua-1':'-5'},CAMPOS_NPT_PRESCRICAO_P6);assert.ok(invalido[0].erro)
})
