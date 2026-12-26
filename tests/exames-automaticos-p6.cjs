const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {identidadePortal}=load('lib/portal-imagem')
const {ultimasDuasDatasLaboratorioP6,importarExamesAutomaticosP6}=load('lib/exames-automaticos-p6')
const s={...createLeito(),nomeCompleto:'PACIENTE SINTETICO',dataNascimento:'1970-01-01',prontuario:'TESTE',admissaoHospital:'2026-12-01',condutas:['NÃO ALTERAR TEXTO EM EDIÇÃO'],examesImagem:[]}
const b=(date,id,values)=>({id,date,values,text:Object.entries(values).map(([k,v])=>k+' '+v).join(' / ')})
const hoje=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Belem'}).format(new Date())
const diaAnterior=n=>new Date(Date.parse(hoje+'T12:00:00Z')-n*86400000).toISOString().slice(0,10)
const ontem=diaAnterior(1),antes=diaAnterior(2)
const labs=[b(hoje,'rotina',{hb:'10'}),b(hoje,'trop',{outrosExames:[{nome:'TROPONINA',valor:'0,03'}]}),b(ontem,'anterior',{creat:'1,2'}),b(antes,'antigo',{hb:'9'})]
assert.equal(ultimasDuasDatasLaboratorioP6(labs).length,3)
const c={identidade:identidadePortal(s),unidade:'2694778',estado:'atualizado',solicitadoEm:1,tentativas:1,laboratorio:labs}
const novo=importarExamesAutomaticosP6(s,'laboratorio',c)
assert.equal(novo.labHistory.length,2)
assert.equal(novo.labHistory.flatMap(x=>x.partesColeta||[x]).length,3)
assert.deepEqual(novo.condutas,s.condutas)
assert.equal((s.labHistory||[]).length,0)
assert.equal(importarExamesAutomaticosP6(novo,'laboratorio',c).labHistory.length,2)
assert.equal(importarExamesAutomaticosP6(s,'laboratorio',{...c,identidade:'outro paciente'}),s)
const semAbsoluto={...b(hoje,'rotina-com-percentual',{hb:'10,4',neutrofilos:'70%'}),pendencias:['NEUT (contagem absoluta)']}
const importacaoParcial=importarExamesAutomaticosP6(s,'laboratorio',{...c,laboratorio:[semAbsoluto]})
assert.equal(importacaoParcial.labHistory[0].values.hb,'10,4')
assert.equal(importacaoParcial.labHistory[0].values.neutrofilos,'70%')
assert.deepEqual(importacaoParcial.condutas,s.condutas)
assert.equal((importarExamesAutomaticosP6(s,'laboratorio',{...c,laboratorio:[{...semAbsoluto,pendencias:['HB']}]}).labHistory||[]).length,0)
const pendente={id:'pendente',data:hoje,hora:'10:00',tipo:'TC de crânio',estado:'pendente',leitura:'Laudo preliminar'}
assert.equal(importarExamesAutomaticosP6(s,'imagem',{...c,imagens:[pendente]}).examesImagem.length,0)
const conferido={id:'conferir',data:hoje,hora:'10:00',tipo:'TC de crânio',estado:'conferir',leitura:'Documento sem assinatura'}
assert.equal(importarExamesAutomaticosP6(s,'imagem',{...c,imagens:[conferido]}).examesImagem.length,0)
console.log('OK duas datas completas, rotina e troponina, importação sem duplicação, edição preservada e identidade conferida.')
