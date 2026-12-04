const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
const {editarAcrescimoP6,removerAcrescimoP6}=load('lib/prescricao-acrescimos-p6')
const base={prescManual:['MEDICAÇÃO DA PRESCRIÇÃO ATUAL'],prescricaoAcrescimos:[
 {data:'2026-12-02',itens:['ANTERIOR'],detalhes:{0:{via:'VO'}}},
 {data:'2026-12-03',itens:['A','B','C',''],detalhes:{0:{via:'EV'},1:{via:'SC'},2:{via:'VO',aprazamento:'12/12h'}},marcadores:{1:{sos:true},2:{acm:true}}}
]}
const copia=JSON.stringify(base)
const editado=editarAcrescimoP6(base,'2026-12-03',r=>({...r,detalhes:{...r.detalhes,2:{...r.detalhes[2],quantidade:'2'}}}))
assert.equal(JSON.stringify(base),copia)
assert.deepEqual(editado.prescricaoAcrescimos[0],base.prescricaoAcrescimos[0])
assert.deepEqual(editado.prescManual,base.prescManual)
const removido=removerAcrescimoP6(editado,'2026-12-03',1)
const atual=removido.prescricaoAcrescimos[1]
assert.deepEqual(atual.itens,['A','C',''])
assert.deepEqual(atual.detalhes[1],{via:'VO',aprazamento:'12/12h',quantidade:'2'})
assert.deepEqual(atual.marcadores,{1:{acm:true}})
assert.deepEqual(JSON.parse(JSON.stringify(removido)),removido)
assert.equal(editarAcrescimoP6(removido,'2026-12-03',r=>({...r,itens:['']})).prescricaoAcrescimos.length,1)

// Carrega o editor com os catálogos e formatadores reais, isolando integrações externas.
const reais=new Set(['@/lib/uti','@/lib/medication-options','@/lib/medication-presentations','@/lib/prescricao-administracao','@/lib/seccionar-prescricao','@/lib/prescricao-vias-alertas-p6','@/lib/prescricao-infusoes-p6'])
const src=fs.readFileSync('components/uti/sections/prescricao.tsx','utf8')
const code=ts.transpileModule(src+'\nexport {linhaAcrescimoP6,ItemAcrescimoPrescricaoP6,CompactoDetalhesPrescricao,OPCOES_MEDICAMENTOS_COM_APRESENTACOES,formatarLinhaPrescricaoPdf,AlertasMedicacaoPrescricaoP6,detalhesPrescricaoP6,formatarLinhaCardPrescricao};',{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText
const jsx=(type,props,key)=>({type,props:props||{},key})
const AutoCompleteInput=()=>null
const m={exports:{}}
new Function('require','module','exports',code)(p=>{
 if(reais.has(p))return load(p.slice(2))
 if(p==='react')return {useState:v=>[v,()=>{}]}
 if(p==='react/jsx-runtime')return {jsx,jsxs:jsx}
 if(p==='../form')return {AutoCompleteInput}
 return {}
},m,m.exports)
const api=m.exports
const registro={data:'2026-12-03',itens:['MEDICAMENTO LIVRE'],detalhes:{0:{dose:'7 mg',quantidade:'2',unidade:'Comprimido',via:'VO',aprazamento:'12/12h',modoAdministracao:'APÓS DIETA'}},marcadores:{0:{sos:true}}}
const linha=api.formatarLinhaPrescricaoPdf(api.linhaAcrescimoP6(registro.itens[0],0,registro))
for(const valor of ['MEDICAMENTO LIVRE','7 MG','2 COMPRIMIDO','VO','12/12H','APÓS DIETA','SOS'])assert.ok(linha.includes(valor),valor+': '+linha)
assert.ok(api.linhaAcrescimoP6('ORIENTAÇÃO LIVRE 10 ML',0,{data:'2026-12-01',itens:['ORIENTAÇÃO LIVRE 10 ML']}).includes('ORIENTAÇÃO LIVRE 10 ML'))
assert.match(api.linhaAcrescimoP6('MEDICAMENTO LIVRE SOS',0,{data:'2026-12-01',itens:['MEDICAMENTO LIVRE SOS']}),/SOS$/)
assert.ok(!api.linhaAcrescimoP6('MEDICAMENTO LIVRE SOS',0,{data:'2026-12-01',itens:['MEDICAMENTO LIVRE SOS'],marcadores:{0:{sos:false}}}).includes('SOS'))
const alteracoes=[]
const tree=api.ItemAcrescimoPrescricaoP6({texto:'',index:0,detalhe:{},premium:false,setor:'UTI',nomes:[],onTexto:(...a)=>alteracoes.push(a)})
const find=(n,pred)=>{if(!n||typeof n!=='object')return;if(pred(n))return n;for(const c of [n.props?.children].flat(Infinity)){const r=find(c,pred);if(r)return r}}
const entrada=find(tree,n=>n.type===AutoCompleteInput)
assert.equal(entrada.props.options,api.OPCOES_MEDICAMENTOS_COM_APRESENTACOES)
entrada.props.onChange('ORIENTAÇÃO TOTALMENTE LIVRE')
assert.equal(alteracoes[0][0],'ORIENTAÇÃO TOTALMENTE LIVRE')
entrada.props.onChange('DIPIRONA')
assert.equal(alteracoes[1][0],'DIPIRONA')
const preenchido=api.ItemAcrescimoPrescricaoP6({texto:'MEDICAMENTO LIVRE',index:0,detalhe:registro.detalhes[0],premium:false,setor:'UTI',nomes:[]})
const semEdicao=find(preenchido,n=>n.type==='button'&&String(n.props.children).includes('MEDICAMENTO LIVRE'))
assert.ok(semEdicao)
const paciente={...load('lib/uti').createLeito(),idade:'70',peso:'70',sexo:'Masculino',creat:'3',prescManual:['Clopidogrel 75 mg']}
let aviso=api.AlertasMedicacaoPrescricaoP6({s:paciente,texto:'Omeprazol',adicionais:['Omeprazol 40 mg']})
assert.ok(JSON.stringify(aviso).includes('reduzir o efeito antiagregante'),'interação aparece imediatamente ao acrescentar')
aviso=api.AlertasMedicacaoPrescricaoP6({s:paciente,texto:'Enoxaparina'})
assert.ok(JSON.stringify(aviso).includes('ClCr estimado'),'alerta renal aparece sem abrir edição')
const infusoes=load('lib/prescricao-infusoes-p6'),prep=load('lib/preparos-infusao')
paciente.dvaSim=true;paciente.dva.noradrenalina={...prep.padraoInfusao('noradrenalina'),on:true,vazao:'12'}
const d=api.detalhesPrescricaoP6('Noradrenalina',{},'',infusoes.detalhesInfusaoPrescricaoP6(paciente,'Noradrenalina','Noradrenalina'))
const pdf=api.formatarLinhaPrescricaoPdf(api.formatarLinhaCardPrescricao('Noradrenalina',d))
for(const texto of ['16 MG','4 AMPOLA','234 ML DE SG 5%','EV','CONTÍNUO','12 ML/H','64 MCG/ML','ACM'])assert.ok(pdf.includes(texto),texto+': '+pdf)
for(const termo of ['SG 5% 500 ML','NACL 20% 10 ML','KCL 19,1% 10 ML','ALBUMINA 20% 50 ML'])assert.ok(api.OPCOES_MEDICAMENTOS_COM_APRESENTACOES.some(t=>t.includes(termo)),termo)
console.log('OK: catálogo compartilhado, escrita livre, campos no PDF, persistência por data e exclusão sem trocar doses entre linhas.')

