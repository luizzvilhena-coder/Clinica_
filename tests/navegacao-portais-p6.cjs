const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(process.cwd())
const {NavegacaoResumos}=load('components/uti/navegacao-resumos.tsx')
const visit=(n,fn)=>{if(Array.isArray(n))return n.forEach(x=>visit(x,fn));if(!n||typeof n!=='object')return;fn(n);visit(n.props?.children,fn)}
for(const area of ['resumo','bundle','evolucao'])for(const escala of [55,65,80,150]){
 let selecionado=1,fechado=false
 const tree=NavegacaoResumos({area,escala,leitos:[1,3,9,10],leito:3,setor:'UTI',onLeito:n=>selecionado=n,onApp:()=>{},onBundle:area==='resumo'?()=>{}:undefined,onResumo:area==='bundle'?()=>{}:undefined,onEvolucaoLarguraTotal:area==='resumo'?()=>{}:undefined,onFecharResumo:area==='resumo'?()=>fechado=true:undefined})
 assert.equal(tree.props.style.zoom,escala/100)
 const navs=[];visit(tree,n=>{if(n.type==='nav')navs.push(n)})
 const beds=navs.at(-1);assert.equal(beds.props.className,'p6-resumos-leitos','números ficam depois das ações nas três áreas')
 const buttons=[];visit(beds,n=>{if(n.type==='button')buttons.push(n)})
 assert.equal(buttons.length,4);assert.equal(buttons[1].props['aria-pressed'],true);assert.equal(buttons[3].props['aria-keyshortcuts'],'Alt+0')
 buttons[2].props.onClick();assert.equal(selecionado,9,'troca de leito usa o mesmo comportamento')
 if(area==='resumo'){
  assert.equal(navs[0].props.style.gridTemplateColumns,'minmax(0,4fr) minmax(0,1fr)')
  const xs=[];visit(navs[0],n=>{if(n.type==='button')xs.push(n)})
  xs[1].props.onClick();assert.equal(fechado,true)
 }
}
console.log('OK: três áreas, quatro zooms, números abaixo das ações, seleção, Alt+0 e X na linha 80/20.')
