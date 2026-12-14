const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
const root=process.env.RESUMO_TARGET_ROOT||process.cwd();const source=fs.readFileSync(root+'/components/uti/painel.tsx','utf8'),tree=ts.createSourceFile('painel.tsx',source,99,true,4);assert.equal(tree.parseDiagnostics.length,0);
let declaracao;function walk(n){if(ts.isVariableDeclaration(n)&&n.name.getText(tree)==='prescricaoCompletaResumo')declaracao=n.getText(tree);ts.forEachChild(n,walk)}walk(tree);assert.ok(declaracao);
const formatar=new Function(ts.transpileModule('const '+declaracao+';return prescricaoCompletaResumo',{compilerOptions:{target:99}}).outputText)();
const original={texto:'Antibiótico: Ceftriaxona (Início: 27/11/2026)',sourceText:'chave'};const s={prescEditadosDetalhes:{chave:{dose:'2 g',via:'EV',aprazamento:'12/12h'}}};
assert.equal(formatar(s,original,0),'Ceftriaxona (Início: 27/11/2026) — 2 g — EV — Horário: 12/12h');assert.equal(original.texto,'Antibiótico: Ceftriaxona (Início: 27/11/2026)');
assert.equal(formatar({}, {texto:'Antibiotico: Meropenem'},0),'Meropenem');assert.equal(formatar({}, {texto:'Antibióticos: Vancomicina'},0),'Vancomicina');assert.equal(formatar({}, {texto:'Ceftriaxona 2 g EV 12/12h'},0),'Ceftriaxona 2 g EV 12/12h');
assert.ok(!source.includes('p6-resumo-zoom-barra'));assert.ok(source.includes('rotulo="Zoom do resumo" emLinha'));const zoom=require('./helpers/carregar-ts.cjs')(root)('lib/zoom-sessao.ts');assert.equal(zoom.ZOOM_RESUMO_PADRAO,55);assert.equal(zoom.ZOOM_APLICATIVO_PADRAO,65);
console.log('OK: zoom na linha do título, padrão móvel 55%, aplicativo 65%; prefixo ATB removido só na exibição, preservando dose, via, data, horários e registros.');
