import {TREATMENTS} from './clinical-library';
export type RevisaoDose={protocolo:string;medicamento:string;dose:string;vias:string[];situacao:'referencia_para_avaliacao'|'necessita_individualizacao';observacao:string};
const exigeContexto=/conforme|titulad|individualiz|concentra|protocolo|esquema|hemoderivados|reposição|suporte|drenagem|descompressão|fluxo|volume|infusão iv titulada/i;
export function revisaoClinica():RevisaoDose[]{
 return Object.entries(TREATMENTS).flatMap(([protocolo,medicamentos])=>medicamentos.map(m=>({
  protocolo,medicamento:m.name,dose:m.dose??'Não especificada',vias:m.routes,
  situacao:exigeContexto.test(m.dose??'')||m.routes.some(v=>v.includes('conferir'))?'necessita_individualizacao' as const:'referencia_para_avaliacao' as const,
  observacao:m.cautions
 })));
}
export function resumoRevisao(){const a=revisaoClinica();return {total:a.length,comReferencia:a.filter(x=>x.situacao==='referencia_para_avaliacao').length,dependentes:a.filter(x=>x.situacao==='necessita_individualizacao').length};}
