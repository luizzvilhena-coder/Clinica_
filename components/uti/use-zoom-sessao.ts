'use client'
import {useEffect,useState} from 'react'
import {CHAVES_ZOOM_SESSAO,limitarZoom,zoomResumoPorDispositivo} from '@/lib/zoom-sessao'
export function useZoomSessao(area:keyof typeof CHAVES_ZOOM_SESSAO,padrao:number){
 const [valor,setValor]=useState(padrao),[padraoEfetivo,setPadraoEfetivo]=useState(padrao)
 useEffect(()=>{
  const inicial=(area==='resumo'||area==='bundle')&&typeof window!=='undefined'?zoomResumoPorDispositivo(window.innerWidth,navigator.userAgent,navigator.platform,navigator.maxTouchPoints):padrao
  setPadraoEfetivo(inicial)
  try{const salvo=sessionStorage.getItem(CHAVES_ZOOM_SESSAO[area]);setValor(salvo!==null&&Number.isFinite(Number(salvo))?limitarZoom(Number(salvo)):inicial)}catch{setValor(inicial)}
 },[area,padrao])
 const ajustar=(proximo:number)=>{if(!Number.isFinite(proximo))return;const n=limitarZoom(proximo);setValor(n);try{sessionStorage.setItem(CHAVES_ZOOM_SESSAO[area],String(n))}catch{}}
 return [valor,ajustar,padraoEfetivo] as const
}
