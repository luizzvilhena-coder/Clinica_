const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {lerLocalPlantao,CHAVE_LOCAL_PLANTAO}=load('lib/local-plantao.ts');
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}};
const local=storage(),sessao=storage();
local.setItem(CHAVE_LOCAL_PLANTAO,'Guamá');assert.equal(lerLocalPlantao(local,sessao),'Guamá');
sessao.setItem(CHAVE_LOCAL_PLANTAO,'Abelardo Santos');assert.equal(lerLocalPlantao(local,sessao),'Abelardo Santos');
local.setItem(CHAVE_LOCAL_PLANTAO,'Nome antigo compartilhado');assert.equal(lerLocalPlantao(local,sessao),'Abelardo Santos');
sessao.removeItem(CHAVE_LOCAL_PLANTAO);assert.equal(lerLocalPlantao(local,sessao),'Nome antigo compartilhado');
console.log('OK: local do plantão prioriza a sessão e mantém o fallback local. O formulário real é exercitado em login-simplificado-premium.cjs.');
