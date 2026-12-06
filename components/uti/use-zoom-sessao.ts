'use client'
import {useEffect,useRef,useState} from 'react'
import {CHAVES_ZOOM_SESSAO,chaveZoomSessao,limitarZoom,zoomPadraoPorDispositivo} from '@/lib/zoom-sessao'
export function useZoomSessao(area:keyof typeof CHAVES_ZOOM_SESSAO,padrao:number){
 const [valor,setValor]=useState(padrao),[padraoEfetivo,setPadraoEfetivo]=useState(padrao)
 const chaveAtual=useRef<string>(CHAVES_ZOOM_SESSAO[area])
 useEffect(()=>{
  const inicial=typeof window!=='undefined'?zoomPadraoPorDispositivo(area,padrao,window.innerWidth,navigator.userAgent,navigator.platform,navigator.maxTouchPoints,window.matchMedia('(pointer: coarse)').matches):padrao
  setPadraoEfetivo(inicial)
  chaveAtual.current=chaveZoomSessao(area,inicial,navigator.userAgent,navigator.platform,navigator.maxTouchPoints)
  try{const salvo=sessionStorage.getItem(chaveAtual.current);setValor(salvo!==null&&Number.isFinite(Number(salvo))?limitarZoom(Number(salvo)):inicial)}catch{setValor(inicial)}
 },[area,padrao])
 const ajustar=(proximo:number)=>{if(!Number.isFinite(proximo))return;const n=limitarZoom(proximo);setValor(n);try{sessionStorage.setItem(chaveAtual.current,String(n))}catch{}}
 return [valor,ajustar,padraoEfetivo] as const
}

