const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito,prescricaoVisualAtual}=load('lib/uti')
const {medicacoesPassagemP6,aguardarPrescricoesP6}=load('lib/prescricao-passagem-p6')
const {montarPassagem}=load('components/uti/relatorio-plantao')
const ficha=()=>({...createLeito(),nomeCompleto:'FICTÍCIO A',prontuario:'TESTE A',
 prescManual:['ALFA','BETA','GAMA','DELTA','EPSILON','ZETA','ETA','TETA'],
 prescManualDetalhes:{0:{dose:'10 mg',via:'VO',aprazamento:'8/8h'},3:{dose:'20 mg',via:'EV'},4:{aprazamento:'Dose única'},5:{modoAdministracao:'SE DOR'},6:{aprazamento:'ACM'}},
 prescManualMarcadores:{1:{sos:true},2:{acm:true}}})
const linhas=bed=>{
 const lista=bed.columns.flatMap(col=>col.entries)
 const i=lista.findIndex(x=>x.label==='PRESCRIÇÃO')
 return i<0?[]:lista.slice(i).map(x=>x.text)
}
test('prescrição atual com e sem horário, dose única, dose e via em campos separados',()=>{
 const s=ficha(),antes=structuredClone(s)
 assert.equal(prescricaoVisualAtual(s).length,8)
 assert.deepEqual(medicacoesPassagemP6(s),['ALFA · 10 mg · VO · 8/8h','EPSILON · Dose única','DELTA · 20 mg · EV','TETA'])
 assert.deepEqual(s,antes)
})
test('SOS e ACM ficam de fora mesmo associados a um horário, via ou modo de administração',()=>{
 for(const condicao of ['SOS','s.o.s.','S/N','se necessário','SE NECESSÁRIA','ACM','A.C.M.','a critério médico','A CRITERIO DO MEDICO','SE FEBRE']){
  for(const campo of ['texto','aprazamento','modoAdministracao']){
   const s={...createLeito(),prescManual:['ALFA EV 8/8H'+(campo==='texto'?' '+condicao:'')],prescManualDetalhes:{0:campo==='texto'?{}:{[campo]:condicao}}}
   assert.deepEqual(medicacoesPassagemP6(s),[],condicao+' em '+campo)
  }
 }
})
test('linhas automáticas usam as edições e marcações da origem correta',()=>{
 const s={...createLeito(),atbSim:true,atbs:[{nome:'FICTÍCIO X',data:'2026-12-10'}],sedoSim:true,sedo:{fentanil:{on:true,vazao:'5'}}}
 const chave=prescricaoVisualAtual(s).find(i=>i.texto.includes('FICTÍCIO X')).sourceText
 s.prescEditados={[chave]:'ATUAL X'}
 s.prescEditadosDetalhes={[chave]:{dose:'1 g',aprazamento:'48/48h',via:'EV'}}
 assert.ok(medicacoesPassagemP6(s).includes('ATUAL X · 1 g · EV · 48/48h'))
 assert.ok(medicacoesPassagemP6(s).some(l=>/FENTANIL.*5 ML\/H/i.test(l)))
 for(const flag of ['sos','acm']){
  s.prescEditadosMarcadores={[chave]:{[flag]:true}}
  assert.ok(!medicacoesPassagemP6(s).some(l=>l.includes('ATUAL X')))
 }
 s.prescEditadosMarcadores={};s.prescOcultos=[chave]
 assert.ok(!medicacoesPassagemP6(s).some(l=>l.includes('ATUAL X')))
})
test('preserva instruções diferentes, sem presumir equivalências nem recuperar itens do histórico',()=>{
 const s={...createLeito(),prescManual:['UM','UM','DOIS EV 8/8H','DIPIRONA 1 AMPOLA','CUIDADO: ROTINA','SUSPENSO X','Y STOP','Z',''],
 prescManualDetalhes:{0:{dose:'2 mg',via:'SNG/SNE',aprazamento:'À NOITE'},1:{dose:'1 mg',via:'SNG/SNE',aprazamento:'PELA MANHÃ'},2:{via:'EV',aprazamento:'8/8h'},7:{apresentacao:'50 mg/ml',quantidade:'1/2',unidade:'Ampola',modoAdministracao:'INFUSÃO CONTÍNUA'}},
 prescricaoHistorico:[{itens:['ANTIGO']}],dietaVia:'Oral',hidroVia:'venosa',hidroSol:'SF 0,9%'}
 const lista=medicacoesPassagemP6(s)
 assert.equal(lista.length,5)
 assert.ok(lista.includes('UM · 2 mg · SNG/SNE · À NOITE'))
 assert.ok(lista.includes('UM · 1 mg · SNG/SNE · PELA MANHÃ'))
 assert.ok(lista.includes('DOIS EV 8/8H'))
 assert.ok(lista.includes('DIPIRONA 1 AMPOLA'))
 assert.ok(lista.includes('Z · APRES. 50 mg/ml · 1/2 Ampola · INFUSÃO CONTÍNUA'))
})
test('PDF e passagem editável recebem todas as linhas elegíveis, separadas por paciente',async t=>{
 const {parse}=require('next/dist/compiled/node-html-parser')
 const anterior={DOMParser:global.DOMParser,fetch:global.fetch}
 t.after(()=>Object.assign(global,anterior))
 global.DOMParser=class{parseFromString(html){return parse(html)}}
 const outro={...createLeito(),nomeCompleto:'FICTÍCIO B',prescManual:Array.from({length:65},(_,i)=>'ITEM B '+i)}
 global.fetch=async()=>({ok:true,json:async()=>({leitos:[{numero:2,dados:outro},{numero:1,dados:ficha()}]})})
 for(const editavel of [false,true]){
  const [a,b]=await montarPassagem('2026-12-16','UTI',true,editavel)
  assert.deepEqual(linhas(a),['ALFA · 10 MG · VO · 8/8H','EPSILON · DOSE ÚNICA','DELTA · 20 MG · EV','TETA'])
  assert.deepEqual(linhas(b),outro.prescManual)
 }
 const [normal]=await montarPassagem('2026-12-16','UTI',false)
 assert.deepEqual(linhas(normal),[])
})
test('aguarda a edição pendente antes do GET e avisa se o banco não confirmou',async t=>{
 const anterior={window:global.window,CustomEvent:global.CustomEvent,fetch:global.fetch}
 t.after(()=>Object.assign(global,anterior))
 global.window=new EventTarget()
 global.CustomEvent=class extends Event{constructor(tipo,op){super(tipo);this.detail=op.detail}}
 const src=fs.readFileSync('components/uti/leito-card.tsx','utf8')
 const a=src.indexOf('  useEffect(()=>{\n    const prepararPassagem='),b=src.indexOf('\n  useEffect(',a+1)
 assert.ok(a>0&&b>a)
 let liberar,consultas=0
 const ctx={window,numero:3,setor:'UTI',somenteLeitura:false,dirtyRef:{current:true},sendingRef:{current:null},limpandoRef:{current:false},
  serverSnapshotRef:{current:ficha()},stateRef:{current:{...ficha(),prescManual:['FICHA NOVA']}},medicacoesPassagemP6,
  mesmoConteudo:load('lib/confirmar-salvamento').mesmoConteudo,useEffect:f=>f(),
  sincronizarLeito:()=>new Promise(resolve=>{liberar=ok=>{if(ok){ctx.dirtyRef.current=false;ctx.serverSnapshotRef.current=ctx.stateRef.current}resolve(ok)}})}
 vm.runInNewContext(ts.transpileModule(src.slice(a,b),{compilerOptions:{target:99}}).outputText,ctx)
 global.fetch=async()=>{consultas++;return {ok:true,json:async()=>({leitos:[]})}}
 await aguardarPrescricoesP6('Enfermaria');assert.equal(liberar,undefined)
 const primeira=montarPassagem('2026-12-16','UTI',true)
 assert.equal(consultas,0);liberar(true);await primeira;assert.equal(consultas,1)
 ctx.stateRef.current=ficha();ctx.dirtyRef.current=true
 const segunda=montarPassagem('2026-12-16','UTI',true)
 liberar(false);await assert.rejects(segunda,/não confirmada.*3/);assert.equal(consultas,1)
})
