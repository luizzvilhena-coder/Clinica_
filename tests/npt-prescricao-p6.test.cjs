const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const ts=require('typescript')
const React=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const root=path.resolve(__dirname,'..')
const cache=new Map()
function carregar(caminho){
 const arquivo=['','.ts','.tsx','.json'].map(ext=>path.resolve(root,caminho+ext)).find(p=>fs.existsSync(p)&&fs.statSync(p).isFile())
 if(!arquivo)throw Error('Arquivo não encontrado: '+caminho)
 if(arquivo.endsWith('.json'))return require(arquivo)
 if(cache.has(arquivo))return cache.get(arquivo).exports
 const m={exports:{}}
 cache.set(arquivo,m)
 const compilado=ts.transpileModule(fs.readFileSync(arquivo,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}})
 new Function('module','exports','require',compilado.outputText)(m,m.exports,nome=>nome.startsWith('@/')?carregar(nome.slice(2)):nome.startsWith('.')?carregar(path.resolve(path.dirname(arquivo),nome)):require(nome))
 return m.exports
}
const {limparNptPorMudancaDeViaP6,lerNptPrescricaoP6,revisarNptPrescricaoP6,rotuloNptPrescricaoP6,selecionarTipoNptPrescricaoP6}=carregar('lib/npt-prescricao-p6')
const {aplicarSelecaoPendenteP6,selecaoConfirmadaP6,desfazerSelecaoPendenteP6}=carregar('lib/selecao-prescricao-pendente-p6')
const {linhasDietaHidratacao}=carregar('lib/dieta-hidratacao')
const {NptPrescricaoP6,RevisaoNptPrescricaoP6}=carregar('components/uti/npt-prescricao-p6')
const paciente={nomeCompleto:'PACIENTE SINTÉTICO',prontuario:'TESTE-1',admissaoHospital:'2026-01-01',dietaVia:'Parenteral central',dietaVazao:'25'}
const proximo=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b)
function comPadrao(s=paciente,tipo='padrao31'){return {...s,dietaNptP6:selecionarTipoNptPrescricaoP6(s,tipo)}}
function editar(s,campo,valor){return {...s,dietaNptP6:{...s.dietaNptP6,componentes:{...s.dietaNptP6.componentes,[campo]:valor}}}}

test('o padrão permanece editável, e a revisão recalcula composição e infusão com os volumes realmente escritos',()=>{
 const estado=comPadrao()
 assert.equal(estado.dietaNptP6.componentes['np-amino10-1'],'500')
 assert.deepEqual(revisarNptPrescricaoP6(estado).total,{volume:2090,kcal:2190,proteina:100})
 const editado=editar(editar(editar(estado,'np-glicose50-1','300'),'np-lip20-1','200'),'np-amino10-1','450')
 const resultado=revisarNptPrescricaoP6(editado)
 assert.deepEqual(resultado.total,{volume:2040,kcal:2185,proteina:95})
 proximo(resultado.dia.kcal,1090*600/990)
 proximo(resultado.dia.proteina,45*600/990)
 assert.equal(revisarNptPrescricaoP6({...editado,dietaVazao:'0'}).dia.volume,0)
 assert.match(revisarNptPrescricaoP6({...editado,dietaVazao:''}).motivoDia,/velocidade/)
 assert.equal(linhasDietaHidratacao(editado)[0],'Dieta: Parenteral central — 25 ML/H')
})

test('individual mantém edições; outro padrão não carrega volumes, bolsa ou densidade usados anteriormente',()=>{
 const base=editar(editar(editar(comPadrao(),'np-amino10-1','450'),'npt-kcal-lip20','1,23'),'bolsasDia','3')
 const individual=comPadrao(base,'individual')
 assert.equal(individual.dietaNptP6.componentes['np-amino10-1'],'450')
 const outro=comPadrao(individual,'padrao21')
 assert.equal(outro.dietaNptP6.componentes['np-amino10-1'],'500')
 for(const chave of ['np-lip20-1','npt-kcal-lip20','bolsasDia'])assert.equal(outro.dietaNptP6.componentes[chave],undefined)
 assert.match(revisarNptPrescricaoP6(base).motivoDia,/bolsas/)
 const invalido=editar(base,'np-amino10-1','-25')
 assert.match(revisarNptPrescricaoP6(invalido).aviso,/Aminoácidos/)
 assert.equal(rotuloNptPrescricaoP6(invalido),'')
})

