const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {focarEAcompanhar}=load('components/uti/teclado-leito.ts');
let focos=0,nativos=0,deslocamentos=[],rect={top:200,bottom:240};global.window={innerHeight:800,scrollBy:v=>deslocamentos.push(v.top)};global.document={querySelectorAll:()=>[{getClientRects:()=>[1],getBoundingClientRect:()=>({top:650})}]};
const alvo={focus:o=>{assert.equal(o.preventScroll,true);focos++},scrollIntoView:o=>{assert.equal(o.block,'nearest');assert.equal(o.behavior,'instant');nativos++},getBoundingClientRect:()=>rect},leito={querySelector:()=>({getBoundingClientRect:()=>({top:0,bottom:100})})};
focarEAcompanhar(alvo,leito);assert.deepEqual(deslocamentos,[]);
rect={top:40,bottom:80};focarEAcompanhar(alvo,leito);assert.equal(deslocamentos.at(-1),-68);
rect={top:700,bottom:740};focarEAcompanhar(alvo,leito);assert.equal(deslocamentos.at(-1),98);assert.equal(focos,3);assert.equal(nativos,3);
// Actual key handler: both forward/backward Tab and arrows call the follow
// operation, without repurposing arrows while the caret is inside a textarea.
const source=fs.readFileSync('components/uti/painel.tsx','utf8'),inicio=source.indexOf('    const atalhos = (e: KeyboardEvent) => {'),fim=source.indexOf("    window.addEventListener('keydown', atalhos, true)",inicio);
class Campo{constructor(tipo='button'){this.tipo=tipo;this.dataset={}}closest(q){return (q.startsWith('button,')||this.tipo==='textarea'&&q.startsWith('input,'))?this:null}matches(){return false}hasAttribute(){return false}getAttribute(){return null}}
const a=new Campo(),b=new Campo(),seguidos=[];const root={querySelector:()=>null,contains:()=>true};
const ctx={document:{querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>root},Element:Campo,HTMLElement:Campo,performance:{now:()=>0},navegador:false,evolucaoMobile:false,leitoAtivo:1,navegacaoPorSetasRef:{current:false},ultimoTopicoTecladoRef:{current:null},pendenciasAberto:false,pesquisaTopicoAberta:false,leitorNavegacao:{ler:()=>[a,b]},pausarAcompanhamentoAte:{current:0},idTopicoLeito:()=>'',setTopicoAtivo:()=>{},indiceAlvoTeclado:(i,n,s)=>(i+s+n)%n,setaDentroDoCampo:t=>t.tipo==='textarea',focarEAcompanhar:(x,l)=>{assert.equal(l,root);seguidos.push(x)}};
vm.createContext(ctx);vm.runInContext(ts.transpileModule(source.slice(inicio,fim)+';globalThis.handler=atalhos',{compilerOptions:{target:99}}).outputText,ctx);
const event=(key,target,shiftKey=false)=>({key,target,shiftKey,altKey:false,ctrlKey:false,metaKey:false,timeStamp:0,preventDefault(){this.prevented=true},stopImmediatePropagation(){}});
for(const [key,target,shift,dest]of [['Tab',a,false,b],['Tab',b,true,a],['ArrowDown',a,false,b],['ArrowUp',b,false,a]]){const e=event(key,target,shift);ctx.handler(e);assert.equal(seguidos.at(-1),dest);assert.equal(e.prevented,true)}
const count=seguidos.length,e=event('ArrowDown',new Campo('textarea'));ctx.handler(e);assert.equal(seguidos.length,count);assert.ok(!e.prevented);

// Regressão: sair do último tópico do Bundle deve marcar Especialistas,
// sem o observador de rolagem sobrescrever o tópico ativo.
assert.ok(source.includes("navegacaoPorSetasRef.current=true"),
  "navegação por setas precisa bloquear seleção concorrente por scroll")
assert.ok(source.includes("if(navegacaoPorSetasRef.current||Date.now()<pausarAcompanhamentoAte.current)return"),
  "rolagem automática não pode substituir a seleção do teclado")
