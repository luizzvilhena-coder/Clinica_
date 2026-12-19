import {compactarLaudo,normalizar,identidadePortal,jaAdicionado,type Estudo} from '@/lib/portal-imagem'
import {PortalImagem} from '../portal-imagem'
import {useEffect,useRef,useState} from 'react'
import {InclusaoRegistroP6} from '../inclusao-registro-p6'
import {imagensPorDataP6,FaixaPreviasP6,PreviaRegistroP6} from '../previas-registros-p6'
import {useFecharEdicaoAoRecolherP6} from '../fechar-edicao-ao-recolher'
import type {SectionProps} from '../types'

const TIPOS=['TC','RX','USG','RM','Ecocardiograma transtorácico','Ecocardiograma transesofágico','Doppler venoso','Outro'] as const
type Modalidade=typeof TIPOS[number]
// Catálogo de regiões; "Outro local" permite registrar uma localização não listada.
const REGIOES:Record<'TC'|'RX'|'USG'|'RM'|'Doppler venoso',string[]>={
 TC:['Crânio','Órbitas','Sela túrcica','Face','Seios da face','ATM','Ossos temporais / mastoides','Pescoço','Tórax','Angio-TC de tórax','Abdome superior','Abdome inferior','Abdome total','Pelve','Pelve / bacia','Abdome e pelve','Urotomografia','Coluna cervical','Coluna torácica','Coluna lombossacra','Ombro','Braço','Cotovelo','Antebraço','Punho','Mão','Quadril','Coxa','Joelho','Perna','Tornozelo','Pé'],
 RX:['Tórax','Abdome','Abdome agudo','Crânio','Face','Seios da face','Cavum','Coluna cervical','Coluna torácica','Coluna lombar','Coluna lombossacra','Sacro / cóccix','Bacia / pelve','Quadril','Clavícula','Costelas / arcos costais','Ombro','Braço','Cotovelo','Antebraço','Punho','Mão','Dedos da mão','Coxa','Joelho','Patela','Perna','Tornozelo','Pé','Dedos do pé'],
 USG:['Abdome total','Abdome superior','Pelve','Transvaginal','Obstétrica','Rins e vias urinárias','Bexiga','Próstata','Tireoide','Pescoço','Mamas','Partes moles','Articulação','Quadril infantil','Bolsa escrotal','Doppler arterial de membro','Doppler venoso de membro','Doppler de carótidas e vertebrais'],
 RM:['Encéfalo','Sela túrcica','Órbitas','Face','Pescoço','Coluna cervical','Coluna torácica','Coluna lombossacra','Tórax','Coração','Abdome superior','Abdome total','Pelve','Colangiorressonância','Angio-RM de crânio','Angio-RM de pescoço','Angio-RM de tórax','Angio-RM de abdome','Ombro','Braço','Cotovelo','Antebraço','Punho','Mão','Quadril','Coxa','Joelho','Perna','Tornozelo','Pé'],
 'Doppler venoso':['Membro superior','Membro inferior','Pescoço','Abdome / veia porta'],
}
const LATERAIS=/^(?:Ombro|Braço|Cotovelo|Antebraço|Punho|Mão|Dedos da mão|Quadril|Coxa|Joelho|Patela|Perna|Tornozelo|Pé|Dedos do pé|Articulação|Bolsa escrotal|Mamas|Membro superior|Membro inferior|Doppler arterial de membro|Doppler venoso de membro)$/i
export function ExamesImagem({s,update,confirmarSalvamento,hoje,hospital,numero,setor,premium}:SectionProps){
 const [aberto,setAberto]=useState(false)
 const [regiao,setRegiao]=useState('')
 const [regiaoLivre,setRegiaoLivre]=useState('')
 const [lado,setLado]=useState('')
 const [contraste,setContraste]=useState(false)
 const [tipo,setTipo]=useState<Modalidade|''>('')
 const [data,setData]=useState('')
 const [hora,setHora]=useState('')
 const [salvando,gravar]=useState(false)
 const tentativa=useRef('')
 const contexto=useRef('')
 const [laudo,setLaudo]=useState('')
 const [outro,setOutro]=useState('')
 const [editId,setEditId]=useState<string|null>(null)
 const [par,setPar]=useState<Estudo>()
 const [origem,setOrigem]=useState<Estudo|null>(null)
 const [aviso,setAviso]=useState('')
 const formulario=useRef<HTMLDivElement>(null)
 const identidade=identidadePortal(s)
 const chave=JSON.stringify([setor,numero,hospital,identidade])
 contexto.current=chave
 const temRegiao=tipo in REGIOES
 const local=regiao==='Outro local'?regiaoLivre.trim():regiao.trim()
 const podeSalvar=!!tipo&&!!laudo.trim()&&(tipo==='Outro'?!!outro.trim():!temRegiao||!!local)
 const limpar=()=>{tentativa.current='';setHora('');gravar(false);setPar(undefined);setOrigem(null);setEditId(null);setTipo('');setRegiao('');setRegiaoLivre('');setLado('');setContraste(false);setData('');setLaudo('');setOutro('');setAberto(false)}
 useEffect(()=>{limpar();setAviso('')},[identidade,numero,setor,hospital])
 const editorRef=useFecharEdicaoAoRecolherP6(()=>{
   if(!tentativa.current)limpar()
 })
 const editar=(item:NonNullable<typeof s.examesImagem>[number])=>{
  if(salvando)return
  tentativa.current='';setHora(item.hora||'');setPar(undefined);setOrigem(null);setAviso('');setEditId(item.id);setAberto(true);setData(item.data||'');setLaudo(compactarLaudo(item.laudo||''));setOutro('')
  const contrastado=/\s*(?:·\s*)?com contraste$/i.test(item.tipo)
  const nome=item.tipo.replace(/\s*(?:·\s*)?(?:com contraste|sem contraste|contraste não informado|conferir contraste)$/i,'').trim().replace(/^(?:Raio[s]?[ -]?X|RX|DX|CR|XR|Radiografia)\s+(?:(?:de|do|da)\s+)?/i,'RX DE ').replace(/^(?:TC|CT|Tomografia(?: computadorizada)?)\s+(?:(?:de|do|da)\s+)?/i,'TC DE ').replace(/^(?:RM|MR|RNM|MRI|Resson[aâ]ncia magn[eé]tica)\s+(?:(?:de|do|da)\s+)?/i,'RM DE ').replace(/^(?:USG|US|Ultrassom|Ultrassonografia)\s+(?:(?:de|do|da)\s+)?/i,'USG DE ')
  setContraste(contrastado)
  const modalidade=(['TC','RX','USG','RM','Doppler venoso'] as const).find(t=>nome.toLocaleUpperCase('pt-BR').startsWith(t.toLocaleUpperCase('pt-BR')+' DE ')||(t==='TC'&&/^Angio-TC\b/i.test(nome))||(t==='RM'&&/^Angio-RM\b/i.test(nome)))
  if(modalidade){
   setTipo(modalidade)
   const trecho=/^Angio-(?:TC|RM)\b/i.test(nome)?nome:nome.slice((modalidade+' DE ').length)
   const area=trecho.replace(/\s+\(?(?:AP|PA)\)?$/i,'').trim()
   const side=area.match(/(?:\s+|\s*[-–]\s*)\(?(direit[oa]|esquerd[oa]|bilateral|dir\.?|esq\.?|D|E)\)?$/i)
   const lugar=(side?area.slice(0,-side[0].length):area).trim()
   const encontrado=REGIOES[modalidade].find(x=>normalizar(x)===normalizar(lugar))
   setRegiao(encontrado||'Outro local');setRegiaoLivre(encontrado?'':lugar)
   setLado(!side?'':/^d/i.test(side[1])?'direito':/^e/i.test(side[1])?'esquerdo':'bilateral')
  }else if(TIPOS.includes(nome as Modalidade)&&nome!=='Outro'){
   setTipo(nome as Modalidade);setRegiao('');setRegiaoLivre('');setLado('')
  }else{setTipo('Outro');setOutro(item.tipo);setRegiao('');setRegiaoLivre('');setLado('');setContraste(false)}
 }
 const revisar=(e:Estudo,texto:string,segundo?:Estudo)=>{
  if(salvando||contexto.current!==chave)return
  if(aberto&&laudo.trim()&&!window.confirm('Descartar a edição em andamento e abrir este exame?'))return
  editar({...e,laudo:texto})
  setEditId(null);setOrigem(e);setPar(segundo)
  requestAnimationFrame(()=>formulario.current?.scrollIntoView({block:'center'}))
 }
 const salvar=async()=>{
  if(salvando||contexto.current!==chave)return
  const anterior=origem?.tipo||(editId?.startsWith('mm-')?s.examesImagem?.find(e=>e.id===editId)?.tipo:'')
  const sufixo=anterior?.match(/ · (?:sem contraste|conferir contraste)$/i)?.[0]||''
  const projecao=tipo==='RX'&&local==='Tórax'?anterior?.match(/ \((?:AP|PA)\)$/i)?.[0]||'':''
  const nome=tipo==='Outro'?outro.trim():temRegiao?`${/^Angio-(?:TC|RM)\b/i.test(local)?local:`${tipo} DE ${local}`}${projecao}${lado&&(LATERAIS.test(local)||!!origem||!!editId)?` (${lado})`:''}${(tipo==='TC'||tipo==='RM')?(contraste?' · com contraste':sufixo):''}`:tipo
  const texto=compactarLaudo(laudo)
  if(!podeSalvar||!texto||!nome.trim())return
  const id=origem?.id||editId||tentativa.current||crypto.randomUUID()
  const repetindo=tentativa.current===id
  const novos=[{id,tipo:nome,data,hora,laudo:texto,solicitado:false}]
  if(par)novos.push({id:par.id,tipo:par.tipo,data,hora:par.hora,laudo:texto,solicitado:false})
  const duplicado=(st:typeof s)=>!repetindo&&!!(origem&&jaAdicionado(st.examesImagem,origem)||par&&jaAdicionado(st.examesImagem,par))
  if(duplicado(s)){setAviso('Este exame já está registrado.');return}
  tentativa.current=id
  gravar(true);setAviso('Salvando…')
  let ok=false
  try{
   update(st=>{
    if(identidadePortal(st)!==identidade||duplicado(st))return st
    const examesImagem=[...(st.examesImagem||[])]
    for(const n of novos){
     const i=examesImagem.findIndex(x=>x.id===n.id)
     if(i<0){if(editId)return st;examesImagem.push(n)}
     else if(editId||repetindo)examesImagem[i]={...examesImagem[i],...n}
     else return st
    }
    return {...st,examesImagem,p6Pendencias:(st.p6Pendencias||[]).map(item=>novos.some(n=>item.id==='imagem:'+n.id)?{...item,status:'Concluída'}:item)}
   })
   ok=!!await confirmarSalvamento?.(st=>identidadePortal(st)===identidade&&novos.every(n=>st.examesImagem?.some(x=>
    x.id===n.id&&x.data===n.data&&x.tipo===n.tipo&&x.laudo===n.laudo&&(x.hora||'')===(n.hora||''))))
  }catch{ok=false}
  if(contexto.current!==chave||tentativa.current!==id)return
  gravar(false)
  if(!ok){setAviso('O banco não confirmou a gravação. A edição foi mantida para tentar novamente.');return}
  limpar();setAviso(par?'Os dois exames foram salvos.':'Exame salvo.')
 }
 const exames=imagensPorDataP6(s).filter(x=>!!x.laudo?.trim())
 const excluir=()=>{
  if(!editId||!window.confirm('Excluir este exame de imagem?'))return
  update(st=>({...st,examesImagem:(st.examesImagem||[]).filter(a=>a.id!==editId),
   p6Pendencias:(st.p6Pendencias||[]).filter(p=>p.id!=='imagem:'+editId)}))
  limpar()
 }
 const adicionar=()=>{
  if(salvando)return
  tentativa.current='';setHora('')
  if(origem)limpar()
  if(editId){setEditId(null);setData('');setLaudo('');setOutro('');setRegiao('');setRegiaoLivre('');setLado('');setContraste(false)}
  setAberto(true)
 }
 return <div ref={editorRef} data-p6-frame="none" className="space-y-2 px-2 pb-2 pt-1">
  <PortalImagem s={s} premium={premium} onAdicionar={revisar} numero={numero} setor={setor} hospital={hospital}/>
  {aviso&&<p role="status" className="text-xs">{aviso}</p>}
  <InclusaoRegistroP6 rotulo="Adicionar exame de imagem" aberto={aberto} onAdicionar={adicionar}>
   <select aria-label="Selecionar exame de imagem" value={tipo} onChange={e=>{setTipo(e.target.value as Modalidade);setRegiao('');setRegiaoLivre('');setLado('');setContraste(false)}} className="w-full min-w-0 rounded border bg-background px-2 text-xs"><option value="">Selecionar...</option>{TIPOS.map(x=><option key={x} value={x}>{({TC:'Tomografia computadorizada',RX:'Radiografia',USG:'Ultrassonografia',RM:'Ressonância magnética'} as Record<string,string>)[x]||x}</option>)}</select>
  </InclusaoRegistroP6>
  {exames.length>0&&<FaixaPreviasP6 rotulo="Exames de imagem registrados">
   {exames.map(x=><PreviaRegistroP6 key={x.id} nome={x.id.startsWith('mm-')?x.tipo+(x.hora?' · '+x.hora:'')+' · Mobilemed':x.tipo} data={x.data} texto={compactarLaudo(x.laudo||'')}
    expandido={editId===x.id} leitura onClick={()=>editar(x)}/>)}
  </FaixaPreviasP6>}
  {aberto&&<div ref={formulario} data-p6-frame="none" className="space-y-3 p-2">
   {origem&&<b className="text-xs">{origem.tipo} · {origem.hora} · Mobilemed {origem.referencia}</b>}
   {par&&<div className="rounded border p-2 text-xs"><b>O mesmo texto e a mesma data serão registrados também em {par.tipo}.</b>
    <button type="button" className="ml-2 rounded border px-2 py-1" onClick={()=>setPar(undefined)}>Remover segundo exame</button></div>}
   <div className="p6-imagem-dados-linha grid min-w-0 grid-cols-3 items-end gap-3">
    <label className="min-w-0 text-xs font-semibold">Data<input aria-label="Data do exame" type="date" value={data} onChange={e=>setData(e.target.value)} className="mt-1 w-full min-w-0 rounded border bg-background p-2"/></label>
    <label className="min-w-0 text-xs font-semibold">Hora<input aria-label="Hora do exame" type="time" value={hora} onChange={e=>setHora(e.target.value)} className="mt-1 w-full min-w-0 rounded border bg-background p-2"/></label>
    {temRegiao&&<label className="min-w-0 text-xs font-semibold">Localização<select aria-label="Localização do exame" value={regiao} onChange={e=>{setRegiao(e.target.value);setLado('')}} className="mt-1 w-full min-w-0 rounded border bg-background p-2"><option value="">Selecione a localização</option>{REGIOES[tipo as keyof typeof REGIOES].map(x=><option key={x}>{x}</option>)}<option>Outro local</option></select></label>}
    {temRegiao&&regiao&&(LATERAIS.test(local)||!!lado)&&<label className="min-w-0 text-xs font-semibold">Lado<select aria-label="Lado do exame" value={lado} onChange={e=>setLado(e.target.value)} className="mt-1 w-full min-w-0 rounded border bg-background p-2"><option value="">Não especificado</option><option value="direito">Direito</option><option value="esquerdo">Esquerdo</option><option value="bilateral">Bilateral</option></select></label>}
   </div>
   {temRegiao&&regiao==='Outro local'&&<label className="block text-xs font-semibold">Escreva a localização<input aria-label="Outra localização" value={regiaoLivre} onChange={e=>setRegiaoLivre(e.target.value)} className="mt-1 w-full rounded border bg-background p-2" placeholder="Ex.: região não listada"/></label>}
   {(tipo==='TC'||tipo==='RM')&&<label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={contraste} onChange={e=>setContraste(e.target.checked)}/> Com contraste</label>}
   {tipo==='Outro'&&<label className="block text-xs font-semibold">Qual exame?<input aria-label="Nome do exame" value={outro} onChange={e=>setOutro(e.target.value)} className="mt-1 w-full rounded border bg-background p-2" placeholder="Escreva o exame"/></label>}
   <label className="block text-xs font-semibold">Laudo<textarea aria-label="Laudo" value={laudo} onChange={e=>setLaudo(e.target.value)} rows={5} className="mt-1 w-full rounded border bg-background p-2" placeholder="Descreva o laudo do exame"/></label>
   <div className="p6-acoes-registro">
    {origem&&<button type="button" className="rounded border px-3 py-2 text-sm" onClick={limpar}>Cancelar</button>}
    {editId&&<button type="button" className="p6-acao-excluir rounded border border-red-500/50 px-3 py-2 text-sm text-red-700" onClick={excluir}>Excluir</button>}
    <button type="button" disabled={salvando||!podeSalvar||!!origem&&!data} className="rounded bg-primary px-3 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50" onClick={salvar}>{salvando?'Salvando…':par?'Salvar alterações nos dois':editId||origem?'Salvar alterações':'Salvar exame'}</button></div>
  </div>}
  {!exames.length&&<p className="text-sm text-muted-foreground">Nenhum exame com laudo salvo.</p>}
 </div>
}
