'use client'
import {useEffect,useState} from 'react'
import {CHAVES_ZOOM_SESSAO,limitarZoom,zoomPadraoPorDispositivo} from '@/lib/zoom-sessao'
export function useZoomSessao(area:keyof typeof CHAVES_ZOOM_SESSAO,padrao:number){
 const [valor,setValor]=useState(padrao),[padraoEfetivo,setPadraoEfetivo]=useState(padrao)
 useEffect(()=>{
  const inicial=typeof window!=='undefined'?zoomPadraoPorDispositivo(area,padrao,window.innerWidth,navigator.userAgent,navigator.platform,navigator.maxTouchPoints,window.matchMedia('(pointer: coarse)').matches):padrao
  setPadraoEfetivo(inicial)
  try{const chave=CHAVES_ZOOM_SESSAO[area]+(inicial===60?':tablet-v2':'');const salvo=sessionStorage.getItem(chave);setValor(salvo!==null&&Number.isFinite(Number(salvo))?limitarZoom(Number(salvo)):inicial)}catch{setValor(inicial)}
 },[area,padrao])
 const ajustar=(proximo:number)=>{if(!Number.isFinite(proximo))return;const n=limitarZoom(proximo);setValor(n);try{sessionStorage.setItem(CHAVES_ZOOM_SESSAO[area]+(padraoEfetivo===60?':tablet-v2':''),String(n))}catch{}}
 return [valor,ajustar,padraoEfetivo] as const
}

