import type {LeitoState} from './uti'
type Detalhe=NonNullable<LeitoState['prescManualDetalhes']>[string]
/** Preserve old combined notes; separate them only for display or an explicit edit. */
export function separarAdministracao(d:Detalhe):Detalhe{
 if(d.camposAdministracaoSeparados||d.modoAdministracao?.trim()||!d.diluicao?.trim())return {...d}
 const texto=d.diluicao.trim(),fluido=/\b\d+(?:[.,]\d+)?\s*ML\b|\b(?:SF|SG|DILUIR|RECONSTITUIR)\b/i
 const ponto=texto.search(/(?:^|[,;—]\s*|\s+)(?=(?:CORRER|INFUNDIR|ADMINISTRAR|SE\s|FAZER|TITULAR|CONFORME|REAVALIAR)\b)/i)
 if(ponto>=0){const inicio=texto.slice(0,ponto).replace(/[\s,;—]+$/,'');if(fluido.test(inicio))return {...d,diluicao:inicio,modoAdministracao:texto.slice(ponto).replace(/^[\s,;—]+/,'')};return {...d,diluicao:'',modoAdministracao:texto}}
 return fluido.test(texto)?{...d}:{...d,diluicao:'',modoAdministracao:texto}
}
