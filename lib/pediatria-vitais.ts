import type {LeitoState} from './uti'
import {idadePediatricaMeses} from './pediatria-idade'

// Royal Children's Hospital: acceptable physiological ranges in unwell children.
const FAIXAS=[
 [0,'Recém-nascido',60,95,120,170,25,60],
 [3,'3 meses',60,105,115,170,25,60],
 [6,'6 meses',75,105,110,170,20,55],
 [12,'1 ano',70,105,105,150,20,45],
 [24,'2 anos',70,105,95,150,20,40],
 [48,'4 anos',75,110,80,150,17,30],
 [72,'6 anos',80,115,75,140,16,30],
 [96,'8 anos',80,115,70,130,16,30],
 [120,'10 anos',85,120,60,130,15,25],
 [144,'12 anos',90,120,65,120,15,25],
 [168,'14 anos',90,125,60,115,14,25],
 [192,'16 anos',90,130,60,115,14,25],
 [204,'17 anos ou mais',90,135,60,115,14,25],
] as const
export function faixaPediatrica(s:Pick<LeitoState,'dataNascimento'|'idade'|'idadeMesesPediatria'>){
 const meses=idadePediatricaMeses(s)
 if(meses===null)return null
 const f=[...FAIXAS].reverse().find(item=>meses>=item[0])||FAIXAS[0]
 return {rotulo:f[1],pas:[f[2],f[3]] as const,fc:[f[4],f[5]] as const,fr:[f[6],f[7]] as const,meses}
}
export function compararFaixa(valor:string|undefined,faixa:readonly[number,number]){
 if(!valor?.trim())return 'sem valor'
 const n=Number(valor.replace(',','.'))
 if(!Number.isFinite(n))return 'valor inválido'
 return n<faixa[0]?'abaixo':n>faixa[1]?'acima':'na faixa'
}
