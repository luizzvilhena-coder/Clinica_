import type {LeitoState} from './uti'
import {usaBundleUti} from './bundle-uti'
import {plantaoAtual} from './plantao-atual'
import {relatosClinicosBundleP6} from './relato-clinico-bundle-p6'
export const TITULO_BUNDLE_EVOLUCAO='BUNDLE DE UTI'
export function secoesBundleEvolucaoP6(s:LeitoState,data:string,setor:string,chave?:string){
 if(!usaBundleUti(setor))return []
 const atual=plantaoAtual()
 const k=chave??(data===atual.data?data+':'+atual.turno:Object.keys(s.bundleUtiP6?.plantoes||{}).filter(k=>k.startsWith(data+':')).sort().at(-1)||data+':Diurno')
 return relatosClinicosBundleP6(s,k)
}
export function linhasBundleEvolucaoP6(s:LeitoState,data:string,setor:string,chave?:string){return secoesBundleEvolucaoP6(s,data,setor,chave).filter(sec=>sec.linhas.length).map(sec=>sec.titulo+': '+sec.linhas.join(' '))}

/** Replace only the managed section, retaining every other character of the draft. */
export function atualizarBlocoBundleEvolucaoP6(texto:string,linhas:string[]){
 const sem=texto.replace(/^[ \t]*#[ \t]*BUNDLE DE UTI[ \t]*:?[ \t]*\r?\n[\s\S]*?(?=^[ \t]*#|(?![\s\S]))/gim,'')
 if(!linhas.length)return sem
 const bloco='# '+TITULO_BUNDLE_EVOLUCAO+'\n'+linhas.map(l=>'- '+l.toLocaleUpperCase('pt-BR')).join('\n')
 const conduta=/^[ \t]*#[ \t]*CONDUTAS?[ \t]*:?[ \t]*(?:\n|$)[\s\S]*?(?=^[ \t]*#|(?![\s\S]))/im.exec(sem)
 const pos=conduta?conduta.index+conduta[0].trimEnd().length:sem.trimEnd().length
 return sem.slice(0,pos)+'\n\n'+bloco+(sem.slice(pos)||'')
}

export function intervaloBundleEvolucaoP6(texto:string){
 const m=/^[ \t]*#[ \t]*BUNDLE DE UTI[ \t]*:?(?:[ \t]*\r?\n|$)[\s\S]*?(?=^[ \t]*#|(?![\s\S]))/im.exec(texto)
 return m?{inicio:m.index,fim:m.index+m[0].length}:null
}


