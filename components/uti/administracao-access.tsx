'use client'
import {useEffect,useState} from 'react'
import {ShieldCheck} from 'lucide-react'
import {profissionalDaSessao} from '@/lib/profissional-cliente'
export function AdministracaoAccess(){
 const[administrador,setAdministrador]=useState(false)
 useEffect(()=>{const sincronizar=()=>setAdministrador(profissionalDaSessao()?.administrador===true);sincronizar();window.addEventListener('clinica:profissional',sincronizar);return()=>window.removeEventListener('clinica:profissional',sincronizar)},[])
 if(!administrador)return null
 return <a href="/admin" className="p6-menu-plantao-item"><ShieldCheck className="size-4 shrink-0" aria-hidden="true"/><span>Área de administração</span></a>
}
