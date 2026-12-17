/** Aplicar o percentual depois de ajustar o tamanho de partida à altura da
 * linha. Os campos estreitos também precisam crescer ao passar de 100%. */
export function fonteFichaP6(altura:number,escala:number,padrao=10){
 return Math.min(padrao,altura*.8)*escala
}
