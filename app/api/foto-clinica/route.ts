import {cookies} from 'next/headers'
import {validPremiumCookie} from '../premium/route'
import {NextResponse} from 'next/server'
export const runtime='nodejs'

// Classificacao para conferencia: nao presume indicacao clinica de anticoagulantes ou IBP.
function classificarTerapias(itens:string[]){
 const norm=(x:string)=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const encontrados:{tipo:'tev'|'lamg'|'dva'|'sedo';nome:string;texto:string;conc?:string;vazao?:string}[]=[]
 const defs:[string,'tev'|'lamg'|'dva'|'sedo',RegExp][]=[
  ['Enoxaparina','tev',/\benoxaparina\b/],['Heparina não fracionada','tev',/\bheparina\b/],
  ['Omeprazol','lamg',/\bomeprazol\b/],['Pantoprazol','lamg',/\bpantoprazol\b/],['Famotidina','lamg',/\bfamotidina\b/],
  ['noradrenalina','dva',/\bnoradrenalina\b/],['adrenalina','dva',/\badrenalina\b/],['dobutamina','dva',/\bdobutamina\b/],['dopamina','dva',/\bdopamina\b/],['vasopressina','dva',/\bvasopressina\b/],['nipride','dva',/\bnitroprussiato\b|\bnipride\b/],['nitroglicerina','dva',/\bnitroglicerina\b/],
  ['propofol','sedo',/\bpropofol\b/],['midazolam','sedo',/\bmidazolam\b/],['fentanil','sedo',/\bfentanil\b/],['precedex','sedo',/\bdexmedetomidina\b|\bprecedex\b/],['ketamina','sedo',/\bcetamina\b|\bketamina\b/],['morfina','sedo',/\bmorfina\b/]
 ]
 for(const texto of itens){
  const n=norm(texto)
  for(const [nome,tipo,regex] of defs){
   if(!regex.test(n)||encontrados.some(e=>e.nome===nome))continue
   const vazao=n.match(/\b(\d+(?:[.,]\d+)?)\s*ml\s*\/\s*h\b/)?.[1]?.replace(',','.')
   // Aceitar apenas concentracao FINAL explicitamente identificada, nunca a da ampola.
   const conc=n.match(/(?:concentracao\s+final|concentracao\s+da\s+solucao)\s*:?\s*(\d+(?:[.,]\d+)?)\s*(mcg|mg|ui)\s*\/\s*ml\b/)
   const c=conc?String(Number(conc[1].replace(',','.'))*(conc[2]==='mg'&&tipo==='dva'?1000:1)):''
   encontrados.push({tipo,nome,texto,...(vazao?{vazao}:{}),...(c?{conc:c}:{})})
  }
 }
 return encontrados
}


