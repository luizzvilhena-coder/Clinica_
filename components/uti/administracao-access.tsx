'use client'
import {useEffect,useState} from 'react'
import {profissionalDaSessao} from '@/lib/profissional-cliente'
export function AdministracaoAccess(){
 const[administrador,setAdministrador]=useState(false)
 useEffect(()=>{const sincronizar=()=>setAdministrador(profissionalDaSessao()?.administrador===true);sincronizar();window.addEventListener('clinica:profissional',sincronizar);return()=>window.removeEventListener('clinica:profissional',sincronizar)},[])
 if(!administrador)return null
 return <section aria-label="Administração" className="min-w-0 flex-1 rounded-lg border p-3 text-xs"><div className="font-semibold">Área de administração</div><a href="/admin" className="mt-2 inline-flex rounded bg-primary px-3 py-2 font-semibold text-primary-foreground">Administrar profissionais</a></section>
}
