import {NextResponse} from 'next/server'
const removido=()=>NextResponse.json({erro:'recurso_removido',aviso:'A consulta automática de exames foi removida.'},{status:410,headers:{'Cache-Control':'no-store'}})
export const GET=removido
export const POST=removido
export const DELETE=removido
