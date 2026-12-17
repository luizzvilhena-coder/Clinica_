import {comAutorRota} from '@/lib/contexto-profissional-server'
import {setorSolicitado} from '@/lib/setor-api'
import {ouvirGravacoesP6} from '@/lib/avisos-leitos-server-p6'
import {usaBundleUti} from '@/lib/bundle-uti'

export const maxDuration=60
export const GET=comAutorRota(async(req:Request)=>{
 const setor=setorSolicitado(req)
 if(!setor||!usaBundleUti(setor))return new Response(null,{status:400})
 return ouvirGravacoesP6(setor,req.signal)
})
