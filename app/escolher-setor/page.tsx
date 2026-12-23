import {headers} from 'next/headers'
import {redirect} from 'next/navigation'
import {lerAcesso,type ContextoProfissional} from '@/lib/acesso-assinado'
import {clienteAutenticacao} from '@/lib/autenticacao-profissional'
import {painelDoAutor} from '@/lib/painel-privado'
import {setoresDisponiveisP6} from '@/lib/preferencia-setores-p6'
import {nomeSetorP6,rotaSetor} from '@/lib/setores-p6'

function Destinos({titulo,itens}:{titulo:string,itens:string[]}){
 if(!itens.length)return null
 return <section className="mt-6">
  <h2 className="mb-2 text-sm font-bold text-slate-700">{titulo}</h2>
  <ul className="grid gap-2 sm:grid-cols-2">
   {itens.map(setor=><li key={setor}>
    <a className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 font-semibold text-blue-950 hover:bg-blue-100" href={rotaSetor('/',setor)}>
     <span className="break-words">{nomeSetorP6(setor)}</span><span aria-hidden="true">→</span>
    </a>
   </li>)}
  </ul>
 </section>
}

export default async function EscolherSetor(){
 const h=await headers()
 const c=await lerAcesso<ContextoProfissional>(h.get('x-clinica-contexto')||undefined,'contexto-rota')
 if(!c||c.caminho!=='/escolher-setor'||!['GET','HEAD'].includes(c.metodo||''))redirect('/login')
 const comuns=setoresDisponiveisP6(c.administrador===true,c.setoresPermitidos)
 const id=c.autor?.id
 let privados:string[]=[],falha=false
 if(id){
  try{
   const {data,error}=await clienteAutenticacao().from('p6_paineis_privados').select('setor').eq('dono_id',id).order('criado_em')
   if(error)falha=true
   else privados=(data||[]).map(p=>p.setor).filter(s=>painelDoAutor(s,id))
  }catch{falha=true}
 }
 return <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
  <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
   <p className="mb-1 text-xs font-bold tracking-wider text-blue-800">CLÍNICA P6</p>
   <h1 className="text-xl font-bold">Escolha um setor</h1>
   <p className="mt-2 text-sm text-slate-600">O setor anterior não está disponível para esta sessão.</p>
   <Destinos titulo="Meus painéis" itens={privados}/>
   <Destinos titulo="Setores disponíveis" itens={comuns}/>
   {falha?<p role="alert" className="mt-4 text-sm">Não foi possível consultar seus painéis. <a href="/escolher-setor" className="font-semibold underline">Tentar novamente</a></p>
    :!privados.length&&!comuns.length&&<p role="status" className="mt-4 text-sm">Nenhum setor disponível nesta conta. Confira a conta usada ou solicite acesso ao administrador.</p>}
   <a href="/login" className="mt-5 inline-block py-2 text-sm font-semibold text-blue-800 underline">Entrar com outra conta</a>
  </div>
 </main>
}