// Etapa deterministica: recupera campos estruturados mesmo quando o modelo
// devolve dieta, agua por sonda ou solucao venosa apenas em "itens".
function estruturarPrescricao(campos:Record<string,string>,itens:string[],observacoes:string[]){
 const out={...campos}
 const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const extras:string[]=[]
 const remaining:string[]=[]
 for(const raw of itens){
  const txt=norm(raw)
  const agua=txt.match(/(?:agua\s+(?:livre\s+)?(?:por\s+)?(?:sng|sne|sonda)|(?:sng|sne)\s+agua)/)
  const dieta=/\bdieta\s+enteral\b/.test(txt)
  const restricao=txt.match(/restri[cç][aã]o\s+h[ií]drica\s*(?:de|:|-)?\s*(\d+(?:[.,]\d+)?)\s*(?:ml|mililitros?)\s*(?:\/\s*(?:dia|24\s*h)|por\s+dia)?/i)
  if(restricao){
   if(!out.limiteHidrico24h)out.limiteHidrico24h=restricao[1].replace(',','.')
   out.restricaoHidrica='sim'
   continue
  }
  const dietaLivre=txt.match(/^\s*dieta\s+(enteral|oral|via\s+oral|liquida(?:\s*[-–]\s*pastosa)?|pastosa|branda|zero)\b(.*)$/i)
  if(dietaLivre){
   if(!out.dietaVia)out.dietaVia=dietaLivre[1].trim()
   const detalhes=dietaLivre[2].replace(/^\s*[:\-–,]\s*/,'').trim()
   if(detalhes&&!out.dietaTipo)out.dietaTipo=detalhes
   continue
  }
  const ringer=txt.match(/\bringer\s+(simples|lactato|lactado)\b/)
  if(dieta&&!out.dietaVia)out.dietaVia='Enteral'
  if(agua){
   const dose=txt.match(/\b(\d+(?:[.,]\d+)?)\s*ml\b/)
   const freq=txt.match(/\b(\d{1,2})\s*\/\s*\1\s*h\b/)
   if(!out.hidroVia)out.hidroVia='oral_gavagem'
   if(!out.hidroSol)out.hidroSol='Água livre'
   if(dose&&!out.hidroDoseMl)out.hidroDoseMl=dose[1].replace(',','.')
   if(freq&&!out.hidroIntervaloH)out.hidroIntervaloH=freq[1]
   // Nao converta dose por sonda em taxa de dieta ou total aferido.
   if(dieta&&!out.dietaTipo)delete out.dietaTipo
   const resto=raw.replace(/dieta\s+enteral\s*:?/i,'').replace(/\+?\s*agua\s+(?:livre\s+)?(?:por\s+)?(?:sng|sne|sonda)[\s\S]*/i,'').trim()
   if(resto)extras.push('Revisar texto de dieta: '+resto)
   continue
  }
  if(dieta&&/^\s*dieta\s+enteral\s*:?\s*$/i.test(raw))continue
  if(ringer){
   if(!out.hidroVia&&!out.hidroSol){
    out.hidroVia='venosa'
    out.hidroSol=ringer[1]==='simples'?'Ringer Simples (RS)':'Ringer Lactato (RL)'
    const taxa=txt.match(/\b(\d+(?:[.,]\d+)?)\s*ml\s*\/\s*h\b/)
    if(taxa&&!out.hidroMlH)out.hidroMlH=taxa[1].replace(',','.')
   }else if(out.hidroVia!=='venosa'||(out.hidroSol&&!norm(out.hidroSol).includes(ringer[1]))){
    extras.push('Outra solucao venosa a conferir: '+raw)
   }
   // Nao perder volume do frasco ou orientacoes da infusao.
   extras.push('Detalhes da hidratacao: '+raw)
   continue
  }
  remaining.push(raw)
 }
 // Corrige respostas que colocam agua por sonda como "tipo de dieta".
 if(out.dietaTipo&&/agua\s+(?:por\s+)?(?:sng|sne|sonda)/i.test(norm(out.dietaTipo))){
  const t=norm(out.dietaTipo)
  if(!out.hidroVia)out.hidroVia='oral_gavagem'
  if(!out.hidroSol)out.hidroSol='Água livre'
  const dose=t.match(/(\d+(?:[.,]\d+)?)\s*ml/)
  const freq=t.match(/(\d{1,2})\s*\/\s*\1\s*h/)
  if(dose&&!out.hidroDoseMl)out.hidroDoseMl=dose[1]
  if(freq&&!out.hidroIntervaloH)out.hidroIntervaloH=freq[1]
  delete out.dietaTipo
  if(out.dietaVazao&&dose&&out.dietaVazao===dose[1])delete out.dietaVazao
 }
 return {campos:out,itens:remaining,observacoes:[...observacoes,...extras]}
}


