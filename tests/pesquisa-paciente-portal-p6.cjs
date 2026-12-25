const assert=require('node:assert/strict'),{test}=require('node:test')
const {nomesPesquisaPacienteP6:nomes,pesquisarNomesPacienteP6:pesquisar}=require('../lib/pesquisa-paciente-portal-p6.ts')
test('DGS prioriza nome sem acentos e reabre a pesquisa vazia sem aceitar nascimento diferente',async()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{stripTypeScriptTypes}=require('node:module')
 const src=fs.readFileSync(path.join(__dirname,'../lib/diagnogest-server.ts'),'utf8')
 const codigo=stripTypeScriptTypes(src.slice(src.indexOf('async function abrirFichaPaciente('),src.indexOf('\nexport async function entrarDiagnogestP6(')))
 const origem='https://dgs.shiftcloud.com.br',normalizar=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim().replace(/\s+/g,' ')
 const validarCabecalho=vm.runInNewContext(stripTypeScriptTypes(src.slice(src.indexOf('function identidadeLaudo('),src.indexOf('\nfunction rotuloLab(')))+';identidadeLaudo',{normalizar,normalNome:normalizar,dataBR:s=>s.split('-').reverse().join('/')})
 for(const modo of ['lista-valida','lista-nascimento-errado','ficha-direta','aviso-sobre-campo']){
  const nascimentoCorreto=modo!=='lista-nascimento-errado'
  let tempo=100000,query='',abriu=false,filtroVazio=null;const tentados=[]
  const p={nomeCompleto:'JOÃO CONCEIÇÃO',dataNascimento:'1960-01-02',admissaoHospital:'2026-12-01'}
  let reabriu=0;const temCadastro=()=>query===(modo==='aviso-sobre-campo'?'JOÃO CONCEIÇÃO':'JOAO CONCEICAO')
  const base=()=>({first(){return this},last(){return this},filter(){return this},or(){return this},waitFor:async()=>{},isVisible:async()=>true})
  const campo={...base(),inputValue:async()=>query,press:async()=>{},getAttribute:async()=>150}
  const vazio={...base(),isVisible:async()=>!temCadastro()}
  const celulas={evaluateAll:async()=>[['JOAO CONCEICAO','JOAO CONCEICAO',''],[nascimentoCorreto?'02/01/1960':'03/01/1960','','']],nth:()=>({click:async()=>{abriu=true}})}
  const linha={locator:()=>celulas}
  const linhas={...base(),filter(o){if(o.hasNotText)filtroVazio=o.hasNotText;return this},count:async()=>temCadastro()?1:filtroVazio?.test('Nada encontrado')?0:1,all:async()=>temCadastro()?[linha]:[{locator:()=>({evaluateAll:async()=>[['Nada encontrado','','']]})}]}
  const tabela={...base(),locator:s=>s==='th'?{allTextContents:async()=>['Nome','Nascimento']}:linhas}
  const tela={url:()=>origem+'/pesquisa',waitForTimeout:async ms=>{tempo+=ms},getByText:()=>vazio,locator:s=>s.includes('input[')?campo:s==='table:visible'?tabela:s==='th'?{...base(),allTextContents:async()=>['Nome','Nascimento']}:s==='body'?{innerText:async()=>temCadastro()?modo==='ficha-direta'?'Paciente: JOAO CONCEICAO\nNascimento: 02/01/1960\nOrdens de serviço':'JOAO CONCEICAO 02/01/1960':'Nada encontrado'}:s.startsWith('[aria-busy')?{count:async()=>0}:base()}
  const abrir=vm.runInNewContext(codigo+';abrirFichaPaciente',{URL,Date:{now:()=>tempo},origem,normalizar,normalNome:normalizar,identidadeLaudo:validarCabecalho,dataBR:s=>s.split('-').reverse().join('/'),pesquisarNomesPacienteP6:pesquisar,aguardarPainel:async()=>tela,conferirUnidadeInformada:async()=>{},preencherEntrada:async(c,n)=>{query=n;tentados.push(n)}})
  const r=await abrir({},p,'2694778',()=>{},{falhas:new Set()},async()=>{reabriu++;return tela})
  assert.deepEqual(tentados,modo==='aviso-sobre-campo'?['JOAO CONCEICAO','JOÃO CONCEIÇÃO']:['JOAO CONCEICAO'])
  assert.equal(reabriu,modo==='aviso-sobre-campo'?1:0)
  assert.equal(abriu,nascimentoCorreto&&modo!=='ficha-direta')
  if(nascimentoCorreto)assert.equal(r.tela,tela)
  else assert.equal(r.estado,'nascimentoCadastro')
 }
})
test('pesquisa o nome original e a variação completa sem acentos e cedilha',()=>{
 assert.deepEqual(nomes('  JOÃO   CONCEIÇÃO DE SÁ  '),['JOAO CONCEICAO DE SA','JOÃO CONCEIÇÃO DE SÁ'])
 assert.deepEqual(nomes('JOA\u0303O CONCEIC\u0327A\u0303O'),['JOAO CONCEICAO','JOA\u0303O CONCEIC\u0327A\u0303O'])
 assert.deepEqual(nomes('Jose da Silva'),['Jose da Silva'])
})
test('tenta a grafia original após ausência confirmada da busca sem acentos',async()=>{
 const tentados=[]
 assert.equal(await pesquisar('JOÃO CONCEIÇÃO',async nome=>{tentados.push(nome);return tentados.length===1?'vazio':'encontrado'}),'encontrado')
 assert.deepEqual(tentados,['JOAO CONCEICAO','JOÃO CONCEIÇÃO'])
 for(const resultado of ['encontrado','inconclusivo']){
  let n=0
  assert.equal(await pesquisar('JOÃO CONCEIÇÃO',async()=>{n++;return resultado}),resultado)
  assert.equal(n,1)
 }
})
test('MobileMed continua exigindo nome completo, nascimento e hospital ao normalizar acentos',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{stripTypeScriptTypes}=require('node:module')
 const src=fs.readFileSync(path.join(__dirname,'../lib/mobilemed-server.ts'),'utf8')
 const codigo=stripTypeScriptTypes(src.slice(src.indexOf('export function conferirLinha('),src.indexOf('export type EtapaPortal='))).replace('export function','function')
 const normalizar=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim().replace(/\s+/g,' ')
 const conferir=vm.runInNewContext(codigo+';conferirLinha',{normalizar,unidades:{'2694778':'HPSM GUAMA HUMBERTO MARADEI'},dataValida:s=>/^\d{4}-\d{2}-\d{2}$/.test(s),createHash:require('node:crypto').createHash})
 const p={nomeCompleto:'JOÃO CONCEIÇÃO DE SÁ',dataNascimento:'1960-01-02',admissaoHospital:'2026-12-01'}
 const l={nome:'JOAO CONCEICAO DE SA',nascimento:'Nascimento: 02/01/1960',unidade:'HPSM GUAMA HUMBERTO MARADEI',data:'21/12/2026 19:00',tipo:'TC TORAX'}
 assert.ok(conferir(l,p,'2694778','2026-12-24'))
 assert.equal(conferir({...l,nascimento:'Nascimento: 03/01/1960'},p,'2694778','2026-12-24'),null)
 assert.equal(conferir({...l,nome:'JOAO DE SA'},p,'2694778','2026-12-24'),null)
 assert.equal(conferir({...l,unidade:'OUTRO HOSPITAL'},p,'2694778','2026-12-24'),null)
})
