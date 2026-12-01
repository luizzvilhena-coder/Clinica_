const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript')
const emptyAtb=()=>({nome:'',data:'',conc:'',vazao:'',fim:'',aprazamento:''})
const nomes=['Meropenem','Cefepime','Vancomicina','Amicacina']
const hits=v=>nomes.filter(n=>new RegExp('\\b'+n+'\\b','i').test(v)).map(nome=>({nome,abreviaturaAmbigua:false}))
const inicio=v=>hits(v).find(a=>v.replace(/^Antibiótico:\s*/i,'').toLowerCase().startsWith(a.nome.toLowerCase()))||null
const fonte=a=>'Antibiótico: '+a.nome+' (Início: '+a.data.split('-').reverse().join('/')+')'
const uti={emptyAtb,prescricaoAuto:s=>[...s.atbs.filter(a=>a.nome).map(fonte),'Dipirona'],prescricaoItemOculto:(a,b)=>b.includes(a)}
const deps={antibioticoNoInicioP6:inicio,encontrarAntibioticosP6:hits,somenteNomeAntibioticoP6:v=>nomes.find(n=>n.toLowerCase()===v.trim().toLowerCase())||null,nomeAntibioticoCardP6:v=>inicio(v)?.nome||v}
const m={};new Function('exports','require',ts.transpileModule(fs.readFileSync('lib/troca-antibiotico-p6.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText)(m,p=>p==='./uti'?uti:p==='./antibioticos-alias-p6'?deps:{lerProfilaxiaPrescrita:()=>null})
const a={...emptyAtb(),nome:'Meropenem',data:'2026-11-25',conc:'1 g'},b={...emptyAtb(),nome:'Vancomicina',data:'2026-11-26'},prev={...emptyAtb(),nome:'Amicacina',fim:'2026-11-24'}
const data='2026-11-30',novo={...emptyAtb(),nome:'Cefepime',data}
const s={atbSim:true,atbs:[a,b],atbPrevSim:true,atbsPrev:[prev],prescManual:['Dipirona',''],prescManualDetalhes:{0:{quantidade:'1'}},prescEscolhas:{'2-0':'prescricao'},prescOcultos:[fonte(novo)],prescEditadosDetalhes:{[fonte(a)]:{quantidade:'2'},[fonte(novo)]:{quantidade:'3'}},p6Integracoes:{atbRevisoes:{'Meropenem-2026-11-25-0':{conduta:'Manter'}}}}
const r=m.escalonarAntibioticoP6(s,'Cefepime',data)
assert.equal(r.erro,undefined)
assert.deepEqual(r.estado.atbs,[a,b,novo])
assert.deepEqual(r.estado.atbsPrev,[prev])
assert.deepEqual(r.estado.prescManual,s.prescManual)
assert.deepEqual(r.estado.prescManualDetalhes,s.prescManualDetalhes)
assert.deepEqual(r.estado.prescEditadosDetalhes,{[fonte(a)]:{quantidade:'2'}})
assert.equal(r.estado.prescOcultos.length,0)
assert.deepEqual(r.estado.prescEscolhas,{'3-0':'prescricao'})
assert.deepEqual(r.estado.p6Integracoes.atbRevisoes,s.p6Integracoes.atbRevisoes)
assert.deepEqual(r.estado.p6Integracoes.atbEscalonamentos[data],{decisao:'Sim',adicionados:['Cefepime']})
assert.ok(m.escalonarAntibioticoP6(r.estado,'Cefepime',data).erro)
assert.ok(m.escalonarAntibioticoP6({...s,prescManual:['Cefepime 2 g']},'Cefepime',data).erro)
assert.ok(m.escalonarAntibioticoP6({...s,atbSim:false},'Cefepime',data).erro)
assert.equal(s.atbs.length,2)
console.log('OK: acréscimo sem suspensão, datas, posologia preservada, registro e duplicidade.')
