export type DocumentoEvolucoesEditaveis={titulo:string;arquivo:string;secoes:{titulo:string;texto:string}[];setor?:string}
export function documentoEvolucoesValido(valor:unknown):valor is DocumentoEvolucoesEditaveis{
 if(!valor||typeof valor!=='object'||Array.isArray(valor))return false
 const d=valor as DocumentoEvolucoesEditaveis
 return typeof d.titulo==='string'&&d.titulo.length<=600&&typeof d.arquivo==='string'&&d.arquivo.length<=300&&
  (d.setor===undefined||typeof d.setor==='string'&&d.setor.length<=80)&&Array.isArray(d.secoes)&&d.secoes.length>0&&d.secoes.length<=20&&
  d.secoes.every(s=>s&&typeof s.titulo==='string'&&s.titulo.length<=1000&&typeof s.texto==='string'&&s.texto.length<=150000)
}
/** Reconhece também as cópias criadas antes de o setor ser salvo no documento. */
export function setorDocumentoEvolucoes(doc:DocumentoEvolucoesEditaveis){
 if(doc.setor)return doc.setor
 const titulo=doc.titulo.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
 if(titulo.includes('UTI 2')){
  for(const [trecho,setor] of [['IMPARES 301','UTI 2 - 301'],['PARES 302','UTI 2 - 302'],['IMPARES 321','UTI 2 - 321'],['PARES 322','UTI 2 - 322']])if(titulo.includes(trecho))return setor
  return 'UTI 2'
 }
 for(const setor of ['Sala Vermelha','Sala Amarela','Enfermaria','Pediatria'])if(titulo.includes(setor.toUpperCase()))return setor
 return 'UTI'
}
