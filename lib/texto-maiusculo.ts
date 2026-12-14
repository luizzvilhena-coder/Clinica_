export function textoEmMaiusculas(valor:string,inicio:number,fim:number) {
  return {valor:valor.toLocaleUpperCase('pt-BR'),inicio:valor.slice(0,inicio).toLocaleUpperCase('pt-BR').length,fim:valor.slice(0,fim).toLocaleUpperCase('pt-BR').length}
}

