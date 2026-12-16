export function textoEmMaiusculas(valor:string,inicio:number,fim:number) {
  return {valor:valor.toLocaleUpperCase('pt-BR'),inicio:valor.slice(0,inicio).toLocaleUpperCase('pt-BR').length,fim:valor.slice(0,fim).toLocaleUpperCase('pt-BR').length}
}


// O CSS pode exibir maiúsculas sem alterar o valor real do campo. Copiar
// apenas a seleção, sem editar o prontuário nem movimentar o cursor.
export function copiarSelecaoMaiusculaP6(evento:ClipboardEvent){
 if(evento.defaultPrevented||!evento.clipboardData)return
 const alvo=evento.target instanceof Element&&evento.target!==document.body?evento.target:document.activeElement
 if(alvo?.closest('[data-preservar-minusculas]'))return
 let texto=''
 if(alvo instanceof HTMLTextAreaElement||alvo instanceof HTMLInputElement){
  if(alvo instanceof HTMLInputElement&&!['text','search','tel',''].includes(alvo.type))return
  if(['email','url'].includes(alvo.inputMode))return
  const {selectionStart:inicio,selectionEnd:fim}=alvo
  if(inicio===null||fim===null||inicio===fim)return
  texto=alvo.value.slice(inicio,fim)
 }else{
  const selecao=document.getSelection()
  if(!selecao||selecao.isCollapsed||selecao.anchorNode?.parentElement?.closest('[data-preservar-minusculas]'))return
  texto=selecao.toString()
 }
 if(!texto)return
 evento.clipboardData.setData('text/plain',texto.toLocaleUpperCase('pt-BR'))
 evento.preventDefault()
}
