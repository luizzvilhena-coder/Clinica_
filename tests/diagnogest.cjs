const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {lerDiagnogest,unidadeLab,urlDiagnogest,resumirDiagnogest}=load('lib/diagnogest-server')
const {abrirPortal}=load('lib/mobilemed-server')
const {salvarLabGasoP6,labGasoSalvoP6}=load('lib/laboratorio-gasometria-p6')
const {createLeito}=load('lib/uti')
const p={...createLeito(),nomeCompleto:'Pessoa Fictícia',dataNascimento:'1990-02-01',admissaoHospital:'2026-01-10'}
const guama='2694778',pinotti='2337339'
const texto='Paciente: Pessoa Fictícia\nData de nascimento: 01/02/1990\nMaterial: Soro Coleta: 10/01/2026 07:00\nCreatinina: 0,9\nUreia: 29\nHIV 1 e 2\nResultado: Amostra não reagente\nLiberado em: 11/01/2026'
assert(unidadeLab('PSM MARIO PONOTTI',pinotti))
assert(!unidadeLab('PSM MARIO PONOTTI',guama))
assert(!unidadeLab('Guamá',pinotti))
assert(unidadeLab('Guamá',guama))
for(const dados of [{dataNascimento:'1990-03-01'},{nomeCompleto:'Pessoa Fictícia Filha'},{admissaoHospital:'2026-01-11'}])assert.deepEqual(resumirDiagnogest(texto,{...p,...dados},'2026-01-14'),[])
const [bloco]=resumirDiagnogest(texto,p,'2026-01-14')
assert.match(bloco.text,/HIV não reagente/i)
assert.match(bloco.text,/CR 0,9/)
assert.match(bloco.text,/UR 29/)
assert(!bloco.text.includes('Fictícia'))
assert.equal(bloco.date,'2026-01-10')
assert.equal(bloco.horaColeta,'07:00')
const st=salvarLabGasoP6(p,[bloco])
assert(labGasoSalvoP6(st,bloco))
assert.equal(salvarLabGasoP6(st,[bloco]).labHistory.length,1)
async function testar(){
 const {browser,page}=await abrirPortal('dgs.shiftcloud.com.br')
 try{
  const html='<input id=control_42><input id=control_45 type=password><button>Entrar</button><a id=nomeUsuario>PSM MARIO PONOTTI</a><a id=a_41>Paciente</a><input id=input_97><table><thead><tr><th>Nome</th><th>Data nasc.</th></tr></thead><tbody><tr><td>Pessoa Fictícia</td><td>01/11/1998</td></tr><tr onclick="document.querySelector(\\x27#resultado\\x27).hidden=false"><td>Pessoa Fictícia</td><td>01/02/1990</td></tr></tbody></table><button hidden id=resultado onclick="document.querySelector(\\x27#laudo\\x27).hidden=false">Visualizar resultados</button><div id=laudo hidden>'+texto.replaceAll('\n','<br>')+'</div>'
  await page.route('**/*',r=>r.request().url()===urlDiagnogest?r.fulfill({contentType:'text/html; charset=utf-8',body:html.replaceAll('\\x27',"'")}):r.abort())
  const r=await lerDiagnogest(page,{usuario:'teste',senha:'exemplo'},p,pinotti)
  assert.equal(r.estado,'liberado')
  assert.equal(r.blocos[0].id,bloco.id)
  console.log('OK · laboratório simulado, pacientes homônimos, coleta, confirmação, resumo e não reagente.')
 }finally{await browser.close()}
}
testar().catch(e=>{console.error(e);process.exitCode=1})
