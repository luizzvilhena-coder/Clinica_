import {alinharAcoesDireitaP6} from '../form'
import {useId,useState} from 'react'
import {SeletorCartoesP6} from '../faixa-cartoes-p6'
import {useFecharEdicaoAoRecolherP6} from '../fechar-edicao-ao-recolher'
import type {SectionProps} from '../types'

const TIPOS=['TC','RX','USG','RM','Ecocardiograma transtorácico','Ecocardiograma transesofágico','Doppler venoso','Outro'] as const
type Modalidade=typeof TIPOS[number]
// Catálogo de regiões; "Outro local" permite registrar uma localização não listada.
const REGIOES:Record<'TC'|'RX'|'USG'|'RM'|'Doppler venoso',string[]>={
 TC:['Crânio','Órbitas','Sela túrcica','Face','Seios da face','ATM','Ossos temporais / mastoides','Pescoço','Tórax','Angio-TC de tórax','Abdome superior','Abdome total','Pelve / bacia','Abdome e pelve','Urotomografia','Coluna cervical','Coluna torácica','Coluna lombossacra','Ombro','Braço','Cotovelo','Antebraço','Punho','Mão','Quadril','Coxa','Joelho','Perna','Tornozelo','Pé'],
 RX:['Tórax','Abdome','Abdome agudo','Crânio','Face','Seios da face','Cavum','Coluna cervical','Coluna torácica','Coluna lombar','Coluna lombossacra','Sacro / cóccix','Bacia / pelve','Quadril','Clavícula','Costelas / arcos costais','Ombro','Braço','Cotovelo','Antebraço','Punho','Mão','Dedos da mão','Coxa','Joelho','Patela','Perna','Tornozelo','Pé','Dedos do pé'],
 USG:['Abdome total','Abdome superior','Pelve','Transvaginal','Obstétrica','Rins e vias urinárias','Bexiga','Próstata','Tireoide','Pescoço','Mamas','Partes moles','Articulação','Quadril infantil','Bolsa escrotal','Doppler arterial de membro','Doppler venoso de membro','Doppler de carótidas e vertebrais'],
 RM:['Encéfalo','Sela túrcica','Órbitas','Face','Pescoço','Coluna cervical','Coluna torácica','Coluna lombossacra','Tórax','Coração','Abdome superior','Abdome total','Pelve','Colangiorressonância','Angio-RM de crânio','Angio-RM de pescoço','Angio-RM de tórax','Angio-RM de abdome','Ombro','Braço','Cotovelo','Antebraço','Punho','Mão','Quadril','Coxa','Joelho','Perna','Tornozelo','Pé'],
 'Doppler venoso':['Membro superior','Membro inferior','Pescoço','Abdome / veia porta'],
}
const LATERAIS=/^(?:Ombro|Braço|Cotovelo|Antebraço|Punho|Mão|Dedos da mão|Quadril|Coxa|Joelho|Patela|Perna|Tornozelo|Pé|Dedos do pé|Articulação|Bolsa escrotal|Mamas|Membro superior|Membro inferior|Doppler arterial de membro|Doppler venoso de membro)$/i
const dataBR=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)?d.split('-').reverse().join('/'):d

