const fs=require('fs'),path=require('path'),assert=require('assert/strict'),vm=require('vm'),ts=require('typescript');const repo=path.resolve(__dirname,'..');
(async()=>{
const fonte=fs.readFileSync(repo+'/components/uti/leito-card.tsx','utf8');const start=fonte.indexOf('    const editar=(evento:Event)=>{');assert.ok(start>=0);const end=fonte.indexOf("    window.addEventListener('uti:editar-evolucao-completa'",start);const codigo=fonte.slice(start,end);
let dados={nomeCompleto:'TESTE A',prontuario:'A'},resultado;
const {narrativaEvolucaoP6}=require('./helpers/carregar-ts.cjs')()('lib/narrativa-evolucao-p6.ts');
const ctx={plantaoAtual:()=>({data:"2026-12-17"}),hoje:"2026-12-17",...require('./helpers/carregar-ts.cjs')()('lib/evolucao-por-autor-p6'),dirtyRef:{current:true},window:{dispatchEvent(){}},CustomEvent:class {},narrativaEvolucaoP6,limpandoRef:{current:false},document:{documentElement:{dataset:{}}},numero:1,setor:'UTI',stateRef:{current:dados},somenteLeitura:false,identidadeCondutas:(n,s,d)=>d.prontuario,crypto:require('crypto').webcrypto,Date,update:fn=>{dados=fn(dados);ctx.stateRef.current=dados},confirmarSalvamento:async fn=>fn(dados)};vm.createContext(ctx);vm.runInContext(ts.transpileModule(codigo+';globalThis.editar=editar',{compilerOptions:{target:99}}).outputText,ctx);
const enviar=(identidade,texto,salvar=false)=>ctx.editar({detail:{numero:1,setor:'UTI',identidade,texto,salvar,profissional:'MÉDICO TESTE',concluir:ok=>resultado=ok}});
enviar('A','# EVOLUÇÃO:\nPrimeira\nSegunda\n\n# CONDUTA:\nCONDUTA ANTIGA');assert.equal(dados.evolucaoRascunhoP6,'Primeira\nSegunda');assert.equal(dados.evolucoesEstruturadasP6,undefined);
enviar('A',dados.evolucaoRascunhoP6,true);await new Promise(resolve=>setImmediate(resolve));assert.equal(resultado,true);assert.equal(dados.evolucoesEstruturadasP6.length,1);assert.ok(dados.evolucoesEstruturadasP6[0].evolucao.includes('Segunda'));
dados={nomeCompleto:'TESTE B',prontuario:'B'};ctx.stateRef.current=dados;enviar('A','TEXTO ANTIGO',true);assert.equal(resultado,false);assert.equal(dados.evolucaoRascunhoP6,undefined);assert.equal(dados.evolucoesEstruturadasP6,undefined);
const painel=fs.readFileSync(repo+'/components/uti/painel.tsx','utf8');assert.ok(painel.includes('uti:flush-evolucao-completa'));assert.ok(!painel.includes('Condutas — edição direta'));assert.ok(painel.includes('<EvolucaoCompletaResumo'));
const css=fs.readFileSync(repo+'/app/globals.css','utf8');assert.ok(css.includes('grid-template-columns:minmax(0,3fr) minmax(0,2fr)'));
const foto=fs.readFileSync(repo+'/components/uti/foto-sinais-vitais-resumo.tsx','utf8');assert.ok(foto.includes('(r+90)%360'));assert.ok(foto.includes('(r+270)%360'));assert.ok(foto.includes('setRotacao(0)'));
console.log('Evolução completa: rascunho e histórico corretos, edição antiga bloqueada no próximo paciente, condutas no texto e divisão 60/40.');
})().catch(e=>{console.error(e);process.exitCode=1});
