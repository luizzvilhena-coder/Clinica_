'use client'
import {useEffect,useRef,useState} from 'react'
import {downloadPlantaoColumnsPdf} from '@/lib/pdf-download'
import type {PassagemEditavel} from '@/components/uti/relatorio-plantao'

type Doc={title:string;beds:PassagemEditavel;filename:string;premium?:boolean;setor?:string}
type Versao={id:number;documento:Doc;revisao:number;motivo:string;criado_em:string}
const numeroDoLeito=(bed:PassagemEditavel[number])=>{
  if(typeof bed.leito==='number'&&Number.isInteger(bed.leito)&&bed.leito>0)return bed.leito
  // Recupera a ordem de passagens antigas salvas antes do campo "leito".
  const encontrado=/^\s*(?:LEITO|BOX)\s*(\d+)\b/i.exec(bed.title)
  return encontrado?Number(encontrado[1]):Number.MAX_SAFE_INTEGER
}
const ordenarPorLeito=(beds:PassagemEditavel)=>beds.slice().sort((a,b)=>numeroDoLeito(a)-numeroDoLeito(b))
const setorAtual=()=>new URLSearchParams(window.location.search).get('setor')||'UTI'
const api=()=>'/api/passagem-editavel-persistida?setor='+encodeURIComponent(setorAtual())
const backupKey=()=> 'p6-passagem-editavel-rascunho:'+setorAtual()
const salvaKey=()=> 'p6-passagem-editavel-ultima-salva:'+setorAtual()
const localPendenteKey=()=>backupKey()+'-pendente'
const salvarLocal=(doc:Doc, pendente=true)=>{
 try{localStorage.setItem(backupKey(),JSON.stringify(doc));if(pendente)localStorage.setItem(localPendenteKey(),'1');else localStorage.removeItem(localPendenteKey());return true}catch{return false}
}
const arquivoValido=(d:unknown):d is Doc=>{
 if(!d||typeof d!=='object')return false
 const v=d as Partial<Doc>
 return typeof v.title==='string'&&Array.isArray(v.beds)&&typeof v.filename==='string'
}
const buscarLocal=():Doc|null=>{
 try{
  const backup=localStorage.getItem(backupKey())
  if(backup){const dado=JSON.parse(backup);if(arquivoValido(dado))return dado}
  // Compatibilidade com as passagens editadas antes de existir Supabase.
  const keys=Object.keys(localStorage).filter(k=>k.startsWith('p6-passagem-editavel-')&&k!==backupKey()).sort().reverse()
  for(const k of keys){try{const raw=localStorage.getItem(k);if(raw){const d=JSON.parse(raw);if(arquivoValido(d)&&(!d.setor?setorAtual()==='UTI':d.setor===setorAtual()))return d}}catch{}}
 }catch{}
 return null
}
const buscarUltimaLocal=():Doc|null=>{
 try{
  const copia=JSON.parse(localStorage.getItem(salvaKey())||'null')
  if(arquivoValido(copia))return copia
  // Copies saved by the original editor used a date and shift as their key.
  for(const k of Object.keys(localStorage).filter(k=>/^p6-passagem-editavel-\d{4}-\d{2}-\d{2}-/.test(k)).sort().reverse()){
   try{const d=JSON.parse(localStorage.getItem(k)||'null');if(arquivoValido(d)&&(!d.setor?setorAtual()==='UTI':d.setor===setorAtual()))return d}catch{}
  }
 }catch{}
 return null
}
export default function PassagemEditavelPage(){
 const [doc,setDoc]=useState<Doc|null>(null)
 const [loading,setLoading]=useState(true)
 const [status,setStatus]=useState('')
 const [erro,setErro]=useState('')
 const [versoes,setVersoes]=useState<Versao[]>([])
 const [historicoAberto,setHistoricoAberto]=useState(false)
 const [salvando,setSalvando]=useState(false)
 const [sequencia,setSequencia]=useState(0)
 const documentoRef=useRef<Doc|null>(null)
 const revisaoRef=useRef(0)
 const alteradoRef=useRef(false)
 const emCursoRef=useRef<Promise<void>|null>(null)
 const novaPendenteRef=useRef(false)
 const mountedRef=useRef(true)

 const mudar=(prox:Doc,registrar=true)=>{
   const ordenado={...prox,beds:ordenarPorLeito(prox.beds)}
   documentoRef.current=ordenado;setDoc(ordenado);alteradoRef.current=true
   salvarLocal(ordenado)
   if(registrar){setSequencia(v=>v+1);setStatus('Alterações aguardando confirmação no Supabase');setErro('')}
 }
 const alterar=(fn:(d:Doc)=>void)=>{
   const old=documentoRef.current;if(!old)return
   const novo:Doc=JSON.parse(JSON.stringify(old));fn(novo);mudar(novo)
 }

 const gravar=async(versao=false,motivo='salvar'):Promise<void>=>{
   while(emCursoRef.current){try{await emCursoRef.current}catch{break}}
   const atual=documentoRef.current
   if(!atual||(!alteradoRef.current&&!versao))return
   const rev=revisaoRef.current
   const operacao=(async()=>{
     setSalvando(true);setErro('');setStatus('Salvando no Supabase...')
     try{
       const res=await fetch(api(),{method:'POST',headers:{'content-type':'application/json'},cache:'no-store',
         body:JSON.stringify({documento:atual,revisao:rev,registrarVersao:versao,motivo})})
       const data=await res.json()
       if(!res.ok||!data.ok)throw Error(data.error||'Banco não confirmou a passagem')
       revisaoRef.current=data.revisao
       try{localStorage.setItem(salvaKey(),JSON.stringify(atual))}catch{}
       if(documentoRef.current===atual){alteradoRef.current=false;salvarLocal(atual,false)}
       setStatus('SALVO NO SUPABASE • revisão '+data.revisao)
     }catch(e){
       const mensagem=e instanceof Error?e.message:'Falha no salvamento'
       const local=salvarLocal(documentoRef.current??atual)
       setErro(mensagem)
       setStatus(local?'SALVO NESTE NAVEGADOR • sincronização pendente':'Edição mantida nesta aba • sincronização pendente')
       throw e
     }finally{setSalvando(false)}
   })()
   emCursoRef.current=operacao
   try{await operacao}
   finally{if(emCursoRef.current===operacao)emCursoRef.current=null}
 }

 useEffect(()=>{
   mountedRef.current=true
   const iniciar=async()=>{
     const q=new URLSearchParams(window.location.search)
     const nova=q.get('nova')==='1'
     const ultima=q.get('ultima')==='1'
     const erroAbertura=q.get('erro')||''
     if(erroAbertura)setErro(erroAbertura)
     let semente:Doc|null=null
     const k=q.get('semente')||''
     if(k.startsWith('p6-passagem-semente-')){
       try{const raw=localStorage.getItem(k);if(raw){const value=JSON.parse(raw);if(arquivoValido(value))semente=value}localStorage.removeItem(k)}catch{}
     }
     try {
       const r=await fetch(api(),{cache:'no-store'})
       const j=await r.json()
       if(!r.ok)throw Error(j.error||'Não foi possível consultar a última passagem salva')
       revisaoRef.current=Number(j.revisao)||0
       const rascunho=!ultima&&!nova&&localStorage.getItem(localPendenteKey())==='1'?buscarLocal():null
       if(rascunho){
         mudar(rascunho,false);setStatus('Rascunho deste navegador recuperado. Use Salvar versão para sincronizar.')
       }else if(nova){
         novaPendenteRef.current=true
         if(!semente?.beds?.length)throw Error('Nenhum leito preenchido para montar uma nova passagem. A passagem anterior foi preservada.')
         documentoRef.current=semente;setDoc(semente);setStatus('Passagem montada com os dados atuais dos leitos. A última salva será atualizada ao salvar ou editar.')
       }else if(arquivoValido(j.documento)){
         documentoRef.current=j.documento;setDoc(j.documento);setStatus('Última passagem recuperada do Supabase • revisão '+revisaoRef.current)
       }else{
         const anterior=ultima?buscarUltimaLocal():buscarLocal()
         if(anterior){mudar(anterior);setStatus('Passagem anterior do navegador recuperada. Salvando no Supabase...')}
         else if(semente?.beds?.length){mudar(semente);setStatus('Primeira passagem criada. Salvando no Supabase...')}
         else setErro('Nenhuma passagem encontrada, nem leitos preenchidos. Gere uma nova passagem no painel.')
       }
     }catch(e){
       const ultimaLocal=buscarUltimaLocal()
       const anterior=nova?semente:ultima?ultimaLocal:buscarLocal()
       if(anterior){mudar(anterior,false);setStatus('Cópia deste navegador aberta. Sincronização indisponível.')}
       else setErro(e instanceof Error?e.message:'Falha ao abrir passagem')
     }finally{if(mountedRef.current)setLoading(false)}
   }
   void iniciar()
   return()=>{mountedRef.current=false}
 },[])

 useEffect(()=>{
   if(loading||!sequencia)return
   const timer=window.setTimeout(()=>{const nova=novaPendenteRef.current;void gravar(nova,nova?'nova_passagem':'salvamento_automatico').then(()=>{if(nova)novaPendenteRef.current=false}).catch(()=>{})},1100)
   return()=>window.clearTimeout(timer)
 },[sequencia,loading])

 const gerarPdf=(d:Doc)=>{
   downloadPlantaoColumnsPdf(d.filename,d.title.toLocaleUpperCase('pt-BR'),ordenarPorLeito(d.beds).map(b=>({...b,title:b.title.toLocaleUpperCase('pt-BR'),columns:Array.from({length:5},(_,i)=>({title:['IDENTIFICAÇÃO','TERAPIAS','EXAMES','PENDÊNCIAS','CONDUTAS'][i],entries:b.columns.filter(c=>!/^(SINAIS VITAIS|PRESCRIÇÃO)$/i.test(c.title)).filter((_,j)=>j%5===i).flatMap(c=>c.entries.map((e,k)=>({label:e.label.trim().toLocaleUpperCase('pt-BR')||(k===0?c.title.toLocaleUpperCase('pt-BR'):''),text:e.text.toLocaleUpperCase('pt-BR')})))}))})))
 }
 const salvarExplicitamente=async()=>{
   const atual=documentoRef.current
   if(!atual)return
   if(salvarLocal(atual))setStatus('SALVO NESTE NAVEGADOR')
   try{await gravar(true,'salvar_manual')}catch{}
 }
 const imprimir=async()=>{
   const atual=documentoRef.current
   if(!atual)return
   try{await gravar(true,'salvar_pdf');gerarPdf(atual);setStatus('Passagem salva e PDF gerado com a edição desta aba')}
   catch(e){setErro(e instanceof Error?e.message:'Falha ao gerar o PDF')}
 }
 const consultarHistorico=async()=>{
   setHistoricoAberto(v=>!v)
   if(historicoAberto)return
   try{
     const r=await fetch(api()+'&historico=1',{cache:'no-store'})
     const j=await r.json()
     if(!r.ok)throw Error(j.error||'Falha ao consultar histórico')
     setVersoes(Array.isArray(j.versoes)?j.versoes:[])
   }catch(e){setErro(e instanceof Error?e.message:'Falha no histórico')}
 }
 const restaurar=async(v:Versao)=>{
   if(!arquivoValido(v.documento))return
   if(!window.confirm('Restaurar esta passagem antiga? A versão atual será preservada no histórico.'))return
   try{
     // Antes da substituição, preserve qualquer edição pendente.
     if(alteradoRef.current)await gravar(true,'antes_restauracao')
     mudar(JSON.parse(JSON.stringify(v.documento)))
     await gravar(true,'restauracao')
     setStatus('Versão restaurada e confirmada no Supabase')
     setHistoricoAberto(false)
   }catch{setErro('Falha na restauração. Seu rascunho local foi preservado.')}
 }
 if(loading)return <main className="p-6">Carregando última passagem salva no Supabase...</main>
 if(!doc)return <main className="space-y-3 p-6" data-p6-acoes="bloco"><p role="alert">{erro||'Passagem não encontrada.'}</p><button type="button" className="rounded border p-2" onClick={()=>window.location.reload()} data-p6-acao="secundaria">Tentar novamente</button></main>
 return <main className="min-h-screen bg-slate-100 p-3 text-slate-900">
  <header className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-2 rounded bg-white p-3 shadow" data-p6-acoes="campo">
   <strong className="mr-auto">PASSAGEM DE PLANTÃO — EDITÁVEL</strong>
   <button type="button" disabled={salvando} onClick={()=>void salvarExplicitamente()} className="rounded border px-3 py-2 disabled:opacity-50" data-p6-acao="principal">Salvar versão</button>
   <button type="button" disabled={salvando} onClick={()=>void imprimir()} className="rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50" data-p6-acao="documento">Salvar e gerar PDF</button>
   <button type="button" onClick={()=>void consultarHistorico()} className="rounded border px-3 py-2" data-p6-acao="secundaria">Histórico de passagens</button>
   <span role="status" className="w-full text-xs font-semibold">{status}</span>
   {erro&&<div role="alert" className="w-full rounded border border-red-500 bg-red-50 p-2 text-xs font-bold text-red-900">{erro}<button type="button" className="ml-2 underline" onClick={()=>void salvarExplicitamente()} data-p6-acao="secundaria">Tentar salvar novamente</button></div>}
  </header>
  {historicoAberto&&<section className="mb-3 space-y-2 rounded border bg-white p-3">
    <strong>Versões salvas — Supabase</strong>
    {versoes.length===0&&<p className="text-xs">Nenhuma versão arquivada.</p>}
    {versoes.map(v=><div key={v.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-xs">
      <span>{new Date(v.criado_em).toLocaleString('pt-BR')} • Revisão {v.revisao} • {v.motivo.replaceAll('_',' ')}</span>
      <button type="button" onClick={()=>void restaurar(v)} className="rounded border px-3 py-2 font-bold" data-p6-acao="secundaria">Restaurar cópia</button>
    </div>)}
   </section>}
  <div className="mx-auto max-w-[1191px] bg-white p-4 uppercase">
   <textarea aria-label="Título" value={doc.title} onChange={e=>alterar(d=>{d.title=e.target.value})} rows={2} className="mb-3 w-full font-bold"/>
   {doc.beds.map((bed,bi)=>({bed,bi})).sort((a,b)=>numeroDoLeito(a.bed)-numeroDoLeito(b.bed)).map(({bed,bi})=><section key={bi} className="mb-3">
      <input aria-label={'Leito '+(bi+1)} value={bed.title} onChange={e=>alterar(d=>{d.beds[bi].title=e.target.value})} className="mb-1 w-full bg-blue-100 p-2 text-sm font-bold"/>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-5">
       {bed.columns.map((col,ci)=><div key={ci} className="min-w-0">
         <strong className="mb-1 block bg-blue-100 p-1 text-[11px]">{col.title}</strong>
         {col.entries.reduce<{label:string;start:number;end:number;text:string}[]>((groups,entry,ei)=>{
           if(entry.label||!groups.length)groups.push({label:entry.label||col.title,start:ei,end:ei+1,text:entry.text})
           else{const g=groups[groups.length-1];g.end=ei+1;g.text+='\n'+entry.text}return groups
         },[]).map((group,gi)=>{
           const prescricao=group.label.toUpperCase()==='PRESCRIÇÃO'
           return prescricao&&!doc.premium?null:<div key={gi} className="mb-1 rounded border p-1">
             <strong className="block text-[11px]">{group.label}</strong>
             {prescricao?<p className="whitespace-pre-wrap text-[11px]">{group.text}</p>:<textarea aria-label={group.label}
               rows={Math.max(1,Math.min(25,group.text.split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/26)),0)))}
               value={group.text}
               onChange={e=>alterar(d=>{
                 const entries=d.beds[bi].columns[ci].entries
                 const textos=e.target.value.split('\n')
                 entries.splice(group.start,group.end-group.start,...textos.map((text,j)=>({label:j===0?group.label:'',text})))
               })} className="w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-[11px] leading-tight outline-none"/>}
           </div>
         })}
       </div>)}
      </div>
    </section>)}
  </div>
  <p className="p-3 text-xs">Cópia de passagem independente: editar aqui não altera os leitos. O PDF usa a edição desta aba. As versões sincronizadas aparecem no histórico.</p>
 </main>
}