export function ExamesImagem({s,update,confirmarSalvamento,hoje}:SectionProps){
 const examesId=useId()
 const [aberto,setAberto]=useState(false)
 const [regiao,setRegiao]=useState('')
 const [regiaoLivre,setRegiaoLivre]=useState('')
 const [lado,setLado]=useState('')
 const [contraste,setContraste]=useState(false)
 const [tipo,setTipo]=useState<Modalidade|''>('')
 const [data,setData]=useState('')
 const [laudo,setLaudo]=useState('')
 const [outro,setOutro]=useState('')
 const [editId,setEditId]=useState<string|null>(null)
 const temRegiao=tipo in REGIOES
 const local=regiao==='Outro local'?regiaoLivre.trim():regiao.trim()
 const podeSalvar=!!tipo&&!!laudo.trim()&&(tipo==='Outro'?!!outro.trim():!temRegiao||!!local)
 const limpar=()=>{setEditId(null);setTipo('');setRegiao('');setRegiaoLivre('');setLado('');setContraste(false);setData('');setLaudo('');setOutro('');setAberto(false)}
 const editorRef=useFecharEdicaoAoRecolherP6(()=>{
   limpar()
 })
 const editar=(item:NonNullable<typeof s.examesImagem>[number])=>{
  setEditId(item.id);setAberto(true);setData(item.data||'');setLaudo(item.laudo||'');setOutro('')
  const contrastado=/\s*(?:·\s*)?com contraste$/i.test(item.tipo)
  const nome=item.tipo.replace(/\s*(?:·\s*)?com contraste$/i,'').trim()
  setContraste(contrastado)
  const modalidade=(['TC','RX','USG','RM','Doppler venoso'] as const).find(t=>nome.toLocaleUpperCase('pt-BR').startsWith(t.toLocaleUpperCase('pt-BR')+' DE ')||(t==='TC'&&/^Angio-TC\b/i.test(nome))||(t==='RM'&&/^Angio-RM\b/i.test(nome)))
  if(modalidade){
   setTipo(modalidade)
   const trecho=/^Angio-(?:TC|RM)\b/i.test(nome)?nome:nome.slice((modalidade+' DE ').length)
   const side=trecho.match(/\s+\((direito|esquerdo|bilateral)\)$/i)
   const lugar=side?trecho.slice(0,-side[0].length):trecho
   const encontrado=REGIOES[modalidade].find(x=>x.toLocaleLowerCase('pt-BR')===lugar.toLocaleLowerCase('pt-BR'))
   setRegiao(encontrado||'Outro local');setRegiaoLivre(encontrado?'':lugar);setLado(side?side[1].toLocaleLowerCase('pt-BR'):'')
  }else if(TIPOS.includes(nome as Modalidade)&&nome!=='Outro'){
   setTipo(nome as Modalidade);setRegiao('');setRegiaoLivre('');setLado('')
  }else{setTipo('Outro');setOutro(item.tipo);setRegiao('');setRegiaoLivre('');setLado('');setContraste(false)}
 }
 const salvar=()=>{
  const nome=tipo==='Outro'?outro.trim():temRegiao?`${/^Angio-(?:TC|RM)\b/i.test(local)?local:`${tipo} DE ${local}`}${lado&&LATERAIS.test(local)?` (${lado})`:''}${contraste&&(tipo==='TC'||tipo==='RM')?' · com contraste':''}`:tipo
  const texto=laudo.trim()
  if(!podeSalvar||!texto||!nome.trim())return
  const id=editId||crypto.randomUUID()
  update(st=>({
   ...st,
   examesImagem:editId
    ?(st.examesImagem||[]).map(item=>item.id===editId?{...item,tipo:nome,data,laudo:texto}:item)
    :[...(st.examesImagem||[]),{id,tipo:nome,data,laudo:texto,solicitado:false}],
   p6Pendencias:(st.p6Pendencias||[]).map(item=>item.id==='imagem:'+id?{...item,status:'Concluída'}:item)
  }))
  limpar()
 }
 const exames=(s.examesImagem||[]).filter(x=>!!x.laudo?.trim()).slice().reverse()
 return <div ref={editorRef} data-p6-frame="none" className="space-y-2 px-2 pb-2 pt-1">
  <div className="p6-imagem-inclusao-p6 grid grid-cols-2 items-stretch gap-2">
   <select aria-label="Selecionar exame de imagem" value={tipo} onChange={e=>{setTipo(e.target.value as Modalidade);setRegiao('');setRegiaoLivre('');setLado('');setContraste(false)}} className="w-full min-w-0 rounded border bg-background px-2 text-xs"><option value="">Selecionar...</option>{TIPOS.map(x=><option key={x} value={x}>{({TC:'Tomografia computadorizada',RX:'Radiografia',USG:'Ultrassonografia',RM:'Ressonância magnética'} as Record<string,string>)[x]||x}</option>)}</select>
   <button type="button" data-p6-ui-keep="true" aria-expanded={aberto} onClick={()=>{if(editId){setEditId(null);setData('');setLaudo('');setOutro('');setRegiao('');setRegiaoLivre('');setLado('');setContraste(false)}setAberto(true)}} className="rounded-md bg-primary px-2 text-xs font-semibold text-primary-foreground">+ Adicionar exame de imagem</button>
  </div>
  {aberto&&<div data-p6-frame="none" className="space-y-3 p-2">
   <div className="p6-imagem-dados-linha grid min-w-0 grid-cols-3 items-end gap-3">
    <label className="min-w-0 text-xs font-semibold">Data<input aria-label="Data do exame" type="date" value={data} onChange={e=>setData(e.target.value)} className="mt-1 w-full min-w-0 rounded border bg-background p-2"/></label>
    {temRegiao&&<label className="min-w-0 text-xs font-semibold">Localização<select aria-label="Localização do exame" value={regiao} onChange={e=>{setRegiao(e.target.value);setLado('')}} className="mt-1 w-full min-w-0 rounded border bg-background p-2"><option value="">Selecione a localização</option>{REGIOES[tipo as keyof typeof REGIOES].map(x=><option key={x}>{x}</option>)}<option>Outro local</option></select></label>}
    {temRegiao&&regiao&&LATERAIS.test(local)&&<label className="min-w-0 text-xs font-semibold">Lado<select aria-label="Lado do exame" value={lado} onChange={e=>setLado(e.target.value)} className="mt-1 w-full min-w-0 rounded border bg-background p-2"><option value="">Não especificado</option><option value="direito">Direito</option><option value="esquerdo">Esquerdo</option><option value="bilateral">Bilateral</option></select></label>}
   </div>
   {temRegiao&&regiao==='Outro local'&&<label className="block text-xs font-semibold">Escreva a localização<input aria-label="Outra localização" value={regiaoLivre} onChange={e=>setRegiaoLivre(e.target.value)} className="mt-1 w-full rounded border bg-background p-2" placeholder="Ex.: região não listada"/></label>}
   {(tipo==='TC'||tipo==='RM')&&<label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={contraste} onChange={e=>setContraste(e.target.checked)}/> Com contraste</label>}
   {tipo==='Outro'&&<label className="block text-xs font-semibold">Qual exame?<input aria-label="Nome do exame" value={outro} onChange={e=>setOutro(e.target.value)} className="mt-1 w-full rounded border bg-background p-2" placeholder="Escreva o exame"/></label>}
   <label className="block text-xs font-semibold">Laudo<textarea aria-label="Laudo" value={laudo} onChange={e=>setLaudo(e.target.value)} rows={5} className="mt-1 w-full rounded border bg-background p-2" placeholder="Descreva o laudo do exame"/></label>
   <div ref={alinharAcoesDireitaP6} className="p6-imagem-salvar-acoes flex justify-end gap-2"><button type="button" className="rounded border px-3 py-2 text-sm" onClick={limpar}>Cancelar</button><button type="button" disabled={!podeSalvar} className="rounded bg-primary px-3 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50" onClick={salvar}>{editId?'Salvar alterações':'Salvar exame'}</button></div>
  </div>}
  <div data-p6-frame="none" className="space-y-2" aria-label="Exames de imagem registrados">{exames.length>0&&<SeletorCartoesP6 tipo="imagens" rotulo="Laudos de imagem"/>}{exames.length?exames.map(x=><details key={x.id} id={examesId+'-'+x.id} data-p6-exame-laudo className="min-w-0 rounded-md border border-border bg-background">
  <summary className="p6-exame-laudo-titulo"><span>{x.tipo}{x.data&&<> · <time dateTime={x.data}>{dataBR(x.data)}</time></>}</span><span aria-hidden="true" className="p6-exame-laudo-seta shrink-0">⌄</span></summary>
  <div className="space-y-2 px-2 pb-2"><p className="whitespace-pre-wrap break-words text-sm">{x.laudo}</p><div className="flex justify-end gap-2"><button type="button" className="p6-acao-excluir rounded border border-red-500/50 px-2 py-1 text-xs text-red-700" onClick={()=>{if(!window.confirm('Excluir este exame de imagem?'))return;if(editId===x.id)limpar();update(st=>({...st,examesImagem:(st.examesImagem||[]).filter(a=>a.id!==x.id),p6Pendencias:(st.p6Pendencias||[]).filter(p=>p.id!=='imagem:'+x.id)}))}}>Excluir</button><button type="button" className="p6-acao-azul rounded border px-2 py-1 text-xs" onClick={()=>editar(x)}>Editar</button></div></div></details>):<p className="text-sm text-muted-foreground">Nenhum exame com laudo salvo.</p>}</div>
 </div>
}


