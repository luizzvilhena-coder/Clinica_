import {nomeTopicoTextoEvolucaoP6} from './edicao-evolucao-p6'

type Edicao={inicio:number;fim:number;tokens:string[]}
type Bloco={chave:string;texto:string}
const tokens=(texto:string)=>texto.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu)||[]

// Hirschberg keeps the comparison's memory linear even for long laboratory blocks.
function correspondencias(a:string[],b:string[]):Array<[number,number]>{
 const pares:Array<[number,number]>=[]
 function linha(ai:number,af:number,bi:number,bf:number,inversa=false){
  const largura=bf-bi,resultado=new Uint32Array(largura+1)
  for(let i=0;i<af-ai;i++){
   let diagonal=0
   for(let j=1;j<=largura;j++){
    const anterior=resultado[j]
    resultado[j]=a[inversa?af-1-i:ai+i]===b[inversa?bf-j:bi+j-1]
     ? diagonal+1 : Math.max(resultado[j],resultado[j-1])
    diagonal=anterior
   }
  }
  return resultado
 }
 function visitar(ai:number,af:number,bi:number,bf:number){
  while(ai<af&&bi<bf&&a[ai]===b[bi]){pares.push([ai++,bi++])}
  const finais:Array<[number,number]>=[]
  while(ai<af&&bi<bf&&a[af-1]===b[bf-1])finais.push([--af,--bf])
  if(ai<af&&bi<bf&&af-ai===1){
   for(let j=bi;j<bf;j++)if(a[ai]===b[j]){pares.push([ai,j]);break}
  }else if(ai<af&&bi<bf){
   const meio=Math.floor((ai+af)/2),esquerda=linha(ai,meio,bi,bf),direita=linha(meio,af,bi,bf,true)
   let corte=0,melhor=-1
   for(let j=0;j<=bf-bi;j++){
    const tamanho=esquerda[j]+direita[bf-bi-j]
    if(tamanho>melhor){melhor=tamanho;corte=j}
   }
   visitar(ai,meio,bi,bi+corte)
   visitar(meio,af,bi+corte,bf)
  }
  pares.push(...finais.reverse())
 }
 visitar(0,a.length,0,b.length)
 return pares
}
function edicoes(a:string[],b:string[]){
 const resultado:Edicao[]=[]
 let i=0,j=0
 for(const [ai,bi] of [...correspondencias(a,b),[a.length,b.length]]){
  if(i<ai||j<bi)resultado.push({inicio:i,fim:ai,tokens:b.slice(j,bi)})
  i=ai+1;j=bi+1
 }
 return resultado
}
function sobrepoe(a:Edicao,b:Edicao){
 if(a.inicio===a.fim&&b.inicio===b.fim)return a.inicio===b.inicio
 if(a.inicio===a.fim)return a.inicio>b.inicio&&a.inicio<b.fim
 if(b.inicio===b.fim)return b.inicio>a.inicio&&b.inicio<a.fim
 return a.inicio<b.fim&&b.inicio<a.fim
}
function mesclarBloco(base:string,atual:string,novo:string){
 if(base===novo)return {texto:atual,base,conflito:false}
 if(atual===base||atual===novo)return {texto:novo,base:novo,conflito:false}
 const origem=tokens(base),editado=tokens(atual),automatica=edicoes(origem,tokens(novo)),manuais=edicoes(origem,editado)
 const aceitas:Edicao[]=[],aplicar:Edicao[]=[]
 let conflito=false
 const posicao=(p:number,inicio:boolean)=>p+manuais.reduce((delta,m)=>{
  const antes=m.fim<p||m.fim===p&&(m.inicio!==m.fim||inicio)
  return delta+(antes?m.tokens.length-(m.fim-m.inicio):0)
 },0)
 for(const a of automatica){
  const iguais=manuais.some(m=>m.inicio===a.inicio&&m.fim===a.fim&&m.tokens.join('')===a.tokens.join(''))
  if(iguais){aceitas.push(a);continue}
  if(manuais.some(m=>sobrepoe(a,m))){conflito=true;continue}
  const inicio=posicao(a.inicio,true),fim=a.inicio===a.fim?inicio:posicao(a.fim,false)
  aceitas.push(a)
  aplicar.push({inicio,fim,tokens:a.tokens})
 }
 for(const a of aplicar.reverse())editado.splice(a.inicio,a.fim-a.inicio,...a.tokens)
 for(const a of aceitas.reverse())origem.splice(a.inicio,a.fim-a.inicio,...a.tokens)
 return {texto:editado.join(''),base:origem.join(''),conflito}
}
function blocos(texto:string):Bloco[]{
 const titulos=[...texto.matchAll(/^[ \t]*#[ \t]*([^\n]+)\n?/gm)]
 if(!titulos.length)return [{chave:'__INICIO__',texto}]
 const resultado:Bloco[]=[]
 if(titulos[0].index)resultado.push({chave:'__INICIO__',texto:texto.slice(0,titulos[0].index)})
 for(let i=0;i<titulos.length;i++){
  const titulo=titulos[i]
  resultado.push({chave:nomeTopicoTextoEvolucaoP6(titulo[1]),texto:texto.slice(titulo.index,titulos[i+1]?.index??texto.length)})
 }
 return resultado
}
// Versões anteriores também guardavam rascunhos manuais como base de comparação.
// Na troca de formato, preserve o parágrafo se a referência não tiver os controles automáticos.
const narrativaComControles=(bloco?:Bloco)=>!!bloco&&/^\s*#\s*EVOLU[CÇ][AÃ]O\s*:?\s*[-•*]?\s*PACIENTE\b/i.test(bloco.texto)
 && /\bDIURESE\b|FUNÇÕES DE ELIMINAÇÕES/i.test(bloco.texto)&&/\bDIETA\b/i.test(bloco.texto)

/** Only chart changes since the previous generation are eligible for replacement.
 * Overlapping manual edits remain intact and keep their original comparison base. */
export function atualizarEvolucaoIncrementalP6(atual:string,base:string,novo:string,preencherNarrativaVazia=false){
 if(!atual.trim())return {texto:novo,base:novo,conflitos:[] as string[]}
 const anteriores=blocos(base),proximos=blocos(novo),resultado=blocos(atual),bases:Bloco[]=[],conflitos:string[]=[]
 for(const bloco of proximos){
  const anterior=anteriores.find(b=>b.chave===bloco.chave)
  const indice=resultado.findIndex(b=>b.chave===bloco.chave)
  // Só a ação "Gerar nova evolução" pode preencher o tópico deixado em branco.
  // Durante a digitação, inclusive ao apagar uma frase, o autosave mantém o texto.
  if(preencherNarrativaVazia&&bloco.chave==='EVOLUCAO'&&indice>=0&&
     /^\s*#\s*EVOLU[CÇ][AÃ]O\s*:?[-•*\s]*$/i.test(resultado[indice].texto)){
   resultado[indice]={...bloco}
   bases.push(bloco)
   continue
  }
  if(bloco.chave==='EVOLUCAO'&&indice>=0&&narrativaComControles(bloco)&&
     (!narrativaComControles(anterior)||!narrativaComControles(resultado[indice]))){
   bases.push(bloco)
   continue
  }
  if(!anterior){
   if(indice<0){
    const seguinte=proximos.slice(proximos.indexOf(bloco)+1).map(b=>b.chave)
    const destino=resultado.findIndex(b=>seguinte.includes(b.chave))
    const pos=destino<0?resultado.length:destino
    if(pos>0&&!resultado[pos-1].texto.endsWith('\n\n'))resultado[pos-1].texto+='\n\n'
    resultado.splice(pos,0,{...bloco})
    bases.push(bloco)
   }else if(resultado[indice].texto===bloco.texto)bases.push(bloco)
   else conflitos.push(bloco.chave)
   continue
  }
  if(indice<0){bases.push(anterior);continue}
  const mesclado=mesclarBloco(anterior.texto,resultado[indice].texto,bloco.texto)
  resultado[indice]={...bloco,texto:mesclado.texto}
  bases.push({...bloco,texto:mesclado.base})
  if(mesclado.conflito)conflitos.push(bloco.chave)
 }
 for(const anterior of anteriores.filter(b=>!proximos.some(p=>p.chave===b.chave))){
  const indice=resultado.findIndex(b=>b.chave===anterior.chave)
  if(indice<0)continue
  if(resultado[indice].texto===anterior.texto)resultado.splice(indice,1)
  else{bases.push(anterior);conflitos.push(anterior.chave)}
 }
 return {texto:resultado.map(b=>b.texto).join(''),base:bases.map(b=>b.texto).join(''),conflitos}
}

// Uma mudança do Bundle pode chegar enquanto o restante do texto ainda está no teclado.
// Atualizar somente este bloco, mantendo a referência dos demais tópicos intacta.
const trechoBundle=(t:string)=>/^[ \t]*#[ \t]*BUNDLE DE UTI[ \t]*:?[ \t]*(?:\r?\n|$)[\s\S]*?(?=^[ \t]*#|(?![\s\S]))/im.exec(t)?.[0].trimEnd()||''
function trocarTrecho(texto:string,anterior:string,novo:string){
 if(anterior===novo)return texto
 if(anterior){
  const i=texto.indexOf(anterior),fim=i+anterior.length
  if(!novo&&fim===texto.length&&texto.slice(0,i).endsWith('\n\n'))return texto.slice(0,i-2)
  return texto.slice(0,i)+novo+texto.slice(fim)
 }
 const conduta=/^[ \t]*#[ \t]*CONDUTAS?[ \t]*:?[ \t]*(?:\r?\n|$)[\s\S]*?(?=^[ \t]*#|(?![\s\S]))/im.exec(texto)
 const i=conduta?conduta.index+conduta[0].trimEnd().length:texto.trimEnd().length
 return texto.slice(0,i)+(i?'\n\n':'')+novo+texto.slice(i)
}

export function sincronizarBlocoBundleP6(texto:string,base:string,gerado:string){
 const antes=trechoBundle(base),novo=trechoBundle(gerado)
 const manter={texto,base,conflito:false}
 if(antes===novo||!texto.trim())return manter
 const atual=trechoBundle(texto)
 // A remoção manual de um tópico também é uma edição.
 if(antes&&!atual)return manter
 if(!antes&&atual&&atual!==novo||!novo&&atual!==antes)return {...manter,conflito:true}
 const r=mesclarBloco(antes,atual,novo)
 return {texto:trocarTrecho(texto,atual,r.texto),base:trocarTrecho(base,antes,r.base),conflito:r.conflito}
}

type DocumentoBundle={texto:string;baseGerada?:string;data:string;id:string;salvoEm:string}
export function mudouSoBundleAutomaticoP6(antes?:Partial<DocumentoBundle>,depois?:Partial<DocumentoBundle>){
 if(!antes?.baseGerada||!depois?.baseGerada||!antes.texto||!depois.texto||!antes.id||!antes.data||
    antes.data!==depois.data||antes.id!==depois.id||
    antes.salvoEm!==depois.salvoEm||antes.texto===depois.texto)return false
 const r=sincronizarBlocoBundleP6(antes.texto,antes.baseGerada,depois.baseGerada)
 return r.texto===depois.texto
}

/** Older documents have no generation reference. Missing device identities can
 * still be added without guessing which existing sentences were edited. */
export function acrescentarDispositivosAusentesP6(texto:string,linhas:string[]){
 const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR')
 const completo=normal(texto)
 const pendentes=linhas.filter(linha=>!completo.includes(normal(linha.split(':')[0])))
 if(!pendentes.length)return texto
 const partes=blocos(texto)
 const alvo=partes.find(b=>b.chave==='DISPOSITIVOS')||partes.find(b=>b.chave==='EVOLUCAO')
 if(!alvo)return texto.trimEnd()+'\n\n# DISPOSITIVOS\n'+pendentes.map(l=>'- '+l).join('\n')
 const trecho=pendentes.join('. ')+'.'
 const balanco=/\bBH\s+[^\n]*?\.(?=\s|$)/i
 if(alvo.chave==='EVOLUCAO'&&balanco.test(alvo.texto))alvo.texto=alvo.texto.replace(balanco,m=>m+' '+trecho)
 else alvo.texto=alvo.texto.trimEnd()+'\n'+pendentes.map(l=>'- '+l).join('\n')+'\n\n'
 return partes.map(b=>b.texto).join('')
}
