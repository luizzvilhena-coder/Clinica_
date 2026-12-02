const assert=require('node:assert/strict'),React=require('react'),{renderToStaticMarkup:render}=require('react-dom/server'),load=require('./helpers/carregar-ts.cjs')(),{createLeito}=load('lib/uti'),{FotosEspecialistaP6,enviarFotosEspecialistaP6}=load('components/uti/fotos-especialista'),{AvaliacaoPreviaEspecialistas}=load('components/uti/sections/problemas'),{registrosResumo}=load('components/uti/registros-resumo');
const s={...createLeito(),nomeCompleto:'PACIENTE TESTE',dataNascimento:'1980-01-01',prontuario:'123456.12'};
const foto=id=>({id,data:'2026-12-01',criadoEm:1,caminho:'especialistas/2026/'+id+'.jpg',formato:'image/jpeg'});
let html=render(React.createElement(FotosEspecialistaP6,{s,numero:2,setor:'UTI',avaliacaoId:'avaliacao',especialidade:'Especialidade livre',data:'2026-12-01',fotos:[foto('1'),foto('2')],pendentes:[],onChange:()=>{},onFotos:()=>{},onTranscricao:()=>{},desabilitado:false}));
assert.ok(html.includes('multiple=""'));assert.ok(html.includes('Ver fotos (2)'));assert.equal((html.match(/Transcrever foto/g)||[]).length,2);assert.equal((html.match(/>Excluir foto</g)||[]).length,2);
html=render(React.createElement(AvaliacaoPreviaEspecialistas,{s,numero:2,setor:'UTI',hoje:'2026-12-01',update:()=>{},set:()=>{}}));assert.ok(html.includes('Especialidade da avaliação'));assert.ok(html.includes('<datalist'));assert.ok(html.includes('Selecionar ou escrever'));
assert.ok(registrosResumo({...s,avaliacoesEspecialistasP6:[{id:'avaliacao',especialidade:'NEUROLOGIA',data:'2026-12-01',conduta:'',fotos:[foto('1'),foto('2')]}]},'especialistas')[0].texto.includes('2 foto(s)'));
(async()=>{
 const original=global.fetch,calls=[];let falhar=true;
 const pendentes=[1,2].map(n=>({id:String(n),file:new File(['foto '+n],'foto'+n+'.jpg',{type:'image/jpeg'}),url:'blob:'+n}));
 global.fetch=async(url,opts)=>{calls.push({url,form:opts.body});if(calls.length===2&&falhar){falhar=false;return Response.json({error:'Falha temporária'},{status:500})}return Response.json({foto:foto(String(calls.length))})};
 try{
  await assert.rejects(enviarFotosEspecialistaP6(s,2,'2026-12-01',pendentes,'UTI'),/Falha temporária/);
  const fotos=await enviarFotosEspecialistaP6(s,2,'2026-12-01',pendentes,'UTI');assert.equal(fotos.length,2);assert.equal(calls.length,3);assert.equal(fotos[0].id,'1');assert.ok(calls.every(c=>c.url==='/api/foto-especialista?setor=UTI'));assert.ok(calls[0].form.get('identidade').includes('123456.12'));
 }finally{global.fetch=original}
 console.log('OK: especialidade livre, múltiplas fotos sem texto, prévia com contagem, transcrição opcional e retry sem reenviar a foto já salva.');
})().catch(e=>{console.error(e);process.exit(1)});
