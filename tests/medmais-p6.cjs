const {test}=require('node:test')
const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {lerPdfMedmaisP6}=load('lib/medmais-server-p6')
const {lerLocalPlantao,gravarLocalPlantao}=load('lib/local-plantao')
const {LOCAIS_PLANTAO_P6,CNES_MACEDO_P6}=load('lib/hospitais-documentos-p6')
const {unidadePlantao}=load('lib/portal-imagem')
const {proximaUnidadeLaboratorioP6}=load('lib/unidade-consulta-laboratorio-p6')
test('três locais, Sala Vermelha independente e nenhuma troca do MED+ para o DGS',()=>{
 const valores=new Map(),store={getItem:k=>valores.get(k)??null,setItem:(k,v)=>valores.set(k,v)}
 assert.deepEqual(LOCAIS_PLANTAO_P6.map(h=>unidadePlantao(h.local)),['2337339','2694778',CNES_MACEDO_P6])
 gravarLocalPlantao(store,store,'Guamá','login')
 assert.equal(lerLocalPlantao(store,store,'Sala Vermelha'),'HPS Roberto Macedo')
 gravarLocalPlantao(store,store,'Mário Pinotti','Sala Vermelha')
 assert.equal(lerLocalPlantao(store,store,'Sala Vermelha'),'Mário Pinotti')
 assert.equal(lerLocalPlantao(store,store,'UTI'),'Guamá')
 assert.equal(proximaUnidadeLaboratorioP6('cadastro-ausente',CNES_MACEDO_P6).proxima,null)
})
const paciente={nomeCompleto:'Paciente Sintético',dataNascimento:'1990-02-03',admissaoHospital:'2026-12-27'}
const cab='Paciente....... PACIENTE SINTETICO\nPedido...... 123456789\nD.Nasc..... 03/02/1990\nData da Entrada... 27/12/2026 Convênio... PSRM\nNome da Mãe: TESTE\n'
const exame='CREATININA\nData e hora de coleta...... 28/12/2026 10:45\nMaterial.... Soro\nResultado........ 1,3 mg/dL\nValores de Referência\n0,5 a 1,0 mg/dL\nData Resultado Anterior\nCreatinina...... 3,4 mg/dL\n'
const liberado='Liberado eletrônicamente dia: 29/12/2026 às 09:00'
const ler=paginas=>lerPdfMedmaisP6(paginas,paciente,'123456789','2026-12-29')
test('confere todas as páginas e usa a coleta liberada sem valores históricos',()=>{
 const r=ler([cab+exame,cab+liberado])
 assert.equal(r.blocos.length,1)
 assert.equal(r.blocos[0].date,'2026-12-28');assert.equal(r.blocos[0].horaColeta,'10:45')
 assert.equal(r.blocos[0].values.creat.replace(',','.'),'1.3')
 assert.equal(ler([cab+exame]).blocos.length,0)
 assert.equal(ler([cab+exame.replace('28/12','26/12')+liberado]).blocos.length,0)
 for(const item of ['SINTETICO','03/02/1990','PSRM','123456789'])assert.equal(ler([cab+exame,cab.replace(item,'OUTRO')+liberado]),null)
})
test('cabeçalho permite escolher o Roberto Macedo na Sala Vermelha',()=>{
 const ts=require('typescript'),fs=require('node:fs'),m={exports:{}}
 const file='components/uti/cabecalho-plantao-p6.tsx'
 const codigo=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText
 let idx=0,hospital=''
 const estados=[],react={useState(v){const i=idx++;if(!(i in estados))estados[i]=v;return [estados[i],x=>estados[i]=x]},useRef:()=>({current:null}),useEffect(){}}
 const store={setItem(){}}
 const req=p=>p==='react'?react:p.startsWith('@/')?load(p.slice(2)):p.startsWith('.')?{}:require(p)
 new Function('module','exports','require','localStorage','sessionStorage',codigo)(m,m.exports,req,store,store)
 const filhos=x=>!x?.props?[]:[x,...[x.props.children].flat(Infinity).flatMap(filhos)]
 const render=()=>{idx=0;return filhos(m.exports.CabecalhoPlantaoP6({setor:'Sala Vermelha',profissional:'',hospital,onLocal:n=>hospital=n}))}
 render().find(e=>e.props['aria-label']==='Informações do plantão').props.onClick()
 const seletor=render().find(e=>e.props['aria-label']==='Local do plantão')
 const opcoes=filhos(seletor).filter(e=>e.type==='option'&&e.props.value)
 assert.equal(opcoes.length,3)
 seletor.props.onChange({target:{value:opcoes.find(e=>e.props.children==='HPS Roberto Macedo').props.value}})
 assert.equal(unidadePlantao(hospital),CNES_MACEDO_P6)
})
test('a segunda página conserva a origem, a rota dos pedidos e o filtro de nome',()=>{
 const {paginaMedmaisP6}=load('lib/medmais-server-p6')
 const filtro='?OrderSearch%5BCNOMEPACI%5D=TESTE&page=2'
 for(const rota of ['/pedidos','/pedidos/index'])assert.equal(paginaMedmaisP6(rota+filtro,'TESTE').pathname,rota)
 for(const rota of ['https://example.invalid/pedidos','/pedidos/view','/logins/login'])assert.throws(()=>paginaMedmaisP6(rota+filtro,'TESTE'))
 assert.throws(()=>paginaMedmaisP6('/pedidos'+filtro,'OUTRO'))
})
