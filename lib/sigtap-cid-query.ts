export type CatalogoCidSigtap = {
 competencia:string
 c:Record<string,[string,string]>
 p:Record<string,string>
 r:Record<string,[string,boolean][]>
}

export type ProcedimentoCid = {codigo:string;nome:string;principal:boolean}
export type SubcidRelacionado = {codigo:string;nome:string;procedimentos:ProcedimentoCid[]}

const normalizar=(texto:string)=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR')
const palavras=(texto:string)=>normalizar(texto).split(/[^A-Z0-9]+/).filter(p=>p.length>3&&!['COMO','OUTRA','OUTRO','NAO','ESPECIFICADO','ESPECIFICADA'].includes(p))

export function procedimentosDoCid(db:CatalogoCidSigtap,cid:string):ProcedimentoCid[] {
 const chave=cid.trim().toLocaleUpperCase('pt-BR').replace('.','')
 const descricao=db.c[chave]?.[1]||''
 const termos=new Set(palavras(descricao))
 const relevancia=(nome:string)=>{
  const texto=normalizar(nome)
  return palavras(nome).filter(p=>termos.has(p)).length*8+(/^TRATAMENTO\b/.test(texto)?4:0)
 }
 return (db.r[chave]||[])
  .map(([codigo,principal])=>({codigo,nome:db.p[codigo]||'',principal}))
  .filter(item=>item.nome&&item.principal)
  .sort((a,b)=>relevancia(b.nome)-relevancia(a.nome)||a.codigo.localeCompare(b.codigo))
}

export function subcidsRelacionados(db:CatalogoCidSigtap,cid:string):SubcidRelacionado[] {
 const codigo=cid.trim().toLocaleUpperCase('pt-BR')
 if(!/^[A-Z][0-9]{2}$/.test(codigo))return []
 return Object.values(db.c)
  .filter(([filho])=>filho.startsWith(codigo+'.'))
  .map(([filho,nome])=>({codigo:filho,nome,procedimentos:procedimentosDoCid(db,filho)}))
  .filter(item=>item.procedimentos.length>0)
  .sort((a,b)=>a.codigo.localeCompare(b.codigo))
}

