import { mesmoConteudo } from './confirmar-salvamento'

/** Preserva campos atualizados no banco enquanto outra aba editava este leito. */
export function mesclarAlteracoesLocais<T>(base:T, local:T, remoto:T):T {
  if (mesmoConteudo(base, local)) return remoto
  const objeto=(valor:unknown):valor is Record<string,unknown>=>
    valor!==null && typeof valor==='object' && !Array.isArray(valor)
  if (!objeto(base) || !objeto(local) || !objeto(remoto)) return local
  const resultado:Record<string,unknown>={...remoto}
  for (const chave of new Set([...Object.keys(base),...Object.keys(local)])) {
    if (mesmoConteudo(base[chave], local[chave])) continue
    if (!(chave in local)) delete resultado[chave]
    else resultado[chave]=mesclarAlteracoesLocais(base[chave],local[chave],remoto[chave])
  }
  return resultado as T
}

