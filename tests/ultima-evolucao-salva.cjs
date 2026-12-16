const fs=require('node:fs'),assert=require('node:assert/strict');
const ts=require('typescript');
function modulo(repo,file,imports={},globals={}){const module={exports:{}};const ctx={module,exports:module.exports,console,Date,URL,URLSearchParams,crypto:require('node:crypto').webcrypto,...globals,require:p=>imports[p]||{}};new Function(...Object.keys(ctx),ts.transpileModule(fs.readFileSync(repo+'/'+file,'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(...Object.values(ctx));return module.exports;}
(async()=>{for(const repo of [require('node:path').resolve(__dirname,'..')]){
 const tipos=modulo(repo,'lib/documento-evolucoes.ts');
 assert.equal(tipos.setorDocumentoEvolucoes({titulo:'EVOLUÇÕES UTI 2 • ÍMPARES 321 A 339'}),'UTI 2 - 321');
 const banco=new Map();let consultado='',falhar=false;
 const db={from:()=>{let scope;const b={select:()=>b,eq:(key,value)=>{scope=value;return b},maybeSingle:async()=>({data:banco.get(scope)||null})};return b},rpc:async(name,args)=>{
  assert.equal(name,'guardar_passagem_editavel');assert.equal(args.p_versao,false);assert.ok(args.p_escopo.startsWith('evolucoes:'));
  const anterior=banco.get(args.p_escopo);if((anterior?.revisao||0)!==args.p_revisao)return {error:{message:'CONFLITO_VERSAO'}};
  const revisao=(anterior?.revisao||0)+1;banco.set(args.p_escopo,{documento:JSON.parse(JSON.stringify(args.p_documento)),revisao,atualizado_em:new Date().toISOString()});return {data:revisao};
 }};
 const route=modulo(repo,'app/api/evolucoes-editaveis/route.ts',{'@/lib/contexto-profissional-server':{comAutorRota:fn=>fn},'next/server':{NextResponse:{json:(data,options)=>({status:options?.status||200,ok:!options?.status||options.status<300,json:async()=>data})}},'@/lib/supabase-server':{supabaseServer:()=>db},'@/lib/documento-evolucoes':tipos,'@/lib/setores-p6':{setorP6:value=>['UTI','UTI 2 - 321'].includes(value)?value:null}});
 const request=(url,body,mode='edicao',logged=true)=>({nextUrl:new URL('https://teste'+url),text:async()=>JSON.stringify(body),cookies:{get:name=>({value:name==='clinica_auth'?(logged?'ok':'negado'):mode})}});
 const bridge=async(url,options={})=>{if(falhar)throw Error('offline');consultado=url;return route[options.method||'GET'](request(url,options.body?JSON.parse(options.body):null))};
 const criarNavegador=()=>{const storage={};return {storage,client:modulo(repo,'lib/abrir-evolucoes-editaveis.ts',{'./documento-evolucoes':tipos},{fetch:bridge,localStorage:new Proxy({getItem:key=>storage[key]||null,setItem:(key,value)=>storage[key]=value},{ownKeys:()=>Object.keys(storage),getOwnPropertyDescriptor:()=>({enumerable:true,configurable:true})}),window:{open:()=>({location:{},close(){}}),alert(){}}})}};
 const pc=criarNavegador(),doc={titulo:'EVOLUÇÕES UTI',arquivo:'teste.pdf',setor:'UTI',secoes:[{titulo:'LEITO TESTE',texto:'Texto inicial'}]};
 let estado=await pc.client.consultarUltimasEvolucoes('UTI');assert.equal(estado.documento,null);assert.equal(estado.revisao,0);
 const salva=await pc.client.salvarUltimasEvolucoes('UTI',doc,0);assert.equal(salva.revisao,1);
 // Novo dispositivo sem cache reabre o conteúdo salvo no servidor.
 const telefone=criarNavegador();estado=await telefone.client.consultarUltimasEvolucoes('UTI');assert.equal(estado.documento.secoes[0].texto,'Texto inicial');assert.deepEqual(telefone.storage,{});
 const editada=JSON.parse(JSON.stringify(estado.documento));editada.secoes[0].texto='Última edição revisada';
 await telefone.client.salvarUltimasEvolucoes('UTI',editada,estado.revisao);
 const reaberta=await pc.client.consultarUltimasEvolucoes('UTI');assert.equal(reaberta.revisao,2);assert.equal(reaberta.documento.secoes[0].texto,'Última edição revisada');
 // Gerar uma nova cópia não substitui a última salva.
 pc.client.abrirEvolucoesEditaveis('nova.pdf','NOVA EVOLUÇÃO',[{heading:'LEITO',lines:['Cópia ainda não salva']}]);
 assert.equal((await pc.client.consultarUltimasEvolucoes('UTI')).documento.secoes[0].texto,'Última edição revisada');
 await assert.rejects(()=>pc.client.salvarUltimasEvolucoes('UTI',doc,1),/Outra aba/);
 assert.equal((await pc.client.consultarUltimasEvolucoes('UTI')).documento.secoes[0].texto,'Última edição revisada');
 let r=await route.POST(request('/api/evolucoes-editaveis?setor=UTI',{documento:doc,revisao:2},'visualizacao'));assert.equal(r.status,403);
 r=await route.GET(request('/api/evolucoes-editaveis?setor=UTI',null,'edicao',false));assert.equal(r.status,401);
 r=await route.POST(request('/api/evolucoes-editaveis?setor=UTI',{documento:{titulo:'inválido'},revisao:2}));assert.equal(r.status,400);
 falhar=true;await assert.rejects(()=>telefone.client.salvarUltimasEvolucoes('UTI',doc,2),/offline/);falhar=false;
 assert.equal((await pc.client.consultarUltimasEvolucoes('UTI')).revisao,2);
 if(!repo.endsWith('psm-roberto-macedo-v2')){assert.equal((await pc.client.consultarUltimasEvolucoes('UTI 2 - 321')).documento,null);assert.ok(consultado.includes('UTI%202%20-%20321'))}
 // Cópias legadas continuam recuperáveis no navegador.
 pc.storage['p6-evolucoes-editaveis-antiga']=JSON.stringify(doc);
 assert.ok(pc.client.buscarCopiasLocaisEvolucoes('UTI').some(c=>c.chave==='p6-evolucoes-editaveis-antiga'));
 console.log(repo+': salvar, reabrir sem cache, reeditar, preservar última ao gerar nova, conflito e cópia antiga verificados');
}})().catch(e=>{console.error(e);process.exitCode=1});
