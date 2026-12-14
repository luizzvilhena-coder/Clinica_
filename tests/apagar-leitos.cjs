const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
const {NextRequest,NextResponse}=require('next/server'),load=require('./helpers/carregar-ts.cjs')();
const {comAutorRota,contextoAutorAtual}=load('lib/contexto-profissional-server.ts');
const {assinarAcesso,lerAcesso}=load('lib/acesso-assinado.ts');
const previo={APP_PASSWORD:process.env.APP_PASSWORD,CLINICA_SESSION_SECRET:process.env.CLINICA_SESSION_SECRET};
const url='https://teste.local/api/apagar-leitos';
const contexto={modo:'legado',autor:null,nomeLegado:'PROFISSIONAL SINTÉTICO',exp:Date.now()+60000,metodo:'POST',caminho:'/api/apagar-leitos'};
const body={senha:'SENHA_FICTICIA',justificativa:'TESTE DA LIMPEZA JUSTIFICADA',confirmacao:'APAGAR',setor:'UTI',hospital:'HOSPITAL SINTÉTICO',profissional:'PROFISSIONAL SINTÉTICO',data:'2026-11-27',turno:'Diurno'};
let reads,writes,deletes,interiores,falhaDelete,contextoEsperado=contexto;
const reset=()=>{reads=0;writes=[];deletes=[];interiores=[];falhaDelete=0};
async function interno(req){
 const assinado=await lerAcesso(req.headers.get('x-clinica-contexto'),'contexto-rota');
 assert.equal(assinado.caminho,'/api/leito');assert.equal(assinado.metodo,req.method);
 assert.equal(contextoAutorAtual().nomeLegado,contextoEsperado.nomeLegado);assert.deepEqual(contextoAutorAtual().autor,contextoEsperado.autor);assert.ok(assinado.exp<=contextoEsperado.exp);
 interiores.push({metodo:req.method,setor:new URL(req.url).searchParams.get('setor')});
}
const api={
 GET:comAutorRota(async req=>{await interno(req);reads++;return NextResponse.json({geracao:3,leitos:[{numero:1,versao:4,dados:{nomeCompleto:'FICTÍCIO 1'}},{numero:2,versao:7,dados:{nomeCompleto:'FICTÍCIO 2'}},{numero:3,versao:1,dados:{}}]})}),
 PUT:comAutorRota(async req=>{await interno(req);const b=await req.json();writes.push(b);return NextResponse.json({ok:true,versao:b.versao+1})}),
 DELETE:comAutorRota(async req=>{await interno(req);const u=new URL(req.url);if(Number(u.searchParams.get('numero'))===falhaDelete)return NextResponse.json({error:'conflito de versão'},{status:409});deletes.push(u);return NextResponse.json({ok:true})})
};
const m={exports:{}};
new Function('module','exports','require',ts.transpileModule(fs.readFileSync('app/api/apagar-leitos/route.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText)(m,m.exports,p=>p==='next/server'?{NextRequest,NextResponse}:p==='@/lib/contexto-profissional-server'?{comAutorRota,contextoAutorAtual}:p==='@/lib/acesso-assinado'?{assinarAcesso}:p==='../leito/route'?api:require(p));
async function req(campos={},c=contexto,origem='https://teste.local'){
 const headers=new Headers({'Content-Type':'application/json','Origin':origem});
 if(c)headers.set('x-clinica-contexto',await assinarAcesso(c,'contexto-rota'));
 return new NextRequest(url,{method:'POST',headers,body:JSON.stringify({...body,...campos})});
}
(async()=>{try{
 process.env.APP_PASSWORD='SENHA_FICTICIA';process.env.CLINICA_SESSION_SECRET='SEGREDO_SINTÉTICO_DE_TESTE';reset();
 for(const c of [null,{...contexto,caminho:'/api/leito'},{...contexto,metodo:'GET'},{...contexto,exp:Date.now()-1}]){const r=await m.exports.POST(await req({},c));assert.equal(r.status,401);assert.equal(reads,0)}
 let r=await m.exports.POST(await req({},{...contexto,modo:'visualizacao'}));assert.equal(r.status,403);assert.equal(reads,0);
 r=await m.exports.POST(await req({},contexto,'https://outra-origem.local'));assert.equal(r.status,403);assert.equal(reads,0);
 r=await m.exports.POST(await req({senha:'ERRADA'}));assert.equal(r.status,401);assert.equal(reads,0);
 for(const campos of [{justificativa:''},{confirmacao:'APAGA'}]){r=await m.exports.POST(await req(campos));assert.equal(r.status,400);assert.equal(reads,0)}
 // Reproduz o vínculo incorreto anterior com a proteção real, sem removê-la.
 const externa=(await req()).headers;r=await api.GET(new NextRequest('https://teste.local/api/leito?setor=UTI&todos=1',{headers:externa}));assert.equal(r.status,401);assert.equal(reads,0);
 for(const setor of ['UTI','Pediatria']){
  reset();r=await m.exports.POST(await req({setor}));assert.equal(r.status,200,JSON.stringify(await r.clone().json()));
  assert.deepEqual((await r.json()).apagados,[1,2]);assert.equal(reads,1);assert.equal(writes.length,2);assert.equal(deletes.length,2);
  assert.deepEqual(interiores.map(x=>x.metodo),['GET','PUT','DELETE','PUT','DELETE']);assert.ok(interiores.every(x=>x.setor===setor));
  assert.equal(writes[0].dados.limpezaPainelP6.justificativa,body.justificativa);assert.equal(writes[0].geracao,3);
  assert.equal(deletes[0].searchParams.get('versao'),'5');assert.equal(deletes[1].searchParams.get('versao'),'8');
 }
 reset();contextoEsperado={...contexto,modo:'profissional',autor:{id:'id-sintetico',nomeCompleto:'PROFISSIONAL SINTÉTICO',nomeProfissional:'TESTE',crmNumero:'0000',crmUf:'PA'}};r=await m.exports.POST(await req({},contextoEsperado));assert.equal(r.status,200);assert.deepEqual((await r.json()).apagados,[1,2]);contextoEsperado=contexto;
 reset();falhaDelete=2;r=await m.exports.POST(await req());const parcial=await r.json();assert.equal(r.status,409);assert.deepEqual(parcial.apagados,[1]);assert.match(parcial.error,/conflito de versão/);
 console.log('OK: autenticação real/chamadas internas, vínculo rota/verbo, expiração, visualização, origem, senha/confirmação, UTI/Pediatria, versões/auditoria e exclusão parcial fictícia.');
}finally{for(const [k,v] of Object.entries(previo)){if(v===undefined)delete process.env[k];else process.env[k]=v}}})().catch(e=>{console.error(e);process.exitCode=1});
