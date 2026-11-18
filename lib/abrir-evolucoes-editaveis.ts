'use client'
export type DocumentoEvolucoesEditaveis={titulo:string;arquivo:string;secoes:{titulo:string;texto:string}[]}

export function abrirEvolucoesEditaveis(arquivo:string,titulo:string,secoes:{heading:string;lines:string[]}[]){
 const aba=window.open('','_blank')
 if(!aba){window.alert('Permita abrir uma nova aba para editar as evoluções.');return}
 try{
  const chave='p6-evolucoes-editaveis-'+crypto.randomUUID()
  const documento:DocumentoEvolucoesEditaveis={titulo,arquivo,secoes:secoes.map(s=>({titulo:s.heading,texto:s.lines.join('\n')}))}
  localStorage.setItem(chave,JSON.stringify(documento))
  aba.location.href='/evolucoes-editaveis?chave='+encodeURIComponent(chave)
 }catch{aba.close();window.alert('Não foi possível preparar a cópia editável. Confira o armazenamento deste navegador.')}
}
