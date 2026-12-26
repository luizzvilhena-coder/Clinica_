import {NextRequest,NextResponse} from 'next/server'
import {comAutorRota,contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {supabaseServer} from '@/lib/supabase-server'
import {CONFIG_PROFISSIONAL} from '@/lib/config-profissional'
import {conferirReceituario,chavePacienteReceituario,type AutorReceituario} from '@/lib/receituario'
import {UFS_BRASIL} from '@/lib/profissionais'
import {gerarPdfReceituario} from '@/lib/pdf-receituario'
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}})
function escalaDoPdf(valor:unknown){
 const n=Number(valor)
 return n>=70&&n<=150&&n%10===0?n/100:1
}

function respostaPdf(bytes:Uint8Array,id:string,baixar=false){
 return new NextResponse(new Uint8Array(bytes),{headers:{
  'Content-Type':'application/pdf',
  'Content-Disposition':(baixar?'attachment':'inline')+'; filename="receituario-duas-vias.pdf"',
  'Cache-Control':'private, no-store',
  'X-Receituario-Id':id,
 }})
}

async function GETAutenticado(req:NextRequest){try{
 const db=supabaseServer(),id=req.nextUrl.searchParams.get('pdf')
 if(id){if(!/^[a-f0-9-]{36}$/i.test(id))return json({error:'Documento inválido.'},400)
  const r=await db.from('clinica_receituarios').select('*').eq('id',id).eq('aplicativo',CONFIG_PROFISSIONAL.app).maybeSingle();if(r.error)throw r.error;if(!r.data)return json({error:'Receituário não encontrado.'},404)
  const escalaFonte=escalaDoPdf(req.nextUrl.searchParams.get('fonte'))
  const bytes=await gerarPdfReceituario({paciente:r.data.paciente,prontuario:r.data.prontuario,data:r.data.data,hospitalCnes:r.data.hospital_cnes,texto:r.data.texto,autor:r.data.autor},escalaFonte)
  return respostaPdf(bytes,id,req.nextUrl.searchParams.get('baixar')==='1')
 }
 const chave=req.nextUrl.searchParams.get('pacienteChave')||'';if(!/^[a-f0-9]{64}$/.test(chave))return json({error:'Paciente inválido.'},400)
 const r=await db.from('clinica_receituarios').select('id,data,autor,hospital_cnes,criado_em').eq('aplicativo',CONFIG_PROFISSIONAL.app).eq('paciente_chave',chave).order('criado_em',{ascending:false}).limit(30);if(r.error)throw r.error;return json({receituarios:r.data||[]})
}catch{return json({error:'Não foi possível consultar o receituário.'},500)}}
async function POSTAutenticado(req:NextRequest){try{
 const body=await req.json(),c=contextoAutorAtual()!
 const autor:AutorReceituario=c.autor?{id:c.autor.id,nomeCompleto:c.autor.nomeCompleto,crmNumero:c.autor.crmNumero,crmUf:c.autor.crmUf,modo:'profissional'}:{id:null,nomeCompleto:String(body.nomeMedico||'').trim(),crmNumero:String(body.crmNumero||'').trim(),crmUf:String(body.crmUf||'').trim(),modo:'legado'}
 if(!/^\d{1,12}$/.test(autor.crmNumero)||!UFS_BRASIL.some(([uf])=>uf===autor.crmUf)||autor.nomeCompleto.length>160)return json({error:'Confira nome do médico e CRM/UF.'},400)
 const dados=conferirReceituario({paciente:String(body.paciente||'').trim(),prontuario:String(body.prontuario||'').slice(0,80),data:String(body.data||''),hospitalCnes:String(body.hospitalCnes||''),texto:String(body.texto||''),autor})
 const paciente_chave=await chavePacienteReceituario(dados.paciente,dados.prontuario||'',String(body.nascimento||''))
 // Preparar as duas vias antes de inserir. Só entregar o PDF após confirmação do histórico.
 const direto=req.headers.get('accept')?.includes('application/pdf')
 const bytes=direto?await gerarPdfReceituario(dados,escalaDoPdf(body.fonte)):null
 const r=await supabaseServer().from('clinica_receituarios').insert({aplicativo:CONFIG_PROFISSIONAL.app,paciente_chave,paciente:dados.paciente,prontuario:dados.prontuario,data:dados.data,hospital_cnes:dados.hospitalCnes,texto:dados.texto,autor_id:autor.id,autor}).select('id').single()
 if(r.error||!r.data?.id){
  console.warn('receituario-gravacao', {codigo:r.error?.code||'sem-confirmacao'})
  return json({error:'Não foi possível confirmar a gravação. Confira o histórico antes de tentar novamente.'},503)
 }
 return bytes?respostaPdf(bytes,r.data.id):json({ok:true,id:r.data.id})
}catch(e){return json({error:e instanceof Error?e.message:'Não foi possível emitir o receituário.'},400)}}
export const GET=comAutorRota(GETAutenticado)
export const POST=comAutorRota(POSTAutenticado)
