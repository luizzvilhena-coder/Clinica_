const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript')
const emptyAtb=()=>({nome:'',data:'',conc:'',vazao:'',fim:'',aprazamento:''})
const names=['Meropenem','Cefepime','Vancomicina']
const hit=(v)=>names.filter(n=>new RegExp('\\b'+n+'\\b','i').test(v)).map(nome=>({nome,abreviaturaAmbigua:false}))
const inicio=v=>hit(v.replace(/^Antibiótico:\s*/i,'')).find(a=>v.replace(/^Antibiótico:\s*/i,'').toLowerCase().startsWith(a.nome.toLowerCase()))||null
const fonte=a=>'Antibiótico: '+a.nome+' (Início: '+a.data.split('-').reverse().join('/')+')'
const uti={emptyAtb,prescricaoAuto:s=>s.atbs.filter(a=>a.nome&&!s.prescManual.some(m=>inicio(m)?.nome===a.nome)).map(fonte),prescricaoItemOculto:(a,b)=>b.includes(a)}
const aliases={antibioticoNoInicioP6:inicio,encontrarAntibioticosP6:hit,somenteNomeAntibioticoP6:v=>names.find(n=>n.toLowerCase()===v.trim().toLowerCase())||null,nomeAntibioticoCardP6:v=>inicio(v)?.nome||v}
const m={};new Function('exports','require',ts.transpileModule(fs.readFileSync('lib/troca-antibiotico-p6.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText)(m,p=>p==='./uti'?uti:p==='./antibioticos-alias-p6'?aliases:{lerProfilaxiaPrescrita:()=>null})
const anterior={...emptyAtb(),nome:'Meropenem',data:'2026-11-25'},outro={...emptyAtb(),nome:'Vancomicina',data:'2026-11-26'}
const s={atbSim:true,atbs:[anterior,outro],atbsPrev:[],prescManual:['Meropenem 1 g EV','Dipirona',''],prescManualDetalhes:{0:{dose:'1 g'},1:{dose:'500 mg'}},prescManualMarcadores:{1:{sos:true}},prescEditadosDetalhes:{[fonte(anterior)]:{dose:'1 g'}},prescOcultos:[fonte({...emptyAtb(),nome:'Cefepime',data:'2026-11-30'})],p6Integracoes:{atbRevisoes:{'Meropenem-2026-11-25-0':{conduta:'Trocar',justificativa:'Revisão'}}}}
const troca={indice:0,anterior,novo:'Cefepime',data:'2026-11-30'}
const r=m.trocarAntibioticoP6(s,troca);assert.equal(r.erro,undefined)
assert.deepEqual(r.estado.atbs.map(a=>a.nome),['Cefepime','Vancomicina'])
assert.equal(r.estado.atbs[0].data,'2026-11-30');assert.equal(r.estado.atbsPrev[0].fim,'2026-11-30')
assert.deepEqual(r.estado.prescManual,['Dipirona','']);assert.equal(r.estado.prescManualDetalhes[0].dose,'500 mg')
assert.equal(r.estado.prescManualMarcadores[0].sos,true);assert.equal(r.estado.prescOcultos.length,0)
assert.equal(Object.keys(r.estado.prescEditadosDetalhes).length,0);assert.equal(r.estado.atbs[0].conc,'')
assert.ok(m.trocarAntibioticoP6(s,{...troca,novo:'Vancomicina'}).erro)
assert.ok(m.trocarAntibioticoP6({...s,prescManual:['Meropenem + Vancomicina']},troca).erro)
assert.ok(m.trocarAntibioticoP6(r.estado,troca).erro)
assert.equal(s.atbs[0].nome,'Meropenem')
console.log('OK troca confirmada, datas, preservação de outras ordens, bloqueio de duplicata e ordem combinada.')
