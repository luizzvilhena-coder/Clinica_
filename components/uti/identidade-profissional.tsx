'use client'
import {useEffect} from 'react'
import {atualizarProfissionalDaSessao,definirProfissionalDaSessao,prepararProfissionalDaSessao,type IdentidadeCliente} from '@/lib/profissional-cliente'
export function IdentidadeProfissional({inicial}:{inicial:IdentidadeCliente|null}){
 // Set only in the browser: server module state must never hold another user's profile.
 if(typeof window!=='undefined'&&inicial)definirInicial(inicial)
 useEffect(()=>{if(inicial){definirProfissionalDaSessao(inicial);return}if(!window.location.pathname.startsWith('/login'))void atualizarProfissionalDaSessao().catch(()=>{})},[inicial])
 return null
}
let ultima=''
function definirInicial(inicial:IdentidadeCliente){const id=JSON.stringify(inicial);if(ultima!==id){ultima=id;prepararProfissionalDaSessao(inicial)}}