// Classificação determinística para prescrições fotografadas: mantém condições SOS/SN
// e separa dieta e hidratação sem transformar diluentes em infusões independentes.
function complementarPrescricao(campos:Record<string,string>,itens:string[],observacoes:string[]){
 const out={...campos};const remaining:string[]=[];const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
 const hydration:string[]=[]
 for(const item of itens){
  const t=norm(item).trim()
  if(/^DIETA\s+/.test(t)){
   if(!out.dietaVia)out.dietaVia='Oral'
   if(!out.dietaTipo)out.dietaTipo=item.replace(/^\s*DIETA\s+/i,'').trim()
   continue
  }
  if(/^AGUA\s+LIVRE\b/.test(t)){
   hydration.push(item)
   if(!out.hidroVia)out.hidroVia='oral_gavagem'
   if(!out.hidroSol)out.hidroSol='Água livre'
   if(!/\b(?:SNG|SNE|SONDA|GAVAGEM)\b/.test(t))observacoes.push('Via de administração da água livre não explícita; conferir se é oral ou por sonda.')
   continue
  }
  if(/^SF\s*0[,.]9\s*%?\s+\d+\s*ML\b/.test(t)&&/\bEV\b|\bIV\b/.test(t)){
   hydration.push(item)
   if(!out.hidroVia||out.hidroVia==='venosa'){out.hidroVia='venosa';out.hidroSol='SF 0,9%'}
   else observacoes.push('Hidratação EV adicional: '+item)
   const volume=t.match(/\b(\d+)\s*ML\b/)
   const interval=t.match(/\b(\d{1,2})\s*\/\s*\1\s*H\b/)
   if(out.hidroVia==='venosa'&&volume&&!out.hidroDoseMl)out.hidroDoseMl=volume[1]
   if(out.hidroVia==='venosa'&&interval&&!out.hidroIntervaloH)out.hidroIntervaloH=interval[1]
   continue
  }
  remaining.push(item)
 }
 // Não perder a água quando a solução venosa também aparece: ambos precisam de revisão.
 if(hydration.length>1)observacoes.push('Itens de dieta/hidratação: '+hydration.join(' | '))
 const oral=hydration.find(x=>/^AGUA\s+LIVRE\b/.test(norm(x).trim()));const venosa=hydration.find(x=>/^SF\s*0[,.]9/.test(norm(x).trim()))
 if(oral&&venosa){out.hidroVia='ambas';out.hidroOralSol='Água livre';out.hidroVenosaSol='SF 0,9%';const volume=norm(venosa).match(/\b(\d+)\s*ML\b/);const freq=norm(venosa).match(/\b(\d{1,2})\s*\/\s*\1\s*H\b/);if(volume&&freq)out.hidroVenosaVol=String(Number(volume[1])*24/Number(freq[1]));else if(volume)observacoes.push('SF EV: '+venosa+' — volume de 24h não inferido.');delete out.hidroSol;delete out.hidroDoseMl;delete out.hidroIntervaloH;delete out.hidroMlH;delete out.hidroVol}
 return {campos:out,itens:remaining,observacoes}
}

