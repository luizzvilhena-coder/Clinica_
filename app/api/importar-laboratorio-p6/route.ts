import {NextResponse} from 'next/server'
import {comAutorRota} from '@/lib/contexto-profissional-server'
import {lerLaboratorioLocalP6} from '@/lib/importacao-laboratorio-local-p6'
export const runtime='nodejs'
// Compatibilidade com abas antigas do app: esta rota também lê localmente.
async function POSTAutenticado(request:Request){
 try{
  const body=await request.json(),texto=typeof body.texto==='string'?body.texto:''
  if(!texto.trim())return NextResponse.json({error:'Cole o laudo antes de ler os exames.'},{status:400})
  if(texto.length>100000)return NextResponse.json({error:'O laudo excede 100.000 caracteres. Divida-o em partes.'},{status:413})
  return NextResponse.json(lerLaboratorioLocalP6(texto),{headers:{'Cache-Control':'no-store'}})
 }catch(e){
  return NextResponse.json({error:e instanceof Error?e.message:'Não foi possível ler os exames. O texto original foi preservado.'},{status:422})
 }
}
export const POST=comAutorRota(POSTAutenticado)
