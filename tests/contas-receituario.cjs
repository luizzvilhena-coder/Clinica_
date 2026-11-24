const fs=require('fs'),path=require('path'),ts=require('typescript'),assert=require('assert/strict');
const cache=new Map();function load(p){p=path.resolve(p);if(cache.has(p))return cache.get(p);const out={};cache.set(p,out);const code=ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:1,target:99,jsx:4}}).outputText;new Function('exports','require',code)(out,k=>k.startsWith('.')?load(path.resolve(path.dirname(p),k)+'.ts'):require(k));return out}
(async()=>{
process.env.APP_PASSWORD='codigo-de-teste';process.env.SUPABASE_SECRET_KEY='segredo-exclusivo-de-teste-nao-producao';
const perf=load('lib/profissionais.ts'),sign=load('lib/acesso-assinado.ts'),pdf=load('lib/pdf-receituario.ts'),receita=load('lib/receituario.ts'),scroll=load('lib/rolagem-cards.ts');
assert.equal(perf.UFS_BRASIL.length,27);assert.equal(new Set(perf.UFS_BRASIL.map(x=>x[0])).size,27);
assert.equal(perf.idadeProfissional('2000-12-20','2026-11-24'),25);assert.equal(perf.idadeProfissional('2000-02-30'),null);
const p=perf.validarPerfilProfissional({nomeCompleto:'Médico de Teste',nomeProfissional:'Médico Teste',crmNumero:'123',crmUf:'PA',dataNascimento:'1990-01-01'});assert.equal(p.cpf,'');assert.equal(p.cns,'');assert.throws(()=>perf.validarSenhaProfissional('123'));assert.equal(perf.destinoAposLogin('//outro.site'),'/');
const token=await sign.assinarAcesso({modo:'visualizacao',autor:null,exp:Date.now()+10000},'sessao-aplicativo');assert.equal((await sign.lerAcesso(token,'sessao-aplicativo')).modo,'visualizacao');assert.equal(await sign.lerAcesso(token+'x','sessao-aplicativo'),null);assert.equal(await sign.lerAcesso(token,'contexto-rota'),null);assert.equal(await sign.conferirSenhaAplicativo('codigo-de-teste'),true);assert.equal(await sign.conferirSenhaAplicativo('errado'),false);
const key=await receita.chavePacienteReceituario('Paciente Sintético','TESTE','2000-01-01');assert.match(key,/^[a-f0-9]{64}$/);assert.equal(scroll.destinoRolagemCard(100,500,100,40),452);
const laudo=load('lib/pdf-laudo-medico.ts');
const laudoBytes=await laudo.gerarPdfLaudoMedico({paciente:'PACIENTE SINTÉTICO',data:'2026-11-24',texto:'LAUDO DE TESTE\nObservação adicional.',hospital:'Hospital de Teste',medico:'Médico de Teste',crmNumero:'123',crmUf:'PA'});
const laudoDoc=await require('pdf-lib').PDFDocument.load(laudoBytes);
assert.equal(laudoDoc.getPageCount(),1);assert.ok(Math.abs(laudoDoc.getPage(0).getWidth()-595.28)<0.1);assert.ok(Math.abs(laudoDoc.getPage(0).getHeight()-841.89)<0.1);
const bytes=await pdf.gerarPdfReceituario({paciente:'PACIENTE SINTÉTICO',data:'2026-11-24',hospitalCnes:'2694778',texto:'TEXTO DE TESTE\n\nSegunda linha de teste.',autor:{id:null,nomeCompleto:'Médico de Teste',crmNumero:'123',crmUf:'PA',modo:'legado'}});const doc=await require('pdf-lib').PDFDocument.load(bytes);assert.equal(doc.getPageCount(),1);assert.ok(Math.abs(doc.getPage(0).getWidth()-841.89)<0.1);assert.ok(Math.abs(doc.getPage(0).getHeight()-595.28)<0.1);assert.match(doc.getAuthor(),/CRM PA 123/);fs.writeFileSync('/tmp/receituario-qa.pdf',bytes);
console.log('OK: campos/27 UFs, senha, sessão assinada, proteção de modo, destino de navegação e PDF em duas vias.');
})().catch(e=>{console.error(e);process.exitCode=1});
