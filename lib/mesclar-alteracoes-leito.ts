import {mesmoConteudo} from './confirmar-salvamento'
import {mudouSoBundleAutomaticoP6,sincronizarBlocoBundleP6} from './atualizacao-evolucao-p6'
const objeto=(v:unknown):v is Record<string,any>=>v!==null&&typeof v==='object'&&!Array.isArray(v)
/** Condutas e data de autoria formam uma única edição, não campos soltos.
 * Uma cópia antiga, inclusive vazia, não desfaz uma edição mais recente. */
export function preservarCondutasRecentesP6<T>(local:T,remoto:T):T{
 if(!objeto(local)||!objeto(remoto)||!Array.isArray(local.condutas)||!Array.isArray(remoto.condutas))return remoto
 const ultima=Date.parse(local.condutasAtualizadasEmP6||''),anterior=Date.parse(remoto.condutasAtualizadasEmP6||'')
 if(!Number.isFinite(ultima)||Number.isFinite(anterior)&&ultima<=anterior)return remoto
 return {...remoto,condutas:local.condutas,condutasAtualizadasEmP6:local.condutasAtualizadasEmP6}
}
/** Three-way merge: collection entries are identified by id/date, never by position. */
export function mesclarAlteracoesLocais<T>(base:T,local:T,remoto:T,preferirRemoto=false):T{
 if(base===undefined&&objeto(local)&&objeto(remoto))base={} as T
 if(base===undefined&&Array.isArray(local)&&Array.isArray(remoto))base=[] as T
 if(mesmoConteudo(base,local))return preservarCondutasRecentesP6(local,remoto)
 if(mesmoConteudo(base,remoto))return local
 if(Array.isArray(base)&&Array.isArray(local)&&Array.isArray(remoto)){
  const todos=[...base,...local,...remoto]
  const key=todos.every(x=>objeto(x)&&typeof x.id==='string')?'id':todos.every(x=>objeto(x)&&typeof x.date==='string')?'date':todos.every(x=>objeto(x)&&typeof x.data==='string')?'data':null
  const identidade=(x:any)=>typeof x.id==='string'?'id:'+x.id:key?key+':'+x[key]:null
  if(key&&[base,local,remoto].every(a=>new Set(a.map(identidade)).size===a.length)){
   const map=(a:any[])=>new Map(a.map(x=>[identidade(x),x])),b=map(base),l=map(local),r=map(remoto),out:any[]=[]
   for(const k of new Set([...r.keys(),...l.keys()])){
    if(b.has(k)&&(!l.has(k)||!r.has(k)))continue
    out.push(!l.has(k)?r.get(k):!r.has(k)?l.get(k):mesclarAlteracoesLocais(b.get(k)||{},l.get(k),r.get(k),preferirRemoto))
   }
   return out as T
  }
  return (preferirRemoto?remoto:local) as T
 }
 if(!objeto(base)||!objeto(local)||!objeto(remoto))return preferirRemoto?remoto:local
 const out:Record<string,any>={...remoto}
 const presc=['prescManual','prescManualDetalhes','prescManualMarcadores']
 const receita=Array.isArray(base.prescManual)&&Array.isArray(local.prescManual)&&Array.isArray(remoto.prescManual)
 if(receita){
  // Rebase indexed metadata by the exact medication row. Duplicate rows cannot be matched safely.
  const linhas=mesclarAlteracoesLocais(base.prescManual,local.prescManual,remoto.prescManual,preferirRemoto) as string[]
  out.prescManual=linhas
  for(const campo of presc.slice(1)){
   const porNome=(s:any)=>Object.fromEntries((s.prescManual as string[]).flatMap((texto,i,a)=>texto.trim()&&a.indexOf(texto)===a.lastIndexOf(texto)&&s[campo]?.[String(i)]?[[texto,s[campo][String(i)]]]:[]))
   const dados=mesclarAlteracoesLocais(porNome(base),porNome(local),porNome(remoto),preferirRemoto)
   out[campo]=Object.fromEntries(linhas.flatMap((texto,i)=>dados[texto]?[[String(i),dados[texto]]]:[]))
  }
 }
 for(const k of new Set([...Object.keys(base),...Object.keys(local)])){
  if(receita&&presc.includes(k)||mesmoConteudo(base[k],local[k]))continue
  if(!(k in local))delete out[k]
  else out[k]=mesclarAlteracoesLocais(base[k],local[k],remoto[k],preferirRemoto)
 }
 // Texto, data e base gerada pertencem à mesma versão. Duas edições do
 // mesmo documento não podem formar um terceiro documento campo a campo.
 if(objeto(local.evolucoesRecentesP6)&&objeto(remoto.evolucoesRecentesP6)){
  for(const [autor,edicao] of Object.entries(local.evolucoesRecentesP6)){
   const anterior=base.evolucoesRecentesP6?.[autor],salva=remoto.evolucoesRecentesP6[autor]
   if(!objeto(edicao)||!objeto(salva))continue
   // O mesmo autor pode ter virado o plantão. Escolher sempre um registro
   // inteiro, mesmo quando os dois documentos têm textos iguais e datas distintas.
   const mudouRemoto=salva.data!==anterior?.data||salva.texto!==anterior?.texto
   const mudouLocal=edicao.data!==anterior?.data||edicao.texto!==anterior?.texto
   // O servidor recalculou unicamente o Bundle. Não tratar isso como uma
   // edição concorrente da narrativa digitada no outro aparelho.
   if(mudouLocal&&mudouRemoto&&!preferirRemoto&&edicao.data===salva.data&&edicao.id===salva.id&&
      typeof edicao.texto==='string'&&typeof edicao.baseGerada==='string'&&mudouSoBundleAutomaticoP6(anterior,salva)){
    const r=sincronizarBlocoBundleP6(edicao.texto,edicao.baseGerada,salva.baseGerada)
    out.evolucoesRecentesP6={...out.evolucoesRecentesP6,[autor]:{...edicao,texto:r.texto,baseGerada:r.base}}
    continue
   }
   const usarRemoto=mudouRemoto||!mudouLocal&&(preferirRemoto||!mesmoConteudo(salva,anterior))
   out.evolucoesRecentesP6={...out.evolucoesRecentesP6,[autor]:usarRemoto?salva:edicao}
   if(usarRemoto&&mudouLocal&&local.evolucaoRascunhoP6!==base.evolucaoRascunhoP6)
    out.evolucaoRascunhoP6=remoto.evolucaoRascunhoP6
  }
 }
 if(Array.isArray(local.condutas)&&Array.isArray(remoto.condutas)){
  // Ao escolher a lista, conservar a data dessa mesma versão.
  const versao=!mesmoConteudo(base.condutas,local.condutas)&&mesmoConteudo(out.condutas,local.condutas)?local:remoto
  if(versao.condutasAtualizadasEmP6===undefined)delete out.condutasAtualizadasEmP6
  else out.condutasAtualizadasEmP6=versao.condutasAtualizadasEmP6
  return preservarCondutasRecentesP6(local,out) as T
 }
 return out as T
}
