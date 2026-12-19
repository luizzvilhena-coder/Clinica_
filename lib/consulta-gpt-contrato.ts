// Contrato compartilhado: nenhuma credencial ou identificador de sessão da OpenAI.
export type TipoConsultaGpt='laboratorio'|'culturas'|'imagem'
export type DocumentoConsultaGpt={titulo:string;data:string;hora:string;pedido:string;cabecalho:string;texto:string;situacao:'liberado'|'pendente'|'conferir'}
export type AutorizacaoConsultaGpt={id:string;origem:string;tipo:'origem'|'credenciais'}
export type RespostaConsultaGpt={
 token?:string;consulta?:string;estado:'pronto'|'consultando'|'autorizacao'|'concluido'|'cancelado'|'falha'
 aviso:string;autorizacoes?:AutorizacaoConsultaGpt[];dados?:Record<string,unknown>;documentos?:DocumentoConsultaGpt[]
 uso?:{entrada:number;saida:number;total:number};limiteCentavos?:number;limpezaPendente?:boolean
}
export const ROTULOS_CONSULTA_GPT:Record<TipoConsultaGpt,string>={laboratorio:'laboratório',culturas:'culturas',imagem:'imagens e laudos'}
