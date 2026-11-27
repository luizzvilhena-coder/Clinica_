'use client'
import {useEffect,useState} from 'react'
import {CHAVES_ZOOM_SESSAO,limitarZoom} from '@/lib/zoom-sessao'
export function useZoomSessao(area:keyof typeof CHAVES_ZOOM_SESSAO,padrao:number){
 const [valor,setValor]=useState(padrao)
 useEffect(()=>{try{const salvo=sessionStorage.getItem(CHAVES_ZOOM_SESSAO[area]);if(salvo!==null&&Number.isFinite(Number(salvo)))setValor(limitarZoom(Number(salvo)))}catch{}},[area])
 const ajustar=(proximo:number)=>{if(!Number.isFinite(proximo))return;const n=limitarZoom(proximo);setValor(n);try{sessionStorage.setItem(CHAVES_ZOOM_SESSAO[area],String(n))}catch{}}
 return [valor,ajustar] as const
}