assert.ok(source.includes("leito.addEventListener('focusin',acompanharFoco)"),
  "foco do card central deve atualizar destaque lateral")
const tecladoFonte=fs.readFileSync('components/uti/teclado-leito.ts','utf8')
assert.match(tecladoFonte,/attributeFilter:\[[^\]]*'data-expandido'/,
  "abrir ou fechar o Bundle deve atualizar lista navegável")
const {topicosLaterais}=load('components/uti/navegacao-topicos.tsx')
const itensNavegacao=topicosLaterais('UTI Adulto',true)
const posBundle=itensNavegacao.findIndex(item=>item.id==='bundle')
const posEspecialistas=itensNavegacao.findIndex(item=>item.id==='11')
assert.ok(posBundle>=0&&posEspecialistas===posBundle+1,'Especialistas deve seguir Bundle na navegação')
assert.ok('filhos' in itensNavegacao[posBundle]&&itensNavegacao[posBundle].filhos.some(item=>item.id==='bundle-familia'))
assert.ok(itensNavegacao[posEspecialistas].nome.toLocaleLowerCase('pt-BR').includes('especialista'))


// Na primeira rolagem pesada o teclado pode ficar na fila >180ms: a seta
// precisa continuar navegando e o destaque deve permanecer no destino.
const antesRolagem=seguidos.length,teclaPrimeiraRolagem=event('ArrowDown',a)
teclaPrimeiraRolagem.timeStamp=100
ctx.performance.now=()=>600
ctx.handler(teclaPrimeiraRolagem)
assert.equal(seguidos.length,antesRolagem+1,'primeira seta não pode ser descartada pela demora da rolagem')
assert.equal(seguidos.at(-1),b)
assert.equal(ctx.navegacaoPorSetasRef.current,true)
assert.ok(source.includes('ultimoTopicoTecladoRef.current={leito:leitoAtivo,id:idDestino}'))
assert.ok(source.includes('useLayoutEffect(()=>{'),'destaque da barra lateral deve ser ajustado depois do Bundle recolher')
const leitoSource=fs.readFileSync('components/uti/leito-card.tsx','utf8')
assert.equal((leitoSource.match(/if\(evento.detail>0\)preservarPosicaoAoAbrirTopico\(scrollX, scrollY\)/g)||[]).length,2,
 'apenas cliques com ponteiro podem restaurar posição; Enter não pode desfazer scroll da seta')


// A partir do Bundle, a seleção da lateral tem de marcar o card CENTRAL.
// Isto permanece independente de :focus-visible e da primeira rolagem.
const {localizarCardCentralP6}=load('components/uti/teclado-leito.ts')
const cardEspecialistas={id:'leito-1-topico-11',dataset:{}}
const cardBundle={id:'',dataset:{grupoCard:'bundle'}}
const cardFechamento={id:'leito-1-topico-bundle-familia',dataset:{}}
const falsoLeito={
 querySelector:seletor=>seletor.includes('topico-11')?cardEspecialistas:
  seletor.includes('topico-bundle-familia')?cardFechamento:null,
 querySelectorAll:seletor=>seletor==='[data-grupo-card]'?[cardBundle]:[],
}
assert.equal(localizarCardCentralP6(falsoLeito,1,'bundle'),cardBundle)
assert.equal(localizarCardCentralP6(falsoLeito,1,'bundle-familia'),cardFechamento)
assert.equal(localizarCardCentralP6(falsoLeito,1,'11'),cardEspecialistas)
assert.equal(localizarCardCentralP6(falsoLeito,1,'11')?.id,'leito-1-topico-11')
assert.ok(source.includes("central.dataset.p6TopicoCentralAtivo='true'"))
assert.ok(source.includes("delete central.dataset.p6TopicoCentralAtivo"))
const estiloCards=fs.readFileSync('app/globals.css','utf8')
assert.match(estiloCards,/\[data-p6-topico-central-ativo="true"\]\s*\{\s*border-color:#1d4ed8 !important/,
 'card central deve ter destaque mesmo quando o foco visual se perder')

console.log('OK: seta marca o card central após o Bundle, inclusive na primeira rolagem.');
