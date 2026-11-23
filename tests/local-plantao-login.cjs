const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {lerLocalPlantao,CHAVE_LOCAL_PLANTAO}=load('lib/local-plantao.ts');
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}};
const ast=ts.createSourceFile('login.tsx',fs.readFileSync('app/login/page.tsx','utf8'),99,true,4);let submit;
function walk(n){if(ts.isFunctionDeclaration(n)&&n.name?.text==='submit')submit=n.getText(ast);ts.forEachChild(n,walk)}walk(ast);assert.ok(submit);
async function entrar(hospital,ok,localStorage,sessionStorage){let navegou=false;
 const fn=new Function('hospital','modo','profissional','password','setBusy','setError','fetch','localStorage','sessionStorage','location','CHAVE_LOCAL_PLANTAO','CHAVE_CONFIRMACAO_PLANTAO','plantaoAtual','URLSearchParams',ts.transpileModule(submit+'\nreturn submit',{compilerOptions:{target:99}}).outputText)(hospital,'plantao','MÉDICO TESTE','teste',()=>{},()=>{},async()=>({ok}),localStorage,sessionStorage,{replace:()=>{navegou=true},search:''},CHAVE_LOCAL_PLANTAO,'confirmacao',()=>({chave:'plantao'}),URLSearchParams);
 await fn({preventDefault(){}});return navegou;
}
(async()=>{
 const local=storage(),sessao=storage();local.setItem(CHAVE_LOCAL_PLANTAO,'Guamá');
 assert.equal(await entrar(' Abelardo Santos ',true,local,sessao),true);assert.equal(lerLocalPlantao(local,sessao),'Abelardo Santos');
 local.setItem(CHAVE_LOCAL_PLANTAO,'Nome antigo compartilhado');assert.equal(lerLocalPlantao(local,sessao),'Abelardo Santos');
 assert.equal(await entrar('Outro local',false,local,sessao),false);assert.equal(lerLocalPlantao(local,sessao),'Abelardo Santos','login recusado não altera local atual');
 await entrar('Hospital com nome livre — Unidade 2',true,local,sessao);assert.equal(lerLocalPlantao(local,sessao),'Hospital com nome livre — Unidade 2');
 assert.equal(lerLocalPlantao(local,storage()),'Hospital com nome livre — Unidade 2');
 console.log('OK: local livre no login, prioridade da sessão, recusa de senha e compatibilidade com sessões anteriores.');
})().catch(e=>{console.error(e);process.exitCode=1});
