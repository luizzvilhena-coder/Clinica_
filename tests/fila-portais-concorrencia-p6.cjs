const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
const metadados=load('lib/metadados-portais-server-p6')
let dados={hospital:'TESTE'},gravacoes=0
const db={from(){let novo,esperada
 const q={select(){return q},eq(k,v){if(k==='dados->>__p6PortaisRevisao')esperada=Number(v);return q},is(k,v){esperada=0;return q},update(v){novo=v.dados;return q},
 async maybeSingle(){return {data:{dados:structuredClone(dados)},error:null}},
 then(resolve,reject){const ok=(dados.__p6PortaisRevisao||0)===esperada;if(ok){dados=structuredClone(novo);gravacoes++}return Promise.resolve({data:ok?[{id:1}]:[],error:null}).then(resolve,reject)}}
 return q
}}
const fonte=fs.readFileSync('lib/exames-automaticos-server-p6.ts','utf8')+'\nexport const reservarParaTeste=reservarConta;'
const js=ts.transpileModule(fonte,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const m={exports:{}}
new Function('require','module','exports',js)(p=>p==='./metadados-portais-server-p6'?{...metadados,bancoPortaisP6:()=>db,mudarMetadadosP6:f=>metadados.mudarMetadadosP6(f,db)}:p.startsWith('./')?load('lib/'+p.slice(2)):require(p),m,m.exports)
process.env.ECLINIC_LAB_GUAMA_USUARIO='MESMA CONTA SINTETICA'
process.env.ECLINIC_LAB_PINOTTI_USUARIO='MESMA CONTA SINTETICA'
process.env.ECLINIC_LAB_GUAMA_SENHA=process.env.ECLINIC_LAB_PINOTTI_SENHA='SINTETICA'
;(async()=>{
 const resultados=await Promise.all(['2694778','2337339'].map(unidade=>m.exports.reservarParaTeste({setor:'UTI',numero:1,unidade},'laboratorio')))
 assert.equal(resultados.filter(Boolean).length,1)
 assert.equal(gravacoes,1)
 assert.equal(dados.hospital,'TESTE')
 assert.equal(Object.keys(dados[metadados.CHAVE_PORTAIS].contas).length,1)
 process.env.ECLINIC_LAB_PINOTTI_SENHA='OUTRA SENHA SINTETICA'
 const outraConta=await m.exports.reservarParaTeste({setor:'UTI',numero:1,unidade:'2337339'},'laboratorio')
 assert(outraConta,'Contas com senhas distintas mantêm reservas e sessões independentes.')
 assert.equal(Object.keys(dados[metadados.CHAVE_PORTAIS].contas).length,2)
 console.log('OK duas solicitações concorrentes para a mesma conta reservam uma única sessão, inclusive entre hospitais.')
})().catch(e=>{console.error(e);process.exitCode=1})