test('revisão ignora a composição de outra internação e dietas não parenterais',()=>{
 const npt=comPadrao()
 for(const fora of [{...npt,admissaoHospital:'2026-02-01'},{...npt,prontuario:'TESTE-2'},{...npt,dietaVia:'Enteral'}]){
  assert.equal(lerNptPrescricaoP6(fora),undefined)
  assert.equal(revisarNptPrescricaoP6(fora).total,undefined)
  assert.doesNotMatch(linhasDietaHidratacao(fora)[0],/Padrão/)
 }
})

test('mudanças de via não usam a vazão enteral como NPT nem carregam a composição por outra via',()=>{
 const limpeza={dietaNptP6:undefined,dietaVazao:''}
 assert.deepEqual(limparNptPorMudancaDeViaP6('Enteral','Parenteral central'),limpeza)
 assert.deepEqual(limparNptPorMudancaDeViaP6('Parenteral central','Parenteral periférica'),limpeza)
 assert.deepEqual(limparNptPorMudancaDeViaP6('Parenteral central','Enteral'),limpeza)
 assert.deepEqual(limparNptPorMudancaDeViaP6('Via Oral','Enteral'),{})
})

test('confirmar leva a composição ao estado que a revisão lê; edição concorrente é rejeitada',()=>{
 const rascunho=comPadrao(),aplicado=aplicarSelecaoPendenteP6(paciente,rascunho,{...paciente,peso:'78'})
 assert.equal(aplicado.peso,'78')
 assert.equal(selecaoConfirmadaP6(paciente,aplicado,aplicado),true)
 assert.equal(selecaoConfirmadaP6(paciente,aplicado,{...aplicado,dietaNptP6:undefined}),false)
 assert.equal(desfazerSelecaoPendenteP6(paciente,aplicado,aplicado).dietaNptP6,undefined)
 assert.throws(()=>aplicarSelecaoPendenteP6(paciente,rascunho,comPadrao(paciente,'nefro')),/outra tela/)
})

test('editor da prescrição mostra os campos editáveis; a revisão mostra valores sem editar nem somar ao VET',()=>{
 const s=comPadrao()
 const editor=renderToStaticMarkup(React.createElement(NptPrescricaoP6,{s,set:()=>{throw Error('Não salvar ao renderizar')}}))
 assert.match(editor,/Tipo de NPT/)
 assert.match(editor,/Aminoácidos 10% — 1ª etapa \(mL\)/)
 assert.match(editor,/Glicose 50% — 2ª etapa \(mL\)/)
 assert.match(editor,/Emulsão lipídica 20% — 1ª etapa \(mL\)/)
 assert.match(editor,/Energia \(kcal\)/)
 assert.match(editor,/Proteína \(g\)/)
 const revisao=renderToStaticMarkup(React.createElement(RevisaoNptPrescricaoP6,{s}))
 assert.match(revisao,/Revisão da NPT prescrita/)
 assert.match(revisao,/não do aporte recebido/)
 assert.match(revisao,/Não foi somada ao total de ofertas do VET/)
 assert.doesNotMatch(revisao,/<input/)
})

test('prescrição simples preserva a NPT anterior em rascunho e histórico; VET só a mostra para via parenteral',()=>{
 const arquivo=(nome)=>fs.readFileSync(path.join(root,nome),'utf8')
 const presc=arquivo('components/uti/sections/prescricao.tsx')
 assert.doesNotMatch(presc,/revisarNptPrescricaoP6/)
 assert.equal(presc.match(/dietaNptP6:lerNptPrescricaoP6\(s\)/g)?.length,2)
 assert.match(presc,/dietaNptP6:snap\.dietaNptP6/)
 const {DietaHidratacao}=carregar('components/uti/dieta-hidratacao')
 const html=renderToStaticMarkup(React.createElement(DietaHidratacao,{s:{...comPadrao(),dietaVazao:'80'},parte:'dieta',prescricao:true,set(){}}))
 assert.match(html,/aria-label="Dieta"/)
 assert.match(html,/aria-label="Tipo de dieta"/)
 assert.match(html,/value="80"/)
 assert.doesNotMatch(html,/kcal|Padrão 3:1|composição da NPT/i)
 assert.match(arquivo('components/uti/metas-nutricionais.tsx'),/viaNptPrescricaoP6\(s.dietaVia\)&&<RevisaoNptPrescricaoP6/)
})