const tipos=['identificacao','prescricao','controles','ventilador'] as const
export async function POST(request:Request){
 if(!validPremiumCookie((await cookies()).get('p6_premium')?.value))return NextResponse.json({error:'Recurso exclusivo Premium'},{status:403});
 try{
 const key=process.env.OPENAI_API_KEY
 if(!key)return NextResponse.json({error:'Leitura por IA indisponível: configure OPENAI_API_KEY no servidor.'},{status:503})
 const body=await request.json()
 const imagens:unknown[]=Array.isArray(body.imagens)?body.imagens:[body.imagem]
 if(!tipos.includes(body.tipo)||imagens.length<1||imagens.length>6||imagens.some(x=>typeof x!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(x)||x.length>11_000_000))return NextResponse.json({error:'Foto ou tipo inválido (máximo 8 MB).'},{status:400})
 const labels:Record<string,string>={
 identificacao:'Esta foto pode ser um recorte de PASSAGEM DE PLANTÃO com colunas. Leia todas as colunas visíveis do MESMO paciente, sem confundir com paciente de coluna adjacente. Extraia em campos nomeCompleto (nome do paciente, não do médico), idade (anos), prontuario, diag (história diagnóstica completa: HD, HSA, aneurisma, procedimentos e plano, preservando as datas e o texto clínico legível), antecedentes (AMP), alergias, dataIctus (data do ictus), dataNascimento (DN), admissaoHospital (somente DIH claramente identificado), admissaoSetor (somente admissão UTI/CTI/PS claramente identificada). Datas estruturadas no formato AAAA-MM-DD, apenas quando inequívocas. DH não significa necessariamente DIH: se constar DH e DIH/UTI juntos, registre DH e a ambiguidade de DIH/UTI em observacoes, sem inferir admissaoHospital ou admissaoSetor. Não confunda datas de procedimentos com internação. Procedência e outras informações sem campo devem ir em observacoes. Retorne valores em campos como STRINGS, mesmo idade numérica. Se parte da foto estiver cortada, extraia o que estiver legível e informe a parte cortada em observacoes. Nunca invente dados.',
 prescricao:'Extraia medicamentos como itens completos. Para dieta e hidratação explicitamente prescritas, extraia em campos dietaVia (texto livre da dieta, preserve a descrição exata, inclusive líquido-pastosa), dietaTipo, dietaVazao (mL/h somente se a vazão da DIETA estiver explícita, nunca use água por sonda como vazão da dieta), hidroVia (somente venosa ou oral_gavagem), hidroSol (solução explícita: diferencie Ringer Simples de Ringer Lactato, SF, SG, albumina, água livre por sonda), hidroDoseMl (mL por administração), hidroIntervaloH (intervalo em horas, 3/3h = 3), hidroVol (somente volume total explícito de 24h), hidroMlH (somente vazão contínua explícita em mL/h), limiteHidrico24h (mL/24h), metaBalanco24h (mL). Se restrição hídrica explicitamente prescrita, campo restricaoHidrica = sim. Não deduza valores. Medicamentos em itens devem conter texto completo (nome, dose, via, frequência, diluição e vazão quando vinculadas ao mesmo medicamento). Para antibióticos como VANCOMICINA 1 G, preserve a linha integral em itens. Para RINGER SIMPLES como infusão/hidratação independente, preencha hidroVia=venosa, hidroSol=Ringer Simples (RS), e hidroMlH somente se houver taxa explicitamente associada; se o volume do frasco for 500 mL não trate como total de 24h. Para água por SNG, preencha hidroVia=oral_gavagem, hidroSol=Água livre, hidroDoseMl e hidroIntervaloH. SF 0,9% usado somente como diluente de fármaco NÃO é hidratação separada. Não duplique dieta/hidratação nos itens de medicamentos. Não transforme diluição em tópico separado. Se houver múltiplas soluções diferentes, registre ambiguidade em observacoes.',
 controles:'Extraia campos temp (°C), glicemiaValor (mg/dL), svdDebito (mL), balanco (mL), ingestaHidrica24h (mL, apenas entradas realmente aferidas em 24h). Extraia TODAS as aferições legíveis de FC como fcAfericoes (array de números bpm) e PA como paAfericoes (array de objetos {pas,pad} em mmHg). Não confunda FC com FR nem PAS/PAD com PAM. Não invente aferições, registre incertezas em observacoes.',
 ventilador:'Extraia vmModo (somente PSV, VCV ou PCV se explícito) e vmParams (texto com FiO2, PEEP, FR, VC, PS, pressão inspiratória e valores identificados; distinga configurado de monitorado).'
 }
 const prompt='Você é um extrator visual de documentos clínicos. Retorne sempre um objeto JSON com a chave campos; coloque cada valor no campo exato solicitado, nunca diretamente na raiz do JSON. Preserve a separação entre pacientes e não invente. Você lê fotos clínicas para revisão humana, não toma decisões clínicas. '+labels[body.tipo]+' Retorne somente JSON com campos (objeto de strings), itens (array de strings), observacoes (array de strings), fcAfericoes (array de números) e paAfericoes (array de objetos pas/pad). Não invente dados, não converta valores duvidosos, omita campos ilegíveis. Para identificação, nunca confunda nome do médico com o paciente. Para controles, não confunda medidas pontuais com médias ou totais. Informe incertezas em observacoes.'
 const res=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_VISION_MODEL||'gpt-4o-mini',temperature:0,response_format:{type:'json_object'},messages:[{role:'system',content:prompt},{role:'user',content:[{type:'text',text:'Leia todas as páginas enviadas do mesmo paciente em conjunto, consolide os dados sem duplicar itens ou aferições. Se detectar pacientes diferentes, registre a ambiguidade e não misture informações.'},...imagens.map(url=>({type:'image_url',image_url:{url,detail:'high'}}))]}],max_tokens:1800})})
 if(!res.ok){
  if(res.status===429){
    const detalhe=await res.json().catch(()=>null)
    const codigo=detalhe?.error?.code
    const cotaEsgotada=codigo==='insufficient_quota'
    const mensagem=cotaEsgotada
      ?'A conta da API OpenAI está sem créditos ou atingiu o limite de gastos. Confira faturamento e limites da API; a assinatura do ChatGPT não inclui créditos da API.'
      :'A API OpenAI atingiu o limite de requisições. Aguarde antes de tentar novamente. Se persistir, confira os limites e a cota da API.'
    return NextResponse.json({error:mensagem},{status:429,headers:{'Cache-Control':'no-store'}})
  }
  if(res.status===401||res.status===403)return NextResponse.json({error:'A chave da API OpenAI foi recusada. Verifique OPENAI_API_KEY no ambiente Preview do Vercel.'},{status:502})
  return NextResponse.json({error:'Serviço de leitura indisponível ('+res.status+'). Verifique a configuração da API.'},{status:502})
 }
 const json=await res.json()
 const data=JSON.parse(json.choices?.[0]?.message?.content||'{}')
 const fields=data.campos&&typeof data.campos==='object'&&!Array.isArray(data.campos)?data.campos:{}
 const allowed:Record<string,string[]>={identificacao:['nomeCompleto','idade','dataNascimento','admissaoHospital','admissaoSetor','prontuario','diag','antecedentes','alergias','dataIctus'],prescricao:['dietaVia','dietaTipo','dietaVazao','hidroVia','hidroSol','hidroVol','hidroMlH','hidroDoseMl','hidroIntervaloH','limiteHidrico24h','metaBalanco24h','restricaoHidrica'],controles:['temp','glicemiaValor','svdDebito','balanco','ingestaHidrica24h'],ventilador:['vmModo','vmParams']}
 const campos=Object.fromEntries(Object.entries(fields).filter(([k,v])=>allowed[body.tipo].includes(k)&&(typeof v==='string'||typeof v==='number')).map(([k,v])=>[k,String(v).slice(0,1500)]))
 const itens=Array.isArray(data.itens)?data.itens.filter((x:unknown)=>typeof x==='string').slice(0,60).map((x:string)=>x.slice(0,500)):[]
 const observacoes=Array.isArray(data.observacoes)?data.observacoes.filter((x:unknown)=>typeof x==='string').slice(0,30).map((x:string)=>x.slice(0,400)):[]
 const fcAfericoes=body.tipo==='controles'&&Array.isArray(data.fcAfericoes)?data.fcAfericoes.filter((n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=20&&n<=260).slice(0,48):[]
 const paAfericoes=body.tipo==='controles'&&Array.isArray(data.paAfericoes)?data.paAfericoes.filter((p:unknown)=>!!p&&typeof p==='object'&&Number.isFinite((p as {pas:number}).pas)&&Number.isFinite((p as {pad:number}).pad)).slice(0,48):[]
 if(body.tipo==='identificacao'&&!Object.keys(campos).length&&!observacoes.length)return NextResponse.json({error:'A IA não retornou nenhum dado de identificação. Confira o enquadramento e tente novamente; nada foi alterado.'},{status:422,headers:{'Cache-Control':'no-store'}})
 const inicial=body.tipo==='prescricao'?estruturarPrescricao(campos,itens,observacoes):{campos,itens,observacoes}
 const estruturado=body.tipo==='prescricao'?complementarPrescricao(inicial.campos,inicial.itens,inicial.observacoes):inicial
 return NextResponse.json({...estruturado,terapias:body.tipo==='prescricao'?classificarTerapias(itens):[],fcAfericoes,paAfericoes},{headers:{'Cache-Control':'no-store'}})
 }catch{return NextResponse.json({error:'Não foi possível interpretar a imagem.'},{status:500})}
}