const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const jsx=(type,props,key)=>({type,props:props||{},key})
const load=p=>{
 const src=fs.readFileSync(p,'utf8')
 const code=ts.transpileModule(src,{compilerOptions:{module:1,jsx:4,target:99}}).outputText
 const m={exports:{}}
 new Function('require','module','exports',code)(id=>id==='react/jsx-runtime'?{jsx,jsxs:jsx}:id==='react'?new Proxy({},{get:()=>()=>{throw Error('Conteúdo protegido não deve executar hooks')}}):id==='@/lib/setores-p6'?{rotuloLeitoP6:()=> '01'}:{},m,m.exports)
 return m.exports
}
for(const [p,nome] of [['components/uti/resumo-bundle.tsx','ResumoBundle'],['components/uti/sections/bundle-uti.tsx','BundleUti']]){
 const render=load(p)[nome]
 assert.ok(render({premium:false}))
 assert.ok(render({}))
 assert.ok(render({premium:true}))
}
const {NavegacaoResumos}=load('components/uti/navegacao-resumos.tsx')
const base={leitos:[1],leito:1,setor:'UTI',onLeito:()=>{},onApp:()=>{},onResumo:()=>{}}
function acoes(tree){
 const nav=tree.props.children.find(n=>n&&n.props?.className==='p6-resumos-acoes')
 return nav.props.children.map(n=>n.props.children[0])
}
for(const pareada of [true,false]){
 assert.deepEqual(acoes(NavegacaoResumos({...base,area:'resumo',pareada})),['Retornar ao app','Resumo dos leitos'])
 assert.deepEqual(acoes(NavegacaoResumos({...base,area:'resumo',pareada,onBundle:()=>{}})),['Retornar ao app','Bundle'])
}
const source=fs.readFileSync('components/uti/painel.tsx','utf8')
const ast=ts.createSourceFile('painel.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
function procurar(nome){let found;function visit(n){if(ts.isVariableDeclaration(n)&&n.name.getText(ast)===nome)found=n.initializer;ts.forEachChild(n,visit)}visit(ast);return found.getText(ast)}
for(const nome of ['abrirResumoBundle','abrirTopicoLateral']){
 const code=ts.transpileModule('const f='+procurar(nome),{compilerOptions:{target:99,module:1}}).outputText
 const fn=new Function('bundleDisponivel',code+';return f;')(false)
 assert.doesNotThrow(()=>fn('bundle-hidratacao'))
}
assert.ok(source.includes("querySelector<HTMLButtonElement>('button.p6-bundle-titulo-fechar')"))
assert.ok(source.includes('const bundleDisponivel=usaBundleUti(setor)'));
console.log('OK: bundle disponível na área normal e premium; navegação e acessos por setor preservados.')

