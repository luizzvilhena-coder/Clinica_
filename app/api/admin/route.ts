import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { supabaseServer } from '@/lib/supabase-server'
const secret=()=>process.env.ADMIN_REPORT_PASSWORD||''
const sign=()=>createHmac('sha256',secret()).update('rm-admin-v1').digest('hex')
const allowed=(req:NextRequest)=>!!secret()&&req.cookies.get('rm_admin')?.value===sign()
export async function POST(req:NextRequest){
 const {password}=await req.json().catch(()=>({password:''}))
 const expected=secret()
 if(!expected||typeof password!=='string')return NextResponse.json({error:'Senha administrativa não configurada'},{status:403})
 const a=Buffer.from(createHmac('sha256',expected).update(password).digest('hex'))
 const b=Buffer.from(createHmac('sha256',expected).update(expected).digest('hex'))
 if(!timingSafeEqual(a,b))return NextResponse.json({error:'Senha incorreta'},{status:401})
 const res=NextResponse.json({ok:true});res.cookies.set('rm_admin',sign(),{httpOnly:true,secure:true,sameSite:'strict',path:'/api/admin',maxAge:3600});return res
}
export async function GET(req:NextRequest){
 if(!allowed(req))return NextResponse.json({error:'Acesso administrativo necessário'},{status:401})
 const p=req.nextUrl.searchParams,from=p.get('de')||'',to=p.get('ate')||'',nome=(p.get('nome')||'').toLocaleLowerCase('pt-BR'),turno=(p.get('turno')||'').toLocaleLowerCase('pt-BR')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||from>to)return NextResponse.json({error:'Informe intervalo de datas válido'},{status:400})
 const end=new Date(to+'T00:00:00Z');end.setUTCDate(end.getUTCDate()+1)
 const db=supabaseServer()
 const [aud,his,live]=await Promise.all([
 db.from('rm_auditoria_leitos').select('id,numero,registrado_em,operacao,dados').gte('registrado_em',from+'T00:00:00-03:00').lt('registrado_em',end.toISOString()).order('registrado_em',{ascending:true}).limit(5000),
 db.from('rm_historico').select('id,numero,data_plantao,turno,salvo_em,dados').gte('data_plantao',from).lte('data_plantao',to).order('salvo_em',{ascending:true}).limit(2000),
 db.from('rm_leitos').select('numero,updated_at,dados').limit(9)
 ])
 for(const r of [aud,his,live])if(r.error)throw new Error(r.error.message)
 const rows=[
 ...(aud.data||[]).map(x=>({...x,origem:'Alteração registrada',data:x.registrado_em})),
 ...(his.data||[]).map(x=>({...x,origem:'Arquivo do paciente',data:x.salvo_em})),
 ...(live.data||[]).filter(x=>x.updated_at&&x.updated_at.slice(0,10)>=from&&x.updated_at.slice(0,10)<=to).map(x=>({...x,origem:'Estado atual',data:x.updated_at}))
 ].filter(x=>(!nome||String(x.dados?.nomeCompleto||x.dados?.iniciais||'').toLocaleLowerCase('pt-BR').includes(nome))&&(!turno||String(x.dados?.turno||x.turno||'').toLocaleLowerCase('pt-BR').includes(turno)))
 return NextResponse.json({registros:rows,total:rows.length,limitado:rows.length>=5000},{headers:{'Cache-Control':'no-store'}})
}
export async function DELETE(req:NextRequest){const res=NextResponse.json({ok:true});res.cookies.set('rm_admin','',{path:'/api/admin',maxAge:0});return res}
