const assert=require('node:assert/strict'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),fs=require('node:fs');
const load=require('./helpers/carregar-ts.cjs')(),{NavegacaoResumos}=load('components/uti/navegacao-resumos');
for(const area of ['resumo','bundle']){
 const chamadas=[];const props={pareada:true,area,escala:75,leitos:[1,2,3,4,5,6,7,8,9,10],leito:2,setor:'UTI',onApp:()=>chamadas.push('app'),onBundle:()=>chamadas.push('bundle'),onResumo:()=>chamadas.push('resumo'),onLeito:n=>chamadas.push(n)};
 const tree=NavegacaoResumos(props),html=renderToStaticMarkup(tree);
 assert.equal(tree.props.style.zoom,1);assert.equal(tree.props['data-p6-pareada'],true);assert(!html.includes('Alt + número do leito'));assert(html.includes('aria-keyshortcuts="Alt+0"'));assert(html.includes('aria-keyshortcuts="Alt+Z"'));
 const navs=React.Children.toArray(tree.props.children).filter(e=>e.type==='nav');assert.equal(navs.length,2);
 const acoes=React.Children.toArray(navs[0].props.children);assert.equal(acoes.length,2);assert.equal(navs[0].props.style.gridTemplateColumns,'repeat(2,minmax(0,1fr))');for(const a of acoes)a.props.onClick();assert.deepEqual(chamadas,['app',area==='bundle'?'resumo':'bundle']);
 const leitos=React.Children.toArray(navs[1].props.children);assert.equal(leitos.length,10);assert.equal(leitos[1].props['aria-pressed'],true);leitos[4].props.onClick();assert.equal(chamadas.at(-1),5);
}
const painel=fs.readFileSync('components/uti/painel.tsx','utf8');const comum=painel.search(/<NavegacaoResumos[^\n]*?\spareada\s/);assert(comum>painel.indexOf('</>}',painel.indexOf('onFecharResumo={resumoTelaMobile')),'rodapé está fora da troca de conteúdo do comparativo');assert(painel.includes('embutido ocultarNavegacao'));
console.log('OK: resumo e bundle exibem duas ações contextuais com larguras iguais e dez leitos, sem legenda, mantendo callbacks e atalhos de teclado.');

for(const area of ['app','resumo','bundle'])for(const pareada of [false,true])for(const n of [1,2,3]){
 const acao=()=>{}
 const props={area,pareada,setor:'UTI',leitos:[1,2,3],leito:1,onLeito:acao,onApp:acao,onPesquisar:acao,
  onResumo:area==='resumo'||n>=2?acao:undefined,onBundle:area==='app'?n===3?acao:undefined:n>=2?acao:undefined,
  onRetornar:area!=='app'&&n===3?acao:undefined}
 const nav=React.Children.toArray(NavegacaoResumos(props).props.children).find(x=>x.props.className==='p6-resumos-acoes')
 assert.equal(React.Children.count(nav.props.children),n)
 assert.equal(nav.props.style.gridTemplateColumns,'repeat('+n+',minmax(0,1fr))')
}
