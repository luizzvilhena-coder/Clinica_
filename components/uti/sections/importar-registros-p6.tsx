'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {extrairHdaAdmissoes,separarLaudosImagem} from '@/lib/importar-hda-admissoes'
import {formatarTextoImportado} from '@/lib/formatar-texto-importado'
import type {SectionProps} from '../types'
import {lerAdmissaoRapida,type TrechoRapido} from '@/lib/admissao-rapida'
import {ImportarProntuarioP6} from '../importar-prontuario-p6'

type Destino='admissao'|'imagem'|'especialista'
type Registro={id:string;destino:Destino;nome:string;data:string;texto:string}
type Estado=LeitoState&{hdaP6?:string;hdaDataP6?:string;hdaHistoricoP6?:{id:string;data:string;texto:string}[];admissoesP6?:{id:string;local:string;data:string;texto:string}[]}
const rotulos={admissao:'Admissão',imagem:'Exame de imagem',especialista:'Avaliação / interconsulta'}
const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toUpperCase()
const campo='mt-1 block w-full min-w-0 rounded border bg-background p-2 text-sm'
export function ImportarRegistrosP6({s,update,confirmarSalvamento,hoje,setor='',modo='completo',aberto:abertoControlado,onAbertoChange,ocultarBotao=false}:Pick<SectionProps,'update'|'confirmarSalvamento'|'hoje'>&{setor?:string;s?:LeitoState;modo?:'completo'|'imagem'|'especialista';aberto?:boolean;onAbertoChange?:(v:boolean)=>void;ocultarBotao?:boolean}){
 const [abertoLocal,setAbertoLocal]=useState(false)
 const aberto=abertoControlado??abertoLocal
 const setAberto=(v:boolean)=>{if(onAbertoChange)onAbertoChange(v);else setAbertoLocal(v)}
 const [original,setOriginal]=useState(''),[hda,setHda]=useState(''),[registros,setRegistros]=useState<Registro[]>([]),[aviso,setAviso]=useState(''),[salvando,setSalvando]=useState(false),[revisao,setRevisao]=useState(false),[outros,setOutros]=useState('')
 const [leituraCompleta,setLeituraCompleta]=useState<{texto:string;trechos:TrechoRapido[];tempoMs:number}|null>(null)
 const separar=()=>{
  const ano=Number(hoje.slice(0,4))||new Date().getFullYear()
  if(modo==='imagem'){
   const {imagens,restante}=separarLaudosImagem(original,ano)
   const reconhecidos=imagens.map(a=>({...a,id:crypto.randomUUID(),destino:'imagem' as const}))
   setRegistros(reconhecidos.length?reconhecidos:[{id:crypto.randomUUID(),destino:'imagem',nome:'',data:'',texto:original.trim()}])
   setOutros(reconhecidos.length?restante:'')
   setRevisao(true)
   setAviso(reconhecidos.length?`${reconhecidos.length} exame(s) separado(s). Confira o título, a data e o laudo de cada um.`:'Nenhum título foi reconhecido. O texto está na revisão para você identificar o exame e, se necessário, separar outros registros.')
   return
  }
  if(modo==='especialista'&&/\binterconsultas?\b/i.test(original)){
   const trechos=lerAdmissaoRapida(original,ano)
   const pareceres=trechos.filter(trecho=>trecho.destino==='avaliacaoEspecialistaP6'&&trecho.especialidade)
   if(pareceres.length){
    setRegistros(pareceres.map(trecho=>({
     id:crypto.randomUUID(),destino:'especialista',nome:trecho.especialidade||'',data:trecho.data||'',texto:formatarTextoImportado(trecho.valor)
    })))
    setOutros(trechos.filter(trecho=>trecho.destino==='semDestino').map(trecho=>trecho.evidencia).join('\n\n'))
    setRevisao(true)
    setAviso('Confira a especialidade, a data e o texto de cada interconsulta.')
    return
   }
  }
  if(modo==='completo'&&s){
   const inicio=performance.now()
   const trechos=lerAdmissaoRapida(original,ano)
   if(trechos.some(trecho=>['nomeCompleto','dataNascimento','prontuario','admissaoHospital','admissaoSetor','diag','culturasP6','gasometriaP6','evolucaoRascunhoP6','avaliacaoEspecialistaP6'].includes(trecho.destino))){
    setLeituraCompleta({texto:original,trechos,tempoMs:performance.now()-inicio})
    setAviso('')
    return
   }
  }
  const x=extrairHdaAdmissoes(original,ano)
  if(!x){setAviso('Cole o texto para separar.');return}
  const itens:Registro[]=[...x.admissoes.map(a=>({id:crypto.randomUUID(),destino:'admissao' as const,nome:a.local,data:a.data,texto:formatarTextoImportado(a.texto)})),...x.imagens.map(a=>({...a,texto:formatarTextoImportado(a.texto),id:crypto.randomUUID(),destino:'imagem' as const})),...x.especialistas.map(a=>({...a,texto:formatarTextoImportado(a.texto),id:crypto.randomUUID(),destino:'especialista' as const}))]
  // A revisão de HDA e admissões também aceita colagens curtas com títulos na mesma linha.
  const permitidos=modo==='completo'?itens.filter(a=>a.destino==='admissao'):itens.filter(a=>a.destino===modo)
  setRegistros(permitidos);setHda(modo==='completo'?formatarTextoImportado(x.hda):'');setRevisao(true)
  setOutros([x.evolucao?'EVOLUÇÃO:\n'+x.evolucao:'',x.exameFisico?'EXAME FÍSICO:\n'+x.exameFisico:'',modo!=='completo'&&x.hda?'TRECHO SEM DESTINO NESTE TÓPICO:\n'+x.hda:''].filter(Boolean).join('\n\n'))
  setAviso('Confira cada registro antes de salvar. Datas sem ano usam '+hoje.slice(0,4)+'. Datas ausentes ou inválidas ficam em branco.')
 }
 const editar=(id:string,patch:Partial<Registro>)=>setRegistros(v=>v.map(a=>a.id===id?{...a,...patch}:a))
 const salvar=async(selecao?:{ids:string[];hda:boolean})=>{
  if(salvando)return
  const itens=registros.filter(a=>!selecao||selecao.ids.includes(a.id)).map(a=>({...a,nome:a.nome.trim(),texto:a.destino==='imagem'?a.texto.trim():formatarTextoImportado(a.texto)})),textoHda=selecao&&!selecao.hda?'':formatarTextoImportado(hda)
  if(itens.some(a=>!a.nome||!a.texto)){setAviso('Preencha o nome/setor e o texto de todos os registros, ou retire os blocos vazios.');return}
  if(!itens.length&&!textoHda){setAviso('Não há registros revisados para salvar.');return}
  setSalvando(true);setAviso('Salvando registros revisados...')
  const idHda=crypto.randomUUID()
  const igual=(a:string,b:string)=>normal(a)===normal(b)
  update(prev=>{
   const st=prev as Estado,admissoes=[...(st.admissoesP6||[])],imagens=[...(st.examesImagem||[])],pareceres=[...(st.avaliacoesEspecialistasP6||[])]
   for(const a of itens){
    if(a.destino==='admissao'){
     const novo={id:a.id,local:a.nome,data:a.data,texto:a.texto},i=admissoes.findIndex(b=>b.id===a.id)
     if(i>=0)admissoes[i]=novo;else if(!admissoes.some(b=>igual(b.local,a.nome)&&b.data===a.data&&b.texto===a.texto))admissoes.push(novo)
    }else if(a.destino==='imagem'){
     const novo={id:a.id,tipo:a.nome,data:a.data,laudo:a.texto,solicitado:false},i=imagens.findIndex(b=>b.id===a.id)
     if(i>=0)imagens[i]={...imagens[i],...novo};else if(!imagens.some(b=>igual(b.tipo,a.nome)&&b.data===a.data&&b.laudo===a.texto))imagens.push(novo)
    }else{
     const novo={id:a.id,especialidade:a.nome,data:a.data,conduta:a.texto,solicitacao:''},i=pareceres.findIndex(b=>b.id===a.id)
     if(i>=0)pareceres[i]={...pareceres[i],...novo};else if(!pareceres.some(b=>igual(b.especialidade,a.nome)&&b.data===a.data&&b.conduta===a.texto))pareceres.push(novo)
    }
   }
   const hist=st.hdaHistoricoP6||[]
   return {...prev,admissoesP6:admissoes,examesImagem:imagens,avaliacoesEspecialistasP6:pareceres,...(textoHda?{hdaP6:textoHda,hdaDataP6:hoje,hdaHistoricoP6:hist.at(-1)?.texto===textoHda?hist:[...hist,{id:idHda,data:hoje,texto:textoHda}]}:{})} as LeitoState
  })
  try{
   const ok=await confirmarSalvamento?.(dados=>{
    const st=dados as Estado
    return (!textoHda||st.hdaP6===textoHda)&&itens.every(a=>a.destino==='admissao'?(st.admissoesP6||[]).some(b=>igual(b.local,a.nome)&&b.data===a.data&&b.texto===a.texto):a.destino==='imagem'?(st.examesImagem||[]).some(b=>igual(b.tipo,a.nome)&&b.data===a.data&&b.laudo===a.texto):(st.avaliacoesEspecialistasP6||[]).some(b=>igual(b.especialidade,a.nome)&&b.data===a.data&&b.conduta===a.texto))
   })
   if(ok){
    const restantes=registros.filter(a=>!itens.some(b=>b.id===a.id)),hdaRestante=textoHda?'':hda
    setAviso('Registros salvos e confirmados no banco. Cada item está no seu tópico.')
    setRegistros(restantes);if(textoHda)setHda('')
    if(!restantes.length&&!hdaRestante){setOriginal('');setOutros('');setRevisao(false)}
   }
   else setAviso('Ainda não foi possível confirmar no banco. Mantenha esta aba e tente salvar novamente; a revisão foi preservada.')
  }catch{setAviso('Falha ao confirmar no banco. A revisão foi preservada nesta aba.')}finally{setSalvando(false)}
 }
 const titulo=modo==='completo'?'IMPORTAR HDA, ADMISSÕES OU EVOLUÇÃO COMPLETA':modo==='imagem'?'IMPORTAR VÁRIOS EXAMES':'IMPORTAR AVALIAÇÕES E INTERCONSULTAS'
 return <section data-p6-frame="none" hidden={ocultarBotao&&!aberto} className="p6-importar-registros space-y-3 p-2" data-p6-acoes="bloco">
  <button hidden={ocultarBotao} data-p6-import type="button" aria-expanded={aberto} className="mx-auto block w-fit max-w-full rounded border border-primary px-3 py-2 font-semibold" onClick={()=>setAberto(!aberto)} data-p6-acao="secundaria">{aberto?'FECHAR IMPORTAÇÃO':titulo}</button>
  {aberto&&s&&leituraCompleta&&<div className="space-y-2" data-p6-acoes="bloco">
   <button type="button" className="rounded border px-3 py-2 text-sm" onClick={()=>setLeituraCompleta(null)} data-p6-acao="secundaria">Voltar ao texto colado</button>
   <ImportarProntuarioP6 setor={setor} s={s} update={update} leituraInicial={leituraCompleta}/>
  </div>}
  {aberto&&!leituraCompleta&&<div className="space-y-3" data-p6-acoes="bloco">
   <label className="block">Texto original<textarea className={campo} rows={7} value={original} onChange={e=>setOriginal(e.target.value)} placeholder={modo==='imagem'?'TC de crânio 07/11: ... TC de tórax 08/11: ...':modo==='especialista'?'INTERCONSULTAS:\n- Nefrologia 07/11: ...\n- Cirurgia 08/11: ...':'HDA: ... SV 07/11: ... [8 do 11 CTI]: ...'}/></label>
   <button data-p6-import type="button" disabled={salvando||!original.trim()} className="rounded bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50" onClick={separar} data-p6-acao="secundaria">SEPARAR PARA REVISÃO</button>
   {revisao&&<fieldset disabled={salvando} className="space-y-3" data-p6-acoes="bloco">
    <button type="button" className="rounded bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50" onClick={()=>void salvar()} data-p6-acao="principal">{salvando?'SALVANDO...':'SALVAR TUDO'}</button>
    {modo==='completo'&&<div className="space-y-2" data-p6-acoes="bloco"><label className="block font-semibold">HDA<textarea className={campo} rows={5} value={hda} onChange={e=>setHda(e.target.value)}/></label>{hda.trim()&&<button type="button" className="rounded border border-primary px-3 py-2 text-sm font-semibold text-primary" onClick={()=>void salvar({ids:[],hda:true})} data-p6-acao="principal">SALVAR SÓ HDA</button>}</div>}
    {registros.map((a,i)=><article key={a.id} className="space-y-2 rounded-lg border bg-muted/20 p-3">
     <strong>{i+1}. {rotulos[a.destino]} — {a.nome||'Identificação a confirmar'}</strong>
     <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <label>Destino<select className={campo} value={a.destino} onChange={e=>editar(a.id,{destino:e.target.value as Destino})}>{(Object.keys(rotulos) as Destino[]).map(d=><option key={d} value={d}>{rotulos[d]}</option>)}</select></label>
      <label>Setor / exame / especialidade<input className={campo} value={a.nome} onChange={e=>editar(a.id,{nome:e.target.value})}/></label>
      <label>Data (opcional)<input className={campo} type="date" value={a.data} onChange={e=>editar(a.id,{data:e.target.value})}/></label>
     </div>
     <label className="block">Texto<textarea className={campo} rows={5} value={a.texto} onChange={e=>editar(a.id,{texto:e.target.value})}/></label>
     <div className="flex flex-wrap gap-2" data-p6-acoes="linha"><button type="button" className="rounded border px-2 py-1 text-xs" onClick={()=>setRegistros(v=>v.filter(b=>b.id!==a.id))} data-p6-acao="perigo">Retirar da importação</button><button type="button" className="rounded border border-primary px-3 py-1.5 text-xs font-semibold text-primary" onClick={()=>void salvar({ids:[a.id],hda:false})} data-p6-acao="principal">SALVAR ESTE REGISTRO</button></div>
    </article>)}
    <button type="button" className="rounded border px-3 py-2" onClick={()=>setRegistros(v=>[...v,{id:crypto.randomUUID(),destino:modo==='completo'?'admissao':modo,nome:'',data:'',texto:''}])} data-p6-acao="incluir">+ Separar outro registro manualmente</button>
   </fieldset>}
   {outros&&<details className="rounded border p-2"><summary className="cursor-pointer font-semibold">Outros trechos — não serão salvos por este botão</summary><p className="whitespace-pre-wrap text-sm">{outros}</p></details>}
  </div>}
  {aviso&&<p role="status" aria-live="polite" className="rounded bg-muted p-2 text-sm">{aviso}</p>}
 </section>
}
