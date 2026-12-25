const assert=require('node:assert/strict'),{test}=require('node:test')
const {nomesPesquisaPacienteP6:nomes,pesquisarNomesPacienteP6:pesquisar}=require('../lib/pesquisa-paciente-portal-p6.ts')
test('pesquisa o nome original e a variação completa sem acentos e cedilha',()=>{
 assert.deepEqual(nomes('  JOÃO   CONCEIÇÃO DE SÁ  '),['JOÃO CONCEIÇÃO DE SÁ','JOAO CONCEICAO DE SA'])
 assert.deepEqual(nomes('JOA\u0303O CONCEIC\u0327A\u0303O'),['JOA\u0303O CONCEIC\u0327A\u0303O','JOAO CONCEICAO'])
 assert.deepEqual(nomes('Jose da Silva'),['Jose da Silva'])
})
test('repete sem acentos só depois de ausência confirmada',async()=>{
 const tentados=[]
 assert.equal(await pesquisar('JOÃO CONCEIÇÃO',async nome=>{tentados.push(nome);return tentados.length===1?'vazio':'encontrado'}),'encontrado')
 assert.deepEqual(tentados,['JOÃO CONCEIÇÃO','JOAO CONCEICAO'])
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
