export type DadosCadastroLocal = {nome:string;nascimento:string;diagnostico:string;admissao:string}
export function lerCadastroLocal(texto:string):DadosCadastroLocal {
  const linhas=texto.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  const campo=(rotulos:string[])=>{
    const rg=new RegExp('^\\s*#?\\s*(?:'+rotulos.join('|')+')\\s*[:=\\-]\\s*(.*)$','i')
    return linhas.map(l=>l.match(rg)?.[1]?.trim()||'').find(Boolean)||''
  }
  const data=(raw:string)=>{
    if(/^\d{4}-\d{2}-\d{2}$/.test(raw.trim()))return raw.trim()
    const m=raw.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/)
    if(!m)return ''
    let y=Number(m[3]);if(y<100)y+=y>=50?1900:2000
    const month=Number(m[2]),day=Number(m[1]),d=new Date(y,month-1,day)
    return d.getFullYear()===y&&d.getMonth()===month-1&&d.getDate()===day?
      y+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0'):''
  }
  const datas=[...texto.matchAll(/\b(?:\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/g)].map(x=>data(x[0])).filter(Boolean)
  const anoAtual=new Date().getFullYear()
  const nascimento=data(campo(['data\\s+de\\s+nascimento','nascimento','nasc\\.?','dn']))||
    datas.find(x=>anoAtual-Number(x.slice(0,4))>=12&&anoAtual-Number(x.slice(0,4))<=120)||''
  const admissao=data(campo(['data\\s+de\\s+admiss[aã]o','admiss[aã]o(?:\\s+hospitalar)?','dih']))||
    datas.find(x=>x!==nascimento&&Number(x.slice(0,4))>=anoAtual-5&&Number(x.slice(0,4))<=anoAtual)||''
  const nome=campo(['nome(?:\\s+completo)?','paciente'])||
    (linhas[0]&&!/[:\d]/.test(linhas[0])&&linhas[0].split(/\s+/).length>=2?linhas[0]:'')
  const diagnostico=campo(['diagn[oó]stico(?:\\s+(?:inicial|principal))?','hip[oó]tese\\s+diagn[oó]stica','diag\\.?','dx'])
  return {nome,nascimento,diagnostico,admissao}
}
