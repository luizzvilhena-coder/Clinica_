const fs=require('node:fs'),assert=require('node:assert/strict')
const ts=require('typescript')
const rel=fs.readFileSync('components/uti/relatorio-plantao.tsx','utf8')
const edit=fs.readFileSync('app/passagem-editavel/page.tsx','utf8')
for(const [name,code] of [['passagem',rel],['editavel',edit]]){
 const parsed=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
 assert.equal(parsed.parseDiagnostics.length,0,name+': sintaxe válida')
}
assert.match(rel,/return beds\.sort\(\(a,b\)=>\(a\.leito\|\|0\)-\(b\.leito\|\|0\)\)/)
assert.doesNotMatch(rel,/pa-pb\|\|/,'nenhuma ordenação por instabilidade')
assert.match(edit,/ordenarPorLeito\(d\.beds\)\.map\(b=>/,'PDF editável em ordem numérica')
assert.match(edit,/doc\.beds\.map\(\(bed,bi\)=>\(\{bed,bi\}\)\)\.sort/,'editor em ordem numérica')
const inicio=edit.indexOf('const numeroDoLeito='),fim=edit.indexOf('const setorAtual=')
const js=ts.transpileModule(edit.slice(inicio,fim),{compilerOptions:{target:99,module:ts.ModuleKind.CommonJS}}).outputText
const f=new Function(js+';return ordenarPorLeito')
const ordenar=f()
const exemplos=[{title:'LEITO 8 — INSTÁVEL',perfil:{categoria:'instavel'}},{title:'LEITO 2 — ESTÁVEL',perfil:{categoria:'estavel'}},{title:'LEITO 10 — INSTÁVEL',perfil:{categoria:'instavel'}},{title:'LEITO 1 — OBSERVAÇÃO',perfil:{categoria:'observacao'}}]
assert.deepEqual(ordenar(exemplos).map(x=>x.title.slice(0,8)),['LEITO 1 ','LEITO 2 ','LEITO 8 ','LEITO 10'])
console.log('OK: passagem normal, editável e PDF em ordem numérica, sem reordenar pela instabilidade.')
