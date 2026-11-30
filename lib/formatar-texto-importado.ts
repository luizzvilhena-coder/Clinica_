/** Compacta somente a apresentação: não junta linhas clínicas diferentes,
 * não altera números, sinais, palavras ou a evidência no texto original. */
export function formatarTextoImportado(valor:string):string {
 return valor.replace(/\r\n?/g,'\n').replace(/[\u00a0\u202f]/g,' ')
   .split('\n').map(linha=>linha.replace(/[ \t]+/g,' ').trim())
   .filter(Boolean).join('\n')
}
const destinosTexto=new Set(['antecedentes','alergias','reconciliacaoMedicamentosa','hdaP6','admissaoRascunhoP6','admissaoImportadaP6','evolucaoRascunhoP6','exameFisicoP6','avaliacaoEspecialistaP6','exameImagemP6','outrosLaboratorios','pendOutrasTexto','pendenciasP6','problemasAtivosP6','metasP6','condutasP6'])
export function formatarValorImportado(destino:string,valor:string){
 return destinosTexto.has(destino)?formatarTextoImportado(valor):valor.trim()
}
